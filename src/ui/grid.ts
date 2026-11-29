import { createContext, createSignal, type Accessor } from "solid-js";

/**
 * How the floor grid of the 3D view is drawn: whether it is, how far it
 * reaches, how close its lines are and in what colour. It is something to
 * look at only. Where parts land is the snap step's business, and that does
 * not change with any of this.
 */

/** How far the grid reaches from one edge to the other, in LDU. A stud is 20. */
export const GRID_SIZES = [640, 1280, 2560, 5120] as const;
export type GridSize = (typeof GRID_SIZES)[number];

/** How far one line is from the next, in LDU: from half a stud to eight. */
export const GRID_SPACINGS = [10, 20, 40, 80, 160] as const;
export type GridSpacing = (typeof GRID_SPACINGS)[number];

/**
 * The colours the menu has by name. They are of middling brightness on
 * purpose: each can be seen on the light background and on the dark one.
 */
export const GRID_COLORS = {
  gray: "#8a909c",
  blue: "#4c8dff",
  green: "#3fae6a",
  red: "#e0564f",
  yellow: "#d9a521",
} as const;
export type GridColorName = keyof typeof GRID_COLORS;
export const GRID_COLOR_NAMES = Object.keys(GRID_COLORS) as GridColorName[];

export interface GridSettings {
  readonly visible: boolean;
  readonly size: GridSize;
  readonly spacing: GridSpacing;
  /** As "#rrggbb", or null for the colours that go with the light or dark of the page. */
  readonly color: string | null;
}

export const DEFAULT_GRID: GridSettings = { visible: true, size: 1280, spacing: 20, color: null };

/** A convenience for this browser only; the app is the same without it. */
const STORAGE_KEY = "ldrawjs.grid";

/** What the browser's colour picker starts from when the grid has no colour of its own. */
const FIRST_CUSTOM_COLOR = GRID_COLORS.gray;

const HEX_COLOR = /^#[0-9a-f]{6}$/;

/**
 * Reads stored settings. Each one is taken if it is something the menu
 * could have set, and is as the app starts with it otherwise: an old or
 * damaged entry costs the settings it got wrong, and no more.
 */
export function parseGridSettings(value: unknown): GridSettings {
  if (typeof value !== "object" || value === null) return DEFAULT_GRID;
  const stored = value as Record<string, unknown>;
  const color = typeof stored.color === "string" ? stored.color.toLowerCase() : null;
  return {
    visible: typeof stored.visible === "boolean" ? stored.visible : DEFAULT_GRID.visible,
    size: GRID_SIZES.find((size) => size === stored.size) ?? DEFAULT_GRID.size,
    spacing: GRID_SPACINGS.find((spacing) => spacing === stored.spacing) ?? DEFAULT_GRID.spacing,
    color: color !== null && HEX_COLOR.test(color) ? color : null,
  };
}

/** The name the menu has for a colour, if it is one of those. */
export function gridColorName(color: string | null): GridColorName | null {
  return GRID_COLOR_NAMES.find((name) => GRID_COLORS[name] === color) ?? null;
}

/** The settings chosen in this browser last time. */
export function storedGrid(): GridSettings {
  try {
    const text = globalThis.localStorage?.getItem(STORAGE_KEY);
    return text ? parseGridSettings(JSON.parse(text)) : DEFAULT_GRID;
  } catch {
    // Storage that is blocked, or text in it that is not JSON.
    return DEFAULT_GRID;
  }
}

function store(settings: GridSettings): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // The choice is simply not remembered.
  }
}

/** The grid's settings, and the way the interface changes them. */
export interface GridControl {
  readonly settings: Accessor<GridSettings>;
  /** The settings this very moment: signals only catch up after a flush. */
  current(): GridSettings;
  /** Changes the settings named, and leaves the others. */
  set(change: Partial<GridSettings>): void;
  /** Puts up the browser's colour picker; the grid takes each colour tried in it, as it is tried. */
  pickColor(): void;
}

export const GridContext = createContext<GridControl>();

export function createGrid(): GridControl {
  let now = storedGrid();
  const [settings, setSettings] = createSignal(now);
  /** The field the browser's colour picker belongs to. Made when first asked for, and kept. */
  let well: HTMLInputElement | undefined;

  const set = (change: Partial<GridSettings>) => {
    const next = parseGridSettings({ ...now, ...change });
    const same =
      next.visible === now.visible &&
      next.size === now.size &&
      next.spacing === now.spacing &&
      next.color === now.color;
    if (same) return;
    now = next;
    store(next);
    setSettings(next);
  };

  return {
    settings,
    current: () => now,
    set,
    pickColor: () => {
      const page = globalThis.document;
      if (!page) return;
      if (!well) {
        // A browser shows its picker only for a colour field, so there is one: on the page,
        // where the picker is put up beside it, but not to be seen or reached itself.
        const field = page.createElement("input");
        field.type = "color";
        field.className = "grid-color-well";
        field.tabIndex = -1;
        field.setAttribute("aria-hidden", "true");
        field.addEventListener("input", () => set({ color: field.value }));
        page.body.append(field);
        well = field;
      }
      well.value = now.color ?? FIRST_CUSTOM_COLOR;
      well.click();
    },
  };
}
