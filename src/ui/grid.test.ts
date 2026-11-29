import { createRoot, flush } from "solid-js";
import { describe, expect, it } from "vitest";

import type { ColorModeControl } from "./color-mode";
import {
  createGrid,
  DEFAULT_GRID,
  GRID_COLORS,
  gridColorName,
  parseGridSettings,
  type GridControl,
  type GridSettings,
} from "./grid";
import { isCommand, isSubmenu, viewMenu, type MenuCommand } from "./menu";

/** Stands in for the browser's storage, which Node does not have. Returns what was stored. */
function remember(start: Record<string, string> = {}): Map<string, string> {
  const stored = new Map(Object.entries(start));
  const storage = {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
  };
  Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });
  return stored;
}

function setup() {
  let grid!: GridControl;
  const dispose = createRoot((dispose) => {
    grid = createGrid();
    return dispose;
  });
  return { grid, dispose };
}

describe("the grid's settings", () => {
  it("start with a grid of 64 studs, a line at every stud, in the colours of the page", () => {
    expect(DEFAULT_GRID).toEqual({ visible: true, size: 1280, spacing: 20, color: null });
  });

  it("are read back as they were stored", () => {
    const settings: GridSettings = { visible: false, size: 5120, spacing: 160, color: "#12ab9f" };
    expect(parseGridSettings(JSON.parse(JSON.stringify(settings)))).toEqual(settings);
  });

  it("fall back, one by one, where what was stored is not something the menu could have set", () => {
    expect(parseGridSettings(null)).toEqual(DEFAULT_GRID);
    expect(parseGridSettings("grid")).toEqual(DEFAULT_GRID);
    expect(parseGridSettings({ visible: "no", size: 1000, spacing: 0, color: "red" })).toEqual(DEFAULT_GRID);
    // One bad setting does not take the good ones with it.
    expect(parseGridSettings({ visible: false, size: 7, spacing: 40 })).toEqual({
      ...DEFAULT_GRID,
      visible: false,
      spacing: 40,
    });
  });

  it("keep a colour in one spelling, so that it is found among the named ones", () => {
    expect(parseGridSettings({ color: "#4C8DFF" }).color).toBe("#4c8dff");
    expect(gridColorName("#4c8dff")).toBe("blue");
    expect(gridColorName("#123456")).toBeNull();
    expect(gridColorName(null)).toBeNull();
  });

  it("change at once for whoever asks, and for the signal after a flush", () => {
    remember();
    const { grid, dispose } = setup();
    expect(grid.current()).toEqual(DEFAULT_GRID);
    grid.set({ size: 2560 });
    grid.set({ visible: false });
    // The second change is on top of the first, though no signal has caught up yet.
    expect(grid.current()).toEqual({ ...DEFAULT_GRID, size: 2560, visible: false });
    flush();
    expect(grid.settings()).toEqual({ ...DEFAULT_GRID, size: 2560, visible: false });
    dispose();
  });

  it("are remembered by the browser, and come back the next time", () => {
    const stored = remember();
    const first = setup();
    first.grid.set({ spacing: 80, color: GRID_COLORS.green });
    first.dispose();
    expect(stored.size).toBe(1);

    const second = setup();
    expect(second.grid.current()).toEqual({ ...DEFAULT_GRID, spacing: 80, color: GRID_COLORS.green });
    second.dispose();
  });

  it("start as new when what the browser remembers cannot be read", () => {
    remember({ "ldrawjs.grid": "{not json" });
    const { grid, dispose } = setup();
    expect(grid.current()).toEqual(DEFAULT_GRID);
    dispose();
  });
});

describe("the grid in the View menu", () => {
  const colorMode: ColorModeControl = { mode: () => "system", current: () => "system", set: () => {} };

  /** A grid that only remembers what it was set to, and how often a colour was asked for. */
  function fake(start: Partial<GridSettings> = {}) {
    let now: GridSettings = { ...DEFAULT_GRID, ...start };
    let picks = 0;
    const control: GridControl = {
      settings: () => now,
      current: () => now,
      set: (change) => void (now = { ...now, ...change }),
      pickColor: () => void picks++,
    };
    return { control, picks: () => picks };
  }

  const submenu = (grid: GridControl, label: string) =>
    viewMenu(colorMode, grid)
      .filter(isSubmenu)
      .find((item) => item.label === label)!;
  const lines = (grid: GridControl, label: string) => submenu(grid, label).items.filter(isCommand);
  const ticked = (items: readonly MenuCommand[]) => items.filter((item) => item.checked).map((item) => item.label);
  const line = (grid: GridControl, menu: string, label: string) =>
    lines(grid, menu).find((item) => item.label === label)!;

  it("shows and hides the grid, with a tick while it is shown", () => {
    const { control } = fake();
    const show = () => viewMenu(colorMode, control).filter(isCommand).find((item) => item.label === "Show Grid")!;
    expect(show().checked).toBe(true);
    show().run();
    expect(control.current().visible).toBe(false);
    expect(show().checked).toBe(false);
    show().run();
    expect(control.current().visible).toBe(true);
  });

  it("greys out size, density and colour while the grid is hidden", () => {
    const labels = ["Grid Size", "Grid Density", "Grid Color"];
    const shown = fake().control;
    expect(labels.map((label) => submenu(shown, label).enabled)).toEqual([true, true, true]);
    const hidden = fake({ visible: false }).control;
    expect(labels.map((label) => submenu(hidden, label).enabled)).toEqual([false, false, false]);
  });

  it("offers four sizes, as a choice of one, each with its width in LDU", () => {
    const { control } = fake();
    const sizes = lines(control, "Grid Size");
    expect(sizes.map((item) => item.label)).toEqual(["32 Studs", "64 Studs", "128 Studs", "256 Studs"]);
    expect(sizes.map((item) => item.detail)).toEqual(["640 LDU", "1280 LDU", "2560 LDU", "5120 LDU"]);
    expect(sizes.every((item) => item.radio && item.enabled)).toBe(true);
    expect(ticked(sizes)).toEqual(["64 Studs"]);

    line(control, "Grid Size", "256 Studs").run();
    expect(control.current().size).toBe(5120);
    expect(ticked(lines(control, "Grid Size"))).toEqual(["256 Studs"]);
  });

  it("offers a line from every half stud to every eight", () => {
    const { control } = fake();
    const spacings = lines(control, "Grid Density");
    expect(spacings.map((item) => item.label)).toEqual([
      "Every 1/2 Stud",
      "Every Stud",
      "Every 2 Studs",
      "Every 4 Studs",
      "Every 8 Studs",
    ]);
    expect(ticked(spacings)).toEqual(["Every Stud"]);

    line(control, "Grid Density", "Every 4 Studs").run();
    expect(control.current().spacing).toBe(80);
    expect(ticked(lines(control, "Grid Density"))).toEqual(["Every 4 Studs"]);
  });

  it("sets a named colour, and goes back to the colours of the page", () => {
    const { control } = fake();
    expect(ticked(lines(control, "Grid Color"))).toEqual(["Automatic"]);

    line(control, "Grid Color", "Blue").run();
    expect(control.current().color).toBe(GRID_COLORS.blue);
    expect(ticked(lines(control, "Grid Color"))).toEqual(["Blue"]);

    line(control, "Grid Color", "Automatic").run();
    expect(control.current().color).toBeNull();
  });

  it("asks the browser for any other colour, and ticks that line while such a colour is in force", () => {
    const { control, picks } = fake();
    line(control, "Grid Color", "Custom…").run();
    expect(picks()).toBe(1);
    // Asking changes nothing by itself: the colour comes when one is picked.
    expect(control.current().color).toBeNull();

    control.set({ color: "#123456" });
    expect(ticked(lines(control, "Grid Color"))).toEqual(["Custom…"]);
  });
});
