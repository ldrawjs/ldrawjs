import { createContext, createSignal, flush, onSettled, type Accessor } from "solid-js";

import {
  axisRotation,
  copiesOf,
  copyWholeGroups,
  IDENTITY_ROTATION,
  moveChanges,
  parseModel,
  quarterTurns,
  resolveAliases,
  pivotOf,
  rotateChanges,
  serializeModel,
  spinChanges,
  stepOf,
  UNTITLED,
  viewAxes,
  type Axis,
  type Box,
  type Catalog,
  type CatalogPart,
  type EditorDocument,
  type Library,
  type Matrix3,
  type PartGroup,
  type PartInstance,
  type PointXZ,
  type Vec3,
  wholeGroups,
  withWholeGroups,
} from "../core";
import { clean, multiply } from "../core/geometry";
import { groupParts } from "../core/groups";
import type { CameraPose, Landing, ScreenPlace, Turned } from "../viewport";
import { strings } from "./strings";

/** The steps parts can be made to move and snap by across the floor, in LDU. 20 is one stud. */
export const SNAP_STEPS = [20, 10, 5, 1] as const;
export type SnapStep = (typeof SNAP_STEPS)[number];
/** The steps parts move by up and down, in LDU: a brick, a plate, half a plate, one unit. */
export const HEIGHT_STEPS = [24, 8, 4, 1] as const;
export type HeightStep = (typeof HEIGHT_STEPS)[number];
/** The steps the rings turn by with Shift held, in degrees. */
export const ANGLE_STEPS = [5, 15, 22.5, 30, 45, 90] as const;
export type AngleStep = (typeof ANGLE_STEPS)[number];

/** The colour parts are placed in until the user picks another: red. */
const DEFAULT_COLOR = 4;


/** Make the selection exactly these parts, add them to it, or flip each one. */
export type SelectMode = "replace" | "add" | "toggle";

/** A direction to nudge parts in, as the user sees it on screen. */
export type Nudge = "forward" | "back" | "left" | "right" | "up" | "down";

/**
 * What the editor needs to know that only the 3D view can tell it: the shape
 * of parts (it has their geometry) and which way the user is looking.
 */
export interface ViewInfo {
  /** The box around a kind of part, relative to its origin, if it is loaded. */
  boxOf(part: string): Box | null;
  /** The direction the camera looks in, on the ground plane. */
  viewDirection(): PointXZ;
  /** Slides the floor, and the model with it, one step in a direction of the model's (LDraw's axes). */
  slide(direction: Vec3): void;
  /** Where the camera is and what it looks at, for another view to start from the same side. */
  cameraPose?(): CameraPose;
  /**
   * Shows the part being placed where it would land if let go at a place on
   * the screen (or hides it, for `null`), and says where in the model that
   * is and which way round the part would be: null if it would not land.
   */
  aimPlacement?(place: ScreenPlace | null): Landing | null;
  /** Settles when the part being placed can be shown: its shape has arrived, or will not. */
  placementReady?(): Promise<void>;
}

/** What became of a model file when it was opened. */
export interface LoadReport {
  readonly name: string;
  readonly parts: number;
  /** References to sub-models that were merged into the one flat model. */
  readonly mergedSubmodels: number;
  /** Lines inside sub-models that could not be kept. */
  readonly droppedLines: number;
  /** Parts the library does not have; they are kept in the model but cannot be shown. */
  readonly unknownParts: number;
}

/**
 * What the panels work with: the document, reactive views of it, the state
 * that belongs to the interface rather than to the model, and every action
 * the user can take. Buttons, keys and the 3D view all go through here.
 */
export interface Editor {
  readonly document: EditorDocument;
  /** The parts library: where its files are, and the colour table. */
  readonly library: Library;

  /** Reactive views of the document. */
  readonly parts: Accessor<readonly PartInstance[]>;
  /** The groups the parts are in. */
  readonly groups: Accessor<readonly PartGroup[]>;
  readonly selection: Accessor<ReadonlySet<string>>;
  /** Parts that are in the model but not shown. */
  readonly hidden: Accessor<ReadonlySet<string>>;
  /** The building step the model is shown at, and the last step that has a part in it. */
  readonly step: Accessor<number>;
  readonly lastStep: Accessor<number>;
  /** Shows the model at a step: from 1, to one beyond the last. */
  goToStep(step: number): void;
  /** Goes so many steps on, or back. */
  stepBy(by: number): void;
  /**
   * Makes a new step before the one being looked at, or after it, and
   * shows the model at it: what is added next is added there.
   */
  insertStep(where: "before" | "after", at?: number): void;
  /** Takes a step away, the one being looked at if none is named: its parts join the step before. */
  removeStep(at?: number): void;
  /** Has the selected parts added a step earlier, or later. */
  shiftSelection(by: -1 | 1): void;
  /** Has parts added in another step. */
  moveToStep(ids: readonly string[], step: number): void;
  readonly partCount: Accessor<number>;
  readonly selectionCount: Accessor<number>;
  readonly canUndo: Accessor<boolean>;
  readonly canRedo: Accessor<boolean>;
  /** The model's file name. */
  readonly modelName: Accessor<string>;
  /** Whether the model has changes that are not in its file. */
  readonly modified: Accessor<boolean>;

  /** Interface state: not saved with the model, not undoable. */
  /** How far apart the places are that a part can be put down in, or moved to, across the floor. */
  readonly snapStep: Accessor<SnapStep>;
  setSnapStep(step: SnapStep): void;
  /**
   * Whether a part held over the studs of another is pulled onto them. On
   * as the app starts. Where no studs meet, parts go by the snap step.
   */
  readonly studSnap: Accessor<boolean>;
  setStudSnap(on: boolean): void;
  /** The step that parts move by up and down, in LDU: with the keys, and by the arrow that points up. */
  readonly heightStep: Accessor<HeightStep>;
  setHeightStep(step: HeightStep): void;
  /** The step the rings turn the selection by with Shift held, in degrees. */
  readonly angleStep: Accessor<AngleStep>;
  setAngleStep(step: AngleStep): void;
  /**
   * The part being dragged out of the catalog, from the moment it is taken
   * until it is let go. While there is one the 3D view shows it where it
   * would land; see `aimPart` and `dropPart`. Parts are placed in no other
   * way: there is no clicking one into the model.
   */
  readonly pickedPart: Accessor<CatalogPart | null>;
  pickPart(part: CatalogPart | null): void;
  /** The colour new parts are placed in: an LDraw colour code. */
  readonly currentColor: Accessor<number>;
  setCurrentColor(code: number): void;
  /**
   * Choosing a colour in the palette: it becomes the colour for new parts,
   * and the selected parts, if any, are painted with it.
   */
  paint(code: number): void;
  /** How the part being placed is turned. */
  readonly placementRotation: Accessor<Matrix3>;
  /** What is drawing the 3D view, e.g. "WebGPU"; empty until it has started. */
  readonly renderer: Accessor<string>;
  setRenderer(name: string): void;
  /** The latest thing worth telling the user; empty when there is nothing. */
  readonly message: Accessor<string>;
  setMessage(message: string): void;
  /** The groups shown closed in the model tree. */
  readonly collapsed: Accessor<ReadonlySet<string>>;
  /** Closes an open group in the model tree, or opens a closed one. */
  toggleCollapsed(group: string): void;
  /** The group whose name is being typed in the model tree, if any. */
  readonly renaming: Accessor<string | null>;
  /** Starts typing a new name for a group, or stops (null) without changing it. */
  startRename(group: string | null): void;
  /** Whether the page that lists the shortcuts is up. */
  readonly helpOpen: Accessor<boolean>;
  showHelp(open: boolean): void;
  /** Whether the page that says what the app is, and which version, is up. */
  readonly aboutOpen: Accessor<boolean>;
  showAbout(open: boolean): void;
  /** Whether the image exporter is up: a viewer of its own, over the editor. */
  readonly exportOpen: Accessor<boolean>;
  showExport(open: boolean): void;
  /** Where the 3D view's camera is, if the view is up and can say. */
  viewCamera(): CameraPose | null;

  /** The parts catalog, once it has loaded; null until then, or if it cannot be. */
  readonly catalog: Accessor<Catalog | null>;
  /** What a part is called, e.g. "Brick 2 x 4"; empty if the catalog does not say. */
  describePart(part: string): string;

  /** Lets the 3D view answer questions about shapes and the camera. Returns a disconnect. */
  connectView(view: ViewInfo): () => void;

  /** Starts an empty model. */
  newModel(): void;
  /**
   * Replaces the model with one read from the text of an LDraw file.
   * Parts the library has renamed are brought up to date on the way.
   */
  loadModel(name: string, text: string): Promise<LoadReport>;
  /** The same, for a model the editor itself wrote: nothing to look up, nothing to report. */
  restoreModel(name: string, text: string, saved: boolean): void;
  /** The model as the text of an LDraw file. */
  modelText(): string;
  /** Records that the model is now in a file of this name. */
  markSaved(name: string): void;

  /** Adds the picked part to the model at a position (LDU). */
  placeAt(position: Vec3, rotation?: Matrix3): void;
  /**
   * The part being dragged out of the catalog is now held at a place on the
   * screen, or over nothing (`null`). The 3D view shows it where it would
   * land.
   */
  aimPart(place: ScreenPlace | null): void;
  /**
   * Lets go of the part being dragged out of the catalog: it is added to
   * the model where the 3D view last showed it, if it showed it anywhere,
   * and is no longer picked either way.
   */
  dropPart(): void;
  /** Changes the selection to exactly the parts named, added or flipped. */
  select(ids: readonly string[], mode: SelectMode): void;
  /**
   * Changes the selection as a click or a dragged rectangle in the 3D view
   * does: a part in a group brings the whole of its outermost group along.
   */
  pick(ids: readonly string[], mode: SelectMode): void;
  /**
   * A click in the 3D view, on a part or on nothing (null). It selects, as
   * `pick` does. A plain click on what is already the whole selection selects
   * nothing new, and instead goes between moving and turning: see `turning`.
   */
  click(part: string | null, mode: SelectMode): void;
  /**
   * Whether the selection is for turning. A selection starts out for
   * moving: it can be dragged, and has no rings. Clicked once more it is for
   * turning: it has the rings and cannot be dragged. It is never both. Any
   * change of what is selected makes it for moving again.
   */
  readonly turning: Accessor<boolean>;
  setTurning(on: boolean): void;
  selectAll(): void;
  /** Puts the selected parts in a new group. */
  group(): void;
  /** Takes apart the groups that are selected whole. */
  ungroup(): void;
  /** Whether there is anything for `group` and `ungroup` to do. Not reactive: ask when it matters. */
  canGroup(): boolean;
  canUngroup(): boolean;
  /** The one group that is exactly the selection, if the selection is that. */
  selectedGroup(): PartGroup | null;
  /** Gives a group the name typed for it, and stops renaming. */
  renameGroup(group: string, name: string): void;
  /**
   * Moves the selected parts by an amount (LDU). With `turned`, they are
   * first turned about a point: what the studs a part was dragged onto did
   * to it.
   */
  moveBy(delta: Vec3, turned?: Turned): void;
  /** Moves the selected parts one snap step, in a direction as seen on screen. */
  nudge(direction: Nudge): void;
  /**
   * Slides the floor, and the model with it, one step the way `nudge` would
   * take a part: left or right along the floor axis nearest to the screen's,
   * or straight up or down. No part moves: it is the camera that goes the
   * other way.
   */
  slideFloor(direction: Exclude<Nudge, "forward" | "back">): void;
  /**
   * Turns the selected parts a quarter turn about the vertical axis, or the
   * part being placed if there is one: to the left (1), which is
   * anticlockwise seen from above, or to the right (-1).
   */
  turn(direction: 1 | -1): void;
  /**
   * Turns the selected parts together by any angle, in degrees, about one of
   * the model's axes through their turning point, and leaves them exactly
   * where that puts them. What the rings in the 3D view do.
   */
  rotateBy(axis: Axis, degrees: number): void;
  /** Tips them a quarter turn away from the viewer (1) or towards them (-1). */
  tip(direction: 1 | -1): void;
  /** Copies the selected parts one step to the side and selects the copies. */
  duplicate(): void;
  deleteSelection(): void;
  /** Moves the one selected part to an exact position (LDU). Does nothing unless exactly one is selected. */
  setPosition(position: Vec3): void;
  /** Gives the one selected part an exact orientation, leaving its origin where it is. */
  setRotation(rotation: Matrix3): void;
  /** Hides or shows parts in the 3D view. Not part of the model, and not undoable. */
  setHidden(ids: readonly string[], hidden: boolean): void;
  hideSelection(): void;
  showAll(): void;
  undo(): void;
  redo(): void;
  /** Escape: stops placing, or failing that clears the selection. */
  cancel(): void;
}

/**
 * Wraps a document in signals and actions. The document stays the source of
 * truth: the signals are refreshed from it whenever it reports a change.
 *
 * Call inside a component or a reactive root, which owns the subscription.
 */
export function createEditor(document: EditorDocument, library: Library): Editor {
  const [parts, setParts] = createSignal(document.parts);
  const [groups, setGroups] = createSignal(document.groups);
  const [collapsed, setCollapsed] = createSignal<ReadonlySet<string>>(new Set());
  const [renaming, setRenaming] = createSignal<string | null>(null);
  const [helpOpen, setHelpOpen] = createSignal(false);
  const [aboutOpen, setAboutOpen] = createSignal(false);
  const [exportOpen, setExportOpen] = createSignal(false);
  const [selection, setSelection] = createSignal(document.selection);
  const [hidden, setHidden] = createSignal(document.hidden);
  const [step, setStep] = createSignal(document.step);
  const [lastStep, setLastStep] = createSignal(document.lastStep);
  const [catalog, setCatalog] = createSignal<Catalog | null>(null);
  const [partCount, setPartCount] = createSignal(document.parts.length);
  const [selectionCount, setSelectionCount] = createSignal(document.selection.size);
  const [canUndo, setCanUndo] = createSignal(document.canUndo);
  const [canRedo, setCanRedo] = createSignal(document.canRedo);
  const [modelName, setModelName] = createSignal(document.name);
  const [modified, setModified] = createSignal(document.isModified);
  const [snapStep, setSnapStep] = createSignal<SnapStep>(20);
  const [studSnap, setStudSnap] = createSignal(true);
  const [heightStep, setHeightStep] = createSignal<HeightStep>(8);
  const [angleStep, setAngleStep] = createSignal<AngleStep>(15);
  const [turning, setTurningSignal] = createSignal(false);
  const [pickedPart, setPickedPart] = createSignal<CatalogPart | null>(null);
  const [currentColor, setCurrentColor] = createSignal(DEFAULT_COLOR);
  const [placementRotation, setPlacementRotation] = createSignal<Matrix3>(IDENTITY_ROTATION);
  const [renderer, setRenderer] = createSignal("");
  const [message, setMessage] = createSignal("");

  // Plain copies of the interface state the actions below read. A signal's
  // value lags behind a write until the next flush, and one action can follow
  // another within the same event.
  const now = {
    picked: null as CatalogPart | null,
    color: DEFAULT_COLOR,
    rotation: IDENTITY_ROTATION as Matrix3,
    step: 20 as SnapStep,
    heightStep: 8 as HeightStep,
    /** Where the part being dragged out of the catalog is held, and where it would land if let go now. */
    heldAt: null as ScreenPlace | null,
    landing: null as Landing | null,
    /** Counts the times a part was taken or put back, to tell one drag from the next of the same part. */
    takes: 0,
    turning: false,
    /** What was selected when last looked at, to tell when it is something else. */
    selection: document.selection,
  };

  const setTurning = (on: boolean) => {
    now.turning = on;
    setTurningSignal(on);
  };
  /** Changes what is selected, as a click or a rectangle in the 3D view does. */
  const pick = (ids: readonly string[], mode: SelectMode) => {
    const whole = withWholeGroups(document.parts, document.groups, ids);
    if (mode === "replace") return document.setSelection(whole);
    const next = new Set(document.selection);
    // A click on a selected part of a group takes the whole group out again.
    const remove = mode === "toggle" && ids.length > 0 && ids.every((id) => next.has(id));
    for (const id of whole) {
      if (remove) next.delete(id);
      else next.add(id);
    }
    document.setSelection(next);
  };
  let view: ViewInfo | null = null;

  // The catalog is fetched once for everybody; this only waits for it.
  let descriptions = new Map<string, string>();
  library.loadCatalog().then(
    (loaded) => {
      descriptions = new Map(loaded.parts.map((part) => [part.id, part.description]));
      setCatalog(loaded);
    },
    () => {},
  );

  const refresh = () => {
    // Other parts selected are parts that have not been clicked a second time.
    const before = now.selection;
    now.selection = document.selection;
    const same = before.size === now.selection.size && [...before].every((id) => now.selection.has(id));
    if (!same && now.turning) setTurning(false);
    setParts(document.parts);
    setGroups(document.groups);
    setSelection(document.selection);
    setHidden(document.hidden);
    setStep(document.step);
    setLastStep(document.lastStep);
    setPartCount(document.parts.length);
    setSelectionCount(document.selection.size);
    setCanUndo(document.canUndo);
    setCanRedo(document.canRedo);
    setModelName(document.name);
    setModified(document.isModified);
  };
  onSettled(() => {
    // Catch up on anything that changed before the subscription started.
    refresh();
    return document.subscribe(refresh);
  });

  const selected = (): PartInstance[] => document.parts.filter((part) => document.selection.has(part.id));
  // Before the 3D view is up, assume the model is seen from the front.
  const axes = () => viewAxes(view?.viewDirection() ?? { x: 0, z: 1 });
  const boxOf = (part: string) => view?.boxOf(part) ?? null;

  const setRotation = (rotation: Matrix3) => {
    now.rotation = rotation;
    setPlacementRotation(rotation);
  };

  /** Turns the part being placed, or else the selection. */
  const rotate = (axis: Axis, turns: number) => {
    const turn = quarterTurns(axis, turns);
    if (now.picked) return setRotation(multiply(turn, now.rotation));
    document.updateParts(rotateChanges(selected(), turn, boxOf));
  };

  const moveBy = (delta: Vec3, turned?: Turned) => {
    if (!turned) return document.updateParts(moveChanges(selected(), delta));
    const changes = spinChanges(selected(), turned.rotation, turned.pivot);
    for (const [id, change] of changes) {
      const [x, y, z] = change.position ?? turned.pivot;
      changes.set(id, { ...change, position: [clean(x + delta[0]), clean(y + delta[1]), clean(z + delta[2])] });
    }
    document.updateParts(changes);
  };
  const placeAt = (position: Vec3, rotation: Matrix3 = now.rotation) => {
    if (!now.picked) return;
    document.addPart({ part: now.picked.id, color: now.color, position, rotation });
  };

  const selectedWholeGroups = () => wholeGroups(document.parts, document.groups, document.selection);

  /** Changes the one selected part; with none or several selected there is no "the part". */
  const updateOnly = (change: { position?: Vec3; rotation?: Matrix3 }) => {
    const chosen = selected();
    if (chosen.length === 1) document.updateParts(new Map([[chosen[0]!.id, change]]));
  };

  return {
    document,
    library,
    parts,
    groups,
    selection,
    hidden,
    catalog,
    describePart: (part) => {
      // Reading the signal is what makes callers update when the catalog arrives.
      catalog();
      return descriptions.get(part) ?? "";
    },
    partCount,
    selectionCount,
    canUndo,
    canRedo,
    modelName,
    modified,

    newModel: () =>
      document.replace({ name: UNTITLED, preamble: ["0 Untitled", `0 Name: ${UNTITLED}`], parts: [] }),
    loadModel: async (name, text) => {
      const parsed = parseModel(text, name);
      // Without the catalog the model still opens; renamed parts just stay as written.
      const catalog = await library.loadCatalog().catch(() => null);
      const parts = catalog ? resolveAliases(parsed.parts, catalog.aliases) : parsed.parts;
      const known = catalog ? new Set(catalog.parts.map((part) => part.id)) : null;
      document.replace({ name: parsed.name, preamble: parsed.preamble, parts, groups: parsed.groups });
      return {
        name: parsed.name,
        parts: parts.length,
        mergedSubmodels: parsed.mergedSubmodels,
        droppedLines: parsed.droppedLines,
        unknownParts: known ? parts.filter((part) => !known.has(part.part)).length : 0,
      };
    },
    restoreModel: (name, text, saved) => {
      const parsed = parseModel(text, name);
      document.replace({ name, preamble: parsed.preamble, parts: parsed.parts, groups: parsed.groups, saved });
    },
    modelText: () => serializeModel(document),
    markSaved: (name) => document.markSaved(name),

    snapStep,
    setSnapStep: (step) => {
      now.step = step;
      setSnapStep(step);
    },
    studSnap,
    setStudSnap: (on) => void setStudSnap(on),
    heightStep,
    setHeightStep: (step) => {
      now.heightStep = step;
      setHeightStep(step);
    },
    angleStep,
    setAngleStep: (step) => void setAngleStep(step),
    pickedPart,
    pickPart: (part) => {
      now.picked = part;
      now.heldAt = null;
      now.landing = null;
      now.takes++;
      setPickedPart(part);
      // A press now places the part: there is no turning what is selected meanwhile.
      if (part) setTurning(false);
      // A newly picked part starts the right way up.
      setRotation(IDENTITY_ROTATION);
    },
    currentColor,
    setCurrentColor: (code) => {
      now.color = code;
      setCurrentColor(code);
    },
    paint: (code) => {
      now.color = code;
      setCurrentColor(code);
      document.updateParts(new Map(selected().map((part) => [part.id, { color: code }])));
    },
    placementRotation,
    renderer,
    setRenderer: (next) => void setRenderer(next),
    message,
    setMessage: (next) => void setMessage(next),
    collapsed,
    toggleCollapsed: (group) =>
      void setCollapsed((previous) => {
        const next = new Set(previous);
        if (!next.delete(group)) next.add(group);
        return next;
      }),
    renaming,
    startRename: (group) => {
      if (group !== null) {
        // The group has to be in sight to be renamed: open whatever it is inside.
        const byId = new Map(document.groups.map((candidate) => [candidate.id, candidate]));
        const around = new Set<string>();
        for (let outer = byId.get(group)?.parent; outer !== undefined && !around.has(outer); ) {
          around.add(outer);
          outer = byId.get(outer)?.parent;
        }
        setCollapsed((previous) => new Set([...previous].filter((id) => !around.has(id))));
      }
      setRenaming(group);
    },

    helpOpen,
    showHelp: (open) => void setHelpOpen(open),
    aboutOpen,
    showAbout: (open) => void setAboutOpen(open),
    exportOpen,
    showExport: (open) => void setExportOpen(open),
    viewCamera: () => view?.cameraPose?.() ?? null,

    connectView: (info) => {
      view = info;
      return () => {
        if (view === info) view = null;
      };
    },

    placeAt,
    aimPart: (place) => {
      now.heldAt = place;
      now.landing = now.picked ? (view?.aimPlacement?.(place) ?? null) : null;
    },
    dropPart: () => {
      const part = now.picked;
      const take = now.takes;
      const letGo = () => {
        // A part may have been taken again, or the drag cancelled, while this one waited.
        if (now.takes !== take) return;
        if (now.landing) placeAt(now.landing.position, now.landing.rotation);
        now.picked = null;
        now.heldAt = null;
        now.landing = null;
        setPickedPart(null);
      };
      if (now.landing || !part || !now.heldAt || !view?.placementReady) return letGo();
      // Let go before the 3D view could show it: a quick drag ends before the part's
      // shape has arrived, or even before the view has been told of the part. It is
      // put down where it was let go as soon as the view can say where that is.
      flush();
      void view.placementReady().then(() => {
        if (now.takes === take) now.landing = view?.aimPlacement?.(now.heldAt) ?? null;
        letGo();
      });
    },
    select: (ids, mode) => {
      if (mode === "replace") return document.setSelection(ids);
      const next = new Set(document.selection);
      for (const id of ids) {
        if (mode === "toggle" && next.has(id)) next.delete(id);
        else next.add(id);
      }
      document.setSelection(next);
    },
    pick,
    click: (part, mode) => {
      if (part !== null && mode === "replace") {
        const whole = [...withWholeGroups(document.parts, document.groups, [part])];
        const selection = document.selection;
        // The click would select what is selected already: it is a second click on it.
        if (whole.length === selection.size && whole.every((id) => selection.has(id))) {
          return setTurning(!now.turning);
        }
      }
      pick(part === null ? [] : [part], mode);
    },
    turning,
    setTurning,
    selectAll: () => document.setSelection(document.parts.map((part) => part.id)),
    group: () => void document.groupParts(document.selection, strings.model.newGroup),
    ungroup: () => document.ungroup(selectedWholeGroups().map((group) => group.id)),
    canGroup: () =>
      groupParts(document.parts, document.groups, document.selection, { id: "", name: "" }) !== null,
    canUngroup: () => selectedWholeGroups().length > 0,
    selectedGroup: () => {
      const whole = selectedWholeGroups();
      const group = whole.length === 1 ? whole[0]! : null;
      if (!group) return null;
      // Every selected part has to be in it, not just all of its parts selected.
      const all = selected().every((part) => isInside(document.groups, part.group, group.id));
      return all ? group : null;
    },
    renameGroup: (group, name) => {
      document.renameGroup(group, name);
      setRenaming(null);
    },
    moveBy,
    nudge: (direction) => {
      if (direction === "up") return moveBy([0, -now.heightStep, 0]);
      if (direction === "down") return moveBy([0, now.heightStep, 0]);
      const { forward, right } = axes();
      const along = direction === "forward" || direction === "back" ? forward : right;
      const sign = direction === "forward" || direction === "right" ? 1 : -1;
      moveBy([along.x * sign * now.step, 0, along.z * sign * now.step]);
    },
    slideFloor: (direction) => {
      // LDraw's Y axis points down.
      if (direction === "up") return view?.slide([0, -1, 0]);
      if (direction === "down") return view?.slide([0, 1, 0]);
      const { right } = axes();
      const sign = direction === "right" ? 1 : -1;
      // Adding zero turns a "minus zero" into a plain one.
      view?.slide([right.x * sign + 0, 0, right.z * sign + 0]);
    },
    // LDraw's Y axis points down, so a positive turn about it is clockwise from above.
    turn: (direction) => rotate("y", -direction),
    tip: (direction) => {
      // About the axis that runs across the screen: X or Z, whichever the
      // viewer's right is closest to.
      const { right } = axes();
      rotate(right.x !== 0 ? "x" : "z", direction * (right.x + right.z));
    },
    rotateBy: (axis, degrees) => {
      const parts = selected();
      const pivot = pivotOf(parts, boxOf);
      if (pivot && degrees !== 0) document.updateParts(spinChanges(parts, axisRotation(axis, degrees), pivot));
    },
    duplicate: () => {
      const originals = selected();
      if (originals.length === 0) return;
      const { right } = axes();
      // A group copied whole gets a copy of its own; other copies join their original's group.
      const { groups, copyOf } = copyWholeGroups(document.parts, document.groups, document.selection);
      const copies = copiesOf(originals, [right.x * now.step, 0, right.z * now.step]).map((copy) => {
        const group = copy.group === undefined ? undefined : copyOf.get(copy.group);
        return group === undefined ? copy : { ...copy, group };
      });
      document.edit(() => {
        document.setSelection(document.insert({ parts: copies, groups }).map((copy) => copy.id));
      });
    },
    deleteSelection: () => document.removeParts(document.selection),
    setPosition: (position) => updateOnly({ position }),
    setRotation: (rotation) => updateOnly({ rotation }),
    setHidden: (ids, hide) => document.setHidden(ids, hide),
    hideSelection: () => document.setHidden([...document.selection], true),
    showAll: () => document.showAll(),
    step,
    lastStep,
    goToStep: (to) => document.setStep(to),
    stepBy: (by) => document.setStep(document.step + by),
    insertStep: (where, at = document.step) => {
      const to = where === "before" ? at : at + 1;
      document.edit(() => {
        document.insertStep(to);
        document.setStep(to);
      });
    },
    removeStep: (at = document.step) => document.removeStep(at),
    shiftSelection: (by) => {
      const changes = new Map(selected().map((part) => [part.id, { step: stepOf(part) + by }]));
      document.updateParts(changes);
    },
    moveToStep: (ids, to) => document.updateParts(new Map(ids.map((id) => [id, { step: to }]))),
    undo: () => void document.undo(),
    redo: () => void document.redo(),
    cancel: () => {
      if (now.picked) {
        now.picked = null;
        now.heldAt = null;
        now.landing = null;
        now.takes++;
        setPickedPart(null);
      } else if (now.turning) {
        // One step back at a time: out of turning first, and the selection stays.
        setTurning(false);
      } else {
        document.clearSelection();
      }
    },
  };
}

/** Whether the group `id` is `wanted` or sits somewhere inside it. */
function isInside(groups: readonly PartGroup[], id: string | undefined, wanted: string): boolean {
  const byId = new Map(groups.map((group) => [group.id, group]));
  for (let hops = 0; id !== undefined && hops < 64; hops++) {
    if (id === wanted) return true;
    id = byId.get(id)?.parent;
  }
  return false;
}

/** Provided once by the app shell; every panel reads the editor from here. */
export const EditorContext = createContext<Editor>();
