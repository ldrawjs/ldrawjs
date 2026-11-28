/** How a colour's surface looks, beyond its hue. */
export type Finish =
  | "solid"
  | "chrome"
  | "pearlescent"
  | "rubber"
  | "matteMetallic"
  | "metal"
  | "material";

/** One entry of the LDraw colour table, as `colors.json` lists it. */
export interface Color {
  /** LDraw colour code. */
  readonly code: number;
  readonly name: string;
  /** `#RRGGBB`, sRGB. */
  readonly value: string;
  /** `#RRGGBB`: the colour of edge lines drawn on parts of this colour. */
  readonly edge: string;
  /** 0 (invisible) to 255 (opaque). Absent on opaque colours. */
  readonly alpha?: number;
  readonly luminance?: number;
  readonly finish: Finish;
}

const FINISHES: readonly Finish[] = [
  "solid",
  "chrome",
  "pearlescent",
  "rubber",
  "matteMetallic",
  "metal",
  "material",
];

/** What an unknown colour code is shown as, so a model still displays. */
const UNKNOWN: Omit<Color, "code"> = {
  name: "Unknown",
  value: "#7F7F7F",
  edge: "#333333",
  finish: "solid",
};

/** `0x2RRGGBB` colour codes carry their own RGB value. */
function isDirectColor(code: number): boolean {
  return code >>> 24 === 2;
}

function hex(rgb: number): string {
  return `#${rgb.toString(16).toUpperCase().padStart(6, "0")}`;
}

export class ColorTable {
  readonly #byCode: ReadonlyMap<number, Color>;

  /** Every colour of the table, ordered by code. */
  readonly all: readonly Color[];

  constructor(colors: readonly Color[]) {
    this.all = [...colors].sort((a, b) => a.code - b.code);
    this.#byCode = new Map(this.all.map((color) => [color.code, color]));
  }

  /** The table's entry for a code, if it has one. */
  get(code: number): Color | undefined {
    return this.#byCode.get(code);
  }

  /**
   * A colour for any code: the table's entry, the RGB value a direct colour
   * code carries, or a neutral grey for a code nobody defines.
   */
  resolve(code: number): Color {
    const known = this.#byCode.get(code);
    if (known) return known;
    if (isDirectColor(code)) {
      return { code, name: hex(code & 0xffffff), value: hex(code & 0xffffff), edge: UNKNOWN.edge, finish: "solid" };
    }
    return { code, ...UNKNOWN };
  }
}

function isHexColor(value: unknown): value is string {
  return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value);
}

/** Checks the contents of `colors.json` and builds the table. */
export function parseColors(json: unknown): ColorTable {
  const list = (json as { colors?: unknown } | null)?.colors;
  if (!Array.isArray(list)) {
    throw new Error('colors.json must contain a "colors" list');
  }
  const colors = list.map((entry: unknown, index): Color => {
    const c = (entry ?? {}) as Record<string, unknown>;
    if (
      typeof c.code !== "number" ||
      typeof c.name !== "string" ||
      !isHexColor(c.value) ||
      !isHexColor(c.edge)
    ) {
      throw new Error(`colors.json: entry ${index} is not a valid colour`);
    }
    return {
      code: c.code,
      name: c.name,
      value: c.value,
      edge: c.edge,
      finish: FINISHES.includes(c.finish as Finish) ? (c.finish as Finish) : "solid",
      ...(typeof c.alpha === "number" ? { alpha: c.alpha } : {}),
      ...(typeof c.luminance === "number" ? { luminance: c.luminance } : {}),
    };
  });
  return new ColorTable(colors);
}

/** The sections of the colour palette, in the order they are shown. */
export type PaletteGroup = "solid" | "transparent" | "metallic" | "rubber" | "special";

export const PALETTE_GROUPS: readonly PaletteGroup[] = ["solid", "transparent", "metallic", "rubber", "special"];

/**
 * Codes that stand for "whatever colour the part is given" and its edge
 * colour. They are how part files are written, not colours to build with.
 */
const PLACEHOLDER_CODES = new Set([16, 24]);

export function paletteGroupOf(color: Color): PaletteGroup {
  switch (color.finish) {
    case "rubber":
      return "rubber";
    case "chrome":
    case "metal":
    case "matteMetallic":
    case "pearlescent":
      return "metallic";
    case "material":
      return "special";
    case "solid":
      return color.alpha !== undefined ? "transparent" : "solid";
  }
}

/**
 * Hue (0-360), colourfulness and lightness (0-1) of a `#RRGGBB` colour.
 * Colourfulness is the spread between the strongest and weakest channel,
 * which, unlike saturation, stays low for near-blacks and near-whites.
 */
function appearance(value: string): { h: number; c: number; l: number } {
  const r = parseInt(value.slice(1, 3), 16) / 255;
  const g = parseInt(value.slice(3, 5), 16) / 255;
  const b = parseInt(value.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, c: 0, l };
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  return { h, c: d, l };
}

/**
 * Orders colours the way a palette reads best: greys first, from dark to
 * light, then the rest around the colour wheel, dark to light within a hue.
 */
function byAppearance(a: Color, b: Color): number {
  const x = appearance(a.value);
  const y = appearance(b.value);
  const greyA = x.c < 0.12;
  const greyB = y.c < 0.12;
  if (greyA !== greyB) return greyA ? -1 : 1;
  if (greyA) return x.l - y.l || a.code - b.code;
  // Twelve bands of 30 degrees, so that near-identical hues sort by lightness.
  // The bands are centred on the pure hues: red runs from 345 to 15 degrees,
  // not from 0 to 30, which would split the reds across both ends.
  const band = (hue: number) => Math.floor(((hue + 15) % 360) / 30);
  const bandA = band(x.h);
  const bandB = band(y.h);
  return bandA - bandB || x.l - y.l || a.code - b.code;
}

/** The colours to offer for building, arranged in sections. Empty sections are left out. */
export function paletteOf(table: ColorTable): { group: PaletteGroup; colors: Color[] }[] {
  const sections = new Map<PaletteGroup, Color[]>(PALETTE_GROUPS.map((group) => [group, []]));
  for (const color of table.all) {
    if (!PLACEHOLDER_CODES.has(color.code)) sections.get(paletteGroupOf(color))!.push(color);
  }
  return PALETTE_GROUPS.map((group) => ({ group, colors: sections.get(group)!.sort(byAppearance) })).filter(
    (section) => section.colors.length > 0,
  );
}

/** Whether a colour answers to some typed text: part of its name, or its code. */
export function colorMatches(color: Color, text: string): boolean {
  const query = text.trim().toLowerCase();
  return query === "" || color.name.toLowerCase().includes(query) || String(color.code) === query;
}
