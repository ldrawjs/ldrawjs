import { describe, expect, it } from "vitest";

import { parseStuds, placeStuds, StudField, studMates, studOnFace, studsFrom, type StudPoint } from "./connectors";
import { quarterTurns } from "./geometry";
import { IDENTITY_ROTATION, type Vec3 } from "./model";

/** A 2 x 4 brick, as the parts library has it. */
const BRICK_2X4 = {
  part: "3001",
  connectors: [
    { caps: "A", gender: "M", grid: [4, 2, 20, 20], kind: "cyl", pos: [-30, 0, -10], secs: [["R", 6, 4]] },
    { caps: "B", gender: "F", grid: [4, 2, 20, 20], kind: "cyl", pos: [-30, 24, -10], secs: [["R", 6, 20]] },
  ],
};

/** A 1 x 1 brick with a stud on one side, and the hole in the middle of that stud. */
const BRICK_SIDE_STUD = {
  connectors: [
    { caps: "A", gender: "M", kind: "cyl", ori: [1, 0, 0, 0, 0, -1, 0, 1, 0], pos: [0, 10, -10], secs: [["R", 6, 4]] },
    { caps: "A", gender: "M", kind: "cyl", pos: [0, 0, 0], secs: [["R", 6, 4]] },
    { caps: "B", gender: "F", kind: "cyl", ori: [1, 0, 0, 0, 0, 1, 0, -1, 0], pos: [0, 10, -14], secs: [["R", 4, 20]] },
    { caps: "B", gender: "F", kind: "cyl", pos: [0, 24, 0], secs: [["S", 6, 20]] },
  ],
};

/** A Technic brick: studs and stud holes, and a hole for a pin that is neither. */
const TECHNIC_BRICK = {
  connectors: [
    { caps: "A", gender: "M", grid: [2, 1, 20, 0], kind: "cyl", pos: [-10, 0, 0], secs: [["R", 6, 4]] },
    { caps: "B", gender: "F", grid: [2, 1, 20, 0], kind: "cyl", pos: [-10, 24, 0], secs: [["S", 6, 4]] },
    {
      caps: "none",
      center: true,
      gender: "F",
      kind: "cyl",
      ori: [1, 0, 0, 0, 0, 1, 0, -1, 0],
      pos: [0, 10, 0],
      secs: [["R", 8, 2], ["R", 6, 16], ["R", 8, 2]],
      slide: true,
    },
    { center: true, kind: "clp", length: 8, pos: [0, 4, -20], radius: 4 },
  ],
};

const UP: Vec3 = [0, -1, 0];
const brick = parseStuds(BRICK_2X4);

/** Where a part could go, as the origins alone. */
const origins = (...args: Parameters<typeof studMates>): Vec3[] => studMates(...args).map((mate) => mate.origin);

/** A model of one kind of part, at the places given. */
function fieldOf(points: readonly StudPoint[], places: Record<string, Vec3>): StudField {
  const field = new StudField();
  for (const [owner, position] of Object.entries(places)) field.add(owner, placeStuds(points, position, IDENTITY_ROTATION));
  return field;
}

describe("the studs of a part", () => {
  it("are read out of its connectors file, every place of a grid", () => {
    const studs = brick.filter((point) => point.male);
    const holes = brick.filter((point) => !point.male);
    expect(studs).toHaveLength(8);
    expect(holes).toHaveLength(8);
    // Studs on top, where the part's height is zero; holes at the bottom, 24 below.
    expect(studs.map((point) => point.position[1])).toEqual(Array(8).fill(0));
    expect(holes.map((point) => point.position[1])).toEqual(Array(8).fill(24));
    expect(studs.map((point) => `${point.position[0]},${point.position[2]}`)).toEqual([
      "-30,-10", "-30,10", "-10,-10", "-10,10", "10,-10", "10,10", "30,-10", "30,10",
    ]);
    // Both run upwards: the stud rises, the hole reaches up into the brick.
    expect(brick.every((point) => point.direction.join() === UP.join())).toBe(true);
  });

  it("point the way their orientation has them", () => {
    const [side, top] = parseStuds(BRICK_SIDE_STUD);
    // On the front of the brick, rising away from it.
    expect(side).toEqual({ male: true, position: [0, 10, -10], direction: [0, 0, -1] });
    expect(top!.direction).toEqual(UP);
  });

  it("are only studs and the holes for them", () => {
    // Not the hole in the middle of a stud, which takes a bar.
    expect(parseStuds(BRICK_SIDE_STUD).map((point) => point.male)).toEqual([true, true, false]);
    // Not the hole for a pin, nor a clip.
    const technic = parseStuds(TECHNIC_BRICK);
    expect(technic.map((point) => point.male)).toEqual([true, true, false, false]);
    expect(technic.every((point) => point.direction.join() === UP.join())).toBe(true);
  });

  it("leave out the hole inside a tube under the part", () => {
    // A 2 x 4 brick as the library has it since the tubes were added: three of them between the eight holes.
    const withTubes = {
      connectors: [
        ...BRICK_2X4.connectors,
        { caps: "A", gender: "F", grid: [3, 1, 20, 0], kind: "cyl", ori: [1, 0, 0, 0, -1, 0, 0, 0, -1], pos: [-20, 4, 0], secs: [["R", 6, 20]], tube: true },
      ],
    };
    expect(parseStuds(withTubes)).toEqual(parseStuds(BRICK_2X4));
  });

  it("are none for a file that is missing, empty or not what it should be", () => {
    for (const file of [null, undefined, "x", 3, {}, { connectors: "none" }, { part: "x", connectors: [] }]) {
      expect(parseStuds(file)).toEqual([]);
    }
    const damaged = {
      connectors: [
        null,
        { kind: "cyl", gender: "M", secs: [["R", 6, 4]] },
        { kind: "cyl", gender: "M", secs: [["R", 6, 4]], pos: [0, "0", 0] },
        { kind: "cyl", gender: "M", secs: [], pos: [0, 0, 0] },
        { kind: "cyl", gender: "X", secs: [["R", 6, 4]], pos: [0, 0, 0] },
        { kind: "cyl", gender: "M", secs: [["R", 6, 4]], pos: [5, 0, 0], ori: [1, 0], grid: [2, 2] },
      ],
    };
    // The last one is taken as far as it can be: upright, and once.
    expect(parseStuds(damaged)).toEqual([{ male: true, position: [5, 0, 0], direction: UP }]);
  });

  it("move and turn with the part", () => {
    // A quarter turn about the vertical, then up one brick and along.
    const placed = placeStuds(brick, [100, -24, 0], quarterTurns("y", 1));
    const studs = placed.filter((point) => point.male);
    // The row of four now runs along Z.
    expect(new Set(studs.map((point) => point.position[0])).size).toBe(2);
    expect(new Set(studs.map((point) => point.position[2])).size).toBe(4);
    expect(studs.every((point) => point.position[1] === -24 && point.direction.join() === UP.join())).toBe(true);

    // Tipped a quarter turn about X, the studs point along the ground.
    const tipped = placeStuds(brick, [0, 0, 0], quarterTurns("x", 1));
    expect(Math.abs(tipped[0]!.direction[2])).toBe(1);

    expect(studsFrom(placed, [100, -24, 0])[0]!.position[1]).toBe(0);
  });
});

describe("where a part meets the studs of a model", () => {
  /** One brick standing on the floor: its top is 24 up. */
  const model = fieldOf(brick, { a: [0, -24, 0] });

  it("is straight on top of a brick when held over it", () => {
    // Held a little off: the holes are pulled onto the studs.
    expect(origins(brick, model, { x: 3, z: -4 }, 10)[0]).toEqual([0, -48, 0]);
  });

  it("is the nearest of the places that fit", () => {
    // Nearer to one stud along: the brick overhangs by one.
    expect(origins(brick, model, { x: 13, z: 2 }, 10)[0]).toEqual([20, -48, 0]);
    // And by one across.
    expect(origins(brick, model, { x: 2, z: 14 }, 10)[0]).toEqual([0, -48, 20]);
    // Every place has a height: the nearest comes first, whatever its height.
    const all = origins(brick, model, { x: 13, z: 2 }, 10);
    expect(new Set(all.map((origin) => origin.join())).size).toBe(all.length);
  });

  it("is under a brick as well as on top of it", () => {
    // The studs of the part held meet the holes of the brick: one brick down from it.
    const mates = origins(brick, model, { x: 0, z: 0 }, 10);
    expect(mates).toContainEqual([0, -48, 0]);
    expect(mates).toContainEqual([0, 0, 0]);
  });

  it("is nowhere when no stud is within reach", () => {
    expect(origins(brick, model, { x: 200, z: 0 }, 10)).toEqual([]);
    // Eleven away from where it would fit, with a reach of ten.
    expect(origins(brick, fieldOf(brick, { a: [0, -24, 0] }), { x: 111, z: 0 }, 10)).toEqual([]);
    expect(origins([], model, { x: 0, z: 0 }, 10)).toEqual([]);
    expect(origins(brick, new StudField(), { x: 0, z: 0 }, 10)).toEqual([]);
  });

  it("does not join a part to the parts that are moving with it", () => {
    const two = fieldOf(brick, { a: [0, -24, 0], b: [0, -48, 0] });
    const withBoth = origins(brick, two, { x: 0, z: 0 }, 10);
    expect(withBoth).toContainEqual([0, -72, 0]);
    // The studs of the lower brick have the upper one on them: no place for another.
    expect(withBoth).not.toContainEqual([0, -48, 0]);
    const withoutB = origins(brick, two, { x: 0, z: 0 }, 10, new Set(["b"]));
    expect(withoutB).not.toContainEqual([0, -72, 0]);
    expect(withoutB).toContainEqual([0, -48, 0]);
  });

  it("offers no stud that already has something on it", () => {
    // Two bricks side by side, with a third across both: only what it leaves uncovered is free.
    const field = fieldOf(brick, { left: [0, -24, 0], right: [80, -24, 0], across: [40, -48, 0] });
    // A part with one hole under it, like a 1 x 1 brick, held over each kind of stud.
    const single: StudPoint[] = [{ male: false, position: [0, 24, 0], direction: UP }];
    // Over a stud of the left brick that the one across covers: that stud is no place
    // to go. The one on top of it, on the brick across, is.
    expect(origins(single, field, { x: 30, z: 10 }, 5)).toEqual([[30, -72, 10]]);
    // Over one that is still showing.
    expect(origins(single, field, { x: -30, z: 10 }, 5)).toEqual([[-30, -48, 10]]);
    // With the brick across picked up, what it covered is free again.
    expect(origins(single, field, { x: 30, z: 10 }, 5, new Set(["across"]))).toEqual([[30, -48, 10]]);

    const top = placeStuds(brick, [0, -24, 0], IDENTITY_ROTATION).find((point) => point.male)!;
    expect(field.taken({ ...top, position: [30, -24, 10] })).toBe(true);
    expect(field.taken({ ...top, position: [-30, -24, 10] })).toBe(false);
    // The brick that covers it does not count when it is the one being moved.
    expect(field.taken({ ...top, position: [30, -24, 10] }, new Set(["across"]))).toBe(false);
  });

  it("tells the studs on the face being pointed at from those elsewhere", () => {
    const [stud] = placeStuds(brick, [0, -24, 0], IDENTITY_ROTATION).filter((point) => point.male);
    // On the top face, beside the stud; on top of the stud itself; and anywhere else on that face.
    expect(studOnFace(stud!, [-25, -24, -5])).toBe(true);
    expect(studOnFace(stud!, [-30, -28, -10])).toBe(true);
    expect(studOnFace(stud!, [35, -24, 15])).toBe(true);
    // The top of a brick standing on this one, and the floor, are other faces.
    expect(studOnFace(stud!, [-30, -48, -10])).toBe(false);
    expect(studOnFace(stud!, [-30, 0, -10])).toBe(false);

    // A stud on the side of a part: the face is the side it sticks out of.
    const side = parseStuds(BRICK_SIDE_STUD)[0]!;
    expect(studOnFace(side, [3, 14, -10])).toBe(true);
    expect(studOnFace(side, [3, 14, 10])).toBe(false);
    // The hole under a part is on its underside.
    const hole = brick.find((point) => !point.male)!;
    expect(studOnFace(hole, [0, 24, 0])).toBe(true);
    expect(studOnFace(hole, [0, 0, 0])).toBe(false);
  });

  it("puts a part that reaches below its stud holes where the holes are, not where its box rests", () => {
    // A downward bracket: holes 8 below its origin, and a plate hanging 12 lower than that.
    const bracket = parseStuds({
      connectors: [
        { caps: "A", gender: "M", grid: [2, 1, 20, 0], kind: "cyl", pos: [-10, 0, 0], secs: [["R", 6, 4]] },
        { caps: "B", gender: "F", grid: [2, 1, 20, 0], kind: "cyl", pos: [-10, 8, 0], secs: [["S", 6, 4]] },
      ],
    });
    // A plate lying on the floor: its top, and its studs, 8 up.
    const plate = new StudField();
    plate.add("plate", placeStuds(brick.filter((point) => point.male), [0, -8, 0], IDENTITY_ROTATION));
    const [mate] = studMates(bracket, plate, { x: -18, z: 12 }, 10);
    // Its holes on the studs: its origin 8 above the plate's top, whatever hangs below.
    expect(mate!.origin).toEqual([-20, -16, 10]);
    expect(studOnFace(mate!.at, [-18, -8, 12])).toBe(true);
  });

  it("joins a stud only to a hole that faces it", () => {
    // A brick lying on its side has its holes facing sideways: nothing for an upright stud.
    const lying = new StudField();
    lying.add("a", placeStuds(brick, [0, -24, 0], quarterTurns("x", 1)));
    expect(origins(brick, lying, { x: 0, z: 0 }, 40)).toEqual([]);

    // Turned the same way, the part held fits it again.
    const turned = placeStuds(brick, [0, 0, 0], quarterTurns("x", 1));
    expect(origins(turned, lying, { x: 0, z: 0 }, 40).length).toBeGreaterThan(0);
  });

  it("puts a part on a stud that sticks out of the side of another", () => {
    // The side stud is 10 up the brick and rises towards -Z. A 1 x 1 held on its
    // side, its hole towards +Z, goes onto it.
    const side = new StudField();
    side.add("a", placeStuds(parseStuds(BRICK_SIDE_STUD), [0, -24, 0], IDENTITY_ROTATION));
    const held = placeStuds(parseStuds(BRICK_SIDE_STUD), [0, 0, 0], quarterTurns("x", 1));
    const hole = held.find((point) => !point.male)!;
    expect(hole.direction.map((value) => value + 0)).toEqual([0, 0, -1]);
    const mates = origins(held, side, { x: 0, z: -30 }, 10);
    // Its hole is at the stud: 14 up from the floor, at the front face of the other brick.
    const [x, y, z] = mates[0]!;
    expect([x + hole.position[0], y + hole.position[1], z + hole.position[2]]).toEqual([0, -14, -10]);
  });

  it("finds what is near in a large model without being given all of it", () => {
    const places: Record<string, Vec3> = {};
    for (let i = 0; i < 400; i++) places[`p${i}`] = [(i % 20) * 80, -24, Math.floor(i / 20) * 40];
    const large = fieldOf(brick, places);
    expect(origins(brick, large, { x: 803, z: 121 }, 10)[0]).toEqual([800, -48, 120]);
    // Of 6,400 points, the four studs and four holes around that place.
    expect([...large.near({ x: 800, z: 120 }, 10)].length).toBe(8);
  });
});
