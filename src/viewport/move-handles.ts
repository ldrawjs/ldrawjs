import {
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
  type PerspectiveCamera,
} from "three/webgpu";

import type { Axis, Vec3 } from "../core";
import { toScenePosition } from "./ldraw-space";
import { distanceToSegment, type ScreenPoint } from "./turning";

/** The length of an arrow on screen, in pixels: the same however near the camera is. */
const ARROW_PIXELS = 64;
/** A press this near an arrow, in pixels, takes hold of it. */
const GRAB_PIXELS = 7;
/** Where along an arrow its shaft starts and its head begins, as shares of its length. */
const SHAFT_FROM = 0.2;
const HEAD_FROM = 0.8;
/** The squares between the arrows: from and to this far along both, as shares of an arrow's length. */
const SQUARE_FROM = 0.26;
const SQUARE_TO = 0.5;

const AXES: readonly Axis[] = ["x", "y", "z"];
/** Red, green and blue for X, Y and Z, as the rings have them. */
const COLORS: Record<Axis, number> = { x: 0xff3352, y: 0x7bc800, z: 0x2890ff };
/** The handle under the cursor, and the one being dragged. */
const HOT_COLOR = 0xfff2a8;

/**
 * The way each arrow points in the scene. Which of the two ways along its
 * axis an arrow points says nothing about which way it moves parts, which
 * is both: they are drawn pointing right, up and towards where the camera
 * starts, where they are seen best.
 */
const ARROW: Record<Axis, Vector3> = { x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0), z: new Vector3(0, 0, 1) };

/** A handle to move the selection by: an arrow along an axis of the model, or the square across one. */
export interface MoveHandle {
  readonly kind: "axis" | "plane";
  /** The axis the arrow lies along, or the one the square is square to. */
  readonly axis: Axis;
}

const sameHandle = (a: MoveHandle | null, b: MoveHandle | null) => a?.kind === b?.kind && a?.axis === b?.axis;

/**
 * Three arrows from the point the selection is moved by, one along each
 * axis of the model, and three squares between them. Dragging an arrow
 * moves the selection along its axis and nowhere else; dragging a square
 * moves it in the plane of the two arrows the square lies between.
 *
 * Like the rings they are drawn over everything, at the same size on screen
 * whatever the zoom, and are found by where they are on the screen.
 */
export class MoveHandles {
  readonly group = new Group();
  readonly #shaft = new CylinderGeometry(0.012, 0.012, HEAD_FROM - SHAFT_FROM, 8);
  readonly #head = new ConeGeometry(0.05, 1 - HEAD_FROM, 12);
  readonly #square = new PlaneGeometry(SQUARE_TO - SQUARE_FROM, SQUARE_TO - SQUARE_FROM);
  readonly #arrows: Record<Axis, MeshBasicMaterial>;
  readonly #squares: Record<Axis, MeshBasicMaterial>;
  #hot: MoveHandle | null = null;

  constructor() {
    // Over everything else, whatever is in front, as the rings are.
    const material = (axis: Axis, opacity: number) =>
      new MeshBasicMaterial({
        color: COLORS[axis],
        depthTest: false,
        depthWrite: false,
        transparent: true,
        opacity,
        side: DoubleSide,
      });
    this.#arrows = { x: material("x", 1), y: material("y", 1), z: material("z", 1) };
    this.#squares = { x: material("x", 0.45), y: material("y", 0.45), z: material("z", 0.45) };

    const up = new Vector3(0, 1, 0);
    for (const axis of AXES) {
      // Cylinders and cones are made standing up, about their middle.
      const turn = new Quaternion().setFromUnitVectors(up, ARROW[axis]);
      const shaft = new Mesh(this.#shaft, this.#arrows[axis]);
      shaft.quaternion.copy(turn);
      shaft.position.copy(ARROW[axis]).multiplyScalar((SHAFT_FROM + HEAD_FROM) / 2);
      const head = new Mesh(this.#head, this.#arrows[axis]);
      head.quaternion.copy(turn);
      head.position.copy(ARROW[axis]).multiplyScalar((HEAD_FROM + 1) / 2);

      // A plane is made facing +Z; the square across an axis faces along it, between the other two arrows.
      const square = new Mesh(this.#square, this.#squares[axis]);
      square.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), ARROW[axis]);
      const middle = (SQUARE_FROM + SQUARE_TO) / 2;
      for (const other of AXES) if (other !== axis) square.position.addScaledVector(ARROW[other], middle);

      for (const mesh of [shaft, head, square]) {
        mesh.renderOrder = 1000;
        this.group.add(mesh);
      }
    }
    this.group.visible = false;
  }

  /** Puts the handles at a point of the model (LDU), or takes them away. */
  setPivot(pivot: Vec3 | null): void {
    this.group.visible = pivot !== null;
    if (pivot) this.group.position.set(...toScenePosition(pivot));
    if (!pivot) this.highlight(null);
  }

  /**
   * Makes the handles the size on screen they should be, for a camera and a
   * canvas so many pixels high. Returns how far they reach in the scene, or
   * 0 while they are not shown.
   */
  fit(camera: PerspectiveCamera, canvasHeight: number): number {
    if (!this.group.visible) return 0;
    const distance = camera.position.distanceTo(this.group.position);
    const visibleHeight = 2 * distance * Math.tan((camera.fov * Math.PI) / 360);
    const length = (ARROW_PIXELS * visibleHeight) / Math.max(1, canvasHeight);
    this.group.scale.setScalar(length);
    this.group.updateMatrixWorld(true);
    return length;
  }

  /** Shows one handle as the one in hand, or none. Returns whether that changed anything. */
  highlight(handle: MoveHandle | null): boolean {
    if (sameHandle(handle, this.#hot)) return false;
    this.#hot = handle;
    for (const axis of AXES) {
      this.#arrows[axis].color.setHex(handle?.kind === "axis" && handle.axis === axis ? HOT_COLOR : COLORS[axis]);
      this.#squares[axis].color.setHex(handle?.kind === "plane" && handle.axis === axis ? HOT_COLOR : COLORS[axis]);
    }
    return true;
  }

  /**
   * The handle at a point of the canvas (pixels from its top left corner),
   * if one is there: an arrow if the point is near one, else a square it is
   * inside.
   */
  pick(camera: PerspectiveCamera, width: number, height: number, point: ScreenPoint): MoveHandle | null {
    if (!this.group.visible) return null;
    const centre = this.group.position;
    const length = this.group.scale.x;
    const onScreen = (place: Vector3) => {
      const projected = place.clone().project(camera);
      return { x: ((projected.x + 1) / 2) * width, y: ((1 - projected.y) / 2) * height, depth: projected.z };
    };
    const along = (axis: Axis, far: number) => centre.clone().addScaledVector(ARROW[axis], far * length);

    let nearest: { axis: Axis; distance: number } | null = null;
    for (const axis of AXES) {
      const from = onScreen(along(axis, SHAFT_FROM));
      const to = onScreen(along(axis, 1));
      if (from.depth >= 1 || to.depth >= 1) continue;
      const distance = distanceToSegment(point, from, to);
      if (distance <= GRAB_PIXELS && (!nearest || distance < nearest.distance)) nearest = { axis, distance };
    }
    if (nearest) return { kind: "axis", axis: nearest.axis };

    for (const axis of AXES) {
      const [a, b] = AXES.filter((other) => other !== axis) as [Axis, Axis];
      const corner = (i: number, j: number) =>
        onScreen(centre.clone().addScaledVector(ARROW[a], i * length).addScaledVector(ARROW[b], j * length));
      const corners = [
        corner(SQUARE_FROM, SQUARE_FROM),
        corner(SQUARE_TO, SQUARE_FROM),
        corner(SQUARE_TO, SQUARE_TO),
        corner(SQUARE_FROM, SQUARE_TO),
      ];
      if (corners.some((each) => each.depth >= 1)) continue;
      // Inside a four-sided shape: on the same side of all four of its edges.
      let side = 0;
      let inside = true;
      for (let i = 0; i < 4 && inside; i++) {
        const [from, to] = [corners[i]!, corners[(i + 1) % 4]!];
        const turn = (to.x - from.x) * (point.y - from.y) - (to.y - from.y) * (point.x - from.x);
        if (turn !== 0) {
          if (side !== 0 && Math.sign(turn) !== side) inside = false;
          side = Math.sign(turn);
        }
      }
      // Seen edge on, a square is a line with no inside.
      if (inside && side !== 0) return { kind: "plane", axis };
    }
    return null;
  }

  dispose(): void {
    for (const geometry of [this.#shaft, this.#head, this.#square]) geometry.dispose();
    for (const axis of AXES) {
      this.#arrows[axis].dispose();
      this.#squares[axis].dispose();
    }
  }
}
