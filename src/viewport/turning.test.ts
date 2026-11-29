import { describe, expect, it } from "vitest";

import { distanceToSegment, inSteps, turnOfDrag, TURN_STEP } from "./turning";

describe("turnOfDrag", () => {
  const RIGHT = { x: 1, y: 0 };

  it("turns one radian for a drag as long as the ring's radius on screen", () => {
    expect(turnOfDrag({ x: 80, y: 0 }, RIGHT, 80)).toBeCloseTo(180 / Math.PI, 9);
    expect(turnOfDrag({ x: 40, y: 0 }, RIGHT, 80)).toBeCloseTo(90 / Math.PI, 9);
  });

  it("turns the other way for a drag the other way", () => {
    expect(turnOfDrag({ x: -80, y: 0 }, RIGHT, 80)).toBeCloseTo(-180 / Math.PI, 9);
  });

  it("counts only the part of the drag that goes the way the ring runs", () => {
    // Straight across the ring: nothing.
    expect(turnOfDrag({ x: 0, y: 500 }, RIGHT, 80)).toBe(0);
    // At a slant: as much as it travels along.
    const slant = { x: Math.SQRT1_2, y: Math.SQRT1_2 };
    expect(turnOfDrag({ x: 80, y: 0 }, slant, 80)).toBeCloseTo((180 / Math.PI) * Math.SQRT1_2, 9);
  });

  it("turns nothing when the ring has no size on screen to go by", () => {
    expect(turnOfDrag({ x: 80, y: 0 }, RIGHT, 0)).toBe(0);
    expect(turnOfDrag({ x: 80, y: 0 }, RIGHT, Number.NaN)).toBe(0);
  });
});

describe("inSteps", () => {
  it("brings an angle to the nearest step", () => {
    expect(TURN_STEP).toBe(15);
    expect(inSteps(7, 15)).toBe(0);
    expect(inSteps(8, 15)).toBe(15);
    expect(inSteps(44, 15)).toBe(45);
    expect(inSteps(-38, 15)).toBe(-45);
    expect(inSteps(-7, 15)).toBe(0);
    expect(Object.is(inSteps(-7, 15), 0)).toBe(true);
    expect(inSteps(37.4, 1)).toBe(37);
  });
});

describe("distanceToSegment", () => {
  const from = { x: 0, y: 0 };
  const to = { x: 10, y: 0 };

  it("is the distance straight to the line beside it, and to its end beyond it", () => {
    expect(distanceToSegment({ x: 5, y: 3 }, from, to)).toBe(3);
    expect(distanceToSegment({ x: 14, y: 3 }, from, to)).toBe(5);
    expect(distanceToSegment({ x: -3, y: -4 }, from, to)).toBe(5);
    expect(distanceToSegment({ x: 7, y: 0 }, from, to)).toBe(0);
  });

  it("is the distance to the point when the stretch has no length", () => {
    expect(distanceToSegment({ x: 3, y: 4 }, from, from)).toBe(5);
  });
});
