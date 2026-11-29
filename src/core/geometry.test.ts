import { describe, expect, it } from "vitest";

import {
  anglesOf,
  axisRotation,
  isRotation,
  multiply,
  placedBox,
  quarterTurns,
  relativeBox,
  rotate,
  rotationAbout,
  rotationOf,
  turnedBy,
  unionBoxes,
  type Axis,
  type Box,
} from "./geometry";
import { IDENTITY_ROTATION, type Matrix3 } from "./model";

const BRICK: Box = { min: [-40, -4, -20], max: [40, 24, 20] };

describe("quarterTurns", () => {
  it("is exact: whole numbers only", () => {
    for (const axis of ["x", "y", "z"] as const) {
      for (const turns of [-3, -1, 0, 1, 2, 5]) {
        expect(quarterTurns(axis, turns).every((v) => v === -1 || v === 0 || v === 1)).toBe(true);
      }
    }
  });

  it("comes back to where it started after four turns", () => {
    for (const axis of ["x", "y", "z"] as const) {
      expect(quarterTurns(axis, 4)).toEqual(IDENTITY_ROTATION);
      expect(multiply(quarterTurns(axis, 1), quarterTurns(axis, -1))).toEqual(IDENTITY_ROTATION);
      expect(quarterTurns(axis, -1)).toEqual(quarterTurns(axis, 3));
    }
  });

  it("turns about the named axis and leaves it alone", () => {
    expect(rotate(quarterTurns("y", 1), [0, 5, 0])).toEqual([0, 5, 0]);
    expect(rotate(quarterTurns("y", 1), [1, 0, 0])).toEqual([0, 0, -1]);
    expect(rotate(quarterTurns("x", 1), [7, 0, 0])).toEqual([7, 0, 0]);
    expect(rotate(quarterTurns("z", 1), [0, 0, 3])).toEqual([0, 0, 3]);
  });
});

describe("placedBox", () => {
  it("moves the box with the part", () => {
    expect(placedBox(BRICK, [100, -24, 0], IDENTITY_ROTATION)).toEqual({
      min: [60, -28, -20],
      max: [140, 0, 20],
    });
  });

  it("swaps width and depth for a quarter turn about the vertical", () => {
    expect(placedBox(BRICK, [0, 0, 0], quarterTurns("y", 1))).toEqual({
      min: [-20, -4, -40],
      max: [20, 24, 40],
    });
  });
});

describe("unionBoxes and relativeBox", () => {
  it("surrounds every box", () => {
    const a: Box = { min: [0, -10, 0], max: [20, 0, 20] };
    const b: Box = { min: [-5, -30, 10], max: [5, -10, 60] };
    expect(unionBoxes([a, b])).toEqual({ min: [-5, -30, 0], max: [20, 0, 60] });
    expect(unionBoxes([])).toBeNull();
  });

  it("re-expresses a box around another origin", () => {
    expect(relativeBox({ min: [60, -28, -20], max: [140, 0, 20] }, [100, -24, 0])).toEqual(BRICK);
  });
});

describe("angles", () => {
  it("reads quarter turns as whole angles", () => {
    expect(anglesOf(IDENTITY_ROTATION)).toEqual({ x: 0, y: 0, z: 0 });
    expect(anglesOf(quarterTurns("y", 1))).toEqual({ x: 0, y: 90, z: 0 });
    expect(anglesOf(quarterTurns("y", -1))).toEqual({ x: 0, y: -90, z: 0 });
    expect(anglesOf(quarterTurns("y", 2))).toEqual({ x: 0, y: 180, z: 0 });
    expect(anglesOf(quarterTurns("z", 1))).toEqual({ x: 0, y: 0, z: 90 });
    expect(anglesOf(quarterTurns("x", 1))).toEqual({ x: 90, y: 0, z: 0 });
  });

  it("builds exact matrices for quarter turns", () => {
    expect(rotationOf({ x: 0, y: 90, z: 0 })).toEqual(quarterTurns("y", 1));
    expect(rotationOf({ x: 90, y: 0, z: 0 })).toEqual(quarterTurns("x", 1));
    expect(rotationOf({ x: 0, y: 0, z: -90 })).toEqual(quarterTurns("z", -1));
    expect(rotationOf({ x: 0, y: 0, z: 0 })).toEqual(IDENTITY_ROTATION);
  });

  it("goes from angles to a matrix and back", () => {
    for (const angles of [
      { x: 0, y: 45, z: 0 },
      { x: 30, y: -120, z: 15 },
      { x: -60, y: 10, z: 170 },
      { x: 12.5, y: 0.25, z: -33.75 },
    ]) {
      const back = anglesOf(rotationOf(angles))!;
      expect(back.x).toBeCloseTo(angles.x, 1);
      expect(back.y).toBeCloseTo(angles.y, 1);
      expect(back.z).toBeCloseTo(angles.z, 1);
    }
  });

  it("describes any orientation by angles that reproduce it", () => {
    // Every orientation a part can reach with quarter turns, including the tipped-over ones.
    for (const first of ["x", "y", "z"] as const) {
      for (const second of ["x", "y", "z"] as const) {
        for (const turns of [1, 2, 3]) {
          const matrix = multiply(quarterTurns(first, turns), quarterTurns(second, 1));
          const angles = anglesOf(matrix);
          expect(angles, `${first}${turns} ${second}`).not.toBeNull();
          expect(rotationOf(angles!), `${first}${turns} ${second}`).toEqual(matrix);
        }
      }
    }
  });

  it("declines to describe a matrix that is not a rotation", () => {
    expect(anglesOf([-1, 0, 0, 0, 1, 0, 0, 0, 1])).toBeNull(); // mirrored
    expect(anglesOf([2, 0, 0, 0, 2, 0, 0, 0, 2])).toBeNull(); // enlarged
  });
});

describe("axisRotation", () => {
  it("is the quarter turn at ninety degrees, about every axis and both ways", () => {
    for (const axis of ["x", "y", "z"] as Axis[]) {
      expect(axisRotation(axis, 90)).toEqual(quarterTurns(axis, 1));
      expect(axisRotation(axis, -90)).toEqual(quarterTurns(axis, -1));
      expect(axisRotation(axis, 180)).toEqual(quarterTurns(axis, 2));
      expect(axisRotation(axis, 0)).toEqual(IDENTITY_ROTATION);
      expect(axisRotation(axis, 360)).toEqual(IDENTITY_ROTATION);
    }
  });

  it("turns by the angle asked for, and reads back as it", () => {
    expect(anglesOf(axisRotation("y", 15))).toEqual({ x: 0, y: 15, z: 0 });
    expect(anglesOf(axisRotation("x", -30))).toEqual({ x: -30, y: 0, z: 0 });
    expect(anglesOf(axisRotation("z", 45))).toEqual({ x: 0, y: 0, z: 45 });
    // An eighth of a turn about the vertical takes X half way to -Z.
    const [x, , z] = rotate(axisRotation("y", 45), [1, 0, 0]);
    expect(x).toBeCloseTo(Math.SQRT1_2, 9);
    expect(z).toBeCloseTo(-Math.SQRT1_2, 9);
  });
});

describe("turnedBy", () => {
  const dot = (m: Matrix3, a: number, b: number) => m[a]! * m[b]! + m[a + 3]! * m[b + 3]! + m[a + 6]! * m[b + 6]!;

  it("is the turn applied after the rotation the part had", () => {
    const tipped = quarterTurns("x", 1);
    expect(turnedBy(quarterTurns("y", 1), tipped)).toEqual(multiply(quarterTurns("y", 1), tipped));
    expect(anglesOf(turnedBy(axisRotation("y", 15), axisRotation("y", 30)))).toEqual({ x: 0, y: 45, z: 0 });
  });

  it("is still a rotation after a great many turns", () => {
    // Seven degrees and a bit, about each axis in turn: nothing that comes round to where it started.
    let rotation: Matrix3 = IDENTITY_ROTATION;
    for (let i = 0; i < 3000; i++) rotation = turnedBy(axisRotation((["x", "y", "z"] as Axis[])[i % 3]!, 7.3), rotation);
    for (const [a, b] of [[0, 1], [1, 2], [0, 2]] as const) expect(Math.abs(dot(rotation, a, b))).toBeLessThan(1e-5);
    for (const a of [0, 1, 2]) expect(dot(rotation, a, a)).toBeCloseTo(1, 5);
    expect(anglesOf(rotation)).not.toBeNull();
  });

  it("brings a part back exactly after turning it all the way round in steps", () => {
    let rotation: Matrix3 = quarterTurns("x", 1);
    for (let i = 0; i < 24; i++) rotation = turnedBy(axisRotation("y", 15), rotation);
    expect(rotation).toEqual(quarterTurns("x", 1));
  });

  it("leaves a mirrored part mirrored and a stretched part stretched", () => {
    const mirrored: Matrix3 = [-1, 0, 0, 0, 1, 0, 0, 0, 1];
    const turned = turnedBy(axisRotation("y", 30), mirrored);
    const determinant =
      turned[0] * (turned[4] * turned[8] - turned[5] * turned[7]) -
      turned[1] * (turned[3] * turned[8] - turned[5] * turned[6]) +
      turned[2] * (turned[3] * turned[7] - turned[4] * turned[6]);
    expect(determinant).toBeCloseTo(-1, 5);

    const stretched: Matrix3 = [1, 0, 0, 0, 2, 0, 0, 0, 1];
    expect(turnedBy(quarterTurns("y", 1), stretched)).toEqual([0, 0, 1, 0, 2, 0, -1, 0, 0]);
  });
});

describe("a turn about any axis", () => {
  const near = (a: readonly number[], b: readonly number[]) => a.forEach((value, index) => expect(value).toBeCloseTo(b[index]!, 6));

  it("is the turn about an axis of the model when that is the axis", () => {
    expect(rotationAbout([0, 1, 0], Math.PI / 2)).toEqual(axisRotation("y", 90));
    expect(rotationAbout([1, 0, 0], Math.PI)).toEqual(quarterTurns("x", 2));
  });

  it("leaves the axis where it is and takes everything else round it", () => {
    const slant = Math.SQRT1_2;
    const turn = rotationAbout([slant, 0, slant], Math.PI / 3);
    near(rotate(turn, [slant, 0, slant]), [slant, 0, slant]);
    // The same length afterwards, and a third of a half turn away.
    const turned = rotate(turn, [0, 1, 0]);
    expect(Math.hypot(...turned)).toBeCloseTo(1, 6);
    expect(turned[1]).toBeCloseTo(0.5, 6);
  });
});

describe("a matrix that only turns", () => {
  it("is told from one that stretches or mirrors", () => {
    expect(isRotation(axisRotation("z", 37))).toBe(true);
    expect(isRotation(rotationAbout([0, 0.6, 0.8], 1))).toBe(true);
    expect(isRotation([2, 0, 0, 0, 1, 0, 0, 0, 1])).toBe(false);
    expect(isRotation([-1, 0, 0, 0, 1, 0, 0, 0, 1])).toBe(false);
    // Written to three decimals, as model files have them.
    expect(isRotation([0.866, 0, 0.5, 0, 1, 0, -0.5, 0, 0.866])).toBe(true);
  });
});
