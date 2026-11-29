/**
 * Where parts join by their studs.
 *
 * The parts library has a file for each part that lists its connectors:
 * studs, the holes studs go into, pins, clips and more (`connectors/<id>.json`,
 * described in the README of `ldrawjs-utils`). This module takes from such a
 * file what a brick is built with, studs and the holes for them, and answers
 * one question: a part is held near others, so where would it sit if its
 * studs and holes met theirs?
 *
 * The answer is looked for the way LeoCAD looks for it, which is described
 * in `review.md`: a stud and a hole are a pair when they are close together
 * as the user sees them, not when they are close on the floor. That is what
 * lets a stud on the side of a part, or under it, be built on like one on
 * top. This module knows nothing of cameras; whoever asks hands it a way of
 * putting a point of the model on the screen.
 *
 * Everything is in LDraw space: LDU, -Y up. Pins, axles, clips and hinges are
 * in the files too, and are not used yet.
 */

import { add, rotate, rotationAbout, subtract } from "./geometry";
import type { Matrix3, Vec3 } from "./model";

/** A stud, or the hole a stud goes into, at one place. */
export interface StudPoint {
  /** A stud (true), or the hole for one. */
  readonly male: boolean;
  /** For a stud, the middle of its base; for a hole, the middle of its open end. */
  readonly position: Vec3;
  /**
   * The way the shape runs from its position, as a unit vector: a stud
   * rises along it, a hole reaches into its part along it. A stud is in a
   * hole when the two are at the same position and run the same way.
   */
  readonly direction: Vec3;
  /**
   * The hole is the inside of a tube under a part, between its ordinary
   * holes. A stud fits, and the part then sits half a stud off from where
   * its ordinary holes would put it.
   */
  readonly tube?: true;
}

/** A stud or hole, and whatever names the part it belongs to. */
export interface Owned {
  readonly owner: string;
  readonly point: StudPoint;
}

/** A point on the screen, in pixels as CSS counts them. */
export interface PointXY {
  readonly x: number;
  readonly y: number;
}

/** A stud is this wide across, from its middle; so is the hole it goes into. */
const STUD_RADIUS = 6;
/** A stud stands this high on the face it rises from. */
const STUD_HEIGHT = 4;
/** Studs are this far apart; the points are kept in cubes of this size. */
const CELL = 20;
/** Directions that agree to this are the same direction. */
const SAME_WAY = 0.999;
/** Points this near each other are at the same place: a stud, and the hole that is on it. */
const SAME_PLACE = 0.1;

// The numbers below are LeoCAD's, as it had them in November 2026.

/** A stud and a hole this near each other on screen, in pixels, are meant for each other. */
const SCREEN_LIMIT = 12;
/** Another pair takes over from the one being held only when it is nearer by more than this, in pixels. */
const SWITCH_MARGIN = 3;
/** A part lets go of the stud it is on once the cursor is this far, in pixels, from where the stud put it. */
const RELEASE_RADIUS = 16;
/** No stud and hole further apart than this are looked at. */
const WORLD_LIMIT = 20;
/** A stud and a hole near each other on screen may still be this far apart along the line of sight, and no more. */
const DEPTH_LIMIT = 8;
/** On the face being pointed at, a stud this far from a hole still pulls it: across one stud, corner to corner. */
const FACE_LIMIT = Math.hypot(10, 10) + SAME_PLACE;
/** A point found by a ray is not exactly on the face it hit. */
const FACE_SLACK = 0.5;
/** How far from the point being pointed at the studs of a face are looked for. */
const FACE_REACH = 30;

function isNumbers(value: unknown, length: number): value is number[] {
  return Array.isArray(value) && value.length === length && value.every((n) => typeof n === "number" && Number.isFinite(n));
}

const near = (a: number, b: number) => Math.abs(a - b) < 0.01;

function dot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function scaled(v: Vec3, by: number): Vec3 {
  return [v[0] * by + 0, v[1] * by + 0, v[2] * by + 0];
}

/** Without the dust that adding and turning leave behind. */
function tidy(v: Vec3): Vec3 {
  return [Math.round(v[0] * 1e4) / 1e4 + 0, Math.round(v[1] * 1e4) / 1e4 + 0, Math.round(v[2] * 1e4) / 1e4 + 0];
}

function sameWay(a: Vec3, b: Vec3): boolean {
  return dot(a, b) >= SAME_WAY;
}

/** One stretch of a cylinder as the file has it: `[shape, radius, length]`. */
type Section = readonly [string, number, number];

function isSection(value: unknown): value is Section {
  return (
    Array.isArray(value) &&
    typeof value[0] === "string" &&
    typeof value[1] === "number" &&
    typeof value[2] === "number" &&
    Number.isFinite(value[2])
  );
}

/**
 * Which ends of a cylinder are a stud's base or a hole's opening: the end at
 * its position, the far end, both or neither.
 *
 * `["R", 6, 4]` and nothing more is a stud. A hole is entered at an end that
 * is not closed (`caps`) and is round or square with a stud's radius there,
 * however deep it goes on. The ordinary holes under a brick are written from
 * their open end; the hole inside a tube is written from its closed one, and
 * is entered at the far end.
 */
function studEnds(connector: Record<string, unknown>): { male: boolean; start: boolean; end: boolean; length: number } | null {
  // A shape that lies half to each side of its position is a pin or a hole for one.
  if (connector.kind !== "cyl" || connector.center === true) return null;
  const sections = connector.secs;
  if (!Array.isArray(sections) || sections.length === 0 || !sections.every(isSection)) return null;
  const first = sections[0] as Section;
  const last = sections[sections.length - 1] as Section;
  const length = (sections as Section[]).reduce((sum, section) => sum + section[2], 0);
  const caps = connector.caps;

  if (connector.gender === "M") {
    if (sections.length !== 1 || first[0] !== "R" || !near(first[1], STUD_RADIUS)) return null;
    // A stud stands on its closed end.
    return { male: true, start: caps !== "B", end: caps === "B", length };
  }
  if (connector.gender === "F") {
    const fits = (section: Section) => (section[0] === "R" || section[0] === "S") && near(section[1], STUD_RADIUS);
    const start = caps !== "A" && caps !== "two" && fits(first);
    const end = (caps === "A" || caps === "none") && fits(last);
    return start || end ? { male: false, start, end, length } : null;
  }
  return null;
}

/**
 * The studs and stud holes in a part's connectors file, relative to the
 * part. Anything that is not understood is left out: a file that is missing
 * or damaged gives a part that joins nothing, not an error.
 */
export function parseStuds(json: unknown): StudPoint[] {
  if (typeof json !== "object" || json === null) return [];
  const list = (json as { connectors?: unknown }).connectors;
  if (!Array.isArray(list)) return [];

  const points: StudPoint[] = [];
  for (const entry of list as unknown[]) {
    if (typeof entry !== "object" || entry === null) continue;
    const connector = entry as Record<string, unknown>;
    const ends = studEnds(connector);
    if (ends === null || !isNumbers(connector.pos, 3)) continue;
    const position = connector.pos as unknown as Vec3;
    // The orientation is a rotation, row by row; its columns are the shape's own axes.
    const ori = isNumbers(connector.ori, 9) ? connector.ori : [1, 0, 0, 0, 1, 0, 0, 0, 1];
    const x: Vec3 = [ori[0]!, ori[3]!, ori[6]!];
    const z: Vec3 = [ori[2]!, ori[5]!, ori[8]!];
    // A shape runs along the negative Y axis of its orientation.
    const along: Vec3 = [-ori[1]! + 0, -ori[4]! + 0, -ori[7]! + 0];
    const back = scaled(along, -1);
    const tube = connector.tube === true ? ({ tube: true } as const) : {};

    // `[countX, countZ, stepX, stepZ]`: the same shape in rows, the first at the position.
    const grid = isNumbers(connector.grid, 4) ? connector.grid : [1, 1, 0, 0];
    const [countX, countZ, stepX, stepZ] = grid as [number, number, number, number];
    for (let i = 0; i < countX; i++) {
      for (let j = 0; j < countZ; j++) {
        const start: Vec3 = [
          position[0] + x[0] * i * stepX + z[0] * j * stepZ,
          position[1] + x[1] * i * stepX + z[1] * j * stepZ,
          position[2] + x[2] * i * stepX + z[2] * j * stepZ,
        ];
        if (ends.start) points.push({ male: ends.male, position: start, direction: along, ...tube });
        // Seen from its far end the shape runs the other way.
        if (ends.end) {
          points.push({ male: ends.male, position: tidy(add(start, scaled(along, ends.length))), direction: back, ...tube });
        }
      }
    }
  }
  return points;
}

function moved(point: StudPoint, position: Vec3, direction: Vec3): StudPoint {
  return point.tube ? { male: point.male, position, direction, tube: true } : { male: point.male, position, direction };
}

/** The studs of a part as they are once it is turned and put somewhere. */
export function placeStuds(points: readonly StudPoint[], position: Vec3, rotation: Matrix3): StudPoint[] {
  return points.map((point) => moved(point, add(rotate(rotation, point.position), position), rotate(rotation, point.direction)));
}

/** The same points seen from another place: `origin` becomes zero. */
export function studsFrom(points: readonly StudPoint[], origin: Vec3): StudPoint[] {
  return points.map((point) => moved(point, subtract(point.position, origin), point.direction));
}

/** The way out of the face a stud or a hole is on: the way a stud rises, the way out of a hole. */
export function outOf(point: StudPoint): Vec3 {
  return point.male ? point.direction : scaled(point.direction, -1);
}

/**
 * The studs and holes of the parts of a model, kept so that those near a
 * place are found without looking at all of them.
 */
export class StudField {
  readonly #cells = new Map<string, Owned[]>();

  /** Adds the studs of one part, already placed. `owner` is whatever names that part. */
  add(owner: string, points: readonly StudPoint[]): void {
    for (const point of points) {
      const [x, y, z] = point.position;
      const key = `${Math.floor(x / CELL)},${Math.floor(y / CELL)},${Math.floor(z / CELL)}`;
      let cell = this.#cells.get(key);
      if (!cell) this.#cells.set(key, (cell = []));
      cell.push({ owner, point });
    }
  }

  /** Everything within `reach` of a place, along each of the three axes. */
  *near(place: Vec3, reach: number): Generator<Owned> {
    const from = place.map((value) => Math.floor((value - reach) / CELL)) as unknown as Vec3;
    const to = place.map((value) => Math.floor((value + reach) / CELL)) as unknown as Vec3;
    for (let x = from[0]; x <= to[0]; x++) {
      for (let y = from[1]; y <= to[1]; y++) {
        for (let z = from[2]; z <= to[2]; z++) {
          for (const owned of this.#cells.get(`${x},${y},${z}`) ?? []) {
            const at = owned.point.position;
            if (
              Math.abs(at[0] - place[0]) <= reach &&
              Math.abs(at[1] - place[1]) <= reach &&
              Math.abs(at[2] - place[2]) <= reach
            ) {
              yield owned;
            }
          }
        }
      }
    }
  }

  /**
   * Whether a stud already has a hole on it, or a hole a stud in it: a
   * connector of the other kind, of another part, at the same place and
   * running the same way. The parts named in `skip` do not count.
   */
  taken(owned: Owned, skip?: ReadonlySet<string>): boolean {
    const { point } = owned;
    for (const other of this.near(point.position, SAME_PLACE)) {
      if (other.point.male === point.male || other.owner === owned.owner || skip?.has(other.owner)) continue;
      if (sameWay(other.point.direction, point.direction)) return true;
    }
    return false;
  }
}

/** A face of a part that is being pointed at: one of its studs or holes, and where on it. */
export interface StudFace extends Owned {
  /** The point of the face's plane that is under the cursor. */
  readonly at: Vec3;
}

/**
 * The face of a part that is being pointed at, if it is one with studs on
 * it or holes in it: given as one of those, the nearest to the point.
 *
 * `point` is where the line of sight met the part and `ray` the way that
 * line runs. A stud's face is the one it rises from, and it is being pointed
 * at when the point is on that face or on a stud of it, seen from in front.
 * The holes under a part have no surface at their openings: looking up into
 * a part, the line of sight meets it somewhere inside, and that counts, as
 * the place where the line went through the plane of the openings. A stud
 * that is hollow is looked into the same way.
 */
export function studFace(field: StudField, owner: string, point: Vec3, ray: Vec3): StudFace | null {
  let best: StudFace | null = null;
  let nearest = Infinity;
  for (const owned of field.near(point, FACE_REACH)) {
    if (owned.owner !== owner) continue;
    const { male, position } = owned.point;
    const out = outOf(owned.point);
    const facing = dot(ray, out);
    // Seen from behind, or edge on.
    if (facing > -0.05) continue;
    const above = dot(subtract(point, position), out);
    if (above > (male ? STUD_HEIGHT : 0) + FACE_SLACK) continue;
    // On the face or a stud of it: straight down onto the plane. Behind it: back along the line of sight.
    const at = above < -FACE_SLACK ? add(point, scaled(ray, -above / facing)) : subtract(point, scaled(out, above));
    const from = subtract(at, position);
    const distance = dot(from, from);
    // Behind the face a stud is on there is the part itself, unless it is the inside of that stud.
    if (male && above < -FACE_SLACK && distance > (STUD_RADIUS + FACE_SLACK) ** 2) continue;
    if (distance < nearest) {
      nearest = distance;
      best = { ...owned, at };
    }
  }
  return best;
}

/** A stud or hole of what is being moved, relative to the origin it is moved by. */
export interface MovingStud extends Owned {
  /** Already on a stud or hole of another part that is moving with it. */
  readonly busy: boolean;
}

/**
 * The studs and holes of the parts being moved, ready to be matched. Those
 * that are on each other, a brick moved together with the plate under it,
 * are marked: they are no place to put anything else.
 */
export function movingStuds(points: readonly Owned[]): MovingStud[] {
  const among = new StudField();
  for (const { owner, point } of points) among.add(owner, [point]);
  return points.map((owned) => ({ ...owned, busy: among.taken(owned) }));
}

/**
 * How far out from a face the origin of a part has to be for the part's own
 * studs or holes to lie in the plane of the face's: a brick's holes on the
 * bases of the studs it is held over.
 *
 * `studs` are the part's, relative to its origin, turned the way it is.
 * `rest` is how far out the part's box alone would put it. A part can have
 * holes at more than one depth (a bracket has them under its plate and under
 * its foot); the depth nearest to `rest` is the one meant. A part with
 * nothing that fits the face rests against it.
 */
export function seatDepth(face: StudPoint, studs: readonly MovingStud[], rest: number): number {
  const out = outOf(face);
  let depth = rest;
  let off = Infinity;
  for (const { point } of studs) {
    if (point.male === face.male || !sameWay(point.direction, face.direction)) continue;
    const own = -dot(point.position, out);
    if (Math.abs(own - rest) < off) {
      off = Math.abs(own - rest);
      depth = own + 0;
    }
  }
  return depth;
}

/** How the 3D view looks at the model: what the matching needs to know of it. */
export interface SnapView {
  /** A point of the model on the screen, or null if it is not in view. */
  project(point: Vec3): PointXY | null;
  /** The way the camera looks, as a unit vector. */
  readonly direction: Vec3;
}

/**
 * What is remembered from one move of the cursor to the next, for as long
 * as a part is being dragged: the pair of stud and hole it is held by, and
 * where on the screen the cursor would be if it were exactly there. Until
 * the cursor has left that place by `radius`, the part stays.
 */
export interface SnapHold {
  field: StudField | null;
  /** Which of the moving studs, by its place in the list. */
  moving: number;
  target: Owned | null;
  centre: PointXY;
  radius: number;
}

export function newHold(): SnapHold {
  return { field: null, moving: -1, target: null, centre: { x: 0, y: 0 }, radius: RELEASE_RADIUS };
}

/** Whether a part is being held on a stud and the cursor has not yet left it. */
export function holding(hold: SnapHold, field: StudField, cursor: PointXY): boolean {
  return (
    hold.field === field &&
    hold.target !== null &&
    Math.hypot(cursor.x - hold.centre.x, cursor.y - hold.centre.y) < hold.radius
  );
}

/** Where a part goes to sit on studs. */
export interface StudSnap {
  /** How far from where it was proposed. */
  readonly move: Vec3;
  /** Which of the part's studs it was matched by, by its place in the list. */
  readonly moving: number;
  /** The stud or hole of the model that it was matched by. */
  readonly target: Owned;
  /** How many studs are in holes there. */
  readonly seated: number;
}

interface Candidate {
  readonly move: Vec3;
  readonly moving: number;
  readonly target: Owned;
  /** Between the stud and the hole on screen, in pixels. */
  readonly distance: number;
  /** One of the two is the hole inside a tube. */
  readonly tube: boolean;
  /** The pair the part is held by already. */
  readonly held: boolean;
  /** Where the stud of the part is on screen, and where the model's is. */
  readonly from: PointXY;
  readonly to: PointXY;
}

/**
 * How many studs would be in holes with the part moved by `move`, or null if
 * that place cannot be had: one of the studs or holes that would meet there
 * is in use already. That is what keeps a brick from being put, by its one
 * free hole, where its other holes would come down on studs that carry a
 * brick.
 */
export function seatedAt(
  studs: readonly MovingStud[],
  origin: Vec3,
  move: Vec3,
  field: StudField,
  skip?: ReadonlySet<string>,
): number | null {
  const met = new Set<Owned>();
  for (const stud of studs) {
    const at = add(add(stud.point.position, origin), move);
    for (const other of field.near(at, SAME_PLACE)) {
      if (other.point.male === stud.point.male || skip?.has(other.owner)) continue;
      if (!sameWay(other.point.direction, stud.point.direction)) continue;
      if (stud.busy || field.taken(other, skip)) return null;
      met.add(other);
    }
  }
  return met.size;
}

/**
 * Where a part that is held near others would sit with its studs in their
 * holes, or its holes on their studs; null if nowhere.
 *
 * `studs` are those of everything being moved, relative to `origin`, which
 * is where the part is proposed to be: where it is held, at the depth the
 * face under it asks for (`seatDepth`). `face` is the stud or hole that
 * stands for the face being pointed at (`studFace`), `cursor` where the
 * pointer is on screen, and `skip` the parts that are moving.
 *
 * A stud and a hole are a pair when they are of the two kinds, run the same
 * way, are both free, and are near each other: within a few pixels on screen
 * and not far apart along the line of sight, or, on the face being pointed
 * at, anywhere within a stud of each other, so that the whole of a studded
 * face pulls however far the view is zoomed in. The nearest pair on screen
 * says where the part goes.
 *
 * Two things are added to that. The pair a part is held by is kept until
 * the cursor has moved away from it (`hold`), so that the part does not
 * flicker between neighbours. And a place that puts a stud in a tube gives
 * way to an ordinary place that seats more studs: a brick over a plate goes
 * on square, while a plate held over one stud can still be centred on it.
 */
export function studSnap(
  studs: readonly MovingStud[],
  origin: Vec3,
  field: StudField,
  view: SnapView,
  face: Owned | null,
  cursor: PointXY,
  hold: SnapHold,
  skip?: ReadonlySet<string>,
): StudSnap | null {
  const kept = holding(hold, field, cursor);
  if (hold.field !== field) {
    hold.field = field;
    hold.target = null;
  }

  // Many pairs lead to the same place: every hole of a brick that sits squarely on another.
  const places = new Map<string, Candidate>();
  for (let index = 0; index < studs.length; index++) {
    const stud = studs[index]!;
    if (stud.busy) continue;
    const at = add(stud.point.position, origin);
    let from: PointXY | null | undefined;
    for (const target of field.near(at, WORLD_LIMIT)) {
      const there = target.point;
      if (there.male === stud.point.male || skip?.has(target.owner)) continue;
      if (!sameWay(there.direction, stud.point.direction)) continue;
      const apart = subtract(there.position, at);
      const inPlane = Math.abs(dot(apart, there.direction)) <= SAME_PLACE;
      const onFace =
        face !== null &&
        target.owner === face.owner &&
        inPlane &&
        sameWay(there.direction, face.point.direction) &&
        Math.abs(dot(subtract(there.position, face.point.position), there.direction)) <= SAME_PLACE &&
        dot(apart, apart) <= FACE_LIMIT * FACE_LIMIT;
      const held = kept && index === hold.moving && target === hold.target;
      // With nothing under the cursor, the pair being held says which plane is meant.
      const deepEnough = held && face === null ? inPlane : onFace || Math.abs(dot(apart, view.direction)) <= DEPTH_LIMIT;
      if (!deepEnough || dot(apart, apart) > WORLD_LIMIT * WORLD_LIMIT) continue;

      from ??= view.project(at);
      const to = from && view.project(there.position);
      if (!from || !to) continue;
      const distance = Math.hypot(to.x - from.x, to.y - from.y);
      if (!held && !onFace && distance >= SCREEN_LIMIT) continue;
      if (field.taken(target, skip)) continue;

      const move = tidy(apart);
      const key = move.join(",");
      const known = places.get(key);
      if (known && (known.held || (!held && known.distance <= distance))) continue;
      places.set(key, { move, moving: index, target, distance, tube: Boolean(stud.point.tube || there.tube), held, from, to });
    }
  }

  // The nearest of the ordinary places and the nearest of those in tubes that can be had.
  let plain: (Candidate & { seated: number }) | null = null;
  let tube: (Candidate & { seated: number }) | null = null;
  // The pair being held is nearer than it looks, by the margin another has to beat it by.
  const reach = (candidate: Candidate) => candidate.distance - (candidate.held ? SWITCH_MARGIN : 0);
  const sorted = [...places.values()].sort((a, b) => reach(a) - reach(b) || a.move[1] - b.move[1]);
  for (const candidate of sorted) {
    if (candidate.tube ? tube : plain) continue;
    const seated = seatedAt(studs, origin, candidate.move, field, skip);
    if (seated === null) continue;
    if (candidate.tube) tube = { ...candidate, seated };
    else plain = { ...candidate, seated };
    if (plain && tube) break;
  }

  let chosen = plain ?? tube;
  if (plain && tube && reach(tube) < reach(plain) && tube.seated >= plain.seated) chosen = tube;
  if (!chosen) {
    hold.target = null;
    return null;
  }

  if (!chosen.held) {
    hold.moving = chosen.moving;
    hold.target = chosen.target;
    // Where the cursor would be if the part were held exactly where it now sits.
    hold.centre = { x: cursor.x + chosen.to.x - chosen.from.x, y: cursor.y + chosen.to.y - chosen.from.y };
    // A part that jumped far to get here is not let go of at once.
    hold.radius = Math.max(RELEASE_RADIUS, chosen.distance + 4);
  }
  return { move: chosen.move, moving: chosen.moving, target: chosen.target, seated: chosen.seated };
}

/** The same studs with the part they belong to turned about its origin. */
export function turnStuds(studs: readonly MovingStud[], turn: Matrix3): MovingStud[] {
  return studs.map((stud) => ({
    ...stud,
    point: moved(stud.point, rotate(turn, stud.point.position), rotate(turn, stud.point.direction)),
  }));
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

/** A part is turned to face a stud by this much and no more: a quarter turn, and a little for rounding. */
const MOST_FACING = Math.PI / 2 + 0.01;

/**
 * The turn that brings a part round to a face it does not fit as it is
 * held: the smallest one that takes the way some hole of the part runs onto
 * the way the face's studs do (or a stud of the part onto the face's
 * holes). An upright brick held against a stud on the side of another is
 * laid on its back; a part held over a model that is built at a slant is
 * tipped to the same slant.
 *
 * Null when nothing of the part could be made to fit, when it already does,
 * or when it would take more than a quarter turn: a part that was turned
 * upside down on purpose is not turned back.
 */
export function facingTurn(studs: readonly MovingStud[], face: StudPoint): Matrix3 | null {
  let nearest: Vec3 | null = null;
  let agreement = -Infinity;
  for (const { point } of studs) {
    if (point.male === face.male) continue;
    const here = dot(point.direction, face.direction);
    if (here > agreement) {
      agreement = here;
      nearest = point.direction;
    }
  }
  if (!nearest || agreement >= SAME_WAY) return null;
  const angle = Math.acos(Math.max(-1, Math.min(1, agreement)));
  if (angle > MOST_FACING) return null;
  const axis = cross(nearest, face.direction);
  const length = Math.sqrt(dot(axis, axis));
  return rotationAbout(scaled(axis, 1 / length), angle);
}

/** A part is turned about a stud it is on by this much and no more, to seat more of its studs. */
const MOST_TURN = Math.PI / 4 + 0.001;
/** How far from the stud a part is on its other studs are looked at for that. */
const TURN_REACH = 40;

/** A part turned about the stud it sits on. */
export interface StudTurn {
  readonly rotation: Matrix3;
  /** Where its origin is after the turn. */
  readonly origin: Vec3;
  readonly seated: number;
}

/** How many pairs of stud and hole are tried as the one to swivel on: the nearest ones. */
const TURN_ANCHORS = 8;

/**
 * A turn that seats more of a part's studs than are seated where it has
 * just been put; null if there is none.
 *
 * One stud in one hole leaves a part free to swivel, and a brick dragged at
 * one angle onto a brick that lies at another sits by a single stud with the
 * rest of its holes between studs. Any of its holes could be on any of the
 * studs near it, and for each such pair, each of the part's other holes
 * beside that one, and each stud of the model as far from that stud, there
 * is a turn about the stud that brings the second two together. Of those
 * turns, by no more than an eighth of a turn either way, the one that seats
 * the most studs is taken; of two that seat as many, the one that moves
 * the part least from where it is held, and then the smaller.
 *
 * `studs` are the part's, relative to `origin`, where the part is now.
 * `grab` is the point of the part that is under the cursor, relative to the
 * same origin; no turn is offered that takes it further than `reach`.
 */
export function studTurn(
  studs: readonly MovingStud[],
  origin: Vec3,
  snap: StudSnap,
  field: StudField,
  grab: Vec3,
  reach: number,
  skip?: ReadonlySet<string>,
): StudTurn | null {
  const first = studs[snap.moving];
  if (!first) return null;
  const axis = snap.target.point.direction;
  const plane = dot(snap.target.point.position, axis);
  const fits = (owned: Owned, like: Owned) =>
    owned.owner === like.owner && owned.point.male === like.point.male && sameWay(owned.point.direction, axis);

  // The pairs the part could swivel on: its holes, and the studs of that face near each.
  const anchors: { stud: MovingStud; target: Owned; apart: number }[] = [];
  for (const stud of studs) {
    if (stud.busy || !fits(stud, first)) continue;
    const at = add(stud.point.position, origin);
    for (const target of field.near(at, WORLD_LIMIT)) {
      if (!fits(target, snap.target) || skip?.has(target.owner)) continue;
      if (Math.abs(dot(target.point.position, axis) - plane) > SAME_PLACE || field.taken(target, skip)) continue;
      const apart = subtract(target.point.position, at);
      anchors.push({ stud, target, apart: dot(apart, apart) });
    }
  }
  anchors.sort((a, b) => a.apart - b.apart);

  const held = add(origin, grab);
  let best: StudTurn | null = null;
  let score = [Infinity, Infinity];
  for (const { stud: anchor, target } of anchors.slice(0, TURN_ANCHORS)) {
    const centre = target.point.position;
    // With the anchor's hole on its stud, before any turn.
    const sat = add(origin, subtract(centre, add(anchor.point.position, origin)));
    const angles: number[] = [];
    for (const stud of studs) {
      if (stud === anchor || !fits(stud, anchor)) continue;
      const mine = subtract(stud.point.position, anchor.point.position);
      const length = Math.sqrt(dot(mine, mine));
      if (length <= SAME_PLACE || length > TURN_REACH + SAME_PLACE || Math.abs(dot(mine, axis)) > SAME_PLACE) continue;
      for (const other of field.near(centre, length + SAME_PLACE)) {
        if (other === target || !fits(other, target) || skip?.has(other.owner)) continue;
        const theirs = subtract(other.point.position, centre);
        if (Math.abs(dot(theirs, axis)) > SAME_PLACE) continue;
        if (Math.abs(Math.sqrt(dot(theirs, theirs)) - length) > SAME_PLACE) continue;
        const angle = Math.atan2(dot(axis, cross(mine, theirs)), dot(mine, theirs));
        if (Math.abs(angle) < 0.001 || Math.abs(angle) > MOST_TURN) continue;
        if (!angles.some((known) => Math.abs(known - angle) < 0.001)) angles.push(angle);
      }
    }
    for (const angle of angles) {
      const rotation = rotationAbout(axis, angle);
      // About the stud it sits on: the origin goes round it.
      const turned = tidy(add(centre, rotate(rotation, subtract(sat, centre))));
      const away = subtract(add(turned, rotate(rotation, grab)), held);
      const far = Math.sqrt(dot(away, away));
      if (far > reach) continue;
      const seated = seatedAt(turnStuds(studs, rotation), turned, [0, 0, 0], field, skip);
      if (seated === null || seated < 2 || seated <= snap.seated) continue;
      if (best && seated < best.seated) continue;
      const here = [far, Math.abs(angle)];
      if (best && seated === best.seated && (here[0]! > score[0]! + 1e-6 || (Math.abs(here[0]! - score[0]!) <= 1e-6 && here[1]! >= score[1]!))) continue;
      best = { rotation, origin: turned, seated };
      score = here;
    }
  }
  return best;
}
