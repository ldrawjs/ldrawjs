/**
 * The little geometry the editor needs, all in LDraw space: LDU, -Y up.
 */

import type { Matrix3, Vec3 } from "./model";

/** An axis-aligned box. Since -Y is up, `min[1]` is its top and `max[1]` its underside. */
export interface Box {
  readonly min: Vec3;
  readonly max: Vec3;
}

/** A point, or a direction, on the ground plane. */
export interface PointXZ {
  readonly x: number;
  readonly z: number;
}

export type Axis = "x" | "y" | "z";

/** Tidies a computed coordinate: no float dust, no negative zero. */
export function clean(value: number): number {
  return Math.round(value * 1e4) / 1e4 + 0;
}

export function add(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

export function subtract(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

/** The matrix that applies `b` and then `a`. */
export function multiply(a: Matrix3, b: Matrix3): Matrix3 {
  const out: number[] = [];
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 3; column++) {
      out.push(
        clean(
          a[row * 3]! * b[column]! + a[row * 3 + 1]! * b[3 + column]! + a[row * 3 + 2]! * b[6 + column]!,
        ),
      );
    }
  }
  return out as unknown as Matrix3;
}

export function rotate(m: Matrix3, v: Vec3): Vec3 {
  return [
    m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
    m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
    m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
  ];
}

const IDENTITY: Matrix3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];

const QUARTER: Record<Axis, Matrix3> = {
  x: [1, 0, 0, 0, 0, -1, 0, 1, 0],
  y: [0, 0, 1, 0, 1, 0, -1, 0, 0],
  z: [0, -1, 0, 1, 0, 0, 0, 0, 1],
};

/** A rotation by a number of quarter turns about an axis. Negative turns the other way. */
export function quarterTurns(axis: Axis, turns: number): Matrix3 {
  let result = IDENTITY;
  for (let i = ((turns % 4) + 4) % 4; i > 0; i--) result = multiply(QUARTER[axis], result);
  return result;
}

/** The box around a box once it is rotated and moved to a position. */
export function placedBox(box: Box, position: Vec3, rotation: Matrix3): Box {
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (let corner = 0; corner < 8; corner++) {
    const point = rotate(rotation, [
      corner & 1 ? box.max[0] : box.min[0],
      corner & 2 ? box.max[1] : box.min[1],
      corner & 4 ? box.max[2] : box.min[2],
    ]);
    for (let axis = 0; axis < 3; axis++) {
      min[axis] = Math.min(min[axis]!, point[axis]! + position[axis]!);
      max[axis] = Math.max(max[axis]!, point[axis]! + position[axis]!);
    }
  }
  return { min: min.map(clean) as unknown as Vec3, max: max.map(clean) as unknown as Vec3 };
}

/** The box around several boxes; null for none. */
export function unionBoxes(boxes: readonly Box[]): Box | null {
  if (boxes.length === 0) return null;
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (const box of boxes) {
    for (let axis = 0; axis < 3; axis++) {
      min[axis] = Math.min(min[axis]!, box.min[axis]!);
      max[axis] = Math.max(max[axis]!, box.max[axis]!);
    }
  }
  return { min, max };
}

export function boxCentre(box: Box): Vec3 {
  return [(box.min[0] + box.max[0]) / 2, (box.min[1] + box.max[1]) / 2, (box.min[2] + box.max[2]) / 2];
}

/** The same box, expressed relative to a different origin. */
export function relativeBox(box: Box, origin: Vec3): Box {
  return { min: subtract(box.min, origin), max: subtract(box.max, origin) };
}

/** A rotation as three angles in degrees: turn about Z, then X, then Y. */
export interface Angles {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

const DEGREES = 180 / Math.PI;

function tidyAngle(radians: number): number {
  return Math.round(radians * DEGREES * 100) / 100 + 0;
}

/**
 * The angles of a rotation matrix, or null if the matrix is not a plain
 * rotation (a mirrored or stretched part, which some models contain).
 *
 * A quarter turn about the vertical reads as y = 90, which is why the
 * vertical turn is applied last: it is the one people think in.
 */
export function anglesOf(m: Matrix3): Angles | null {
  const determinant =
    m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]);
  const unit = (a: number, b: number, c: number) => Math.abs(a * a + b * b + c * c - 1) < 1e-3;
  if (Math.abs(determinant - 1) > 1e-3 || !unit(m[0], m[1], m[2]) || !unit(m[3], m[4], m[5])) return null;

  const sinX = Math.max(-1, Math.min(1, -m[5]));
  if (Math.abs(sinX) > 0.99999) {
    // Tipped a quarter turn about X: the other two turns are about the same
    // line, so all of it is reported as the vertical one.
    return { x: tidyAngle(Math.asin(sinX)), y: tidyAngle(Math.atan2(-m[6], m[0])), z: 0 };
  }
  return {
    x: tidyAngle(Math.asin(sinX)),
    y: tidyAngle(Math.atan2(m[2], m[8])),
    z: tidyAngle(Math.atan2(m[3], m[4])),
  };
}

/** The rotation matrix for three angles in degrees; the reverse of `anglesOf`. */
export function rotationOf(angles: Angles): Matrix3 {
  const [sx, cx] = [Math.sin(angles.x / DEGREES), Math.cos(angles.x / DEGREES)];
  const [sy, cy] = [Math.sin(angles.y / DEGREES), Math.cos(angles.y / DEGREES)];
  const [sz, cz] = [Math.sin(angles.z / DEGREES), Math.cos(angles.z / DEGREES)];
  // Six decimals: enough for LDraw files, and whole turns come out exact.
  const tidy = (value: number) => Math.round(value * 1e6) / 1e6 + 0;
  // prettier-ignore
  return [
    cy * cz + sy * sx * sz, -cy * sz + sy * sx * cz, sy * cx,
    cx * sz,                 cx * cz,                -sx,
    -sy * cz + cy * sx * sz, sy * sz + cy * sx * cz, cy * cx,
  ].map(tidy) as unknown as Matrix3;
}
