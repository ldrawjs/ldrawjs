import { createRoot, flush } from "solid-js";
import { describe, expect, it } from "vitest";

import { createColorMode, parseColorMode, type ColorModeControl } from "./color-mode";
import { viewMenu, type MenuItem } from "./menu";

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
  type Entry = Exclude<MenuItem, "separator">;
  const entries = (items: MenuItem[]) => items.filter((item): item is Entry => item !== "separator");

  /** A colour mode that only remembers what it was set to. */
  function fake(start: "light" | "dark" | "system") {
    let now = start;
    const control: ColorModeControl = { mode: () => now, current: () => now, set: (mode) => void (now = mode) };
    return control;
  }

  it("ticks the mode in force, and only that one", () => {
    const colorMode = fake("system");
    const ticked = () =>
      entries(viewMenu(colorMode))
        .filter((item) => item.checked)
        .map((item) => item.label);
    expect(ticked()).toEqual(["System Mode"]);

    entries(viewMenu(colorMode)).find((item) => item.label === "Dark Mode")!.run();
    expect(colorMode.current()).toBe("dark");
    expect(ticked()).toEqual(["Dark Mode"]);

    entries(viewMenu(colorMode)).find((item) => item.label === "Light Mode")!.run();
    expect(ticked()).toEqual(["Light Mode"]);
  });

  it("offers light, dark and the system's own, as a choice of one", () => {
    const items = entries(viewMenu(fake("light")));
    expect(items.map((item) => item.label)).toEqual(["Light Mode", "Dark Mode", "System Mode"]);
    expect(items.every((item) => item.radio && item.enabled)).toBe(true);
  });
});
