/**
 * The boundary between the document and the 3D scene.
 *
 * The document speaks LDraw: LDU, with -Y pointing up. The scene and the part
 * files speak glTF: metres, with +Y up and the front of a part facing +Z.
 * Going from one to the other is a half turn about the X axis and a scale.
 */

import type { Matrix3, Vec3 } from "../core";

/** One LDraw unit in metres (0.4 mm). A stud is 20 LDU from the next. */
export const LDU = 0.0004;

/** Distance between studs, in metres. */
export const STUD = 20 * LDU;

/** A position in the scene, in metres. */
export function toScenePosition(position: Vec3): [number, number, number] {
  return [position[0] * LDU, -position[1] * LDU, -position[2] * LDU];
}

/** The reverse of `toScenePosition`: a point of the scene, in LDU. */
export function fromScenePosition(x: number, y: number, z: number): Vec3 {
  return [x / LDU + 0, -y / LDU + 0, -z / LDU + 0];
}

/**
 * The 4x4 matrix that places a part in the scene, in the column-major order
 * three.js and WebGPU use.
 *
 * With C = diag(1, -1, -1) the scene rotation is C * R * C: flipping the Y and
 * Z axes on the way in and on the way out negates exactly the four entries
 * that mix X with Y or Z.
 */
export function toSceneMatrix(position: Vec3, rotation: Matrix3): number[] {
  const [a, b, c, d, e, f, g, h, i] = rotation;
  const [x, y, z] = toScenePosition(position);
  // prettier-ignore
  const matrix = [
     a, -d, -g, 0,
    -b,  e,  h, 0,
    -c,  f,  i, 0,
     x,  y,  z, 1,
  ];
  // Negating a zero gives -0; adding 0 turns it back into a plain zero.
  return matrix.map((value) => value + 0);
}
