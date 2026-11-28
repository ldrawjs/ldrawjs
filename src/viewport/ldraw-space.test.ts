import { describe, expect, it } from "vitest";

import { IDENTITY_ROTATION, type Matrix3, type Vec3 } from "../core";
import { fromScenePosition, LDU, toSceneMatrix, toScenePosition } from "./ldraw-space";

/** Applies a column-major 4x4 matrix to a point. */
function apply(m: number[], [x, y, z]: Vec3): Vec3 {
  return [
    m[0]! * x + m[4]! * y + m[8]! * z + m[12]!,
    m[1]! * x + m[5]! * y + m[9]! * z + m[13]!,
    m[2]! * x + m[6]! * y + m[10]! * z + m[14]!,
  ];
}

/** Where LDraw itself puts a point of a part: rotate, then move. */
function ldrawPlace(point: Vec3, position: Vec3, r: Matrix3): Vec3 {
  return [
    r[0] * point[0] + r[1] * point[1] + r[2] * point[2] + position[0],
    r[3] * point[0] + r[4] * point[1] + r[5] * point[2] + position[1],
    r[6] * point[0] + r[7] * point[1] + r[8] * point[2] + position[2],
  ];
}

function expectClose(actual: Vec3, expected: Vec3): void {
  for (let axis = 0; axis < 3; axis++) expect(actual[axis]).toBeCloseTo(expected[axis]!, 12);
}

describe("toScenePosition", () => {
  it("scales to metres and turns LDraw's down into the scene's up", () => {
    // 24 LDU above the origin (LDraw -Y), 20 LDU towards the viewer (LDraw -Z).
    expect(toScenePosition([10, -24, -20])).toEqual([10 * LDU, 24 * LDU, 20 * LDU]);
  });
});

describe("fromScenePosition", () => {
  it("undoes toScenePosition", () => {
    const point: Vec3 = [30, -56, 10];
    expectClose(fromScenePosition(...toScenePosition(point)), point);
    expect(fromScenePosition(0, 0, 0)).toEqual([0, 0, 0]);
  });
});

describe("toSceneMatrix", () => {
  it("is a plain translation for an unrotated part", () => {
    const m = toSceneMatrix([20, -8, 0], IDENTITY_ROTATION);
    expect(m.slice(0, 12)).toEqual([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]);
    expectClose([m[12]!, m[13]!, m[14]!], [20 * LDU, 8 * LDU, 0]);
  });

  it("agrees with LDraw about where every point of a part ends up", () => {
    // A quarter turn about the vertical axis, a mirror, and an arbitrary matrix.
    const rotations: Matrix3[] = [
      [0, 0, 1, 0, 1, 0, -1, 0, 0],
      [-1, 0, 0, 0, 1, 0, 0, 0, 1],
      [0.36, 0.48, -0.8, -0.8, 0.6, 0, 0.48, 0.64, 0.6],
    ];
    const position: Vec3 = [30, -56, 10];
    const points: Vec3[] = [[0, 0, 0], [20, 0, 0], [0, 24, 0], [0, 0, -10], [7, -3, 11]];

    for (const rotation of rotations) {
      const matrix = toSceneMatrix(position, rotation);
      for (const point of points) {
        // The part's own geometry is stored in scene space, in metres.
        const inPartFile = toScenePosition(point);
        const viaScene = apply(matrix, inPartFile);
        const viaLdraw = toScenePosition(ldrawPlace(point, position, rotation));
        expectClose(viaScene, viaLdraw);
      }
    }
  });
});
