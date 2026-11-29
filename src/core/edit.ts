/**
 * Editing operations, worked out as plain data: given parts, what should
 * change. Applying the result to the document is the caller's job, which
 * keeps every operation here easy to test.
 */

import type { PartChange } from "./document";
import {
  add,
  boxCentre,
  clean,
  multiply,
  placedBox,
  rotate,
  subtract,
  turnedBy,
  unionBoxes,
  type Box,
  type PointXZ,
} from "./geometry";
import type { Matrix3, NewPart, PartInstance, Vec3 } from "./model";

/** One stud: the pitch of the grid that parts line up on. */
const STUD = 20;

function cleanVec(v: Vec3): Vec3 {
  return [clean(v[0]), clean(v[1]), clean(v[2])];
}

/** Moves every part by the same amount. */
export function moveChanges(parts: readonly PartInstance[], delta: Vec3): Map<string, PartChange> {
  const changes = new Map<string, PartChange>();
  for (const part of parts) changes.set(part.id, { position: cleanVec(add(part.position, delta)) });
  return changes;
}

/** Copies of the parts, moved by `delta`, ready to be added to the document. Each stays in its original's group. */
export function copiesOf(parts: readonly PartInstance[], delta: Vec3): NewPart[] {
  return parts.map((part) => ({
    part: part.part,
    color: part.color,
    position: cleanVec(add(part.position, delta)),
    rotation: part.rotation,
    ...(part.group === undefined ? {} : { group: part.group }),
  }));
}

/**
 * The point of a part to turn it about, relative to its origin and in its
 * own orientation.
 *
 * It is the stud-grid point nearest the middle of the part: a corner between
 * four studs, or the centre of one. Turning about such a point keeps the
 * part's edges on the grid, which turning about the middle would not for a
 * part an odd number of studs long (a 1 x 2 would end up half a stud off).
 *
 * Because the point is fixed in the part, turning four times brings the part
 * back exactly where it started.
 */
export function turningPoint(box: Box): Vec3 {
  const centre = boxCentre(box);
  let best: Vec3 = centre;
  let bestDistance = Infinity;
  // Grid points are corners (even multiples of half a stud from the box's own
  // corner, in both directions) and stud centres (odd in both).
  const half = STUD / 2;
  const columns = Math.ceil((box.max[0] - box.min[0]) / half);
  const rows = Math.ceil((box.max[2] - box.min[2]) / half);
  for (let i = 0; i <= columns; i++) {
    for (let j = 0; j <= rows; j++) {
      if ((i + j) % 2 !== 0) continue;
      const x = box.min[0] + i * half;
      const z = box.min[2] + j * half;
      const distance = (x - centre[0]) ** 2 + (z - centre[2]) ** 2;
      // Strictly nearer only: on a tie the first candidate wins, every time.
      if (distance < bestDistance - 1e-9) {
        best = [x, centre[1], z];
        bestDistance = distance;
      }
    }
  }
  return best;
}

/**
 * The point that parts turn about together: a grid point of the first of
 * them (see `turningPoint`), or its origin where the box around it is not
 * known. Null for no parts.
 */
export function pivotOf(parts: readonly PartInstance[], boxOf: (part: string) => Box | null): Vec3 | null {
  const first = parts[0];
  if (!first) return null;
  const box = boxOf(first.part);
  return box ? add(first.position, rotate(first.rotation, turningPoint(box))) : first.position;
}

/**
 * Turns the parts together about a point, by any rotation, and leaves them
 * exactly where that puts them. This is for turning by hand, where what is
 * seen while turning is what is wanted; `rotateChanges` is for quarter turns
 * of parts that stand on something, and keeps them standing.
 */
export function spinChanges(parts: readonly PartInstance[], turn: Matrix3, pivot: Vec3): Map<string, PartChange> {
  const changes = new Map<string, PartChange>();
  for (const part of parts) {
    changes.set(part.id, {
      position: cleanVec(add(pivot, rotate(turn, subtract(part.position, pivot)))),
      rotation: turnedBy(turn, part.rotation),
    });
  }
  return changes;
}

/**
 * Turns the parts together, as one rigid group.
 *
 * `boxOf` gives the box around a part's geometry (by part id, relative to its
 * origin), or null if it is not known. With it, the group turns about a
 * grid point of its first part and keeps resting at the height it was at;
 * without it, about the first part's origin.
 */
export function rotateChanges(
  parts: readonly PartInstance[],
  turn: Matrix3,
  boxOf: (part: string) => Box | null,
): Map<string, PartChange> {
  const changes = new Map<string, PartChange>();
  const pivot = pivotOf(parts, boxOf);
  if (!pivot) return changes;

  const boxes = parts.map((part) => boxOf(part.part));

  const turned = parts.map((part) => ({
    position: add(pivot, rotate(turn, subtract(part.position, pivot))),
    rotation: multiply(turn, part.rotation),
  }));

  // Keep the group resting where it rested: its underside stays at the same height.
  let lift = 0;
  if (boxes.every((box) => box !== null)) {
    const known = boxes as Box[];
    const before = unionBoxes(parts.map((part, i) => placedBox(known[i]!, part.position, part.rotation)));
    const after = unionBoxes(turned.map((part, i) => placedBox(known[i]!, part.position, part.rotation)));
    if (before && after) lift = before.max[1] - after.max[1];
  }

  parts.forEach((part, i) => {
    const { position, rotation } = turned[i]!;
    changes.set(part.id, { position: cleanVec(add(position, [0, lift, 0])), rotation });
  });
  return changes;
}

/**
 * Which way "away from me" and "to my right" are on the ground, as whole
 * steps along a grid axis, for a camera looking in the direction `view`.
 * Nudging a part with the keyboard follows these, so that "forward" always
 * moves it up the screen whichever side the model is seen from.
 */
export function viewAxes(view: PointXZ): { forward: PointXZ; right: PointXZ } {
  const alongX = Math.abs(view.x) > Math.abs(view.z);
  const forward: PointXZ = alongX ? { x: Math.sign(view.x) || 1, z: 0 } : { x: 0, z: Math.sign(view.z) || 1 };
  // A quarter turn of `forward`, to the viewer's right.
  return { forward, right: { x: forward.z + 0, z: -forward.x + 0 } };
}
