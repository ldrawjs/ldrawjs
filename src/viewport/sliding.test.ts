import { describe, expect, it } from "vitest";

import { alongLine, inMoveSteps, onPlane } from "./sliding";

const close = (value: number | null, to: number) => expect(value).toBeCloseTo(to, 6);

describe("where on an arrow the cursor is", () => {
  it("is the point of the arrow nearest to the line of sight", () => {
    // Looking straight down from above X = 30: thirty along the X axis.
    close(alongLine([30, -100, 5], [0, 1, 0], [0, 0, 0], [1, 0, 0]), 30);
    // An arrow that starts somewhere else is measured from there.
    close(alongLine([30, -100, 5], [0, 1, 0], [10, 0, 0], [1, 0, 0]), 20);
  });

  it("follows the cursor when the arrow is seen at a slant", () => {
    const slant = Math.SQRT1_2;
    // From the front and above, looking down and back: the line of sight passes over X = -12.
    close(alongLine([-12, -50, -50], [0, slant, slant], [0, 0, 0], [1, 0, 0]), -12);
    // The arrow that points up, seen from the side.
    close(alongLine([0, -40, -80], [0, 0, 1], [0, 0, 0], [0, -1, 0]), 40);
  });

  it("is nowhere when the arrow is seen end on", () => {
    expect(alongLine([0, 0, -80], [0, 0, 1], [0, 0, 0], [0, 0, 1])).toBeNull();
  });
});

describe("where on a plane the cursor is", () => {
  it("is where the line of sight meets it", () => {
    const slant = Math.SQRT1_2;
    // The floor through the origin, looked at from above and in front.
    const at = onPlane([7, -50, -50], [0, slant, slant], [0, 0, 0], [0, 1, 0])!;
    expect(at.map((value) => Math.round(value * 1e6) / 1e6 + 0)).toEqual([7, 0, 0]);
  });

  it("is nowhere when the plane is seen edge on, or is behind the eye", () => {
    expect(onPlane([0, -50, 0], [0, 0, 1], [0, 0, 0], [0, 1, 0])).toBeNull();
    expect(onPlane([0, -50, 0], [0, -1, 0], [0, 0, 0], [0, 1, 0])).toBeNull();
  });
});

describe("a distance moved by a handle", () => {
  it("goes by one step across the floor and by another up and down", () => {
    expect(inMoveSteps([27, -13, -8], 20, 8)).toEqual([20, -16, 0]);
    expect(inMoveSteps([9, 3, 11], 10, 4)).toEqual([10, 4, 10]);
  });

  it("is left as it is where there is no step", () => {
    expect(inMoveSteps([2.5, 1.5, 0], 0, 0)).toEqual([2.5, 1.5, 0]);
  });
});
