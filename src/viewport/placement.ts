/**
 * Where a part goes when it is dropped at the cursor.
 *
 * All of this is in LDraw space: LDU, with -Y up. There is no knowledge of
 * studs and tubes here, only of boxes: a part lands with its edges on the
 * grid, resting on whatever is highest underneath it. Where the parts have
 * studs that meet, `core/connectors.ts` has the say instead, and what is here
 * is what it is checked against and what is fallen back on.
 */

import type { Box, PointXZ } from "../core";

/**
 * Parts come to rest on levels this far apart: the height of a plate. A
 * surface between two levels counts as the level below it, which is what
 * makes the studs on top of a part (4 LDU high) not hold the next part up.
 */
export const REST_STEP = 8;

function snap(value: number, step: number): number {
  return Math.round(value / step) * step + 0;
}

/** The middle of a box on the ground plane, relative to the box's origin. */
function middle(box: Box): PointXZ {
  return { x: (box.min[0] + box.max[0]) / 2, z: (box.min[2] + box.max[2]) / 2 };
}

/**
 * The origin that puts the part under the cursor with its edges on grid
 * lines.
 *
 * It is the part's corner that is snapped, not its origin: a 1 x 1 brick has
 * its origin in the middle of a stud and a 2 x 4 has it between studs, and
 * snapping the origin would leave one of them straddling the grid.
 *
 * `grab` is the point of the part, relative to its origin, that should end
 * up under the cursor: its middle for a new part, or wherever the user took
 * hold of a part being dragged.
 */
export function snapToGrid(cursor: PointXZ, box: Box, step: number, grab: PointXZ = middle(box)): PointXZ {
  return {
    x: snap(cursor.x - (grab.x - box.min[0]), step) - box.min[0] + 0,
    z: snap(cursor.z - (grab.z - box.min[2]), step) - box.min[2] + 0,
  };
}

/**
 * The origin of a part that is being moved from where it was: where it is
 * held, with the distance it has come rounded to the step. It is the
 * distance that is rounded and not the place, so that a part which was put
 * off the grid on purpose stays as far off it wherever it is taken.
 */
export function snapFrom(start: PointXZ, held: PointXZ, step: number): PointXZ {
  return { x: start.x + snap(held.x - start.x, step) + 0, z: start.z + snap(held.z - start.z, step) + 0 };
}

/**
 * The origin that puts the part under the cursor exactly, with nothing
 * snapped: where it is held, before anything pulls at it.
 */
export function freeOrigin(cursor: PointXZ, box: Box, grab: PointXZ = middle(box)): PointXZ {
  return { x: cursor.x - grab.x + 0, z: cursor.z - grab.z + 0 };
}

/**
 * The origin height (LDraw Y) at which the part rests on top of another
 * part, whose surface is `surfaceHeight` LDU above the model's zero level
 * (negative below it).
 */
export function restingY(surfaceHeight: number, box: Box): number {
  // The small allowance keeps a surface that is a hair under a level on that level.
  const level = Math.floor(surfaceHeight / REST_STEP + 1e-3) * REST_STEP;
  return -level - box.max[1] + 0;
}

/**
 * The origin height (LDraw Y) at which the part stands on the floor, which
 * is `floorHeight` LDU above the model's zero level (negative below it).
 * Unlike the top of a part, the floor is exactly where it is: no levels.
 */
export function standingY(floorHeight: number, box: Box): number {
  return -floorHeight - box.max[1] + 0;
}

/**
 * Where the floor belongs for a model whose lowest point is `lowest` LDU
 * above its zero level: under the model, never above zero, and on a whole
 * LDU so that parts stood on it get tidy positions.
 *
 * Models are not all built upwards from zero. A car has its wheels below
 * the plate it is built on; with the floor at zero it would sit sunk in it.
 */
export function floorUnder(lowest: number): number {
  return Math.min(0, Math.floor(lowest + 1e-3)) + 0;
}

/**
 * Points under the part at which to look for what it would rest on: its
 * middle and its four corners, pulled in a little so that a neighbour
 * touching the part's side does not count as being underneath it.
 */
export function supportPoints(origin: PointXZ, box: Box): PointXZ[] {
  const insetX = Math.min(4, (box.max[0] - box.min[0]) / 4);
  const insetZ = Math.min(4, (box.max[2] - box.min[2]) / 4);
  const x0 = origin.x + box.min[0] + insetX;
  const x1 = origin.x + box.max[0] - insetX;
  const z0 = origin.z + box.min[2] + insetZ;
  const z1 = origin.z + box.max[2] - insetZ;
  return [
    { x: (x0 + x1) / 2, z: (z0 + z1) / 2 },
    { x: x0, z: z0 },
    { x: x1, z: z0 },
    { x: x0, z: z1 },
    { x: x1, z: z1 },
  ];
}

/**
 * When the cursor is on the side of a part rather than on top of it: where
 * the cursor should be taken to be, so that the part stands against that
 * side instead of inside it. `normal` is the direction the side faces.
 */
export function besideFace(point: PointXZ, normal: PointXZ, box: Box, grab: PointXZ = middle(box)): PointXZ {
  if (Math.abs(normal.x) >= Math.abs(normal.z)) {
    // Facing +X: the part's near edge is its -X edge, and the other way round.
    const reach = normal.x >= 0 ? grab.x - box.min[0] : grab.x - box.max[0];
    return { x: point.x + reach, z: point.z };
  }
  const reach = normal.z >= 0 ? grab.z - box.min[2] : grab.z - box.max[2];
  return { x: point.x, z: point.z + reach };
}
