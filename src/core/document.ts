import { dissolveGroups, groupParts, pruneGroups, uniqueGroupName } from "./groups";
import {
  IDENTITY_ROTATION,
  ORIGIN,
  stepOf,
  type Matrix3,
  type NewPart,
  type PartGroup,
  type PartInstance,
  type Vec3,
} from "./model";

export type Listener = () => void;

/** New values for some properties of a part; what is left out stays as it is. */
export interface PartChange {
  readonly position?: Vec3;
  readonly rotation?: Matrix3;
  readonly color?: number;
  /** The building step the part is added in, from 1. */
  readonly step?: number;
}

/** The model at one moment: what a step of undo goes back to. */
interface Snapshot {
  readonly parts: readonly PartInstance[];
  readonly groups: readonly PartGroup[];
}

/** What an `edit` in progress has done so far. */
interface Transaction {
  /** The model before the first change; null while nothing has changed. */
  before: Snapshot | null;
  changed: boolean;
}

/** Parts to add to a model, with any groups they bring along. */
export interface NewContent {
  readonly parts: readonly NewPart[];
  /**
   * Groups for these parts. Their ids only tie the parts and each other
   * together; the document gives every group an id of its own. A `parent`
   * may also be a group that is already in the document.
   */
  readonly groups?: readonly PartGroup[];
}

/** A whole model, as read from a file or started afresh. */
export interface ModelContent extends NewContent {
  /** File name, e.g. "car.ldr". */
  readonly name: string;
  /** The lines at the top of the file, before its first part. */
  readonly preamble: readonly string[];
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
 * Every change to the parts and their groups can be undone. Neither is ever
 * modified in place (an edit replaces the part, and the list), so a step of
 * history is just the lists as they were: undo puts the old lists back. The
 * selection is not part of the history, and neither is which parts are
 * hidden: both are about how the model is being looked at, not about the
 * model.
 */
export class EditorDocument {
  #parts: readonly PartInstance[] = [];
  #groups: readonly PartGroup[] = [];
  #selection: ReadonlySet<string> = new Set();
  #hidden: ReadonlySet<string> = new Set();
  /** The building step being looked at: parts of later steps are not there yet. */
  #step = 1;
  #listeners = new Set<Listener>();
  #nextId = 1;

  #name = UNTITLED;
  #preamble: readonly string[] = ["0 Untitled", `0 Name: ${UNTITLED}`];
  /** The model as it is in the file, to tell whether anything needs saving. */
  #saved: Snapshot | null = this.#snapshot();
  #generation = 0;

  #past: Snapshot[] = [];
  #future: Snapshot[] = [];
  /** Open while `edit` runs: its changes become one step and one notification. */
  #transaction: Transaction | null = null;

  get parts(): readonly PartInstance[] {
    return this.#parts;
  }

  /** The groups parts are in. Every group has at least one part. */
  get groups(): readonly PartGroup[] {
    return this.#groups;
  }

  get selection(): ReadonlySet<string> {
    return this.#selection;
  }

  /** Parts that are in the model but not shown. Not saved with it. */
  get hidden(): ReadonlySet<string> {
    return this.#hidden;
  }

  /**
   * The building step the model is shown at. Parts that are added in a
   * later step are not shown, and new parts are added in this one. It is
   * the last step when a model is opened, and can be one beyond the last: a
   * new step that has nothing in it yet.
   */
  get step(): number {
    return this.#step;
  }

  /** The last step that has a part in it; 1 for a model with no steps, or no parts. */
  get lastStep(): number {
    let last = 1;
    for (const part of this.#parts) last = Math.max(last, stepOf(part));
    return last;
  }

  /** Whether a part is there to be seen: not hidden, and added by the step the model is shown at. */
  isVisible(part: PartInstance): boolean {
    return !this.#hidden.has(part.id) && stepOf(part) <= this.#step;
  }

  /**
   * Shows the model at a step. Parts that are not there at that step cannot
   * be clicked in the 3D view, and leave the selection.
   */
  setStep(step: number): void {
    const next = Math.max(1, Math.min(Math.round(step), this.lastStep + 1));
    if (next === this.#step) return;
    this.#step = next;
    const remaining = this.#parts.filter((part) => this.#selection.has(part.id) && stepOf(part) <= next);
    if (remaining.length !== this.#selection.size) this.#selection = new Set(remaining.map((part) => part.id));
    if (this.#transaction) this.#transaction.changed = true;
    else this.#notify();
  }

  /**
   * Makes room for a new step where step `at` is: the parts of that step
   * and of every later one are added a step later.
   */
  insertStep(at: number): void {
    const next = this.#parts.map((part) => (stepOf(part) >= at ? withStep(part, stepOf(part) + 1) : part));
    if (next.some((part, index) => part !== this.#parts[index])) this.#apply({ parts: next });
  }

  /**
   * Takes step `at` away: its parts are added in the step before it (those
   * of the first step, in what was the second), and those of later steps a
   * step earlier.
   */
  removeStep(at: number): void {
    const from = Math.max(2, at);
    const next = this.#parts.map((part) => (stepOf(part) >= from ? withStep(part, stepOf(part) - 1) : part));
    if (!next.some((part, index) => part !== this.#parts[index])) return;
    this.#apply({ parts: next });
    if (this.#step > this.lastStep + 1) this.setStep(this.lastStep + 1);
  }

  /** The model's file name. */
  get name(): string {
    return this.#name;
  }

  /** The lines at the top of the model's file, before its first part. */
  get preamble(): readonly string[] {
    return this.#preamble;
  }

  /** Whether the model differs from what was last saved or opened. */
  get isModified(): boolean {
    return this.#parts !== this.#saved?.parts || this.#groups !== this.#saved.groups;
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
    if (this.#transaction) return changes();
    const transaction: Transaction = { before: null, changed: false };
    this.#transaction = transaction;
    try {
      changes();
    } finally {
      this.#transaction = null;
      if (transaction.before) this.#record(transaction.before);
      if (transaction.changed) this.#notify();
    }
  }

  /**
   * Replaces the whole model: opening a file, or starting a new one. The
   * history starts over, since there is nothing of the old model to go back to.
   */
  replace(content: ModelContent): void {
    const adopted = this.#adopt(content, [], 1);
    this.#parts = adopted.parts;
    this.#groups = pruneGroups(adopted.parts, adopted.groups);
    this.#selection = new Set();
    this.#hidden = new Set();
    // A model is opened as it is when it has been built.
    this.#step = this.lastStep;
    this.#name = content.name;
    this.#preamble = content.preamble;
    this.#saved = content.saved === false ? null : this.#snapshot();
    this.#past = [];
    this.#future = [];
    this.#generation++;
    this.#notify();
  }

  /** Records that the model as it is now is what is in its file. */
  markSaved(name: string = this.#name): void {
    this.#saved = this.#snapshot();
    this.#name = name;
    this.#notify();
  }

  addPart(input: NewPart): PartInstance {
    return this.insert({ parts: [input] })[0]!;
  }

  /** Adds parts, and the groups that come with them, as one change. Returns the new parts. */
  insert(content: NewContent): PartInstance[] {
    // What is added now is added at the step being looked at.
    const adopted = this.#adopt(content, this.#groups, this.#step);
    if (adopted.parts.length === 0) return [];
    this.#apply({
      parts: [...this.#parts, ...adopted.parts],
      ...(adopted.groups.length > 0 ? { groups: [...this.#groups, ...adopted.groups] } : {}),
    });
    return adopted.parts;
  }

  /**
   * Makes parts and groups of this document out of what a caller supplied:
   * every one gets an id of its own, and every group a name no other has.
   * A group reference is looked up among the groups that came along first,
   * then among `existing`; one that is found in neither is dropped. A part
   * that does not say which step it is added in is added in `step`.
   */
  #adopt(
    content: NewContent,
    existing: readonly PartGroup[],
    step: number,
  ): { parts: PartInstance[]; groups: PartGroup[] } {
    const incoming = content.groups ?? [];
    const names = new Set(existing.map((group) => group.name));
    const ids = new Map<string, string>();
    for (const group of incoming) ids.set(group.id, `g${this.#nextId++}`);
    const known = new Set(existing.map((group) => group.id));
    const resolve = (id: string | undefined) =>
      id === undefined ? undefined : (ids.get(id) ?? (known.has(id) ? id : undefined));

    const groups = incoming.map((group): PartGroup => {
      const name = uniqueGroupName(group.name, names);
      names.add(name);
      const parent = resolve(group.parent);
      return { id: ids.get(group.id)!, name, ...(parent === undefined ? {} : { parent }) };
    });
    const parts = content.parts.map((input): PartInstance => {
      const group = resolve(input.group);
      return withStep(
        {
          id: `p${this.#nextId++}`,
          part: input.part,
          color: input.color,
          position: input.position ?? ORIGIN,
          rotation: input.rotation ?? IDENTITY_ROTATION,
          ...(input.trailing && input.trailing.length > 0 ? { trailing: input.trailing } : {}),
          ...(group === undefined ? {} : { group }),
        },
        Math.max(1, Math.round(input.step ?? step)),
      );
    });
    return { parts, groups };
  }

  /**
   * Puts parts in a new group, named `name` or "Group" and a number. Returns
   * the group, or null if there was nothing to do: no parts, or exactly the
   * parts of one group.
   */
  groupParts(ids: Iterable<string>, name = "Group 1"): PartGroup | null {
    const created = {
      id: `g${this.#nextId++}`,
      name: uniqueGroupName(name, this.#groups.map((group) => group.name)),
    };
    const result = groupParts(this.#parts, this.#groups, new Set(ids), created);
    if (!result) return null;
    this.#apply(result);
    return this.#groups.find((group) => group.id === created.id) ?? null;
  }

  /** Takes groups apart. What was in each moves up to the group that held it. */
  ungroup(ids: Iterable<string>): void {
    const doomed = [...ids].filter((id) => this.#groups.some((group) => group.id === id));
    if (doomed.length > 0) this.#apply(dissolveGroups(this.#parts, this.#groups, doomed));
  }

  /**
   * Renames a group. Returns the name it ended up with: `name` tidied, with
   * a number added if another group already has it. A blank name changes
   * nothing.
   */
  renameGroup(id: string, name: string): string | null {
    const group = this.#groups.find((candidate) => candidate.id === id);
    if (!group) return null;
    if (name.trim() === "") return group.name;
    const others = this.#groups.filter((candidate) => candidate !== group).map((candidate) => candidate.name);
    const unique = uniqueGroupName(name, others);
    if (unique !== group.name) {
      this.#apply({
        groups: this.#groups.map((candidate) => (candidate === group ? { ...group, name: unique } : candidate)),
      });
    }
    return unique;
  }

  /** Removes the given parts, and drops them from the selection. */
  removeParts(ids: Iterable<string>): void {
    const doomed = new Set(ids);
    const remaining = this.#parts.filter((part) => !doomed.has(part.id));
    if (remaining.length === this.#parts.length) return;
    this.#hidden = new Set([...this.#hidden].filter((id) => !doomed.has(id)));
    this.#apply({
      parts: remaining,
      selection: new Set([...this.#selection].filter((id) => !doomed.has(id))),
    });
  }

  /** Changes properties of parts, by id. Ids that are not in the document are ignored. */
  updateParts(changes: ReadonlyMap<string, PartChange>): void {
    let changed = false;
    const next = this.#parts.map((part) => {
      const change = changes.get(part.id);
      if (!change) return part;
      const updated: PartInstance = withStep(
        {
          ...part,
          position: change.position ?? part.position,
          rotation: change.rotation ?? part.rotation,
          color: change.color ?? part.color,
        },
        Math.max(1, Math.round(change.step ?? stepOf(part))),
      );
      if (
        stepOf(updated) === stepOf(part) &&
        updated.color === part.color &&
        sameNumbers(updated.position, part.position) &&
        sameNumbers(updated.rotation, part.rotation)
      ) {
        return part;
      }
      changed = true;
      return updated;
    });
    if (!changed) return;
    // A part that is now added later than the step being looked at is not there to be selected.
    const gone = next.some((part) => this.#selection.has(part.id) && stepOf(part) > this.#step);
    this.#apply({
      parts: next,
      ...(gone
        ? { selection: new Set(next.filter((p) => this.#selection.has(p.id) && stepOf(p) <= this.#step).map((p) => p.id)) }
        : {}),
    });
  }

  /** Replaces the selection. Ids that are not in the document are ignored. */
  setSelection(ids: Iterable<string>): void {
    const known = new Set(this.#parts.map((part) => part.id));
    const next = new Set([...ids].filter((id) => known.has(id)));
    if (sameSet(next, this.#selection)) return;
    this.#apply({ selection: next });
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
    this.#apply({ selection: new Set([...this.#selection].filter((id) => !next.has(id))) });
  }

  showAll(): void {
    this.setHidden([...this.#hidden], false);
  }

  /** Takes back the last change to the model. False when there is none. */
  undo(): boolean {
    const previous = this.#past.pop();
    if (!previous) return false;
    this.#future.push(this.#snapshot());
    this.#restore(previous);
    return true;
  }

  /** Brings back the change that the last undo took away. */
  redo(): boolean {
    const next = this.#future.pop();
    if (!next) return false;
    this.#past.push(this.#snapshot());
    this.#restore(next);
    return true;
  }

  #snapshot(): Snapshot {
    return { parts: this.#parts, groups: this.#groups };
  }

  #apply(change: {
    readonly parts?: readonly PartInstance[];
    readonly groups?: readonly PartGroup[];
    readonly selection?: ReadonlySet<string>;
  }): void {
    if (change.parts || change.groups) {
      const before = this.#snapshot();
      if (!this.#transaction) this.#record(before);
      else this.#transaction.before ??= before;
      this.#parts = change.parts ?? this.#parts;
      // A group whose last part has gone goes with it.
      this.#groups = pruneGroups(this.#parts, change.groups ?? this.#groups);
    }
    if (change.selection) this.#selection = change.selection;
    if (this.#transaction) this.#transaction.changed = true;
    else this.#notify();
  }

  /** Remembers a state to return to. A new change makes redo meaningless. */
  #record(previous: Snapshot): void {
    this.#past.push(previous);
    if (this.#past.length > HISTORY_LIMIT) this.#past.shift();
    this.#future = [];
  }

  #restore({ parts, groups }: Snapshot): void {
    this.#parts = parts;
    this.#groups = groups;
    const known = new Set(parts.map((part) => part.id));
    this.#selection = new Set([...this.#selection].filter((id) => known.has(id)));
    this.#hidden = new Set([...this.#hidden].filter((id) => known.has(id)));
    // The step being looked at may have gone with what was taken back.
    this.#step = Math.min(this.#step, this.lastStep + 1);
    this.#notify();
  }

  #notify(): void {
    for (const listener of [...this.#listeners]) listener();
  }
}

/** A part as it is in another step. The first step is not written on a part: it is what a part is in that says nothing. */
function withStep(part: PartInstance, step: number): PartInstance {
  if (stepOf(part) === step) return part;
  const { step: _, ...rest } = part;
  return step > 1 ? { ...rest, step } : rest;
}

function sameSet(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
  if (a.size !== b.size) return false;
  for (const value of a) if (!b.has(value)) return false;
  return true;
}

function sameNumbers(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}
