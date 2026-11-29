/**
 * Reading and writing LDraw model files (`.ldr`, `.mpd`).
 *
 * The editor understands one thing in such a file: lines of type 1, each of
 * which places a part. Everything else at the top level of the model is kept
 * as text and written back in the same place: the header becomes the model's
 * preamble, and any other line stays attached to the part it followed.
 *
 * Groups are the one exception. LDraw itself has no way to write them, so
 * they are stored the way LeoCAD stores them, which LeoCAD can then read:
 * `0 !LEOCAD GROUP BEGIN <name>` before the parts of a group and
 * `0 !LEOCAD GROUP END` after them, one pair inside another for a group
 * inside a group. A group is told apart by its name.
 *
 * BrickLink Studio keeps its models in a dialect of its own, which it also
 * hands out with an `.ldr` name: a part is placed by a line of type 11, which
 * is a type 1 line with three more fields after the colour (an id for the
 * part and two settings of Studio's). Those lines are read as the type 1
 * lines they amount to, and written back as such.
 *
 * An `.mpd` file can hold several models that refer to each other. The
 * editor has no sub-models, so they are merged into one flat list of parts
 * on the way in, each part ending up where the nesting put it.
 */

import { add, clean, multiply, rotate } from "./geometry";
import { stepOf, type Matrix3, type NewPart, type PartGroup, type PartInstance, type Vec3 } from "./model";

/** What opening a file gives. */
export interface ParsedModel {
  /** The model's name: the file name, or the name of the main model of an `.mpd`. */
  readonly name: string;
  readonly preamble: readonly string[];
  readonly parts: readonly NewPart[];
  /** The groups the parts are in; a part names its group by the id given here. */
  readonly groups: readonly PartGroup[];
  /** How many references to sub-models were merged in. */
  readonly mergedSubmodels: number;
  /** Lines inside sub-models that could not be kept (anything but parts). */
  readonly droppedLines: number;
}

/** Colour codes meaning "the colour of whoever refers to me". */
const INHERIT = 16;
/** Deeper nesting than this is taken to be a model that contains itself. */
const MAX_DEPTH = 32;

interface Reference {
  readonly color: number;
  readonly position: Vec3;
  readonly rotation: Matrix3;
  /** As written, e.g. `3001.dat` or `Wheel Assembly.ldr`. */
  readonly file: string;
}

/**
 * Reads a line that places a part or a sub-model: type 1, or Studio's type
 * 11. Null if the line is anything else, or malformed.
 */
function parseReference(line: string): Reference | null {
  const match =
    /^\s*1\s+(\S+)((?:\s+\S+){12})\s+(.+?)\s*$/.exec(line) ??
    // Studio: the colour, then an id and two settings, then what a type 1 line has.
    /^\s*11\s+(\S+)(?:\s+\S+){3}((?:\s+\S+){12})\s+(.+?)\s*$/.exec(line);
  if (!match) return null;
  // Number() also reads the 0x2RRGGBB form of a direct colour.
  const color = Number(match[1]);
  const numbers = match[2]!.trim().split(/\s+/).map(Number);
  if (!Number.isFinite(color) || numbers.some((value) => !Number.isFinite(value))) return null;
  const [x, y, z, ...matrix] = numbers as [number, number, number, ...number[]];
  return { color, position: [x, y, z], rotation: matrix as unknown as Matrix3, file: match[3]! };
}

/** File names are compared without regard to case or to which slash they use. */
function fileKey(name: string): string {
  return name.trim().replace(/\\/g, "/").toLowerCase();
}

/** `3001.dat` -> `3001`; `s\3001s01.dat` -> `s/3001s01`. */
function partId(file: string): string {
  return fileKey(file).replace(/\.dat$/, "");
}

/** Splits a file into its models. A plain `.ldr` is a single, unnamed one. */
function splitModels(lines: string[]): { name: string | null; lines: string[] }[] {
  const models: { name: string | null; lines: string[] }[] = [];
  let current: { name: string | null; lines: string[] } | null = null;
  let skipping = false;
  for (const line of lines) {
    const file = /^\s*0\s+FILE\s+(.+?)\s*$/.exec(line);
    if (file) {
      current = { name: file[1]!, lines: [] };
      models.push(current);
      skipping = false;
    } else if (/^\s*0\s+NOFILE\b/.test(line)) {
      skipping = true;
    } else if (/^\s*0\s+!DATA\b/.test(line)) {
      // An embedded image or the like: not a model, and not ours to edit.
      skipping = true;
    } else if (!skipping) {
      if (!current) {
        current = { name: null, lines: [] };
        models.push(current);
      }
      current.lines.push(line);
    }
  }
  return models;
}

const GROUP_BEGIN = /^\s*0\s+!LEOCAD\s+GROUP\s+BEGIN\s+(.+?)\s*$/;
const GROUP_END = /^\s*0\s+!LEOCAD\s+GROUP\s+END\b/;
/** The end of a building step. `ROTSTEP` is LPub's, and says how to turn the picture of the step as well. */
const STEP = /^\s*0\s+(STEP|ROTSTEP)\b/;

/** Reads the text of a model file. `fileName` names it if the file does not name itself. */
export function parseModel(text: string, fileName: string): ParsedModel {
  const lines = text.replace(/^﻿/, "").split(/\r\n|\r|\n/);
  while (lines.length > 0 && lines[lines.length - 1]!.trim() === "") lines.pop();

  const models = splitModels(lines);
  const main = models[0] ?? { name: null, lines: [] };
  const byName = new Map<string, string[]>();
  for (const model of models) {
    if (model.name !== null && !byName.has(fileKey(model.name))) byName.set(fileKey(model.name), model.lines);
  }

  const preamble: string[] = [];
  const parts: { part: NewPart; trailing: string[] }[] = [];
  const groups = new Map<string, PartGroup>();
  /** The groups the line being read is inside, the innermost last. */
  const open: PartGroup[] = [];
  let mergedSubmodels = 0;
  let droppedLines = 0;
  /** The building step the line being read is in. The steps of sub-models are not kept: their parts join the step of the reference. */
  let step = 1;

  /** Adds the parts of a sub-model, moved, turned and coloured by the reference to it. */
  const merge = (modelLines: string[], outer: Reference, depth: number): void => {
    for (const line of modelLines) {
      const inner = parseReference(line);
      if (!inner) {
        if (line.trim() !== "" && !/^\s*0(\s|$)/.test(line)) droppedLines++;
        else if (/^\s*0\s+(STEP|ROTSTEP)\b/.test(line)) droppedLines++;
        continue;
      }
      const placed: Reference = {
        color: inner.color === INHERIT ? outer.color : inner.color,
        position: add(outer.position, rotate(outer.rotation, inner.position)).map(clean) as unknown as Vec3,
        rotation: multiply(outer.rotation, inner.rotation),
        file: inner.file,
      };
      place(placed, depth);
    }
  };

  const place = (reference: Reference, depth: number): void => {
    const submodel = byName.get(fileKey(reference.file));
    if (submodel && depth < MAX_DEPTH) {
      mergedSubmodels++;
      merge(submodel, reference, depth + 1);
      return;
    }
    parts.push({
      part: {
        part: partId(reference.file),
        color: reference.color,
        position: reference.position,
        rotation: reference.rotation,
        // Everything a sub-model brings in belongs to the group its reference is in.
        ...(open.length > 0 ? { group: open.at(-1)!.id } : {}),
        ...(step > 1 ? { step } : {}),
      },
      trailing: [],
    });
  };

  for (const line of main.lines) {
    const reference = parseReference(line);
    const begin = reference ? null : GROUP_BEGIN.exec(line);
    if (reference) {
      place(reference, 0);
    } else if (begin) {
      const name = begin[1]!;
      let group = groups.get(name);
      if (!group) {
        // Where a group is first met decides what it is inside.
        const parent = open.at(-1)?.id;
        group = { id: `g${groups.size + 1}`, name, ...(parent === undefined ? {} : { parent }) };
        groups.set(name, group);
      }
      open.push(group);
    } else if (GROUP_END.test(line)) {
      open.pop();
    } else if (STEP.test(line)) {
      // What comes after it is added in the next step. The line itself is written again from that.
      step++;
    } else if (parts.length === 0) {
      preamble.push(line);
    } else {
      parts[parts.length - 1]!.trailing.push(line);
    }
  }

  return {
    name: main.name ?? fileName,
    preamble,
    parts: parts.map(({ part, trailing }) => (trailing.length > 0 ? { ...part, trailing } : part)),
    groups: [...groups.values()],
    mergedSubmodels,
    droppedLines,
  };
}

/**
 * Replaces the ids of parts the library has renamed with their current ones.
 * `aliases` maps an old id to the id that replaced it.
 */
export function resolveAliases(parts: readonly NewPart[], aliases: ReadonlyMap<string, string>): NewPart[] {
  return parts.map((part) => {
    let id = part.part;
    // A part can have been renamed more than once.
    for (let hops = 0; hops < 8 && aliases.has(id); hops++) id = aliases.get(id)!;
    return id === part.part ? part : { ...part, part: id };
  });
}

/** A number as LDraw files write it: no exponent, no trailing zeros. */
function formatNumber(value: number): string {
  const rounded = Math.round(value * 1e6) / 1e6;
  return Object.is(rounded, -0) ? "0" : String(rounded);
}

function formatColor(code: number): string {
  // Direct colours are written in hexadecimal, as 0x2RRGGBB.
  return code >>> 24 === 2 ? `0x${code.toString(16).toUpperCase()}` : String(code);
}

/** Writes a model as the text of an `.ldr` file. */
export function serializeModel(model: {
  readonly preamble: readonly string[];
  readonly parts: readonly PartInstance[];
  readonly groups?: readonly PartGroup[];
}): string {
  const lines: string[] = [...model.preamble];
  const groups = new Map((model.groups ?? []).map((group) => [group.id, group]));
  /** The groups a part is in, the outermost first. */
  const groupsAround = (part: PartInstance): PartGroup[] => {
    const chain: PartGroup[] = [];
    let group = part.group === undefined ? undefined : groups.get(part.group);
    while (group && !chain.includes(group)) {
      chain.unshift(group);
      group = group.parent === undefined ? undefined : groups.get(group.parent);
    }
    return chain;
  };
  /** The groups that have been begun and not yet ended. */
  const open: PartGroup[] = [];
  /** Ends and begins groups until the open ones are exactly `wanted`. */
  const enter = (wanted: readonly PartGroup[]) => {
    let shared = 0;
    while (shared < open.length && shared < wanted.length && open[shared] === wanted[shared]) shared++;
    while (open.length > shared) {
      open.pop();
      lines.push("0 !LEOCAD GROUP END");
    }
    for (const group of wanted.slice(shared)) {
      open.push(group);
      lines.push(`0 !LEOCAD GROUP BEGIN ${group.name}`);
    }
  };
  // A file has the parts of a step together, and the steps in order. Within a step the order is kept.
  const inSteps = [...model.parts].sort((a, b) => stepOf(a) - stepOf(b));
  let step = 1;
  for (const part of inSteps) {
    for (; step < stepOf(part); step++) lines.push("0 STEP");
    enter(groups.size > 0 ? groupsAround(part) : []);
    const numbers = [...part.position, ...part.rotation].map(formatNumber).join(" ");
    lines.push(`1 ${formatColor(part.color)} ${numbers} ${part.part.replace(/\//g, "\\")}.dat`);
    if (part.trailing) lines.push(...part.trailing);
  }
  enter([]);
  // LDraw files use DOS line endings.
  return lines.join("\r\n") + "\r\n";
}
