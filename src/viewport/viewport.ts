import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { LineSegments2 } from "three/addons/lines/webgpu/LineSegments2.js";
import {
  Box3,
  Color,
  DirectionalLight,
  GridHelper,
  Group,
  HemisphereLight,
  Mesh,
  MOUSE,
  PerspectiveCamera,
  Plane,
  Raycaster,
  Scene,
  Sphere,
  Vector2,
  Vector3,
  WebGPURenderer,
  type Object3D,
} from "three/webgpu";

import {
  axisRotation,
  ORIGIN,
  parseStuds,
  pivotOf,
  placedBox,
  placeStuds,
  relativeBox,
  spinChanges,
  StudField,
  studMates,
  studOnFace,
  studsFrom,
  unionBoxes,
  type Axis,
  type Box,
  type EditorDocument,
  type Library,
  type Matrix3,
  type PartInstance,
  type PointXZ,
  type StudPoint,
  type Vec3,
} from "../core";
import { buildPart } from "./build";
import type { CameraPose } from "./export-view";
import { fromScenePosition, LDU, STUD, toSceneMatrix, toScenePosition } from "./ldraw-space";
import { MaterialLibrary, type Look } from "./materials";
import { PartCache, type PartPrimitive, type PartTemplate } from "./part-cache";
import { besideFace, floorUnder, freeOrigin, restingY, snapToGrid, standingY, supportPoints } from "./placement";
import { RotationRings, type RingGrab } from "./rotation-rings";
import { inSteps, TURN_STEP, turnOfDrag } from "./turning";

/** A part the user is about to place: it follows the cursor until dropped. */
export interface PlacementRequest {
  readonly part: string;
  readonly color: number;
  readonly rotation: Matrix3;
}

/**
 * What a click or a dragged rectangle means for the selection:
 * make it exactly these parts, add them, or flip each one.
 */
export type SelectMode = "replace" | "add" | "toggle";

/** How the floor grid is drawn. It is there to be looked at; where parts land is not its doing. */
export interface GridLook {
  readonly visible: boolean;
  /** From one edge to the other, in LDU. */
  readonly size: number;
  /** From one line to the next, in LDU. */
  readonly spacing: number;
  /** A CSS colour, or null for the colours of the page's stylesheet. */
  readonly color: string | null;
}

export interface ViewportOptions {
  readonly canvas: HTMLCanvasElement;
  readonly document: EditorDocument;
  readonly library: Library;
  /** Told about problems worth showing the user, such as a part that failed to load. */
  readonly onError?: (message: string) => void;
  /** Draw with WebGL 2 even where WebGPU is available. */
  readonly forceWebGL?: boolean;

  // The viewport reports what the user did; it never changes the document itself.

  /** Parts were clicked or enclosed in a dragged rectangle. Empty for a click on nothing. */
  readonly onSelect?: (ids: readonly string[], mode: SelectMode) => void;
  /**
   * The user clicked, on a part or on nothing (null), without dragging. When
   * this is given it is told of clicks instead of `onSelect`, which is then
   * told of dragged rectangles only.
   */
  readonly onClick?: (partId: string | null, mode: SelectMode) => void;
  /** The user dragged the selected parts by this much (LDU). */
  readonly onMove?: (delta: Vec3) => void;
  /** The user turned the selected parts by a ring: so many degrees about an axis of the model. */
  readonly onRotate?: (axis: Axis, degrees: number) => void;
  /** A ring is being dragged, and the parts are shown turned this far; nothing has been changed yet. */
  readonly onTurning?: (axis: Axis, degrees: number) => void;
  /** The user clicked the right button without dragging: asking for a menu. */
  readonly onMenu?: (request: MenuRequest) => void;
}

/** Where a menu was asked for. */
export interface MenuRequest {
  /** The part under the cursor, if there was one. */
  readonly partId: string | null;
  /** The cursor, in the window's coordinates. */
  readonly x: number;
  readonly y: number;
}

/** A place on the screen, as a pointer event has it: pixels from the corner of the window. */
export interface ScreenPlace {
  readonly clientX: number;
  readonly clientY: number;
}

/** Which graphics API ended up drawing the scene. */
export type Backend = "WebGPU" | "WebGL 2";

/** A part of the document as it exists in the scene. */
interface Placed {
  instance: PartInstance;
  selected: boolean;
  readonly group: Group;
}

/** The part following the cursor. */
interface Placement {
  readonly request: PlacementRequest;
  readonly ghost: Group;
  /** The box around the part as it will be placed; known once its file has loaded. */
  box: Box | null;
  /** Its studs and stud holes, turned the way it will be placed; none until they are known. */
  studs: readonly StudPoint[];
  /** Where a click would drop the part; null while the cursor is off the model. */
  position: Vec3 | null;
}

/** What the left button is in the middle of doing. */
type Gesture =
  | {
      /** Pressed, not yet moved far enough to be a drag. */
      readonly kind: "press";
      readonly x: number;
      readonly y: number;
      /** What was under the cursor. */
      readonly partId: string | null;
      /** Where on that part, in LDU. */
      readonly point: Vec3 | null;
    }
  | {
      /** Dragging a rectangle over empty space. */
      readonly kind: "marquee";
      readonly x: number;
      readonly y: number;
      readonly box: HTMLDivElement;
    }
  | {
      /** Dragging the selected parts. */
      readonly kind: "move";
      readonly ids: ReadonlySet<string>;
      /** The part the user took hold of, and where it started. */
      readonly start: Vec3;
      /** The box around everything being dragged, relative to `start`. */
      readonly box: Box;
      /** The point of that box under the cursor, relative to `start`. */
      readonly grab: PointXZ;
      /** Everything a dragged part can land on: all surfaces but its own. */
      readonly surfaces: Mesh[];
      /** The studs and stud holes of everything being dragged, relative to `start`. */
      readonly studs: readonly StudPoint[];
      delta: Vec3;
    }
  | {
      /** A ring was taken hold of: the selection turns about its axis. */
      readonly kind: "rotate";
      readonly x: number;
      readonly y: number;
      readonly grab: RingGrab;
      /** The parts that turn, as they were when the ring was taken, and the point they turn about (LDU). */
      readonly parts: readonly PartInstance[];
      readonly pivot: Vec3;
      degrees: number;
    };

/**
 * How far across the floor parts can be put down, in LDU: 64 studs, which is
 * also the grid as the app starts with it. A larger grid makes the room to
 * build larger with it; a smaller one, or none, leaves this much.
 */
const BUILD_AREA = 64 * 20;
/**
 * A part is pulled onto studs no further than this from where it is held,
 * along X and along Z (LDU): half the way from one stud to the next, so
 * that over a studded surface there is always one within reach.
 */
const STUD_REACH = 10;
/**
 * A stud, for telling its side from the side of a part (LDU): how far its
 * surface is from its middle, how high it stands, and how much is allowed
 * for a point that was found by a ray and is not exactly on it.
 */
const STUD_SIZE = { radius: 6.5, height: 4, slack: 0.5 };
/** How far the lines of a grid in a colour of the user's are taken towards the background. */
const GRID_FADE = 0.4;
/** Where the camera sits relative to what it looks at: in front, to the right, above. */
const VIEW_DIRECTION = new Vector3(0.62, 0.55, 1).normalize();
/** A press and release closer together than this, in pixels, is a click, not a drag. */
const CLICK_SLOP = 5;
/** How far one step of `slide` takes the floor, as a share of the height of what is in view. */
const SLIDE_STEP = 1 / 16;
const DOWN = new Vector3(0, -1, 0);

function round(value: number): number {
  return Math.round(value * 1000) / 1000 + 0;
}

/** A part's box in LDraw terms: LDU, with -Y up, so the top is `min[1]`. */
function boxOf(template: PartTemplate): Box {
  const { min, max } = template.bounds;
  return {
    min: [round(min.x / LDU), round(-max.y / LDU), round(-max.z / LDU)],
    max: [round(max.x / LDU), round(-min.y / LDU), round(-min.z / LDU)],
  };
}

/**
 * The 3D view of the model. Owns the canvas: its size, when it is redrawn and
 * everything drawn in it. It follows the document and reports what the user
 * does in it; it never changes the document itself.
 *
 * The mouse works as in other brick editors: the left button selects and
 * drags parts, the right button turns the camera, the middle button (or
 * Shift with the right) slides it, and the wheel zooms. Alt with the left
 * button also turns the camera, for trackpads.
 *
 * The scene is redrawn only when something changed (the model, the camera,
 * the size, something being dragged), not on every frame.
 */
export class Viewport {
  /** Sets up the renderer, which has to wait for the graphics device. */
  static async create(options: ViewportOptions): Promise<Viewport> {
    // Without WebGPU the renderer falls back to WebGL 2 by itself.
    const renderer = new WebGPURenderer({
      canvas: options.canvas,
      antialias: true,
      forceWebGL: options.forceWebGL ?? false,
    });
    await renderer.init();
    return new Viewport(options, renderer);
  }

  readonly backend: Backend;

  readonly #canvas: HTMLCanvasElement;
  readonly #document: EditorDocument;
  readonly #onError: (message: string) => void;
  readonly #onSelect: (ids: readonly string[], mode: SelectMode) => void;
  readonly #onClick: (partId: string | null, mode: SelectMode) => void;
  readonly #onMove: (delta: Vec3) => void;
  readonly #onRotate: (axis: Axis, degrees: number) => void;
  readonly #onTurning: (axis: Axis, degrees: number) => void;
  readonly #onMenu: (request: MenuRequest) => void;
  /** Where the right button went down; it asks for a menu only if it comes up in the same place. */
  #rightPress: { readonly x: number; readonly y: number } | null = null;
  readonly #renderer: WebGPURenderer;
  readonly #scene = new Scene();
  readonly #camera = new PerspectiveCamera(35, 1, 0.001, 10);
  readonly #controls: OrbitControls;
  readonly #materials: MaterialLibrary;
  readonly #parts: PartCache;
  readonly #placed = new Map<string, Placed>();
  /** The box around each kind of part seen so far, by part id. */
  readonly #boxes = new Map<string, Box>();
  readonly #raycaster = new Raycaster();
  readonly #resizeObserver: ResizeObserver;
  readonly #colorScheme = window.matchMedia("(prefers-color-scheme: dark)");
  readonly #unsubscribe: () => void;

  /** Everything that can be seen: the model and the floor grid. */
  readonly #extent = new Sphere();

  #grid: GridHelper | undefined;
  #gridLook: GridLook = { visible: true, size: BUILD_AREA, spacing: 20, color: null };
  /**
   * How high the floor is, in LDU above the model's zero level. Zero, or
   * lower for a model that reaches below zero; set when a model is loaded.
   */
  #floor = 0;
  #frame = 0;
  #loading = 0;
  /** Set when a whole model arrives at once and should be brought into view. */
  #frameWhenLoaded: boolean;
  /** Which model the scene is showing; see `EditorDocument.generation`. */
  #generation: number;
  #disposed = false;

  #placement: Placement | null = null;
  /** Settles when the shape of the part being placed has arrived, or has failed to. */
  #placementReady: Promise<void> = Promise.resolve();
  /**
   * Whether the selection is for turning and not for moving: it has the
   * rings, and dragging a part does nothing. It is one or the other.
   */
  #turning = false;
  /** The rings the selection is turned by; shown while it is for turning and nothing is being placed. */
  readonly #rings = new RotationRings();
  #snapStep = 20;
  #studSnap = true;
  readonly #fetchConnectors: (id: string) => Promise<unknown>;
  /** The studs and stud holes of each kind of part whose list has arrived, relative to the part. */
  readonly #studs = new Map<string, readonly StudPoint[]>();
  /** The kinds of part whose list has been asked for. */
  readonly #studsAsked = new Set<string>();
  /** The studs of the whole model, where they are now; made again when the model changes. */
  #studField: StudField | null = null;
  /** The surfaces a click can land on; rebuilt when the model changes. */
  #pickables: Mesh[] | null = null;
  #gesture: Gesture | null = null;
  /** Where the part being placed was last held, to show it there again when it changes or its file arrives. */
  #lastPointer: ScreenPlace | null = null;

  private constructor(options: ViewportOptions, renderer: WebGPURenderer) {
    this.#canvas = options.canvas;
    this.#document = options.document;
    this.#onError = options.onError ?? (() => {});
    this.#onSelect = options.onSelect ?? (() => {});
    const onSelect = this.#onSelect;
    this.#onClick = options.onClick ?? ((partId, mode) => onSelect(partId ? [partId] : [], mode));
    this.#onMove = options.onMove ?? (() => {});
    this.#onRotate = options.onRotate ?? (() => {});
    this.#onTurning = options.onTurning ?? (() => {});
    this.#onMenu = options.onMenu ?? (() => {});
    this.#renderer = renderer;
    this.backend = "isWebGPUBackend" in renderer.backend ? "WebGPU" : "WebGL 2";
    this.#materials = new MaterialLibrary(options.library.colors);
    this.#parts = new PartCache(options.library.fetchPart);
    this.#fetchConnectors = options.library.fetchConnectors;

    this.#scene.add(new HemisphereLight(0xffffff, 0x9a9a9a, 1.9));
    const key = new DirectionalLight(0xffffff, 2.2);
    key.position.set(-0.6, 1, 0.8);
    const fill = new DirectionalLight(0xffffff, 0.7);
    fill.position.set(0.8, 0.3, -0.5);
    this.#scene.add(key, fill);
    this.#scene.add(this.#rings.group);

    // Decides, before the camera controls see the press, whether this one is theirs.
    this.#canvas.addEventListener("pointerdown", this.#routePress, { capture: true });
    this.#controls = new OrbitControls(this.#camera, this.#canvas);
    this.#controls.zoomToCursor = true;
    this.#controls.mouseButtons = { LEFT: null, MIDDLE: MOUSE.PAN, RIGHT: MOUSE.ROTATE };
    this.#controls.addEventListener("change", this.#requestRender);

    this.#canvas.addEventListener("pointerdown", this.#onPointerDown);
    this.#canvas.addEventListener("pointermove", this.#onPointerMove);
    this.#canvas.addEventListener("pointerup", this.#onPointerUp);
    this.#canvas.addEventListener("pointercancel", this.#cancelGesture);
    window.addEventListener("keydown", this.#onKeyDown);

    this.#applyTheme();
    this.#colorScheme.addEventListener("change", this.#applyTheme);

    this.#resizeObserver = new ResizeObserver(this.#resize);
    this.#resizeObserver.observe(this.#canvas);
    this.#resize();

    this.#frameWhenLoaded = this.#document.parts.length > 0;
    this.#generation = this.#document.generation;
    this.frameAll();
    this.#unsubscribe = this.#document.subscribe(this.#sync);
    this.#sync();
  }

  /** Moves the camera so that the whole model is in view. */
  frameAll(): void {
    const bounds = this.#modelBounds();
    const centre = new Vector3();
    // With nothing to look at yet, show a generous patch of the floor.
    let radius = 10 * STUD;
    if (!bounds.isEmpty()) {
      bounds.getCenter(centre);
      radius = Math.max(bounds.getSize(new Vector3()).length() / 2, 2 * STUD);
    }
    const halfAngle = (Math.min(this.#camera.fov, this.#camera.fov * this.#camera.aspect) * Math.PI) / 360;
    // Leave room around the model: it is something to build on, not a portrait.
    const distance = (radius / Math.sin(halfAngle)) * 1.6;

    this.#controls.target.copy(centre);
    this.#camera.position.copy(centre).addScaledVector(VIEW_DIRECTION, distance);
    this.#controls.update();
    this.#requestRender();
  }

  /**
   * Starts placing a part: a see-through copy of it is shown wherever
   * `aimPlacement` says it is being held, which is also where it would land.
   * `null` stops placing. The part is held somewhere else than here: it is
   * dragged out of the catalog, and the catalog says where the cursor is.
   */
  setPlacement(request: PlacementRequest | null): void {
    if (this.#placement) this.#scene.remove(this.#placement.ghost);
    this.#placement = null;
    this.#requestRender();
    if (!request) {
      this.#lastPointer = null;
      this.#placementReady = Promise.resolve();
      return this.#placeRings();
    }

    const ghost = new Group();
    ghost.matrixAutoUpdate = false;
    ghost.visible = false;
    this.#scene.add(ghost);
    const placement: Placement = { request, ghost, box: null, studs: this.#studsOf(request), position: null };
    this.#placement = placement;
    this.#placeRings();
    this.#wantStuds(request.part);

    this.#parts.get(request.part).then(
      (template) => {
        if (this.#disposed || this.#placement !== placement) return;
        ghost.add(this.#build(template, request.color, "ghost"));
        const box = boxOf(template);
        this.#boxes.set(request.part, box);
        placement.box = placedBox(box, ORIGIN, request.rotation);
        // Show it where the cursor already is, without waiting for it to move.
        if (this.#lastPointer) this.#showPlacement(this.#lastPointer);
      },
      (error: unknown) => {
        console.error(error);
        this.#onError(`Could not load part ${request.part}`);
      },
    );
    // Asked for after the above, so that it settles after the above has run.
    this.#placementReady = this.#parts.get(request.part).then(
      () => {},
      () => {},
    );
  }

  /**
   * Settles once the part being placed can be shown and put down: when its
   * shape has arrived. Until then `aimPlacement` has nowhere to put it. A
   * part dragged quickly is let go before that.
   */
  placementReady(): Promise<void> {
    return this.#placementReady;
  }

  /**
   * Holds the part being placed at a place on the screen, or nowhere
   * (`null`): its see-through copy is shown where it would land. Returns
   * that place in the model (LDU), or null if the part would not land: the
   * cursor is off the 3D view, or off the floor, or nothing is being placed.
   */
  aimPlacement(place: ScreenPlace | null): Vec3 | null {
    const bounds = this.#canvas.getBoundingClientRect();
    const over =
      place !== null &&
      place.clientX >= bounds.left &&
      place.clientX <= bounds.right &&
      place.clientY >= bounds.top &&
      place.clientY <= bounds.bottom;
    this.#lastPointer = over ? place : null;
    const placement = this.#placement;
    if (!placement) return null;
    if (this.#lastPointer) this.#showPlacement(this.#lastPointer);
    else {
      placement.position = null;
      placement.ghost.visible = false;
      this.#requestRender();
    }
    return placement.position;
  }

  /** The horizontal distance, in LDU, that parts snap to. */
  setSnapStep(step: number): void {
    this.#snapStep = step;
  }

  /**
   * Whether the selection is for turning (it has the rings, and is not
   * dragged about) or for moving (it is dragged, and has no rings).
   */
  setTurning(on: boolean): void {
    if (on === this.#turning) return;
    this.#turning = on;
    this.#cancelGesture();
    this.#placeRings();
  }

  /**
   * Whether a part held over the studs of another is pulled onto them. Where
   * no studs meet, and when this is off, parts go by the snap step.
   */
  setStudSnap(on: boolean): void {
    this.#studSnap = on;
  }

  /** The studs of a part about to be placed, turned the way it will be; none if its list is not here. */
  #studsOf(request: PlacementRequest): StudPoint[] {
    return placeStuds(this.#studs.get(request.part) ?? [], ORIGIN, request.rotation);
  }

  /**
   * Asks for the list of a kind of part's connectors, once. Until it comes,
   * and if it never does, the part joins nothing and goes by the grid: the
   * library may be older than the part, or have nothing to say of it.
   */
  #wantStuds(part: string): void {
    if (this.#studsAsked.has(part)) return;
    this.#studsAsked.add(part);
    this.#fetchConnectors(part).then(
      (file) => {
        if (this.#disposed) return;
        this.#studs.set(part, parseStuds(file));
        this.#studField = null;
        const placement = this.#placement;
        if (placement?.request.part === part) {
          placement.studs = this.#studsOf(placement.request);
          if (this.#lastPointer) this.#showPlacement(this.#lastPointer);
        }
      },
      () => {},
    );
  }

  /** The studs and stud holes of every part of the model that can be seen, where they are now. */
  #field(): StudField {
    if (!this.#studField) {
      const field = new StudField();
      for (const placed of this.#placed.values()) {
        const studs = this.#studs.get(placed.instance.part);
        // A hidden part cannot be built on.
        if (!studs?.length || !placed.group.visible) continue;
        field.add(placed.instance.id, placeStuds(studs, placed.instance.position, placed.instance.rotation));
      }
      this.#studField = field;
    }
    return this.#studField;
  }

  /**
   * The box around a kind of part, relative to its origin (LDU), or null if
   * that part's file has not been loaded.
   */
  boxOf(part: string): Box | null {
    return this.#boxes.get(part) ?? null;
  }

  /** Where the camera is and what it looks at: for another view of the model to start from the same side. */
  cameraPose(): CameraPose {
    return {
      position: this.#camera.position.toArray(),
      target: this.#controls.target.toArray(),
      fov: this.#camera.fov,
    };
  }

  /** The direction the camera looks in, on the ground plane (LDraw X and Z). */
  viewDirection(): PointXZ {
    const direction = this.#camera.getWorldDirection(new Vector3());
    return { x: direction.x, z: -direction.z };
  }

  /**
   * Slides the floor, and the model with it, one step in a direction of the
   * model's own (LDraw's axes; only where it points matters, not its
   * length). It is the camera that moves, the opposite way. A step is a
   * fixed share of what is in view, so it looks the same at any zoom.
   */
  slide(direction: Vec3): void {
    const along = new Vector3(...toScenePosition(direction));
    if (along.lengthSq() === 0) return;
    const distance = this.#camera.position.distanceTo(this.#controls.target);
    const step = 2 * distance * Math.tan((this.#camera.fov * Math.PI) / 360) * SLIDE_STEP;
    const shift = along.normalize().multiplyScalar(-step);
    this.#camera.position.add(shift);
    this.#controls.target.add(shift);
    this.#controls.update();
    this.#requestRender();
  }

  /** The three.js objects, for poking at from the browser console while developing. */
  get debug(): { scene: Scene; camera: PerspectiveCamera; renderer: WebGPURenderer; render: () => void } {
    return { scene: this.#scene, camera: this.#camera, renderer: this.#renderer, render: this.#requestRender };
  }

  dispose(): void {
    this.#cancelGesture();
    this.#disposed = true;
    cancelAnimationFrame(this.#frame);
    this.#unsubscribe();
    this.#resizeObserver.disconnect();
    this.#colorScheme.removeEventListener("change", this.#applyTheme);
    this.#canvas.removeEventListener("pointerdown", this.#routePress, { capture: true });
    this.#canvas.removeEventListener("pointerdown", this.#onPointerDown);
    this.#canvas.removeEventListener("pointermove", this.#onPointerMove);
    this.#canvas.removeEventListener("pointerup", this.#onPointerUp);
    this.#canvas.removeEventListener("pointercancel", this.#cancelGesture);
    window.removeEventListener("keydown", this.#onKeyDown);
    this.#canvas.style.cursor = "";
    this.#controls.dispose();
    this.#rings.dispose();
    this.#grid?.dispose();
    this.#parts.dispose();
    this.#materials.dispose();
    this.#renderer.dispose();
  }

  // ---- Following the document ---------------------------------------------

  /** Brings the scene in line with the document. */
  readonly #sync = (): void => {
    // Whatever changed, the studs may no longer be where they were.
    this.#studField = null;
    if (this.#document.generation !== this.#generation) {
      // A different model: whatever was being dragged is gone, and the camera
      // should find the new one once its parts have loaded.
      this.#generation = this.#document.generation;
      this.#cancelGesture();
      this.#frameWhenLoaded = this.#document.parts.length > 0;
      if (!this.#frameWhenLoaded) {
        queueMicrotask(() => {
          this.#layFloor();
          this.frameAll();
        });
      }
    }
    const current = new Set<string>();
    for (const instance of this.#document.parts) {
      current.add(instance.id);
      const placed = this.#placed.get(instance.id);
      if (!placed) {
        this.#add(instance);
      } else if (placed.instance !== instance) {
        this.#update(placed, instance);
      }
    }
    for (const [id, placed] of this.#placed) {
      if (!current.has(id)) {
        this.#scene.remove(placed.group);
        this.#placed.delete(id);
        this.#pickables = null;
      }
    }
    for (const placed of this.#placed.values()) {
      const selected = this.#document.selection.has(placed.instance.id);
      if (placed.selected !== selected) {
        placed.selected = selected;
        this.#restyle(placed);
      }
      const visible = !this.#document.hidden.has(placed.instance.id);
      if (placed.group.visible !== visible) {
        placed.group.visible = visible;
        // A hidden part cannot be clicked, landed on or dragged a rectangle over.
        this.#pickables = null;
      }
    }
    this.#placeRings();
    this.#updateExtent();
    this.#requestRender();
  };

  /**
   * Puts the rings around the point the selection turns about, or takes them
   * away: they are there only while the selection is for turning, there is
   * nothing to turn without a selection, and while a part is being placed a
   * press is for placing it.
   */
  #placeRings(): void {
    const selected = this.#selected();
    // Rings around nothing that can be seen would be handles on thin air.
    const shown =
      this.#turning && !this.#placement && selected.some((part) => !this.#document.hidden.has(part.id));
    this.#rings.setPivot(shown ? pivotOf(selected, (part) => this.#boxes.get(part) ?? null) : null);
    // The cursor may have been over a ring that is no longer there to take.
    if (!shown && !this.#placement) this.#canvas.style.cursor = "";
    this.#requestRender();
  }

  /**
   * The selected parts, in the order the model has them: the same parts, in
   * the same order, that the editor turns, so that the point they turn about
   * is the same here as there.
   */
  #selected(): PartInstance[] {
    const selection = this.#document.selection;
    return this.#document.parts.filter((part) => selection.has(part.id));
  }

  #add(instance: PartInstance): void {
    const group = new Group();
    group.matrixAutoUpdate = false;
    const placed: Placed = { instance, group, selected: this.#document.selection.has(instance.id) };
    this.#place(placed);
    this.#scene.add(group);
    this.#placed.set(instance.id, placed);
    this.#fill(placed);
  }

  #update(placed: Placed, instance: PartInstance): void {
    const looksDifferent =
      placed.instance.part !== instance.part || placed.instance.color !== instance.color;
    placed.instance = instance;
    this.#place(placed);
    if (looksDifferent) this.#fill(placed);
  }

  /** Puts a placed part where its instance says, or `offset` away from there. */
  #place(placed: Placed, offset: Vec3 = ORIGIN): void {
    const [x, y, z] = placed.instance.position;
    placed.group.matrix.fromArray(
      toSceneMatrix([x + offset[0], y + offset[1], z + offset[2]], placed.instance.rotation),
    );
    placed.group.matrixWorldNeedsUpdate = true;
  }

  /** Loads the part's geometry, if needed, and puts it in the placed group. */
  #fill(placed: Placed): void {
    const instance = placed.instance;
    this.#wantStuds(instance.part);
    this.#loading++;
    this.#parts
      .get(instance.part)
      .then((template) => {
        this.#boxes.set(instance.part, boxOf(template));
        // The point a selection turns about is a point of its first part's box.
        if (placed.selected) this.#placeRings();
        // The part may have been removed or changed while its file was loading.
        if (this.#disposed || this.#placed.get(instance.id) !== placed || placed.instance !== instance) {
          return;
        }
        const body = this.#build(template, instance.color, placed.selected ? "selected" : "normal");
        for (const child of body.children) child.userData.partId = instance.id;
        placed.group.clear();
        placed.group.add(body);
        this.#pickables = null;
      })
      .catch((error: unknown) => {
        console.error(error);
        this.#onError(`Could not load part ${instance.part}`);
      })
      .finally(() => {
        this.#loading--;
        if (this.#disposed) return;
        if (this.#loading === 0 && this.#frameWhenLoaded) {
          // A whole model has arrived: put the floor under it and look at it.
          this.#frameWhenLoaded = false;
          this.#layFloor();
          this.frameAll();
        }
        this.#updateExtent();
        this.#requestRender();
      });
  }

  /** The drawable objects of one part, in one colour and look. */
  #build(template: PartTemplate, color: number, look: Look): Group {
    return buildPart(template, this.#materials, color, look);
  }

  /** Swaps a placed part's materials to match whether it is selected. */
  #restyle(placed: Placed): void {
    const look: Look = placed.selected ? "selected" : "normal";
    const color = placed.instance.color;
    placed.group.traverse((object) => {
      const primitive = object.userData.primitive as PartPrimitive | undefined;
      if (!primitive) return;
      if (primitive.kind === "edges") {
        (object as LineSegments2).material = this.#materials.edge(primitive.slot, color, look);
      } else {
        (object as Mesh).material = this.#materials.surface(primitive.slot, color, look);
      }
    });
  }

  /** The box around every part of the model; empty when there are none. */
  #modelBounds(): Box3 {
    const bounds = new Box3();
    for (const placed of this.#placed.values()) bounds.expandByObject(placed.group);
    return bounds;
  }

  /** Recomputes what the camera's depth range has to cover. */
  #updateExtent(): void {
    const half = this.#reach() * LDU;
    const y = this.#floor * LDU;
    const bounds = this.#modelBounds();
    bounds.expandByPoint(new Vector3(-half, y, -half)).expandByPoint(new Vector3(half, y, half));
    bounds.getBoundingSphere(this.#extent);
  }

  /**
   * Puts the floor under the model as it is now. Done when a model is
   * loaded, not while it is edited: a floor that moved as parts were dragged
   * would be no floor at all.
   */
  #layFloor(): void {
    const bounds = this.#modelBounds();
    this.#floor = bounds.isEmpty() ? 0 : floorUnder(bounds.min.y / LDU);
    if (this.#grid) this.#grid.position.y = this.#floor * LDU;
    this.#updateExtent();
    this.#requestRender();
  }

  // ---- What the user does with the pointer --------------------------------

  /** Alt turns the left button into a camera button, for one press. */
  readonly #routePress = (event: PointerEvent): void => {
    this.#controls.mouseButtons.LEFT = event.altKey ? MOUSE.ROTATE : null;
  };

  readonly #onPointerDown = (event: PointerEvent): void => {
    // The right button turns the camera, which the camera controls see to. Here
    // it is only remembered, to tell a click from a drag when it comes up.
    this.#rightPress = event.button === 2 ? { x: event.clientX, y: event.clientY } : null;
    // A finger drags the camera; only a mouse or a pen selects and drags parts.
    if (event.button !== 0 || event.altKey) return;
    this.#canvas.setPointerCapture(event.pointerId);
    let partId: string | null = null;
    let point: Vec3 | null = null;
    if (!this.#placement && event.pointerType !== "touch") {
      // A ring is in front of whatever it is drawn over.
      const grab = this.#ringAt(event);
      const pivot = grab && pivotOf(this.#selected(), (part) => this.#boxes.get(part) ?? null);
      if (grab && pivot) {
        this.#gesture = {
          kind: "rotate",
          x: event.clientX,
          y: event.clientY,
          grab,
          parts: this.#selected(),
          pivot,
          degrees: 0,
        };
        this.#rings.highlight(grab.axis);
        this.#canvas.style.cursor = "grabbing";
        this.#requestRender();
        return;
      }
      this.#aim(event);
      const hit = this.#raycaster.intersectObjects(this.#surfaces(), false)[0];
      if (hit) {
        partId = hit.object.userData.partId as string;
        point = fromScenePosition(hit.point.x, hit.point.y, hit.point.z);
      }
    }
    this.#gesture = { kind: "press", x: event.clientX, y: event.clientY, partId, point };
  };

  readonly #onPointerMove = (event: PointerEvent): void => {
    const gesture = this.#gesture;
    if (!gesture) {
      // With a button down the user is moving the camera, not aiming a part.
      if (event.buttons === 0) this.#hoverRings(event);
      return;
    }
    if (gesture.kind === "rotate") return this.#dragRotate(gesture, event);
    if (gesture.kind === "press") {
      const moved = Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y);
      if (moved <= CLICK_SLOP || this.#placement || event.pointerType === "touch") return;
      if (gesture.partId && gesture.point) {
        // While the selection is for turning, parts are not dragged about: the press comes to nothing.
        if (this.#turning) this.#gesture = null;
        else this.#beginMove(gesture.partId, gesture.point, event);
      } else this.#beginMarquee(gesture.x, gesture.y);
    }
    if (this.#gesture?.kind === "move") this.#dragMove(this.#gesture, event);
    else if (this.#gesture?.kind === "marquee") this.#dragMarquee(this.#gesture, event);
  };

  readonly #onPointerUp = (event: PointerEvent): void => {
    const rightPress = this.#rightPress;
    this.#rightPress = null;
    if (event.button === 2 && rightPress) return this.#rightClick(rightPress, event);

    const gesture = this.#gesture;
    this.#gesture = null;
    if (event.button !== 0 || !gesture) return;

    if (gesture.kind === "press") {
      this.#onClick(gesture.partId, event.shiftKey ? "toggle" : "replace");
    } else if (gesture.kind === "marquee") {
      const ids = this.#partsInside(gesture.box.getBoundingClientRect());
      gesture.box.remove();
      this.#onSelect(ids, event.shiftKey ? "add" : "replace");
    } else if (gesture.kind === "rotate") {
      // As with a move: the scene goes back to what the document has, and the document is told.
      this.#showTurned(gesture, 0);
      this.#rings.highlight(null);
      this.#canvas.style.cursor = "";
      this.#hoverRings(event);
      if (gesture.degrees !== 0) this.#onRotate(gesture.grab.axis, gesture.degrees);
    } else {
      const moved = gesture.delta.some((value) => value !== 0);
      // The document puts the parts in their new place; until then, and if
      // nothing moved, put the scene back as the document has it.
      for (const id of gesture.ids) {
        const placed = this.#placed.get(id);
        if (placed) this.#place(placed);
      }
      this.#pickables = null;
      if (moved) this.#onMove(gesture.delta);
      this.#requestRender();
    }
  };

  /** The right button came up: if it did not drag the camera, it asks for a menu. */
  #rightClick(press: { readonly x: number; readonly y: number }, event: PointerEvent): void {
    const moved = Math.hypot(event.clientX - press.x, event.clientY - press.y);
    // While a part is being placed there is nothing under the cursor to act on.
    if (moved > CLICK_SLOP || this.#placement || event.pointerType === "touch") return;
    this.#aim(event);
    const hit = this.#raycaster.intersectObjects(this.#surfaces(), false)[0];
    this.#onMenu({
      partId: hit ? (hit.object.userData.partId as string) : null,
      x: event.clientX,
      y: event.clientY,
    });
  }

  /** Escape abandons a drag in progress. */
  readonly #onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === "Escape") this.#cancelGesture();
  };

  /** Drops whatever the left button was doing and undoes its preview. */
  readonly #cancelGesture = (): void => {
    const gesture = this.#gesture;
    this.#gesture = null;
    if (gesture?.kind === "marquee") gesture.box.remove();
    if (gesture?.kind === "rotate") {
      this.#showTurned(gesture, 0);
      this.#rings.highlight(null);
      this.#canvas.style.cursor = "";
    }
    if (gesture?.kind === "move") {
      for (const id of gesture.ids) {
        const placed = this.#placed.get(id);
        if (placed) this.#place(placed);
      }
      this.#requestRender();
    }
  };

  /** The ring under the cursor, if the rings are there and one is within reach. */
  #ringAt(event: PointerEvent): RingGrab | null {
    const rect = this.#canvas.getBoundingClientRect();
    this.#camera.updateMatrixWorld();
    this.#rings.fit(this.#camera, rect.height);
    return this.#rings.pick(this.#camera, rect.width, rect.height, {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    });
  }

  /** Lights up the ring the cursor is over, and shows by the cursor that it can be taken. */
  #hoverRings(event: PointerEvent): void {
    if (this.#placement) return;
    const axis = event.pointerType === "touch" ? null : (this.#ringAt(event)?.axis ?? null);
    if (this.#rings.highlight(axis)) {
      this.#canvas.style.cursor = axis ? "grab" : "";
      this.#requestRender();
    }
  }

  /**
   * Turns the parts as far as the ring has been dragged. Freely, to the
   * nearest degree; with Shift held, in steps.
   */
  #dragRotate(gesture: Extract<Gesture, { kind: "rotate" }>, event: PointerEvent): void {
    const drag = { x: event.clientX - gesture.x, y: event.clientY - gesture.y };
    const angle = turnOfDrag(drag, gesture.grab.along, gesture.grab.pixelsPerRadian);
    const degrees = inSteps(angle, event.shiftKey ? TURN_STEP : 1);
    if (degrees === gesture.degrees) return;
    gesture.degrees = degrees;
    this.#showTurned(gesture, degrees);
    this.#onTurning(gesture.grab.axis, degrees);
  }

  /** Shows the parts of a turn in progress so many degrees round; at 0, where the document has them. */
  #showTurned(gesture: Extract<Gesture, { kind: "rotate" }>, degrees: number): void {
    const turned = spinChanges(gesture.parts, axisRotation(gesture.grab.axis, degrees), gesture.pivot);
    for (const part of gesture.parts) {
      const placed = this.#placed.get(part.id);
      const change = turned.get(part.id);
      if (!placed) continue;
      if (degrees === 0 || !change?.position || !change.rotation) this.#place(placed);
      else {
        placed.group.matrix.fromArray(toSceneMatrix(change.position, change.rotation));
        placed.group.matrixWorldNeedsUpdate = true;
      }
    }
    this.#requestRender();
  }

  /** Starts dragging the part under the cursor, along with the rest of the selection. */
  #beginMove(partId: string, point: Vec3, event: PointerEvent): void {
    // Dragging a part that is not selected selects it first, as a click would.
    if (!this.#document.selection.has(partId)) {
      this.#onSelect([partId], event.shiftKey ? "add" : "replace");
    }
    const ids = new Set(this.#document.selection);
    const held = this.#placed.get(partId);
    if (!held || !ids.has(partId)) return;

    const boxes: Box[] = [];
    for (const id of ids) {
      const instance = this.#placed.get(id)?.instance;
      const box = instance && this.#boxes.get(instance.part);
      if (instance && box) boxes.push(placedBox(box, instance.position, instance.rotation));
    }
    const around = unionBoxes(boxes);
    if (!around) return;

    const start = held.instance.position;
    const studs: StudPoint[] = [];
    for (const id of ids) {
      const instance = this.#placed.get(id)?.instance;
      const own = instance && this.#studs.get(instance.part);
      if (instance && own) studs.push(...placeStuds(own, instance.position, instance.rotation));
    }
    this.#gesture = {
      kind: "move",
      ids,
      start,
      box: relativeBox(around, start),
      grab: { x: point[0] - start[0], z: point[2] - start[2] },
      surfaces: this.#surfaces().filter((surface) => !ids.has(surface.userData.partId as string)),
      studs: studsFrom(studs, start),
      delta: ORIGIN,
    };
  }

  /** Previews the dragged parts where they would land. */
  #dragMove(gesture: Extract<Gesture, { kind: "move" }>, event: PointerEvent): void {
    const target = this.#dropPosition(event, gesture.box, gesture.surfaces, gesture.studs, gesture.grab, gesture.ids);
    if (!target) return;
    gesture.delta = [
      round(target[0] - gesture.start[0]),
      round(target[1] - gesture.start[1]),
      round(target[2] - gesture.start[2]),
    ];
    for (const id of gesture.ids) {
      const placed = this.#placed.get(id);
      if (placed) this.#place(placed, gesture.delta);
    }
    this.#requestRender();
  }

  #beginMarquee(x: number, y: number): void {
    const box = document.createElement("div");
    box.className = "viewport-marquee";
    (this.#canvas.parentElement ?? document.body).append(box);
    this.#gesture = { kind: "marquee", x, y, box };
  }

  #dragMarquee(gesture: Extract<Gesture, { kind: "marquee" }>, event: PointerEvent): void {
    // The rectangle is positioned inside the canvas's parent, which it is clipped to.
    const frame = (gesture.box.parentElement ?? this.#canvas).getBoundingClientRect();
    const left = Math.max(frame.left, Math.min(gesture.x, event.clientX));
    const top = Math.max(frame.top, Math.min(gesture.y, event.clientY));
    const right = Math.min(frame.right, Math.max(gesture.x, event.clientX));
    const bottom = Math.min(frame.bottom, Math.max(gesture.y, event.clientY));
    Object.assign(gesture.box.style, {
      left: `${left - frame.left}px`,
      top: `${top - frame.top}px`,
      width: `${Math.max(0, right - left)}px`,
      height: `${Math.max(0, bottom - top)}px`,
    });
  }

  /** The parts whose outline on screen overlaps a rectangle, given in page coordinates. */
  #partsInside(area: DOMRect): string[] {
    const canvas = this.#canvas.getBoundingClientRect();
    this.#scene.updateMatrixWorld();
    this.#camera.updateMatrixWorld();
    const ids: string[] = [];
    const corner = new Vector3();
    for (const placed of this.#placed.values()) {
      if (!placed.group.visible) continue;
      const bounds = new Box3().expandByObject(placed.group);
      if (bounds.isEmpty()) continue;
      let left = Infinity;
      let top = Infinity;
      let right = -Infinity;
      let bottom = -Infinity;
      for (let i = 0; i < 8; i++) {
        corner
          .set(i & 1 ? bounds.max.x : bounds.min.x, i & 2 ? bounds.max.y : bounds.min.y, i & 4 ? bounds.max.z : bounds.min.z)
          .project(this.#camera);
        const x = canvas.left + ((corner.x + 1) / 2) * canvas.width;
        const y = canvas.top + ((1 - corner.y) / 2) * canvas.height;
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
      if (left <= area.right && right >= area.left && top <= area.bottom && bottom >= area.top) {
        ids.push(placed.instance.id);
      }
    }
    return ids;
  }

  /** Points the raycaster along the line of sight through the cursor. */
  #aim(event: ScreenPlace): void {
    const bounds = this.#canvas.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
    const y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
    this.#scene.updateMatrixWorld();
    this.#camera.updateMatrixWorld();
    this.#raycaster.setFromCamera(new Vector2(x, y), this.#camera);
  }

  /** Every surface of every placed part. Edge lines are not clickable. */
  #surfaces(): Mesh[] {
    if (!this.#pickables) {
      const surfaces: Mesh[] = [];
      for (const placed of this.#placed.values()) {
        if (!placed.group.visible) continue;
        placed.group.traverse((object: Object3D) => {
          const primitive = object.userData.primitive as PartPrimitive | undefined;
          if (primitive?.kind === "surface") surfaces.push(object as Mesh);
        });
      }
      this.#pickables = surfaces;
    }
    return this.#pickables;
  }

  /** Shows the part being placed where it would land if let go at a place on the screen. */
  #showPlacement(event: ScreenPlace): void {
    const placement = this.#placement;
    if (!placement?.box) return;
    placement.position = this.#dropPosition(event, placement.box, this.#surfaces(), placement.studs);
    placement.ghost.visible = placement.position !== null;
    if (placement.position) {
      placement.ghost.matrix.fromArray(toSceneMatrix(placement.position, placement.request.rotation));
      placement.ghost.matrixWorldNeedsUpdate = true;
    }
    this.#requestRender();
  }

  /**
   * Where a box lands if dropped at the cursor. If studs of its own
   * (`studs`, relative to its origin) meet free studs on the face of the
   * model under the cursor, it goes where they meet: the studs are trusted,
   * whatever the box around the part would rest on, so that a part which
   * reaches below its own stud holes goes onto studs like any other.
   * Otherwise it lands on the grid, on top of whatever of `surfaces` is
   * under its box. `grab` is the point of the box to keep under the cursor (its
   * middle if not given), `moving` the parts that are going with it. Null
   * when the cursor is not over the floor or the model.
   */
  #dropPosition(
    event: ScreenPlace,
    box: Box,
    surfaces: Mesh[],
    studs: readonly StudPoint[],
    grab?: PointXZ,
    moving?: ReadonlySet<string>,
  ): Vec3 | null {
    this.#aim(event);
    let cursor: PointXZ | null = null;
    /** The point of the model under the cursor, if the cursor is over a part. */
    let pointedAt: Vec3 | null = null;

    const hit = this.#raycaster.intersectObjects(surfaces, false)[0];
    if (hit) {
      const [x, y, z] = fromScenePosition(hit.point.x, hit.point.y, hit.point.z);
      pointedAt = [x, y, z];
      const normal = hit.face
        ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld)
        : new Vector3(0, 1, 0);
      if (normal.y > 0.5 || this.#onStud([x, y, z], moving)) {
        // On top of a part. The side of a stud is part of the top it stands on:
        // seen at a slant, studs are most of what the cursor meets there.
        cursor = { x, z };
      } else if (normal.y > -0.5) {
        // On the side of a part: stand next to it. LDraw's Z runs the other way.
        cursor = besideFace({ x, z }, { x: normal.x, z: -normal.z }, box, grab);
      }
    }
    if (!cursor) {
      // The plane y = floor: its normal points up, and its constant is minus its height.
      const floor = new Plane(new Vector3(0, 1, 0), -this.#floor * LDU);
      const onGround = this.#raycaster.ray.intersectPlane(floor, new Vector3());
      if (!onGround) return null;
      const [x, , z] = fromScenePosition(onGround.x, onGround.y, onGround.z);
      cursor = { x, z };
    }
    // Looking towards the horizon, the floor under the cursor can be far away.
    const reach = this.#reach();
    if (Math.abs(cursor.x) > reach || Math.abs(cursor.z) > reach) return null;

    /** The origin height at which the box comes to rest when its origin is over a place. */
    const restingAt = (origin: PointXZ): number => {
      // The highest part under the box, if there is any; otherwise the floor.
      let height: number | null = null;
      for (const point of supportPoints(origin, box)) {
        const here = this.#heightAt(point, surfaces);
        if (here !== null && here > this.#floor) height = Math.max(height ?? here, here);
      }
      return height === null ? standingY(this.#floor, box) : restingY(height, box);
    };

    if (this.#studSnap && studs.length > 0 && pointedAt) {
      // The nearest place where a stud meets a free one on the face being pointed at.
      const free = freeOrigin(cursor, box, grab);
      for (const mate of studMates(studs, this.#field(), free, STUD_REACH, moving)) {
        if (studOnFace(mate.at, pointedAt)) return mate.origin;
      }
    }

    const origin = snapToGrid(cursor, box, this.#snapStep, grab);
    return [origin.x, restingAt(origin), origin.z];
  }

  /** Whether a point on the model is on an upright stud, and not on the body of a part. */
  #onStud(point: Vec3, moving?: ReadonlySet<string>): boolean {
    for (const { owner, point: stud } of this.#field().near({ x: point[0], z: point[2] }, STUD_SIZE.radius)) {
      if (!stud.male || stud.direction[1] > -0.999 || moving?.has(owner)) continue;
      // -Y is up: the stud reaches from its position to its height above it.
      const above = stud.position[1] - point[1];
      if (above > -STUD_SIZE.slack && above < STUD_SIZE.height + STUD_SIZE.slack) return true;
    }
    return false;
  }

  /**
   * How high `surfaces` reach above a point, in LDU above the model's zero
   * level, or null if there is nothing above that point.
   */
  #heightAt(point: PointXZ, surfaces: Mesh[]): number | null {
    const top = this.#extent.center.y + this.#extent.radius + STUD;
    this.#raycaster.set(new Vector3(point.x * LDU, top, -point.z * LDU), DOWN);
    const hit = this.#raycaster.intersectObjects(surfaces, false)[0];
    return hit ? hit.point.y / LDU : null;
  }

  // ---- Drawing -------------------------------------------------------------

  /** Asks for one redraw on the next frame, however many times it is called. */
  readonly #requestRender = (): void => {
    if (this.#frame !== 0 || this.#disposed) return;
    this.#frame = requestAnimationFrame(() => {
      this.#frame = 0;
      this.#render();
    });
  };

  #render(): void {
    // Fit the depth range to what is actually there. A tight range is what
    // lets edge lines sit exactly on their surfaces without flickering.
    const toTarget = this.#camera.position.distanceTo(this.#controls.target);
    const toCentre = this.#camera.position.distanceTo(this.#extent.center);
    const radius = this.#extent.radius;
    let near = toCentre - radius;
    let far = toCentre + radius;
    // The rings are a fixed size on screen, so their size in the scene goes with
    // the camera. They may reach outside the model, and must not be cut off there.
    const ring = this.#rings.fit(this.#camera, this.#canvas.clientHeight);
    if (ring > 0) {
      const toRings = this.#camera.position.distanceTo(this.#rings.group.position);
      near = Math.min(near, toRings - ring);
      far = Math.max(far, toRings + ring);
    }
    this.#camera.near = Math.max(near, toTarget / 50);
    this.#camera.far = Math.max(far, this.#camera.near * 2);
    this.#camera.updateProjectionMatrix();
    this.#renderer.render(this.#scene, this.#camera);
  }

  /** Keeps the drawing buffer at the canvas's on-screen size. */
  readonly #resize = (): void => {
    const width = Math.max(1, this.#canvas.clientWidth);
    const height = Math.max(1, this.#canvas.clientHeight);
    this.#renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.#renderer.setSize(width, height, false);
    this.#camera.aspect = width / height;
    this.#camera.updateProjectionMatrix();
    this.#requestRender();
  };

  /**
   * Takes the colours from the page again. A change of the system's colour
   * scheme is noticed here; any other change to the page's colours is not,
   * and whoever makes it has to say so.
   */
  refreshTheme(): void {
    this.#applyTheme();
  }

  /**
   * How the floor grid is drawn from now on: whether it is, how far it
   * reaches, how close its lines are, and in what colour.
   */
  setGrid(look: GridLook): void {
    this.#gridLook = look;
    this.#drawGrid();
    // A larger grid is further to see across.
    this.#updateExtent();
    this.#requestRender();
  }

  /** How far from the middle of the floor a part can be put down, in LDU. */
  #reach(): number {
    return Math.max(BUILD_AREA, this.#gridLook.size) / 2;
  }

  /** A colour of the page's stylesheet, as the canvas has it. */
  #themeColor(name: string, fallback: string): string {
    return getComputedStyle(this.#canvas).getPropertyValue(name).trim() || fallback;
  }

  /** Takes the background, grid and highlight colours from the page's stylesheet. */
  readonly #applyTheme = (): void => {
    this.#scene.background = new Color(this.#themeColor("--viewport-bg", "#101216"));
    this.#materials.setHighlight(this.#themeColor("--accent", "#4c8dff"));
    this.#drawGrid();
    this.#requestRender();
  };

  /** Makes the floor grid again, as its settings and the page's colours now have it. */
  #drawGrid(): void {
    if (this.#grid) {
      this.#scene.remove(this.#grid);
      this.#grid.dispose();
      this.#grid = undefined;
    }
    const { visible, size, spacing, color } = this.#gridLook;
    if (!visible) return;

    let strong: Color;
    let faint: Color;
    if (color === null) {
      strong = new Color(this.#themeColor("--viewport-grid-strong", "#4a505c"));
      faint = new Color(this.#themeColor("--viewport-grid", "#2a2e36"));
    } else {
      // One colour was chosen, and the grid needs two. The lines through the middle have it
      // as it is; the others have it part of the way to the background, whichever that is.
      strong = new Color(color);
      faint = strong.clone().lerp(new Color(this.#themeColor("--viewport-bg", "#101216")), GRID_FADE);
    }
    // The lines through the origin are emphasised.
    this.#grid = new GridHelper(size * LDU, Math.round(size / spacing), strong, faint);
    this.#grid.position.y = this.#floor * LDU;
    this.#scene.add(this.#grid);
  }
}
