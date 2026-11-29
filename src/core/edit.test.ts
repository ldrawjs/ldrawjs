import { describe, expect, it } from "vitest";

import { copiesOf, moveChanges, pivotOf, rotateChanges, spinChanges, turningPoint, viewAxes } from "./edit";
import { anglesOf, axisRotation, placedBox, quarterTurns, unionBoxes, type Box } from "./geometry";
import { IDENTITY_ROTATION, type Matrix3, type PartInstance, type Vec3 } from "./model";

// Boxes of real parts, relative to their origins. Studs reach 4 LDU above the body.
const BOXES: Record<string, Box> = {
  "3001": { min: [-40, -4, -20], max: [40, 24, 20] }, // brick 2 x 4
  "3004": { min: [-20, -4, -10], max: [20, 24, 10] }, // brick 1 x 2
  "3005": { min: [-10, -4, -10], max: [10, 24, 10] }, // brick 1 x 1
};
const boxOf = (part: string) => BOXES[part] ?? null;

function part(id: string, partId: string, position: Vec3, rotation: Matrix3 = IDENTITY_ROTATION): PartInstance {
  return { id, part: partId, color: 4, position, rotation };
}

/** Applies changes and returns the parts as they would be afterwards. */
function applied(parts: PartInstance[], changes: Map<string, { position?: Vec3; rotation?: Matrix3 }>) {
  return parts.map((p) => ({ ...p, ...changes.get(p.id) }));
}

function groupBox(parts: PartInstance[]): Box {
  return unionBoxes(parts.map((p) => placedBox(BOXES[p.part]!, p.position, p.rotation)))!;
}

/** True when the box's sides are on stud lines. */
function onGrid(box: Box): boolean {
  return [box.min[0], box.max[0], box.min[2], box.max[2]].every((v) => Math.abs(v % 20) < 1e-6);
}

describe("moveChanges and copiesOf", () => {
  const parts = [part("a", "3001", [0, -24, 0]), part("b", "3005", [10, -48, 10])];

  it("moves every part by the same amount", () => {
    const after = applied(parts, moveChanges(parts, [20, -8, -40]));
    expect(after.map((p) => p.position)).toEqual([[20, -32, -40], [30, -56, -30]]);
  });

  it("copies parts with their colour and orientation, at an offset", () => {
    const turned = [part("a", "3004", [0, -24, 10], quarterTurns("y", 1))];
    expect(copiesOf(turned, [20, 0, 0])).toEqual([
      { part: "3004", color: 4, position: [20, -24, 10], rotation: quarterTurns("y", 1) },
    ]);
  });
});

describe("turningPoint", () => {
  it("is the middle of a part that is even both ways, or odd both ways", () => {
    expect(turningPoint(BOXES["3001"]!)).toEqual([0, 10, 0]);
    expect(turningPoint(BOXES["3005"]!)).toEqual([0, 10, 0]);
  });

  it("is a stud of a part that is odd one way and even the other", () => {
    // The 1 x 2 has no grid point at its middle; it turns about its first stud.
    const [x, , z] = turningPoint(BOXES["3004"]!);
    expect([x, z]).toEqual([-10, 0]);
  });
});

describe("rotateChanges", () => {
  const turn = quarterTurns("y", 1);

  it("turns a 2 x 4 in place", () => {
    const parts = [part("a", "3001", [0, -24, 0])];
    const [after] = applied(parts, rotateChanges(parts, turn, boxOf));
    expect(after!.position).toEqual([0, -24, 0]);
    expect(after!.rotation).toEqual(turn);
    expect(groupBox([after!])).toEqual({ min: [-20, -28, -40], max: [20, 0, 40] });
  });

  it("keeps a 1 x 2 on the grid, which turning about its middle would not", () => {
    // Sides on stud lines: x from -20 to 20, z from 0 to 20.
    const parts = [part("a", "3004", [0, -24, 10])];
    expect(onGrid(groupBox(parts))).toBe(true);
    const after = applied(parts, rotateChanges(parts, turn, boxOf));
    expect(onGrid(groupBox(after))).toBe(true);
  });

  it("returns to the start after four turns, for every part and axis", () => {
    for (const id of ["3001", "3004", "3005"]) {
      for (const axis of ["x", "y", "z"] as const) {
        const start = [part("a", id, [40, -24, 30])];
        let parts = start;
        for (let i = 0; i < 4; i++) parts = applied(parts, rotateChanges(parts, quarterTurns(axis, 1), boxOf));
        expect(parts[0]!.position, `${id} about ${axis}`).toEqual(start[0]!.position);
        expect(parts[0]!.rotation, `${id} about ${axis}`).toEqual(IDENTITY_ROTATION);
      }
    }
  });

  it("is undone by the opposite turn", () => {
    const start = [part("a", "3004", [0, -24, 10])];
    const there = applied(start, rotateChanges(start, quarterTurns("y", 1), boxOf));
    const back = applied(there, rotateChanges(there, quarterTurns("y", -1), boxOf));
    expect(back[0]!.position).toEqual(start[0]!.position);
    expect(back[0]!.rotation).toEqual(IDENTITY_ROTATION);
  });

  it("keeps a part resting at the same height when it is tipped over", () => {
    // A brick standing on the ground: its underside is at 0.
    const parts = [part("a", "3001", [0, -24, 0])];
    const after = applied(parts, rotateChanges(parts, quarterTurns("x", 1), boxOf));
    expect(groupBox(after).max[1]).toBe(0);
    // It is now lying on its side: 40 LDU tall instead of 28.
    expect(groupBox(after).min[1]).toBe(-40);
  });

  it("turns several parts as one rigid group", () => {
    // A 1 x 1 standing on one end of a 2 x 4.
    const parts = [part("a", "3001", [0, -24, 0]), part("b", "3005", [30, -48, 10])];
    const after = applied(parts, rotateChanges(parts, turn, boxOf));
    // The small brick is still on top of the big one, on the grid, at the same height.
    expect(after[1]!.position[1]).toBe(-48);
    const big = groupBox([after[0]!]);
    const small = groupBox([after[1]!]);
    expect(small.min[0]).toBeGreaterThanOrEqual(big.min[0]);
    expect(small.max[0]).toBeLessThanOrEqual(big.max[0]);
    expect(small.min[2]).toBeGreaterThanOrEqual(big.min[2]);
    expect(small.max[2]).toBeLessThanOrEqual(big.max[2]);
    expect(onGrid(small)).toBe(true);
  });

  it("turns about the part's origin when its shape is not known", () => {
    const parts = [part("a", "unknown", [30, -24, 10])];
    const [after] = applied(parts, rotateChanges(parts, turn, () => null));
    expect(after!.position).toEqual([30, -24, 10]);
    expect(after!.rotation).toEqual(turn);
  });

  it("changes nothing for no parts", () => {
    expect(rotateChanges([], turn, boxOf).size).toBe(0);
  });
});

describe("pivotOf", () => {
  it("is a stud-grid point of the first part, half way up it", () => {
    // A 2 x 4 has a corner between four studs at its middle; its body is 28 high with the studs.
    expect(pivotOf([part("a", "3001", [100, -24, 40])], boxOf)).toEqual([100, -14, 40]);
    // A 1 x 2 has no grid point at its middle: the centre of one of its studs.
    expect(pivotOf([part("a", "3004", [0, -24, 0])], boxOf)).toEqual([-10, -14, 0]);
  });

  it("goes with the part as it is turned", () => {
    const turned = part("a", "3004", [0, -24, 0], quarterTurns("y", 1));
    expect(pivotOf([turned], boxOf)).toEqual([0, -14, 10]);
  });

  it("is the first part's, whatever else is turning with it", () => {
    const parts = [part("a", "3001", [0, -24, 0]), part("b", "3005", [200, -24, 0])];
    expect(pivotOf(parts, boxOf)).toEqual(pivotOf([parts[0]!], boxOf));
  });

  it("is the part's origin when its box is not known, and nothing for no parts", () => {
    expect(pivotOf([part("a", "unknown", [5, 6, 7])], boxOf)).toEqual([5, 6, 7]);
    expect(pivotOf([], boxOf)).toBeNull();
  });
});

describe("spinChanges", () => {
  it("turns a part about a point by any angle, and leaves that point where it was", () => {
    const brick = part("a", "3001", [40, -24, 0]);
    const [turned] = applied([brick], spinChanges([brick], axisRotation("y", 30), [0, -24, 0]));
    // 40 along X, turned 30 degrees about the vertical through the origin.
    expect(turned!.position[0]).toBeCloseTo(40 * Math.cos(Math.PI / 6), 3);
    expect(turned!.position[1]).toBe(-24);
    expect(turned!.position[2]).toBeCloseTo(-40 * Math.sin(Math.PI / 6), 3);
    expect(anglesOf(turned!.rotation)).toEqual({ x: 0, y: 30, z: 0 });

    // A part at the pivot itself only turns.
    const there = part("b", "3005", [0, -24, 0]);
    expect(applied([there], spinChanges([there], axisRotation("x", 45), [0, -24, 0]))[0]!.position).toEqual([0, -24, 0]);
  });

  it("does not put a tipped part back on the floor, unlike a quarter turn", () => {
    const brick = part("a", "3001", [0, -24, 0]);
    const pivot = pivotOf([brick], boxOf)!;
    const [tipped] = applied([brick], spinChanges([brick], axisRotation("x", 90), pivot));
    // The pivot is half way up the brick, 10 below its origin; the origin went a quarter of the way round it.
    expect(tipped!.position).toEqual([0, -14, -10]);
    const [kept] = applied([brick], rotateChanges([brick], quarterTurns("x", 1), boxOf));
    expect(groupBox([kept!]).max[1]).toBe(0);
    expect(groupBox([tipped!]).max[1]).not.toBe(0);
  });

  it("turns several parts as one, keeping them the same way apart", () => {
    const parts = [part("a", "3001", [0, -24, 0]), part("b", "3005", [60, -48, 0])];
    const after = applied(parts, spinChanges(parts, axisRotation("y", 90), [0, -24, 0]));
    expect(after[0]!.position).toEqual([0, -24, 0]);
    expect(after[1]!.position).toEqual([0, -48, -60]);
    expect(after.map((p) => p.rotation)).toEqual([quarterTurns("y", 1), quarterTurns("y", 1)]);
  });

  it("comes back to where it started after turning all the way round in steps", () => {
    let parts = [part("a", "3001", [20, -24, 30], quarterTurns("y", 1)), part("b", "3004", [-40, -32, 10])];
    const start = parts;
    const pivot = pivotOf(parts, boxOf)!;
    for (let i = 0; i < 24; i++) parts = applied(parts, spinChanges(parts, axisRotation("z", 15), pivot));
    expect(parts).toEqual(start);
  });

  it("changes nothing for no parts", () => {
    expect(spinChanges([], axisRotation("y", 30), [0, 0, 0]).size).toBe(0);
  });
});

describe("viewAxes", () => {
  it("follows the grid axis the camera mostly looks along", () => {
    // Looking from the front (the camera looks towards +Z in LDraw): right is +X.
    expect(viewAxes({ x: 0.2, z: 0.9 })).toEqual({ forward: { x: 0, z: 1 }, right: { x: 1, z: 0 } });
    // From behind, everything is mirrored.
    expect(viewAxes({ x: -0.1, z: -1 })).toEqual({ forward: { x: 0, z: -1 }, right: { x: -1, z: 0 } });
    // From the left side, looking towards +X: right is towards the viewer's front, -Z.
    expect(viewAxes({ x: 1, z: 0.3 })).toEqual({ forward: { x: 1, z: 0 }, right: { x: 0, z: -1 } });
    expect(viewAxes({ x: -1, z: 0 })).toEqual({ forward: { x: -1, z: 0 }, right: { x: 0, z: 1 } });
  });
});
