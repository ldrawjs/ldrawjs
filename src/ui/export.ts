/**
 * The settings of the image exporter: what of the model is shown, how it is
 * lit and drawn, and what file comes out. Everything here is plain data and
 * arithmetic; the picture itself is made in `viewport/export-view.ts`.
 */

import type { PartInstance } from "../core";

/**
 * The light the model stands in, from most like a photograph to least:
 * - `studio`: soft light from all round, with reflections; lamps give shape and shadow;
 * - `sun`: little light from around and strong lamps, for hard shadows;
 * - `flat`: the same light everywhere, so that every face is the plain colour of its part.
 *   Lamps do nothing there.
 */
export const EXPORT_LIGHTINGS = ["studio", "sun", "flat"] as const;
export type ExportLighting = (typeof EXPORT_LIGHTINGS)[number];

export const EXPORT_FORMATS = ["png", "jpeg"] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];

/** The backgrounds the exporter has by name. Besides these: none at all, and any colour. */
export const EXPORT_BACKGROUNDS = { white: "#ffffff", gray: "#d5d9de", black: "#111317" } as const;
export type ExportBackgroundName = keyof typeof EXPORT_BACKGROUNDS;
export const EXPORT_BACKGROUND_NAMES = Object.keys(EXPORT_BACKGROUNDS) as ExportBackgroundName[];

/** Sizes to choose from, in pixels: wide screens, a square, and an upright one. */
export const EXPORT_SIZES: readonly (readonly [width: number, height: number])[] = [
  [1280, 720],
  [1920, 1080],
  [3840, 2160],
  [2048, 2048],
  [1080, 1350],
];

/** A picture is at least this many pixels each way, and at most this many: what a graphics card will draw in one go. */
export const EXPORT_PIXELS = { min: 16, max: 8192 } as const;
export const EXPORT_BRIGHTNESS = { min: 0.25, max: 2 } as const;
/** A lamp can be turned down to nothing, which the light all round cannot. */
export const EXPORT_LAMP_BRIGHTNESS = { min: 0, max: 2 } as const;

/**
 * Lenses to choose from, by focal length in millimetres on a full-frame
 * camera: from wide, which exaggerates depth, to long, which flattens it.
 */
export const EXPORT_LENSES = [24, 35, 50, 85, 135] as const;
export type ExportLens = (typeof EXPORT_LENSES)[number];

/**
 * One lamp: a light that comes from a direction and casts a shadow.
 *
 * Where it stands is given from the middle of the model, each of the three
 * between -1 and 1: X to the model's right, Y upwards, Z towards the front
 * of it. The lamp shines from there at the model, so the three numbers are
 * its position and its direction both. All three at zero is nowhere, and
 * counts as straight above.
 */
export interface ExportLamp {
  readonly on: boolean;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** 1 is as the lighting has its lamps; 0 is dark. */
  readonly brightness: number;
}

/** How many lamps there are to turn on. */
export const EXPORT_LAMPS = 2;

export interface ExportSettings {
  /** While parts are selected, show those alone. With nothing selected the whole model is shown either way. */
  readonly selectionOnly: boolean;
  /** Draw the lines along the edges of parts, as the editor does. */
  readonly edges: boolean;
  readonly lighting: ExportLighting;
  /** Of all the light together: 1 is as the lighting is meant; half is half as bright. */
  readonly brightness: number;
  /** Every one of them can be off: the light all round is then all there is. */
  readonly lamps: readonly [ExportLamp, ExportLamp];
  readonly shadows: boolean;
  /** How strong the shadows are, from 0 to 1. Half way is a shadow as a photograph of the thing would have it. */
  readonly shadowStrength: number;
  readonly lens: ExportLens;
  /** Blur what is nearer or further than the place the camera is focused on. */
  readonly depthOfField: boolean;
  /** How much: 0 is hardly any, 1 is a great deal. */
  readonly blur: number;
  /** Where the focus is, from the middle of the model: -1 is its near side, 1 its far side. */
  readonly focus: number;
  /** As "#rrggbb", or null for none: the picture is see-through around the model. */
  readonly background: string | null;
  readonly width: number;
  readonly height: number;
  readonly format: ExportFormat;
}

export const DEFAULT_EXPORT: ExportSettings = {
  selectionOnly: true,
  edges: false,
  lighting: "studio",
  brightness: 1,
  lamps: [
    // In front, to the right and well above: the side the model is first seen from.
    { on: true, x: 0.45, y: 0.8, z: 0.45, brightness: 1 },
    // From the other side and lower, to lighten what the first leaves dark. Off until it is wanted.
    { on: false, x: -0.7, y: 0.35, z: 0.5, brightness: 0.5 },
  ],
  shadows: true,
  shadowStrength: 0.5,
  lens: 50,
  depthOfField: false,
  blur: 0.4,
  focus: 0,
  background: EXPORT_BACKGROUNDS.white,
  width: 1920,
  height: 1080,
  format: "png",
};

/** A convenience for this browser only; the app is the same without it. */
const STORAGE_KEY = "ldrawjs.export";
const HEX_COLOR = /^#[0-9a-f]{6}$/;

function within(value: unknown, min: number, max: number, otherwise: number): number {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : otherwise;
}

/**
 * Reads settings, stored or just changed. Each one is taken if it is
 * something the exporter can do, brought into range if it is a number out
 * of it, and is as the exporter starts with it otherwise.
 */
export function parseExportSettings(value: unknown): ExportSettings {
  if (typeof value !== "object" || value === null) return DEFAULT_EXPORT;
  const given = value as Record<string, unknown>;
  const flag = (name: "selectionOnly" | "edges" | "shadows" | "depthOfField") =>
    typeof given[name] === "boolean" ? (given[name] as boolean) : DEFAULT_EXPORT[name];
  const pixels = (name: "width" | "height") =>
    Math.round(within(given[name], EXPORT_PIXELS.min, EXPORT_PIXELS.max, DEFAULT_EXPORT[name]));
  const color = typeof given.background === "string" ? given.background.toLowerCase() : given.background;
  const lamps = Array.isArray(given.lamps) ? (given.lamps as unknown[]) : [];
  const lamp = (index: 0 | 1): ExportLamp => {
    const start = DEFAULT_EXPORT.lamps[index];
    const stored = lamps[index];
    if (typeof stored !== "object" || stored === null) return start;
    const one = stored as Record<string, unknown>;
    return {
      on: typeof one.on === "boolean" ? one.on : start.on,
      x: within(one.x, -1, 1, start.x),
      y: within(one.y, -1, 1, start.y),
      z: within(one.z, -1, 1, start.z),
      brightness: within(one.brightness, EXPORT_LAMP_BRIGHTNESS.min, EXPORT_LAMP_BRIGHTNESS.max, start.brightness),
    };
  };
  return {
    selectionOnly: flag("selectionOnly"),
    edges: flag("edges"),
    lighting: EXPORT_LIGHTINGS.find((lighting) => lighting === given.lighting) ?? DEFAULT_EXPORT.lighting,
    brightness: within(given.brightness, EXPORT_BRIGHTNESS.min, EXPORT_BRIGHTNESS.max, DEFAULT_EXPORT.brightness),
    lamps: [lamp(0), lamp(1)],
    shadows: flag("shadows"),
    shadowStrength: within(given.shadowStrength, 0, 1, DEFAULT_EXPORT.shadowStrength),
    lens: EXPORT_LENSES.find((lens) => lens === given.lens) ?? DEFAULT_EXPORT.lens,
    depthOfField: flag("depthOfField"),
    blur: within(given.blur, 0, 1, DEFAULT_EXPORT.blur),
    focus: within(given.focus, -1, 1, DEFAULT_EXPORT.focus),
    background: color === null ? null : typeof color === "string" && HEX_COLOR.test(color) ? color : DEFAULT_EXPORT.background,
    width: pixels("width"),
    height: pixels("height"),
    format: EXPORT_FORMATS.find((format) => format === given.format) ?? DEFAULT_EXPORT.format,
  };
}

/** The settings used in this browser last time. */
export function storedExportSettings(): ExportSettings {
  try {
    const text = globalThis.localStorage?.getItem(STORAGE_KEY);
    return text ? parseExportSettings(JSON.parse(text)) : DEFAULT_EXPORT;
  } catch {
    // Storage that is blocked, or text in it that is not JSON.
    return DEFAULT_EXPORT;
  }
}

export function storeExportSettings(settings: ExportSettings): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // The settings are simply not remembered.
  }
}

/** The settings with one of the lamps changed. */
export function withLamp(settings: ExportSettings, index: 0 | 1, changed: Partial<ExportLamp>): ExportSettings {
  const lamps: [ExportLamp, ExportLamp] = [settings.lamps[0], settings.lamps[1]];
  lamps[index] = { ...lamps[index], ...changed };
  return parseExportSettings({ ...settings, lamps });
}

/**
 * How dark shadows are drawn for a strength from 0 to 1, each of 1: `parts`
 * is how much of a lamp's light a part loses where another stands in its
 * way, and `ground` how dark the shadow on the ground is.
 *
 * At half strength a part in shadow gets nothing of the lamp, which is how
 * shadows are, and the ground is darkened by a third, which looks like a
 * shadow on a light table. Below that both fade away together. Above it
 * there is nothing more for the parts to lose, and it is the ground that
 * goes on getting darker, to nearly black.
 */
export function shadowDarkness(strength: number): { readonly parts: number; readonly ground: number } {
  const s = Math.min(1, Math.max(0, strength));
  const tidy = (value: number) => Math.round(value * 1000) / 1000;
  return {
    parts: tidy(Math.min(1, s * 2)),
    ground: tidy(s <= 0.5 ? s * 0.6 : 0.3 + (s - 0.5) * 1.2),
  };
}

/**
 * How wide a lens sees, top to bottom, in degrees: what a full-frame camera,
 * whose picture is 24 mm high, sees through a lens of that focal length.
 */
export function lensAngle(lens: ExportLens): number {
  return (2 * Math.atan(12 / lens) * 180) / Math.PI;
}

/** The name the exporter has for a background, if it is one of those: "transparent", a named colour, or "custom". */
export function backgroundName(background: string | null): ExportBackgroundName | "transparent" | "custom" {
  if (background === null) return "transparent";
  return EXPORT_BACKGROUND_NAMES.find((name) => EXPORT_BACKGROUNDS[name] === background) ?? "custom";
}

/**
 * The background a picture is drawn on. A JPEG cannot be see-through, and
 * what a browser makes of one that should be is black: white is what was
 * meant.
 */
export function drawnBackground(settings: ExportSettings): string | null {
  return settings.background === null && settings.format === "jpeg" ? EXPORT_BACKGROUNDS.white : settings.background;
}

/**
 * The parts that go into the picture: those that can be seen, and of those
 * the selected ones alone if that is asked for and there are any.
 */
export function exportedParts(
  parts: readonly PartInstance[],
  selection: ReadonlySet<string>,
  hidden: ReadonlySet<string>,
  selectionOnly: boolean,
): PartInstance[] {
  const visible = parts.filter((part) => !hidden.has(part.id));
  const selected = selectionOnly ? visible.filter((part) => selection.has(part.id)) : [];
  return selected.length > 0 ? selected : visible;
}

/** The file a picture of a model is saved as: `car.ldr` gives `car.png`. */
export function exportFileName(modelName: string, format: ExportFormat): string {
  const base = modelName.trim().replace(/\.(ldr|mpd|dat|io)$/i, "") || "model";
  return `${base}.${format === "jpeg" ? "jpg" : "png"}`;
}

/** What a browser calls each kind of picture file. */
export function exportMimeType(format: ExportFormat): string {
  return format === "jpeg" ? "image/jpeg" : "image/png";
}
