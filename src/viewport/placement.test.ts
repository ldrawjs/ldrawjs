import { describe, expect, it } from "vitest";

import type { Box } from "../core";
import {
  besideFace,
  floorUnder,
  freeOrigin,
  restingY,
  snapFrom,
  snapToGrid,
  standingY,
  supportPoints,
} from "./placement";

type Footprint = Box;

// Boxes of real parts, relative to their origins. Studs reach 4 LDU above the body.
const BRICK_2X4: Footprint = { min: [-40, -4, -20], max: [40, 24, 20] };
const BRICK_1X1: Footprint = { min: [-10, -4, -10], max: [10, 24, 10] };
const PLATE_2X4: Footprint = { min: [-40, -4, -20], max: [40, 8, 20] };

/** The part's box on the ground plane, once placed. */
function edges(origin: { x: number; z: number }, footprint: Footprint) {
  return {
    left: origin.x + footprint.min[0],
    right: origin.x + footprint.max[0],
    back: origin.z + footprint.min[2],
    front: origin.z + footprint.max[2],
  };
}

describe("freeOrigin", () => {
  it("puts the middle of the part under the cursor, with nothing snapped", () => {
    expect(freeOrigin({ x: 3.4, z: -7.2 }, BRICK_2X4)).toEqual({ x: 3.4, z: -7.2 });
  });

  it("keeps the point the part was taken by under the cursor", () => {
    // Taken by a corner 30 along and 10 across from its origin.
    expect(freeOrigin({ x: 100, z: 50 }, BRICK_2X4, { x: 30, z: 10 })).toEqual({ x: 70, z: 40 });
  });
});

describe("snapToGrid", () => {
  it("puts the edges of a 2 x 4 on stud lines", () => {
    const origin = snapToGrid({ x: 3, z: -7 }, BRICK_2X4, 20);
    expect(origin).toEqual({ x: 0, z: 0 });
    expect(edges(origin, BRICK_2X4)).toEqual({ left: -40, right: 40, back: -20, front: 20 });
  });

  it("puts the edges of a 1 x 1 on stud lines too, so its origin is mid-cell", () => {
    const origin = snapToGrid({ x: 3, z: -7 }, BRICK_1X1, 20);
    expect(origin).toEqual({ x: 10, z: -10 });
    expect(edges(origin, BRICK_1X1)).toEqual({ left: 0, right: 20, back: -20, front: 0 });
  });

  it("keeps the part under the cursor", () => {
    for (const cursor of [{ x: 137, z: -262 }, { x: -9.9, z: 9.9 }, { x: 55, z: 5 }]) {
      const origin = snapToGrid(cursor, BRICK_2X4, 20);
      // Never further than half a step from where the cursor asked.
      expect(Math.abs(origin.x - cursor.x)).toBeLessThanOrEqual(10);
      expect(Math.abs(origin.z - cursor.z)).toBeLessThanOrEqual(10);
    }
  });

  it("follows the grid step", () => {
    expect(snapToGrid({ x: 13, z: 4 }, BRICK_2X4, 10)).toEqual({ x: 10, z: 0 });
    expect(snapToGrid({ x: 13, z: 4 }, BRICK_2X4, 5)).toEqual({ x: 15, z: 5 });
    expect(snapToGrid({ x: 13.4, z: 4.4 }, BRICK_2X4, 1)).toEqual({ x: 13, z: 4 });
  });
});

describe("snapToGrid with a grab point", () => {
  it("keeps the grabbed point of the part under the cursor", () => {
    // Held by its left-hand end, 30 LDU left of its origin.
    const grab = { x: -30, z: 0 };
    const origin = snapToGrid({ x: 96, z: 0 }, BRICK_2X4, 20, grab);
    // The origin belongs 30 to the right of the cursor, at 126; the nearest stud line is 120.
    expect(origin).toEqual({ x: 120, z: 0 });
  });

  it("puts a part back where it was when the cursor has not moved", () => {
    // A brick at (40, -80), taken hold of at an arbitrary point on its top.
    const at = { x: 40, z: -80 };
    const grab = { x: 17, z: -6 };
    const cursor = { x: at.x + grab.x, z: at.z + grab.z };
    expect(snapToGrid(cursor, BRICK_2X4, 20, grab)).toEqual(at);
  });
});

describe("restingY", () => {
  it("rests a part on the ground with its underside at zero", () => {
    expect(restingY(0, BRICK_2X4)).toBe(-24);
    expect(restingY(0, PLATE_2X4)).toBe(-8);
  });

  it("stacks on the top of another part", () => {
    // On a brick (24 high): the next brick's origin is another 24 up.
    expect(restingY(24, BRICK_2X4)).toBe(-48);
    // On a plate that sits on a brick.
    expect(restingY(32, PLATE_2X4)).toBe(-40);
  });

  it("does not let studs hold the part up", () => {
    // The cursor found the top of a stud, 4 LDU above the brick's body.
    expect(restingY(28, BRICK_2X4)).toBe(-48);
    expect(restingY(12, BRICK_2X4)).toBe(-32);
  });

  it("forgives a surface that is a hair below its level", () => {
    expect(restingY(23.9999, BRICK_2X4)).toBe(-48);
    expect(restingY(-0.0001, BRICK_2X4)).toBe(-24);
  });

  it("works below the model's zero level too", () => {
    // On top of a part whose surface is 16 LDU below zero.
    expect(restingY(-16, BRICK_2X4)).toBe(-8);
    // The stud on it, 4 LDU higher, still does not hold the brick up.
    expect(restingY(-12, BRICK_2X4)).toBe(-8);
  });
});

describe("the floor", () => {
  it("stays at zero for a model built upwards from zero", () => {
    expect(floorUnder(0)).toBe(0);
    expect(floorUnder(8)).toBe(0);
    expect(floorUnder(-0.0002)).toBe(0);
  });

  it("drops to the lowest point of a model that reaches below zero", () => {
    expect(floorUnder(-24)).toBe(-24);
    // On a whole unit, at or just under the lowest point.
    expect(floorUnder(-24.75)).toBe(-25);
  });

  it("stands a part with its underside exactly on it", () => {
    expect(standingY(0, BRICK_2X4)).toBe(-24);
    expect(standingY(-24, BRICK_2X4)).toBe(0);
    expect(standingY(-25, PLATE_2X4)).toBe(17);
  });
});

describe("supportPoints", () => {
  it("looks under the middle and near the corners, inside the part's edges", () => {
    const points = supportPoints({ x: 100, z: 0 }, BRICK_2X4);
    expect(points[0]).toEqual({ x: 100, z: 0 });
    expect(points).toHaveLength(5);
    for (const point of points) {
      expect(point.x).toBeGreaterThan(60);
      expect(point.x).toBeLessThan(140);
      expect(point.z).toBeGreaterThan(-20);
      expect(point.z).toBeLessThan(20);
    }
    expect(points).toContainEqual({ x: 64, z: -16 });
    expect(points).toContainEqual({ x: 136, z: 16 });
  });
});

describe("besideFace", () => {
  it("moves the part out of the side the cursor is on", () => {
    // The right side of a brick at x = 40, facing +X: a 2 x 4 goes with its left edge there.
    const cursor = besideFace({ x: 40, z: 3 }, { x: 1, z: 0 }, BRICK_2X4);
    const origin = snapToGrid(cursor, BRICK_2X4, 20);
    expect(edges(origin, BRICK_2X4).left).toBe(40);
  });

  it("works on the other three sides", () => {
    const left = snapToGrid(besideFace({ x: -40, z: 0 }, { x: -1, z: 0 }, BRICK_1X1), BRICK_1X1, 20);
    expect(edges(left, BRICK_1X1).right).toBe(-40);
    const front = snapToGrid(besideFace({ x: 0, z: 20 }, { x: 0, z: 1 }, BRICK_1X1), BRICK_1X1, 20);
    expect(edges(front, BRICK_1X1).back).toBe(20);
    const back = snapToGrid(besideFace({ x: 0, z: -20 }, { x: 0.1, z: -0.9 }, BRICK_1X1), BRICK_1X1, 20);
    expect(edges(back, BRICK_1X1).front).toBe(-20);
  });

  it("stands against the side wherever the part is held", () => {
    for (const grab of [{ x: -30, z: 10 }, { x: 35, z: -15 }, { x: 0, z: 0 }]) {
      const right = snapToGrid(besideFace({ x: 40, z: 0 }, { x: 1, z: 0 }, BRICK_2X4, grab), BRICK_2X4, 20, grab);
      expect(edges(right, BRICK_2X4).left).toBe(40);
      const left = snapToGrid(besideFace({ x: -40, z: 0 }, { x: -1, z: 0 }, BRICK_2X4, grab), BRICK_2X4, 20, grab);
      expect(edges(left, BRICK_2X4).right).toBe(-40);
    }
  });
});

describe("a part moved from where it was", () => {
  it("goes whole steps from there, and stays as far off the grid as it was", () => {
    // Put 5 and 3 off the grid on purpose, and dragged 47 along and 52 back.
    expect(snapFrom({ x: 105, z: 3 }, { x: 152, z: -49 }, 20)).toEqual({ x: 145, z: -57 });
    // Not far enough to make a step: it stays.
    expect(snapFrom({ x: 105, z: 3 }, { x: 113, z: 9 }, 20)).toEqual({ x: 105, z: 3 });
    expect(snapFrom({ x: 0, z: 0 }, { x: 7.4, z: -2.6 }, 1)).toEqual({ x: 7, z: -3 });
  });
});
