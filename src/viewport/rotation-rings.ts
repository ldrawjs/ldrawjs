import { Group, Mesh, MeshBasicMaterial, Quaternion, TorusGeometry, Vector3, type PerspectiveCamera } from "three/webgpu";

import type { Axis, Vec3 } from "../core";
import { toScenePosition } from "./ldraw-space";
import { distanceToSegment, type ScreenPoint } from "./turning";

/** The radius of the rings on screen, in pixels: the same however near the camera is. */
const RING_PIXELS = 78;
/** How thick a ring is drawn, as a share of its radius. */
const RING_THICKNESS = 0.014;
/** A press this near a ring, in pixels, takes hold of it. */
const GRAB_PIXELS = 7;
/** How many points of a ring are looked at to tell how near the cursor is to it. */
const SAMPLES = 96;

const AXES: readonly Axis[] = ["x", "y", "z"];
/** Red, green and blue for X, Y and Z, as in every 3D program. */
const COLORS: Record<Axis, number> = { x: 0xff3352, y: 0x7bc800, z: 0x2890ff };
/** The ring under the cursor, and the one being dragged. */
const HOT_COLOR = 0xfff2a8;

/**
 * Each axis of the model as a direction in the scene. Turning by a positive
 * angle about an axis of the model is turning the right-handed way about
 * this direction: the scene has two of its axes the other way round, and
 * these directions take that into account, so nothing else has to.
 */
const SCENE_AXIS: Record<Axis, Vector3> = {
  x: new Vector3(...toScenePosition([1, 0, 0])).normalize(),
  y: new Vector3(...toScenePosition([0, 1, 0])).normalize(),
  z: new Vector3(...toScenePosition([0, 0, 1])).normalize(),
};

/** A ring that has been taken hold of. */
export interface RingGrab {
  readonly axis: Axis;
  /** The way the ring runs on the screen where it was taken, of length one: dragging that way turns by a positive angle. */
  readonly along: ScreenPoint;
  /** How far along it a drag has to go to turn one radian. */
  readonly pixelsPerRadian: number;
}

/**
 * Three rings around the point the selection turns about, one for each axis
 * of the model. Dragging a ring turns the selection about its axis.
 *
 * They are drawn over everything, at the same size on screen whatever the
 * zoom, and are found by how near the cursor is to them on the screen and
 * not by what a ray into the scene hits: a ring seen from its edge is a
 * line with nothing to hit, and is still wanted.
 */
export class RotationRings {
  readonly group = new Group();
  readonly #geometry = new TorusGeometry(1, RING_THICKNESS, 8, SAMPLES);
  readonly #materials: Record<Axis, MeshBasicMaterial>;
  #hot: Axis | null = null;

  constructor() {
    const material = (axis: Axis) =>
      // Over everything else, whatever is in front: a handle that hides behind the part it turns is no handle.
      new MeshBasicMaterial({ color: COLORS[axis], depthTest: false, depthWrite: false, transparent: true });
    this.#materials = { x: material("x"), y: material("y"), z: material("z") };
    for (const axis of AXES) {
      const ring = new Mesh(this.#geometry, this.#materials[axis]);
      // The ring is made lying in the XY plane, around Z.
      ring.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), SCENE_AXIS[axis]));
      ring.renderOrder = 1000;
      this.group.add(ring);
    }
    this.group.visible = false;
  }

  /** Puts the rings around a point of the model (LDU), or takes them away. */
  setPivot(pivot: Vec3 | null): void {
    this.group.visible = pivot !== null;
    if (pivot) this.group.position.set(...toScenePosition(pivot));
    if (!pivot) this.highlight(null);
  }

  /**
   * Makes the rings the size on screen they should be, for a camera and a
   * canvas so many pixels high. Returns their radius in the scene, or 0 while
   * they are not shown.
   */
  fit(camera: PerspectiveCamera, canvasHeight: number): number {
    if (!this.group.visible) return 0;
    const distance = camera.position.distanceTo(this.group.position);
    const visibleHeight = 2 * distance * Math.tan((camera.fov * Math.PI) / 360);
    const radius = (RING_PIXELS * visibleHeight) / Math.max(1, canvasHeight);
    this.group.scale.setScalar(radius);
    this.group.updateMatrixWorld(true);
    return radius;
  }

  /** Shows one ring as the one in hand, or none. Returns whether that changed anything. */
  highlight(axis: Axis | null): boolean {
    if (axis === this.#hot) return false;
    this.#hot = axis;
    for (const each of AXES) this.#materials[each].color.setHex(each === axis ? HOT_COLOR : COLORS[each]);
    return true;
  }

  /**
   * The ring at a point of the canvas (pixels from its top left corner), if
   * one is within reach: the nearest to the camera of those that are.
   */
  pick(camera: PerspectiveCamera, width: number, height: number, point: ScreenPoint): RingGrab | null {
    if (!this.group.visible) return null;
    const centre = this.group.position;
    const radius = this.group.scale.x;
    /** A point of the scene on the canvas; `depth` grows away from the camera, and is over 1 behind it. */
    const onScreen = (place: Vector3) => {
      const projected = place.clone().project(camera);
      return { x: ((projected.x + 1) / 2) * width, y: ((1 - projected.y) / 2) * height, depth: projected.z };
    };

    let best: { axis: Axis; depth: number; place: Vector3 } | null = null;
    for (const axis of AXES) {
      const normal = SCENE_AXIS[axis];
      // Two directions across the ring, square to its axis and to each other.
      const across = new Vector3(normal.y, normal.z, normal.x);
      const other = new Vector3().crossVectors(normal, across);
      const placeAt = (step: number) => {
        const angle = (step / SAMPLES) * 2 * Math.PI;
        return centre
          .clone()
          .addScaledVector(across, Math.cos(angle) * radius)
          .addScaledVector(other, Math.sin(angle) * radius);
      };

      let nearest = Infinity;
      let nearestStep = 0;
      let previous = onScreen(placeAt(0));
      for (let step = 1; step <= SAMPLES; step++) {
        const here = onScreen(placeAt(step));
        // A stretch with an end behind the camera is not on the screen at all.
        if (previous.depth < 1 && here.depth < 1) {
          const distance = distanceToSegment(point, previous, here);
          if (distance < nearest) {
            nearest = distance;
            nearestStep = step;
          }
        }
        previous = here;
      }
      if (nearest > GRAB_PIXELS) continue;
      const place = placeAt(nearestStep);
      const depth = onScreen(place).depth;
      if (!best || depth < best.depth) best = { axis, depth, place };
    }
    if (!best) return null;

    // Which way the ring runs on the screen at that place: the way a point of it goes
    // when it is turned a little, the right-handed way about its axis.
    const outward = best.place.clone().sub(centre);
    const tangent = new Vector3().crossVectors(SCENE_AXIS[best.axis], outward).normalize();
    const from = onScreen(best.place);
    const to = onScreen(best.place.clone().addScaledVector(tangent, radius * 0.05));
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    if (length > 1e-3) {
      return {
        axis: best.axis,
        along: { x: (to.x - from.x) / length, y: (to.y - from.y) / length },
        // That short stretch was a twentieth of a radian of the ring.
        pixelsPerRadian: length / 0.05,
      };
    }
    // The ring runs straight at the camera there: go round the middle of the rings instead.
    const middle = onScreen(centre);
    const [dx, dy] = [from.x - middle.x, from.y - middle.y];
    const out = Math.hypot(dx, dy) || 1;
    return { axis: best.axis, along: { x: -dy / out, y: dx / out }, pixelsPerRadian: RING_PIXELS };
  }

  dispose(): void {
    this.#geometry.dispose();
    for (const axis of AXES) this.#materials[axis].dispose();
  }
}
