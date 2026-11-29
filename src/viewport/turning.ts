/**
 * Turning parts by dragging: how far a drag across the screen turns them.
 * Plain arithmetic, apart from the scene it is used in.
 */

/** A point or a direction on the screen, in pixels: X to the right, Y down. */
export interface ScreenPoint {
  readonly x: number;
  readonly y: number;
}

/** With the step key held, parts turn by whole multiples of this many degrees. */
export const TURN_STEP = 15;

/**
 * The angle a drag turns by, in degrees.
 *
 * A ring is taken hold of at a point, and dragged the way the ring runs
 * there on the screen (`along`, of length one). Only that much of the drag
 * counts: pulling away from the ring, across it, turns nothing. A ring's
 * radius of travel is one radian, whichever way the ring faces, so the part
 * keeps up with the hand when the ring is seen face on, and still turns
 * steadily when it is seen from its edge and is no more than a line.
 */
export function turnOfDrag(drag: ScreenPoint, along: ScreenPoint, pixelsPerRadian: number): number {
  if (!(pixelsPerRadian > 0)) return 0;
  const travelled = drag.x * along.x + drag.y * along.y;
  return (travelled / pixelsPerRadian) * (180 / Math.PI);
}

/** An angle brought to the nearest whole multiple of a step. */
export function inSteps(degrees: number, step: number): number {
  return Math.round(degrees / step) * step + 0;
}

/** How far a point is from a stretch of line between two others. */
export function distanceToSegment(point: ScreenPoint, from: ScreenPoint, to: ScreenPoint): number {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const length = dx * dx + dy * dy;
  // How far along the stretch the nearest place is: 0 at one end, 1 at the other.
  const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((point.x - from.x) * dx + (point.y - from.y) * dy) / length));
  return Math.hypot(point.x - (from.x + t * dx), point.y - (from.y + t * dy));
}
