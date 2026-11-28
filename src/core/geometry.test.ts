import { describe, expect, it } from "vitest";

import {
  anglesOf,
  multiply,
  placedBox,
  quarterTurns,
  relativeBox,
  rotate,
  rotationOf,
  unionBoxes,
  type Box,
} from "./geometry";
import { IDENTITY_ROTATION } from "./model";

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
