import { IDENTITY_ROTATION, ORIGIN, type Matrix3, type NewPart, type PartInstance, type Vec3 } from "./model";

export type Listener = () => void;

/** New values for some properties of a part; what is left out stays as it is. */
export interface PartChange {
  readonly position?: Vec3;
  readonly rotation?: Matrix3;
  readonly color?: number;
}

/** What an `edit` in progress has done so far. */
interface EditGroup {
  /** The parts before the first change; null while nothing has changed. */
  before: readonly PartInstance[] | null;
  changed: boolean;
}

/** A whole model, as read from a file or started afresh. */
export interface ModelContent {
  /** File name, e.g. "car.ldr". */
  readonly name: string;
  /** The lines at the top of the file, before its first part. */
  readonly preamble: readonly string[];
  readonly parts: readonly NewPart[];
  /**
   * Whether this content is what is in its file. False for a model brought
   * back from the automatic backup with changes that were never saved.
   */
  readonly saved?: boolean;
}

/** What a model nobody has named or saved yet is called. */
export const UNTITLED = "untitled.ldr";

/** How many steps back undo can go. */
const HISTORY_LIMIT = 200;

/**
 * The model being edited: its parts and the current selection.
 *
 * This is the single source of truth. The viewport and the panels both read
 * from it and are told when it changes; neither keeps its own copy.
 *
 * Every change to the parts can be undone. Parts are never modified in place
 * (an edit replaces the part, and the list), so a step of history is just the
 * list as it was: undo puts the old list back. The selection is not part of
 * the history, and neither is which parts are hidden: both are about how the
 * model is being looked at, not about the model.
 */
export class EditorDocument {
  #parts: readonly PartInstance[] = [];
  #selection: ReadonlySet<string> = new Set();
  #hidden: ReadonlySet<string> = new Set();
  #listeners = new Set<Listener>();
  #nextId = 1;

  #name = UNTITLED;
  #preamble: readonly string[] = ["0 Untitled", `0 Name: ${UNTITLED}`];
  /** The parts as they are in the file, to tell whether anything needs saving. */
  #savedParts: readonly PartInstance[] | null = this.#parts;
  #generation = 0;

  #past: (readonly PartInstance[])[] = [];
  #future: (readonly PartInstance[])[] = [];
  /** Open while `edit` runs: its changes become one step and one notification. */
  #group: EditGroup | null = null;

  get parts(): readonly PartInstance[] {
    return this.#parts;
  }

  get selection(): ReadonlySet<string> {
    return this.#selection;
  }

  /** Parts that are in the model but not shown. Not saved with it. */
  get hidden(): ReadonlySet<string> {
    return this.#hidden;
  }

  /** The model's file name. */
  get name(): string {
    return this.#name;
  }

  /** The lines at the top of the model's file, before its first part. */
  get preamble(): readonly string[] {
    return this.#preamble;
  }

  /** Whether the parts differ from what was last saved or opened. */
  get isModified(): boolean {
    return this.#parts !== this.#savedParts;
  }

  /**
   * Goes up each time the whole model is replaced, which is when a view of
   * it should start over (reframe the camera, say) rather than follow an edit.
   */
  get generation(): number {
    return this.#generation;
  }

  get canUndo(): boolean {
    return this.#past.length > 0;
  }

  get canRedo(): boolean {
    return this.#future.length > 0;
  }

  /** Calls `listener` after every change. Returns a function that stops it. */
  subscribe(listener: Listener): () => void {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  }

  /**
   * Runs several changes as one: a single undo step, and listeners hear of
   * it once, when all of it is done.
   */
  edit(changes: () => void): void {
    if (this.#group) return changes();
    const group: EditGroup = { before: null, changed: false };
    this.#group = group;
    try {
      changes();
    } finally {
      this.#group = null;
      if (group.before) this.#record(group.before);
      if (group.changed) this.#notify();
    }
  }

  /**
   * Replaces the whole model: opening a file, or starting a new one. The
   * history starts over, since there is nothing of the old model to go back to.
   */
  replace(content: ModelContent): void {
    this.#parts = content.parts.map((part) => this.#create(part));
    this.#selection = new Set();
    this.#hidden = new Set();
    this.#name = content.name;
    this.#preamble = content.preamble;
    this.#savedParts = content.saved === false ? null : this.#parts;
    this.#past = [];
    this.#future = [];
    this.#generation++;
    this.#notify();
  }

  /** Records that the model as it is now is what is in its file. */
  markSaved(name: string = this.#name): void {
    this.#savedParts = this.#parts;
    this.#name = name;
    this.#notify();
  }

  addPart(input: NewPart): PartInstance {
    const part = this.#create(input);
    this.#apply([...this.#parts, part], null);
    return part;
  }

  #create(input: NewPart): PartInstance {
    return {
      id: `p${this.#nextId++}`,
      part: input.part,
      color: input.color,
      position: input.position ?? ORIGIN,
      rotation: input.rotation ?? IDENTITY_ROTATION,
      ...(input.trailing && input.trailing.length > 0 ? { trailing: input.trailing } : {}),
    };
  }

  /** Removes the given parts, and drops them from the selection. */
  removeParts(ids: Iterable<string>): void {
    const doomed = new Set(ids);
    const remaining = this.#parts.filter((part) => !doomed.has(part.id));
    if (remaining.length === this.#parts.length) return;
    this.#hidden = new Set([...this.#hidden].filter((id) => !doomed.has(id)));
    this.#apply(remaining, new Set([...this.#selection].filter((id) => !doomed.has(id))));
  }

  /** Changes properties of parts, by id. Ids that are not in the document are ignored. */
  updateParts(changes: ReadonlyMap<string, PartChange>): void {
    let changed = false;
    const next = this.#parts.map((part) => {
      const change = changes.get(part.id);
      if (!change) return part;
      const updated: PartInstance = {
        ...part,
        position: change.position ?? part.position,
        rotation: change.rotation ?? part.rotation,
        color: change.color ?? part.color,
      };
      if (
        updated.color === part.color &&
        sameNumbers(updated.position, part.position) &&
        sameNumbers(updated.rotation, part.rotation)
      ) {
        return part;
      }
      changed = true;
      return updated;
    });
    if (changed) this.#apply(next, null);
  }

  /** Replaces the selection. Ids that are not in the document are ignored. */
  setSelection(ids: Iterable<string>): void {
    const known = new Set(this.#parts.map((part) => part.id));
    const next = new Set([...ids].filter((id) => known.has(id)));
    if (sameSet(next, this.#selection)) return;
    this.#apply(null, next);
  }

  clearSelection(): void {
    this.setSelection([]);
  }

  /**
   * Hides or shows parts. A hidden part cannot be clicked in the 3D view, so
   * hiding one also takes it out of the selection.
   */
  setHidden(ids: Iterable<string>, hidden: boolean): void {
    const known = new Set(this.#parts.map((part) => part.id));
    const next = new Set(this.#hidden);
    for (const id of ids) {
      if (!known.has(id)) continue;
      if (hidden) next.add(id);
      else next.delete(id);
    }
    if (sameSet(next, this.#hidden)) return;
    this.#hidden = next;
    this.#apply(null, new Set([...this.#selection].filter((id) => !next.has(id))));
  }

  showAll(): void {
    this.setHidden([...this.#hidden], false);
  }

  /** Takes back the last change to the parts. False when there is none. */
  undo(): boolean {
    const previous = this.#past.pop();
    if (!previous) return false;
    this.#future.push(this.#parts);
    this.#restore(previous);
    return true;
  }

  /** Brings back the change that the last undo took away. */
  redo(): boolean {
    const next = this.#future.pop();
    if (!next) return false;
    this.#past.push(this.#parts);
    this.#restore(next);
    return true;
  }

  #apply(parts: readonly PartInstance[] | null, selection: ReadonlySet<string> | null): void {
    if (parts) {
      if (!this.#group) this.#record(this.#parts);
      else this.#group.before ??= this.#parts;
      this.#parts = parts;
    }
    if (selection) this.#selection = selection;
    if (this.#group) this.#group.changed = true;
    else this.#notify();
  }

  /** Remembers a state to return to. A new change makes redo meaningless. */
  #record(previous: readonly PartInstance[]): void {
    this.#past.push(previous);
    if (this.#past.length > HISTORY_LIMIT) this.#past.shift();
    this.#future = [];
  }

  #restore(parts: readonly PartInstance[]): void {
    this.#parts = parts;
    const known = new Set(parts.map((part) => part.id));
    this.#selection = new Set([...this.#selection].filter((id) => known.has(id)));
    this.#hidden = new Set([...this.#hidden].filter((id) => known.has(id)));
    this.#notify();
  }

  #notify(): void {
    for (const listener of [...this.#listeners]) listener();
  }
}

function sameSet(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
  if (a.size !== b.size) return false;
  for (const value of a) if (!b.has(value)) return false;
  return true;
}

function sameNumbers(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}
