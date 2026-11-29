import { createRoot, flush } from "solid-js";
import { describe, expect, it } from "vitest";

import { createColorMode, parseColorMode, type ColorModeControl } from "./color-mode";
import { DEFAULT_GRID, type GridControl } from "./grid";
import { isCommand, isSubmenu, viewMenu } from "./menu";

/** Stands in for the browser's storage, which Node does not have. Returns what was stored. */
function remember(): Map<string, string> {
  const stored = new Map<string, string>();
  const storage = {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
  };
  Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });
  return stored;
}

function setup() {
  let colorMode!: ColorModeControl;
  const dispose = createRoot((dispose) => {
    colorMode = createColorMode();
    return dispose;
  });
  return { colorMode, dispose };
}

describe("the colour mode", () => {
  it("follows the system unless one of the three was stored", () => {
    expect(parseColorMode("light")).toBe("light");
    expect(parseColorMode("dark")).toBe("dark");
    expect(parseColorMode("system")).toBe("system");
    expect(parseColorMode(null)).toBe("system");
    expect(parseColorMode("sepia")).toBe("system");
    expect(parseColorMode(1)).toBe("system");
  });

  it("changes at once for whoever asks, and for the signal after a flush", () => {
    remember();
    const { colorMode, dispose } = setup();
    expect(colorMode.current()).toBe("system");
    colorMode.set("dark");
    expect(colorMode.current()).toBe("dark");
    flush();
    expect(colorMode.mode()).toBe("dark");
    dispose();
  });

  it("is remembered by the browser, and comes back the next time", () => {
    const stored = remember();
    const first = setup();
    first.colorMode.set("light");
    first.dispose();
    expect([...stored.values()]).toEqual(["light"]);

    const second = setup();
    expect(second.colorMode.current()).toBe("light");
    second.dispose();
  });
});

describe("the View menu", () => {
  /** A colour mode that only remembers what it was set to. */
  function fake(start: "light" | "dark" | "system") {
    let now = start;
    const control: ColorModeControl = { mode: () => now, current: () => now, set: (mode) => void (now = mode) };
    return control;
  }

  /** The menu has the grid's lines too; they are not what is looked at here. */
  const grid: GridControl = {
    settings: () => DEFAULT_GRID,
    current: () => DEFAULT_GRID,
    set: () => {},
    pickColor: () => {},
  };

  /** The lines of the Color Mode submenu. */
  const modes = (colorMode: ColorModeControl) =>
    viewMenu(colorMode, grid)
      .filter(isSubmenu)
      .find((item) => item.label === "Color Mode")!
      .items.filter(isCommand);

  it("ticks the mode in force, and only that one", () => {
    const colorMode = fake("system");
    const ticked = () =>
      modes(colorMode)
        .filter((item) => item.checked)
        .map((item) => item.label);
    expect(ticked()).toEqual(["System"]);

    modes(colorMode).find((item) => item.label === "Dark")!.run();
    expect(colorMode.current()).toBe("dark");
    expect(ticked()).toEqual(["Dark"]);

    modes(colorMode).find((item) => item.label === "Light")!.run();
    expect(ticked()).toEqual(["Light"]);
  });

  it("offers light, dark and the system's own, as a choice of one", () => {
    const items = modes(fake("light"));
    expect(items.map((item) => item.label)).toEqual(["Light", "Dark", "System"]);
    expect(items.every((item) => item.radio && item.enabled)).toBe(true);
  });
});
