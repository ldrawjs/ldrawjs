/**
 * Moving parts by a handle: along one axis of the model, or in the plane of
 * two. Plain arithmetic, in the model's own terms (LDU), apart from the
 * scene it is used in.
 */

import type { Vec3 } from "../core";

const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/**
 * How far along a line the point of it is that is nearest to the line of
 * sight: where on an arrow the cursor is. The line goes through `through`
 * the way `along` runs (of length one), and the line of sight from `eye`
 * the way `sight` runs (of length one). Null when the arrow is seen end on,
 * and every point of it is under the cursor.
 */
export function alongLine(eye: Vec3, sight: Vec3, through: Vec3, along: Vec3): number | null {
  const between = minus(through, eye);
  const lean = dot(along, sight);
  const across = 1 - lean * lean;
  if (across < 1e-4) return null;
  return (lean * dot(sight, between) - dot(along, between)) / across;
}

/**
 * Where the line of sight meets a plane: the one through `through` that
 * `normal` (of length one) is square to. Null when the plane is seen edge
 * on, or is behind the eye.
 */
export function onPlane(eye: Vec3, sight: Vec3, through: Vec3, normal: Vec3): Vec3 | null {
  const towards = dot(normal, sight);
  if (Math.abs(towards) < 1e-4) return null;
  const far = dot(normal, minus(through, eye)) / towards;
  if (far <= 0) return null;
  return [eye[0] + sight[0] * far, eye[1] + sight[1] * far, eye[2] + sight[2] * far];
}

/**
 * A distance moved, brought to whole steps: across the floor (X and Z) by
 * one step, and up and down (Y) by another.
 */
export function inMoveSteps(moved: Vec3, floorStep: number, heightStep: number): Vec3 {
  const snap = (value: number, step: number) => (step > 0 ? Math.round(value / step) * step : value) + 0;
  return [snap(moved[0], floorStep), snap(moved[1], heightStep), snap(moved[2], floorStep)];
}
