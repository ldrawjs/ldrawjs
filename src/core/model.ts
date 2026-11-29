/** A point or offset in LDraw space: LDU, with -Y pointing up. */
export type Vec3 = readonly [x: number, y: number, z: number];

/** A rotation as LDraw writes it on a type 1 line: row-major 3x3. */
export type Matrix3 = readonly [
  number, number, number,
  number, number, number,
  number, number, number,
];

export const ORIGIN: Vec3 = [0, 0, 0];
export const IDENTITY_ROTATION: Matrix3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];

/** One part placed in the model. Instances are immutable; edits replace them. */
export interface PartInstance {
  /** Unique within the document. Not stored in LDraw files. */
  readonly id: string;
  /** Part id in the library, e.g. "3001". */
  readonly part: string;
  /** LDraw colour code. */
  readonly color: number;
  readonly position: Vec3;
  readonly rotation: Matrix3;
  /**
   * Lines that followed this part in the file it was read from and that the
   * editor does not interpret (step markers, comments, loose geometry). They
   * are written back after the part, so that saving does not lose them.
   */
  readonly trailing?: readonly string[];
  /** The id of the group the part is in, if it is in one: the innermost. */
  readonly group?: string;
  /**
   * The building step the part is added in, counted from 1. Left out for a
   * part of the first step, which is every part of a model without steps.
   */
  readonly step?: number;
}

/** The building step a part is added in: 1 for a part that does not say. */
export function stepOf(part: { readonly step?: number }): number {
  return part.step ?? 1;
}

/**
 * Parts that are kept together: clicking one in the 3D view selects them
 * all. Groups are immutable, like parts.
 */
export interface PartGroup {
  /** Unique within the document. Not stored in LDraw files, which go by the name. */
  readonly id: string;
  /** Unique among the groups of a model. */
  readonly name: string;
  /** The id of the group this one sits in, if it is inside one. */
  readonly parent?: string;
}

/** What a caller supplies to place a part; the document assigns the id. */
export interface NewPart {
  readonly part: string;
  readonly color: number;
  readonly position?: Vec3;
  readonly rotation?: Matrix3;
  readonly trailing?: readonly string[];
  /**
   * The group to put the part in: one that comes with it (see
   * `ModelContent.groups`) or one already in the document.
   */
  readonly group?: string;
  /** The building step to add it in. Left out, it goes in the step the document is at; in a file, the first. */
  readonly step?: number;
}
