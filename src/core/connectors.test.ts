import { describe, expect, it } from "vitest";

import {
  facingTurn,
  movingStuds,
  newHold,
  parseStuds,
  placeStuds,
  seatDepth,
  seatedAt,
  StudField,
  studFace,
  studSnap,
  studsFrom,
  studTurn,
  turnStuds,
  type MovingStud,
  type PointXY,
  type SnapView,
  type StudPoint,
} from "./connectors";
import { axisRotation, quarterTurns, rotate, rotationAbout } from "./geometry";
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

/** A 2 x 4 brick with the three tubes between its holes, as the library has it now. */
const BRICK_2X4_TUBES = {
  connectors: [
    ...BRICK_2X4.connectors,
    { caps: "A", gender: "F", grid: [3, 1, 20, 0], kind: "cyl", ori: [1, 0, 0, 0, -1, 0, 0, 0, -1], pos: [-20, 4, 0], secs: [["R", 6, 20]], tube: true },
  ],
};

/** A 2 x 2 plate: four studs, four holes, and the one tube in the middle. */
const PLATE_2X2 = {
  connectors: [
    { caps: "A", gender: "M", grid: [2, 2, 20, 20], kind: "cyl", pos: [-10, 0, -10], secs: [["R", 6, 4]] },
    { caps: "B", gender: "F", grid: [2, 2, 20, 20], kind: "cyl", pos: [-10, 8, -10], secs: [["R", 6, 4]] },
    { caps: "A", gender: "F", kind: "cyl", ori: [1, 0, 0, 0, -1, 0, 0, 0, -1], pos: [0, 4, 0], secs: [["R", 6, 4]], tube: true },
  ],
};

/** A 1 x 1 brick. */
const BRICK_1X1 = {
  connectors: [
    { caps: "A", gender: "M", kind: "cyl", pos: [0, 0, 0], secs: [["R", 6, 4]] },
    { caps: "B", gender: "F", kind: "cyl", pos: [0, 24, 0], secs: [["S", 6, 20]] },
  ],
};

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

  it("have a hole where it is entered, which is not always where it is written from", () => {
    // The hole inside a tube is written from its closed end, 4 below the top, and is 20 deep:
    // a stud goes in at the bottom of the brick, as it does into the ordinary holes.
    const tubes = parseStuds(BRICK_2X4_TUBES).filter((point) => point.tube);
    expect(tubes).toEqual([
      { male: false, position: [-20, 24, 0], direction: UP, tube: true },
      { male: false, position: [0, 24, 0], direction: UP, tube: true },
      { male: false, position: [20, 24, 0], direction: UP, tube: true },
    ]);
    expect(parseStuds(BRICK_2X4_TUBES).filter((point) => !point.tube)).toEqual(brick);

    // A hole that goes right through is entered from either side.
    const through = { connectors: [{ caps: "none", gender: "F", kind: "cyl", pos: [0, 8, 0], secs: [["R", 6, 8]] }] };
    expect(parseStuds(through)).toEqual([
      { male: false, position: [0, 8, 0], direction: UP },
      { male: false, position: [0, 0, 0], direction: [0, 1, 0] },
    ]);
    // One closed at both ends is not entered at all, and one that narrows is entered at the wide end only.
    const closed = { connectors: [{ caps: "two", gender: "F", kind: "cyl", pos: [0, 8, 0], secs: [["R", 6, 8]] }] };
    expect(parseStuds(closed)).toEqual([]);
    const narrowing = { connectors: [{ caps: "none", gender: "F", kind: "cyl", pos: [0, 8, 0], secs: [["R", 6, 4], ["R", 4, 4]] }] };
    expect(parseStuds(narrowing)).toHaveLength(1);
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

/** Looking straight down at the model, `scale` pixels to the LDU: X runs to the right, Z down the screen. */
function fromAbove(scale = 4): SnapView {
  return { project: (point) => ({ x: point[0] * scale, y: point[2] * scale }), direction: [0, 1, 0] };
}

/** Looking at the model from the front, level with it: X to the right, up on screen is up. */
function fromTheFront(scale = 4): SnapView {
  return { project: (point) => ({ x: point[0] * scale, y: point[1] * scale }), direction: [0, 0, 1] };
}

/** The studs of one part about to be put down, relative to its origin. */
function carried(points: readonly StudPoint[], owner = ""): MovingStud[] {
  return movingStuds(points.map((point) => ({ owner, point })));
}

const DOWN: Vec3 = [0, 1, 0];
const plate = parseStuds(PLATE_2X2);
const small = parseStuds(BRICK_1X1);
const withTubes = parseStuds(BRICK_2X4_TUBES);

describe("the face of a part that is pointed at", () => {
  const field = fieldOf(brick, { a: [0, 0, 0] });

  it("is its top when the point is on top of it, or on one of its studs", () => {
    expect(studFace(field, "a", [3, 0, 2], DOWN)?.point).toEqual({ male: true, position: [10, 0, 10], direction: UP });
    // On top of a stud, and on its side.
    expect(studFace(field, "a", [-30, -4, -10], DOWN)?.point.position).toEqual([-30, 0, -10]);
    expect(studFace(field, "a", [-24, -2, -10], [-0.7, 0.7, 0])?.point.position).toEqual([-30, 0, -10]);
  });

  it("says where on the face the cursor is", () => {
    // On top of a stud: the point of the face straight under it.
    expect(studFace(field, "a", [-28, -4, -9], DOWN)?.at).toEqual([-28, 0, -9]);
    // Inside the part, looked up into at a slant: where the line of sight came through the plane of the openings.
    const slant: Vec3 = [0.6, -0.8, 0];
    const into = studFace(field, "a", [22, 4, 8], slant)!;
    expect(into.at.map((value) => Math.round(value * 1000) / 1000)).toEqual([7, 24, 8]);
  });

  it("is the face a hollow stud stands on when the stud is looked into", () => {
    // The line of sight goes down the middle of the stud and meets the part well below its top.
    const hollow = fieldOf([{ male: true, position: [0, 0, 0], direction: UP }], { a: [0, 0, 0] });
    expect(studFace(hollow, "a", [1, 12, 0], DOWN)?.at).toEqual([1, 0, 0]);
    // Beside the stud, a point that far down is the side of the part.
    expect(studFace(hollow, "a", [9, 12, 0], DOWN)).toBeNull();
  });

  it("is not its top when the point is down its side", () => {
    expect(studFace(field, "a", [40, 12, 0], [-1, 0, 0])).toBeNull();
  });

  it("is its underside when it is looked up into", () => {
    // The line of sight meets the roof of the hollow, 20 above the openings.
    expect(studFace(field, "a", [8, 4, 8], UP)?.point).toEqual({ male: false, position: [10, 24, 10], direction: UP });
    // From above, a point inside the part and between its studs is on no face of it.
    expect(studFace(field, "a", [0, 4, 0], DOWN)).toBeNull();
  });

  it("is the side a stud sticks out of", () => {
    const side = fieldOf(parseStuds(BRICK_SIDE_STUD), { a: [0, 0, 0] });
    // On the flat of the front, and on the stud itself; looking at the front.
    expect(studFace(side, "a", [5, 20, -10], [0, 0, 1])?.point.direction).toEqual([0, 0, -1]);
    expect(studFace(side, "a", [2, 10, -14], [0, 0, 1])?.point.direction).toEqual([0, 0, -1]);
    // From above, the top.
    expect(studFace(side, "a", [0, -4, 0], DOWN)?.point.direction).toEqual(UP);
  });

  it("belongs to the part that was asked about", () => {
    expect(studFace(field, "b", [3, 0, 2], DOWN)).toBeNull();
  });
});

describe("how deep a part sits on a face", () => {
  const top: StudPoint = { male: true, position: [0, 0, 0], direction: UP };

  it("is where its holes are, not where its box ends", () => {
    // A brick: its holes are at its bottom, 24 below its origin, and so is its box.
    expect(seatDepth(top, carried(brick), 24)).toBe(24);
    // A part that reaches 16 below its holes: the holes say.
    expect(seatDepth(top, carried(small), 40)).toBe(24);
  });

  it("is the depth nearest to where the box would put it, of a part with holes at two", () => {
    const bracket = carried([
      { male: false, position: [0, 8, 0], direction: UP },
      { male: false, position: [0, 32, 20], direction: UP },
    ]);
    expect(seatDepth(top, bracket, 32)).toBe(32);
    expect(seatDepth(top, bracket, 10)).toBe(8);
  });

  it("is against the face for a part with nothing that fits it", () => {
    // Only studs of its own, and the face has studs.
    expect(seatDepth(top, carried(brick.filter((point) => point.male)), 24)).toBe(24);
  });

  it("is measured the way the face looks, for a face that is not on top", () => {
    const front: StudPoint = { male: true, position: [0, 10, -10], direction: [0, 0, -1] };
    // The brick tipped onto its back: its holes now open towards +Z, 24 from its origin.
    const tipped = carried(placeStuds(small, [0, 0, 0], quarterTurns("x", 1)));
    expect(tipped.find((stud) => !stud.point.male)!.point.direction).toEqual([0, 0, -1]);
    expect(seatDepth(front, tipped, 24)).toBe(24);
  });
});

describe("where a part meets the studs of a model", () => {
  const view = fromAbove();
  /** Where a part held at `origin` over the part `on` goes: its origin once it has snapped, or null. */
  function dropped(
    studs: readonly MovingStud[],
    origin: Vec3,
    field: StudField,
    on: string | null,
    options: { view?: SnapView; cursor?: PointXY; hold?: ReturnType<typeof newHold>; skip?: ReadonlySet<string> } = {},
  ): Vec3 | null {
    const looking = options.view ?? view;
    // What is pointed at: the top of the part named, straight under the origin.
    const face = on === null ? null : studFace(field, on, [origin[0], origin[1] + 24, origin[2]], looking.direction);
    const cursor = options.cursor ?? looking.project(origin)!;
    const snap = studSnap(studs, origin, field, looking, face, cursor, options.hold ?? newHold(), options.skip);
    return snap && [origin[0] + snap.move[0], origin[1] + snap.move[1], origin[2] + snap.move[2]];
  }

  it("is straight on top of a brick when held over it", () => {
    const field = fieldOf(brick, { a: [0, 0, 0] });
    expect(dropped(carried(brick), [3, -24, -2], field, "a")).toEqual([0, -24, 0]);
  });

  it("is the nearest of the places that fit", () => {
    const field = fieldOf(brick, { a: [0, 0, 0] });
    // Held one stud along and a little more: it sits one stud along.
    expect(dropped(carried(brick), [26, -24, 3], field, "a")).toEqual([20, -24, 0]);
    expect(dropped(carried(brick), [-12, -24, 13], field, "a")).toEqual([-20, -24, 20]);
  });

  it("pulls from anywhere on the face being pointed at, however far the view is zoomed in", () => {
    const field = fieldOf(brick, { a: [0, 0, 0] });
    // Nine units off is hundreds of pixels at this scale.
    expect(dropped(carried(brick), [9, -24, -9], field, "a", { view: fromAbove(40) })).toEqual([0, -24, 0]);
  });

  it("needs the two to be near each other on screen when no face is pointed at", () => {
    const field = fieldOf(small, { a: [0, 0, 0] });
    // Beside the brick, with the cursor over the floor: 2 units is 8 pixels, 4 units is 16.
    expect(dropped(carried(small), [2, -24, 0], field, null)).toEqual([0, -24, 0]);
    expect(dropped(carried(small), [4, -24, 0], field, null)).toBeNull();
  });

  it("does not reach far along the line of sight", () => {
    const field = fieldOf(small, { a: [0, 0, 0] });
    // Straight above the brick's stud as seen, and two bricks too high.
    expect(dropped(carried(small), [0, -72, 0], field, null)).toBeNull();
    expect(dropped(carried(small), [0, -30, 0], field, null)).toEqual([0, -24, 0]);
  });

  it("is under a brick as well as on top of it", () => {
    const field = fieldOf(brick, { a: [0, -24, 0] });
    // Held under it, looked at from below: its studs go into the holes above.
    const up: SnapView = { project: (point) => ({ x: point[0] * 4, y: point[2] * 4 }), direction: UP };
    const face = studFace(field, "a", [2, -20, 1], UP);
    expect(face?.point.male).toBe(false);
    const snap = studSnap(carried(brick), [2, 0, 1], field, up, face, up.project([2, 0, 1])!, newHold());
    expect(snap?.move).toEqual([-2, 0, -1]);
  });

  it("does not join a part to the parts that are moving with it", () => {
    // Two bricks, one on the other, dragged together over a third.
    const field = fieldOf(brick, { a: [0, 0, 0], lower: [200, -24, 0], upper: [200, -48, 0] });
    const pair = movingStuds([
      ...placeStuds(brick, [0, 0, 0], IDENTITY_ROTATION).map((point) => ({ owner: "lower", point })),
      ...placeStuds(brick, [0, -24, 0], IDENTITY_ROTATION).map((point) => ({ owner: "upper", point })),
    ]);
    // The studs of the lower one have the upper one on them.
    expect(pair.filter((stud) => stud.busy)).toHaveLength(16);
    const skip = new Set(["lower", "upper"]);
    expect(dropped(pair, [4, -24, 1], field, "a", { skip })).toEqual([0, -24, 0]);
    // Held where they already are, they are not pulled onto themselves.
    expect(dropped(pair, [203, -24, 0], field, null, { skip })).toBeNull();
  });

  it("offers no stud that already has something on it", () => {
    // A 2 x 4 with a 1 x 1 on one corner of it.
    const field = fieldOf(brick, { a: [0, 0, 0] });
    field.add("corner", placeStuds(small, [30, -24, 10], IDENTITY_ROTATION));
    // Another 1 x 1 held over that corner goes on top of the first, not into it.
    expect(dropped(carried(small), [29, -24, 11], field, "a")).not.toEqual([30, -24, 10]);
    expect(dropped(carried(small), [29, -48, 11], field, "corner")).toEqual([30, -48, 10]);
  });

  it("refuses a place where any of its holes would come down on a stud that is in use", () => {
    // LeoCAD's case: a 2 x 4, a 1 x 1 on its far corner, and a 1 x 2 brought along its top.
    const two: StudPoint[] = [
      { male: false, position: [-10, 24, 0], direction: UP },
      { male: false, position: [10, 24, 0], direction: UP },
    ];
    const field = fieldOf(brick, { a: [0, 0, 0] });
    field.add("corner", placeStuds(small, [30, -24, -10], IDENTITY_ROTATION));
    // One hole over a free stud, the other over the stud under the 1 x 1: not there.
    expect(seatedAt(carried(two), [20, -24, -10], [0, 0, 0], field)).toBeNull();
    // One stud along, both are free.
    expect(seatedAt(carried(two), [0, -24, -10], [0, 0, 0], field)).toBe(2);
    // Held near the bad place, it is not put there, and the good one is too far to be meant.
    expect(dropped(carried(two), [18, -24, -9], field, "a")).toBeNull();
    // Held between the two, it goes to the good one.
    expect(dropped(carried(two), [8, -24, -9], field, "a")).toEqual([0, -24, -10]);
  });

  it("joins a stud only to a hole that faces it", () => {
    const field = fieldOf(brick, { a: [0, 0, 0] });
    // Upside down, the part's holes open upwards: nothing to put on studs that point up.
    const upsideDown = carried(placeStuds(small, [0, 0, 0], quarterTurns("x", 2)));
    expect(dropped(upsideDown, [10, -28, 10], field, "a")).toBeNull();
  });

  it("puts a part on a stud that sticks out of the side of another", () => {
    const field = fieldOf(parseStuds(BRICK_SIDE_STUD), { a: [0, 0, 0] });
    const front = fromTheFront();
    // Tipped so that its hole faces the side stud, and held in front of the brick.
    const tipped = carried(placeStuds(small, [0, 0, 0], quarterTurns("x", 1)));
    const hole = tipped.find((stud) => !stud.point.male)!.point.position;
    for (const pointedAt of [[3, 18, -10], [1, 9, -14]] as Vec3[]) {
      // The flat of the front beside the stud, and the stud itself.
      const face = studFace(field, "a", pointedAt, front.direction)!;
      expect(face.point.direction).toEqual([0, 0, -1]);
      const origin: Vec3 = [4, 13, -10 - hole[2]];
      const snap = studSnap(tipped, origin, field, front, face, front.project(origin)!, newHold());
      expect(snap && [origin[0] + snap.move[0], origin[1] + snap.move[1], origin[2] + snap.move[2]]).toEqual([
        0 - hole[0],
        10 - hole[1],
        -10 - hole[2],
      ]);
    }
    // Upright, it has nothing that faces that stud.
    expect(studSnap(carried(small), [0, 10, -34], field, front, studFace(field, "a", [3, 18, -10], front.direction), { x: 0, y: 40 }, newHold())).toBeNull();
  });

  it("keeps hold of a stud until the cursor has left it, and lets a neighbour take over only when clearly nearer", () => {
    const field = fieldOf(brick, { a: [0, 0, 0] });
    const hold = newHold();
    // From far enough away that the next stud is closer than the cursor has to go to let go: a pixel to the LDU.
    const far = fromAbove(1);
    const at = (x: number) => dropped(carried(small), [x, -24, -10], field, "a", { hold, view: far });
    expect(at(-9)).toEqual([-10, -24, -10]);
    // Half way to the next stud and a little beyond: still on the first.
    expect(at(0.3)).toEqual([-10, -24, -10]);
    // Well beyond, the next one has it.
    expect(at(2)).toEqual([10, -24, -10]);
    // And coming back, that one is kept in its turn.
    expect(at(-0.3)).toEqual([10, -24, -10]);
    // Without a hold there is nothing to keep.
    expect(dropped(carried(small), [0.3, -24, -10], field, "a", { view: far })).toEqual([10, -24, -10]);
  });

  it("stays on a stud while the cursor slides off the face, at the height of that stud", () => {
    // LeoCAD's case: a brick raised on a tower keeps its height beyond the tower's edge.
    const field = fieldOf(small, { a: [0, 0, 0] });
    const hold = newHold();
    expect(dropped(carried(small), [1, -24, 0], field, "a", { hold })).toEqual([0, -24, 0]);
    // Off the brick: nothing is pointed at, and the cursor is 12 pixels from where the stud put the part.
    expect(dropped(carried(small), [3, -24, 0], field, null, { hold })).toEqual([0, -24, 0]);
    // Further, it lets go.
    expect(dropped(carried(small), [5, -24, 0], field, null, { hold })).toBeNull();
    // And a part that was never on the stud is not caught from that far.
    expect(dropped(carried(small), [2.5, -24, 0], field, null)).toEqual([0, -24, 0]);
    expect(dropped(carried(small), [3, -24, 0], field, null)).toBeNull();
  });

  it("puts a brick on square over a plate, though its tubes would fit half a stud off", () => {
    // A field of studs: nine 2 x 2 plates side by side.
    const places: Record<string, Vec3> = {};
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) places[`p${i}${j}`] = [i * 40, 0, j * 40];
    const field = fieldOf(plate, places);
    const moving = carried(withTubes);
    // Held exactly where its tubes are on studs: half a stud off, both ways.
    const snap = dropped(moving, [10, -24, 10], field, "p00");
    expect(snap).not.toEqual([10, -24, 10]);
    expect(snap![0] % 20 === 0 && snap![2] % 20 === 0).toBe(true);
    expect(seatedAt(moving, snap!, [0, 0, 0], field)).toBe(8);
  });

  it("centres a plate on a single stud by its tube, or corners it, as it is aimed", () => {
    const field = fieldOf(small, { a: [0, 0, 0] });
    const moving = carried(plate);
    // Held centred over the stud: the tube takes it.
    expect(dropped(moving, [1, -8, -1], field, "a")).toEqual([0, -8, 0]);
    // Held with a corner over the stud: that corner's hole takes it.
    expect(dropped(moving, [9, -8, 8], field, "a")).toEqual([10, -8, 10]);
  });

  it("finds what is near in a large model without being given all of it", () => {
    const field = new StudField();
    for (let i = 0; i < 2000; i++) field.add(`p${i}`, placeStuds(brick, [(i % 50) * 80, 0, Math.floor(i / 50) * 40], IDENTITY_ROTATION));
    expect([...field.near([0, 0, 0], 40)].length).toBeLessThan(40);
    expect(dropped(carried(brick), [1602, -24, 398], field, "p520")).toEqual([1600, -24, 400]);
  });
});

describe("a part turned to fit the studs it is held against", () => {
  const front: StudPoint = { male: true, position: [0, 10, -10], direction: [0, 0, -1] };
  const top: StudPoint = { male: true, position: [0, 0, 0], direction: UP };

  it("is laid on its back to face a stud on the side of another", () => {
    const turn = facingTurn(carried(small), front)!;
    // Its hole, which opened downwards and ran up, now runs the way the stud does.
    const hole = turnStuds(carried(small), turn).find((stud) => !stud.point.male)!.point;
    expect(hole.direction).toEqual([0, 0, -1]);
    // A quarter turn about X and nothing else: the part is not spun on the way.
    expect(turn).toEqual(rotationAbout([1, 0, 0], Math.PI / 2));
  });

  it("is left alone when it fits as it is, and when it has nothing that could", () => {
    expect(facingTurn(carried(small), top)).toBeNull();
    expect(facingTurn(carried(small.filter((point) => point.male)), top)).toBeNull();
  });

  it("is tipped to the slant of what it is held over", () => {
    const slant = rotate(axisRotation("x", 30), UP);
    const turn = facingTurn(carried(small), { male: true, position: [0, 0, 0], direction: slant })!;
    const hole = turnStuds(carried(small), turn).find((stud) => !stud.point.male)!.point;
    expect(hole.direction.map((value) => Math.round(value * 1e6) / 1e6)).toEqual(slant.map((value) => Math.round(value * 1e6) / 1e6));
  });

  it("is not turned back when it was turned upside down", () => {
    const upsideDown = carried(placeStuds(small, [0, 0, 0], quarterTurns("x", 2)));
    expect(facingTurn(upsideDown, top)).toBeNull();
  });

  it("swivels on the stud it sits on to seat the rest of its studs", () => {
    // A 2 x 4 lying at 30 degrees, and another brought over it square: LeoCAD's case.
    const askew = axisRotation("y", 30);
    const field = new StudField();
    field.add("a", placeStuds(brick, [0, 0, 0], askew));
    const moving = carried(brick);
    const view: SnapView = { project: (point) => ({ x: point[0] * 4, y: point[2] * 4 }), direction: [0, 1, 0] };
    const origin: Vec3 = [2, -24, 1];
    const face = studFace(field, "a", [2, 0, 1], [0, 1, 0]);
    const snap = studSnap(moving, origin, field, view, face, view.project(origin)!, newHold())!;
    // By one stud, as it is held.
    expect(snap.seated).toBe(1);
    const sat: Vec3 = [origin[0] + snap.move[0], origin[1] + snap.move[1], origin[2] + snap.move[2]];
    const turned = studTurn(moving, sat, snap, field, [0, 0, 0], 20)!;
    expect(turned.seated).toBe(8);
    expect(turned.origin.map((value) => Math.round(value * 100) / 100 + 0)).toEqual([0, -24, 0]);
    expect(turned.rotation.map((value) => Math.round(value * 1e4) / 1e4 + 0)).toEqual(askew.map((value) => Math.round(value * 1e4) / 1e4 + 0));
  });

  it("does not swivel when that would seat no more than it has", () => {
    const field = fieldOf(brick, { a: [0, 0, 0] });
    const moving = carried(brick);
    const view: SnapView = { project: (point) => ({ x: point[0] * 4, y: point[2] * 4 }), direction: [0, 1, 0] };
    const origin: Vec3 = [1, -24, 1];
    const snap = studSnap(moving, origin, field, view, studFace(field, "a", [1, 0, 1], [0, 1, 0]), view.project(origin)!, newHold())!;
    expect(snap.seated).toBe(8);
    expect(studTurn(moving, [0, -24, 0], snap, field, [0, 0, 0], 20)).toBeNull();
    // Nor when it would take the point the part is held by too far.
    const askew = new StudField();
    askew.add("a", placeStuds(brick, [0, 0, 0], axisRotation("y", 30)));
    const single = studSnap(moving, [2, -24, 1], askew, view, studFace(askew, "a", [2, 0, 1], [0, 1, 0]), view.project([2, -24, 1])!, newHold())!;
    expect(studTurn(moving, [2 + single.move[0], -24, 1 + single.move[2]], single, askew, [0, 0, 0], 0.5)).toBeNull();
  });
});
