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
 * Everything is in LDraw space: LDU, -Y up. Pins, axles, clips and hinges are
 * in the files too, and are not used yet.
 */

import { add, rotate, subtract, type PointXZ } from "./geometry";
import type { Matrix3, Vec3 } from "./model";

/** A stud, or the hole a stud goes into, at one place. */
export interface StudPoint {
  /** A stud (true), or the hole for one. */
  readonly male: boolean;
  readonly position: Vec3;
  /**
   * The way the shape runs from its position, as a unit vector: a stud
   * rises along it, a hole reaches into its part along it. A stud is in a
   * hole when the two are at the same position and run the same way.
   */
  readonly direction: Vec3;
}

/** A stud is this wide across, from its middle; so is the hole it goes into. */
const STUD_RADIUS = 6;
/** Studs are this far apart; the points are kept in squares of this size. */
const CELL = 20;
/** Directions that agree to this are the same direction. */
const SAME_WAY = 0.999;

function isNumbers(value: unknown, length: number): value is number[] {
  return Array.isArray(value) && value.length === length && value.every((n) => typeof n === "number" && Number.isFinite(n));
}

const near = (a: number, b: number) => Math.abs(a - b) < 0.01;

/**
 * Whether a cylinder is a stud or the hole for one, going by its first
 * stretch: `["R", 6, 4]` is a stud, and a hole starts round or square with
 * the same radius however deep it goes on.
 */
function studKind(connector: Record<string, unknown>): boolean | null {
  // A shape that lies half to each side of its position is a pin or a hole for one.
  if (connector.kind !== "cyl" || connector.center === true) return null;
  const sections = connector.secs;
  if (!Array.isArray(sections) || sections.length === 0) return null;
  const first: unknown = sections[0];
  if (!Array.isArray(first) || typeof first[1] !== "number" || !near(first[1], STUD_RADIUS)) return null;
  if (connector.gender === "M") return sections.length === 1 && first[0] === "R" ? true : null;
  if (connector.gender === "F") return first[0] === "R" || first[0] === "S" ? false : null;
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
    const male = studKind(connector);
    if (male === null || !isNumbers(connector.pos, 3)) continue;
    const position = connector.pos as unknown as Vec3;
    // The orientation is a rotation, row by row; its columns are the shape's own axes.
    const ori = isNumbers(connector.ori, 9) ? connector.ori : [1, 0, 0, 0, 1, 0, 0, 0, 1];
    const x: Vec3 = [ori[0]!, ori[3]!, ori[6]!];
    const z: Vec3 = [ori[2]!, ori[5]!, ori[8]!];
    // A shape runs along the negative Y axis of its orientation.
    const direction: Vec3 = [-ori[1]! + 0, -ori[4]! + 0, -ori[7]! + 0];

    // `[countX, countZ, stepX, stepZ]`: the same shape in rows, the first at the position.
    const grid = isNumbers(connector.grid, 4) ? connector.grid : [1, 1, 0, 0];
    const [countX, countZ, stepX, stepZ] = grid as [number, number, number, number];
    for (let i = 0; i < countX; i++) {
      for (let j = 0; j < countZ; j++) {
        points.push({
          male,
          direction,
          position: [
            position[0] + x[0] * i * stepX + z[0] * j * stepZ,
            position[1] + x[1] * i * stepX + z[1] * j * stepZ,
            position[2] + x[2] * i * stepX + z[2] * j * stepZ,
          ],
        });
      }
    }
  }
  return points;
}

/** The studs of a part as they are once it is turned and put somewhere. */
export function placeStuds(points: readonly StudPoint[], position: Vec3, rotation: Matrix3): StudPoint[] {
  return points.map((point) => ({
    male: point.male,
    position: add(rotate(rotation, point.position), position),
    direction: rotate(rotation, point.direction),
  }));
}

/** The same points seen from another place: `origin` becomes zero. */
export function studsFrom(points: readonly StudPoint[], origin: Vec3): StudPoint[] {
  return points.map((point) => ({ ...point, position: subtract(point.position, origin) }));
}

interface Owned {
  readonly owner: string;
  readonly point: StudPoint;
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
      const key = `${Math.floor(point.position[0] / CELL)},${Math.floor(point.position[2] / CELL)}`;
      let cell = this.#cells.get(key);
      if (!cell) this.#cells.set(key, (cell = []));
      cell.push({ owner, point });
    }
  }

  /** Everything within `reach` of a place on the ground plane, along X and along Z. */
  *near(place: PointXZ, reach: number): Generator<Owned> {
    const fromX = Math.floor((place.x - reach) / CELL);
    const toX = Math.floor((place.x + reach) / CELL);
    const fromZ = Math.floor((place.z - reach) / CELL);
    const toZ = Math.floor((place.z + reach) / CELL);
    for (let x = fromX; x <= toX; x++) {
      for (let z = fromZ; z <= toZ; z++) {
        for (const owned of this.#cells.get(`${x},${z}`) ?? []) {
          const [px, , pz] = owned.point.position;
          if (Math.abs(px - place.x) <= reach && Math.abs(pz - place.z) <= reach) yield owned;
        }
      }
    }
  }
}

/**
 * Where a part could sit so that one of its studs or holes meets one of the
 * model's.
 *
 * `moving` is the part's studs relative to its origin, turned the way the
 * part is. `free` is where its origin would be if nothing pulled at it.
 * Returned are the origins that put a stud in a hole, or a hole on a stud,
 * no further than `reach` from `free` along X and along Z, the nearest
 * first. The parts named in `skip` are not joined to: the ones being moved.
 *
 * Height is not looked at here. A stud two bricks down is as good a match as
 * the one on top; whoever asks knows what the part would rest on.
 */
export function studMates(
  moving: readonly StudPoint[],
  field: StudField,
  free: PointXZ,
  reach: number,
  skip?: ReadonlySet<string>,
): Vec3[] {
  const found = new Map<string, { origin: Vec3; distance: number }>();
  for (const mine of moving) {
    // Where this stud is while the part is at `free`: its mate has to be near there.
    const place = { x: free.x + mine.position[0], z: free.z + mine.position[2] };
    for (const { owner, point } of field.near(place, reach)) {
      if (point.male === mine.male || skip?.has(owner)) continue;
      const [dx, dy, dz] = point.direction;
      const sameWay = dx * mine.direction[0] + dy * mine.direction[1] + dz * mine.direction[2];
      if (sameWay < SAME_WAY) continue;

      const origin = subtract(point.position, mine.position);
      // Many pairs lead to the same place: every hole of a brick that sits squarely on another.
      const key = origin.map((value) => Math.round(value * 100)).join(",");
      if (found.has(key)) continue;
      const distance = Math.hypot(origin[0] - free.x, origin[2] - free.z);
      found.set(key, { origin: origin.map((value) => Math.round(value * 1e4) / 1e4 + 0) as unknown as Vec3, distance });
    }
  }
  // The nearest first; of two as near, the higher one (-Y is up), so that what comes out does not depend on the order things were found in.
  return [...found.values()]
    .sort((a, b) => a.distance - b.distance || a.origin[1] - b.origin[1])
    .map((candidate) => candidate.origin);
}
