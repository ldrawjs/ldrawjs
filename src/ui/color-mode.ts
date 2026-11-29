import { createContext, createSignal, type Accessor } from "solid-js";

/**
 * Whether the app is drawn light or dark: one or the other whatever the
 * system says, or "system", which follows the system and changes with it.
 */
export const COLOR_MODES = ["light", "dark", "system"] as const;
export type ColorMode = (typeof COLOR_MODES)[number];

/** A convenience for this browser only; the app is the same without it. */
const STORAGE_KEY = "ldrawjs.colorMode";

/** Reads a stored mode. Anything that is not one of the three follows the system. */
export function parseColorMode(value: unknown): ColorMode {
  return COLOR_MODES.find((mode) => mode === value) ?? "system";
}

/** The mode chosen in this browser last time. */
export function storedColorMode(): ColorMode {
  try {
    return parseColorMode(globalThis.localStorage?.getItem(STORAGE_KEY));
  } catch {
    // Storage that is blocked: follow the system.
    return "system";
  }
}

function store(mode: ColorMode): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, mode);
  } catch {
    // The choice is simply not remembered.
  }
}

/**
 * Puts a mode into effect. The stylesheet goes by an attribute on the root
 * of the page; with no attribute it follows the system by itself, so
 * "system" is a matter of taking the attribute away.
 */
export function applyColorMode(mode: ColorMode): void {
  const root = globalThis.document?.documentElement;
  if (!root) return;
  if (mode === "system") root.removeAttribute("data-color-mode");
  else root.setAttribute("data-color-mode", mode);
}

/** The colour mode, and the way the interface changes it. */
export interface ColorModeControl {
  readonly mode: Accessor<ColorMode>;
  /** The mode this very moment: signals only catch up after a flush. */
  current(): ColorMode;
  set(mode: ColorMode): void;
}

export const ColorModeContext = createContext<ColorModeControl>();

export function createColorMode(): ColorModeControl {
  let now = storedColorMode();
  const [mode, setMode] = createSignal(now);
  applyColorMode(now);

  return {
    mode,
    current: () => now,
    set: (next) => {
      if (next === now) return;
      now = next;
      // The page first, the signal after: whatever follows the signal reads the page's colours.
      applyColorMode(next);
      store(next);
      setMode(next);
    },
  };
}
