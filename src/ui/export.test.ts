import { describe, expect, it } from "vitest";

import type { PartInstance } from "../core";
import {
  backgroundName,
  DEFAULT_EXPORT,
  drawnBackground,
  EXPORT_BACKGROUNDS,
  exportedParts,
  exportFileName,
  exportMimeType,
  lensAngle,
  parseExportSettings,
  shadowDarkness,
  storedExportSettings,
  storeExportSettings,
  withLamp,
  type ExportSettings,
} from "./export";

/** Stands in for the browser's storage, which Node does not have. */
function remember(start: Record<string, string> = {}): Map<string, string> {
  const stored = new Map(Object.entries(start));
  const storage = {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
  };
  Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });
  return stored;
}

const part = (id: string): PartInstance => ({ id, part: "3001", color: 4, position: [0, 0, 0], rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1] });

describe("the exporter's settings", () => {
  it("start with a picture like a photograph: studio light, a shadow, no edge lines, on white", () => {
    expect(DEFAULT_EXPORT).toMatchObject({ lighting: "studio", shadows: true, edges: false, background: "#ffffff" });
    expect([DEFAULT_EXPORT.width, DEFAULT_EXPORT.height, DEFAULT_EXPORT.format]).toEqual([1920, 1080, "png"]);
  });

  it("are read back as they were stored", () => {
    const settings: ExportSettings = {
      selectionOnly: false,
      edges: true,
      lighting: "flat",
      brightness: 1.5,
      lamps: [
        { on: false, x: -1, y: 0.25, z: 0, brightness: 2 },
        { on: true, x: 0.5, y: -0.5, z: 1, brightness: 0 },
      ],
      shadows: false,
      shadowStrength: 0.85,
      lens: 135,
      depthOfField: true,
      blur: 0.9,
      focus: -0.5,
      background: null,
      width: 2048,
      height: 2048,
      format: "jpeg",
    };
    expect(parseExportSettings(JSON.parse(JSON.stringify(settings)))).toEqual(settings);
  });

  it("fall back, one by one, where what was given is not something the exporter can do", () => {
    expect(parseExportSettings(null)).toEqual(DEFAULT_EXPORT);
    expect(parseExportSettings("x")).toEqual(DEFAULT_EXPORT);
    const odd = { edges: "yes", lighting: "moon", brightness: "bright", background: "red", width: null, format: "gif" };
    expect(parseExportSettings(odd)).toEqual(DEFAULT_EXPORT);
    // One bad setting does not take the good ones with it.
    expect(parseExportSettings({ lighting: "sun", format: "gif" })).toEqual({ ...DEFAULT_EXPORT, lighting: "sun" });
  });

  it("bring a number that is out of range to the nearest that is in it", () => {
    const wild = parseExportSettings({ brightness: 50, width: 3, height: 100000.4, blur: 7, focus: -3 });
    expect([wild.brightness, wild.width, wild.height, wild.blur, wild.focus]).toEqual([2, 16, 8192, 1, -1]);
    expect(parseExportSettings({ brightness: 0 }).brightness).toBe(0.25);
    expect(parseExportSettings({ width: 1280.6 }).width).toBe(1281);
  });

  it("keep a colour in one spelling, and know the named ones", () => {
    expect(parseExportSettings({ background: "#FFFFFF" }).background).toBe("#ffffff");
    expect(backgroundName("#ffffff")).toBe("white");
    expect(backgroundName(EXPORT_BACKGROUNDS.gray)).toBe("gray");
    expect(backgroundName("#123456")).toBe("custom");
    expect(backgroundName(null)).toBe("transparent");
  });

  it("are remembered by the browser, and start as new when that cannot be read", () => {
    const stored = remember();
    storeExportSettings({ ...DEFAULT_EXPORT, edges: true, width: 1280 });
    expect(stored.size).toBe(1);
    expect(storedExportSettings()).toEqual({ ...DEFAULT_EXPORT, edges: true, width: 1280 });

    remember({ "ldrawjs.export": "{not json" });
    expect(storedExportSettings()).toEqual(DEFAULT_EXPORT);
  });
});

describe("the exporter's lamps", () => {
  it("start with one on, in front, to the right and above, and a second one off", () => {
    const [first, second] = DEFAULT_EXPORT.lamps;
    expect(first.on && first.x > 0 && first.y > 0 && first.z > 0).toBe(true);
    expect(second.on).toBe(false);
    // The second is on the other side, for when it is turned on.
    expect(second.x).toBeLessThan(0);
  });

  it("are changed one at a time, and one setting at a time", () => {
    const moved = withLamp(DEFAULT_EXPORT, 1, { on: true, y: -0.2 });
    expect(moved.lamps[0]).toEqual(DEFAULT_EXPORT.lamps[0]);
    expect(moved.lamps[1]).toEqual({ ...DEFAULT_EXPORT.lamps[1], on: true, y: -0.2 });
    // Both can be off: the light all round is then all there is.
    const dark = withLamp(withLamp(DEFAULT_EXPORT, 0, { on: false }), 1, { on: false });
    expect(dark.lamps.map((lamp) => lamp.on)).toEqual([false, false]);
  });

  it("stay within a step of the model each way, and no brighter than twice", () => {
    const far = withLamp(DEFAULT_EXPORT, 0, { x: 9, y: -9, z: 0, brightness: 5 });
    expect(far.lamps[0]).toMatchObject({ x: 1, y: -1, z: 0, brightness: 2 });
    expect(withLamp(DEFAULT_EXPORT, 0, { brightness: -1 }).lamps[0].brightness).toBe(0);
  });

  it("are as they start where what was stored for them is not a lamp", () => {
    expect(parseExportSettings({ lamps: "two" }).lamps).toEqual(DEFAULT_EXPORT.lamps);
    expect(parseExportSettings({ lamps: [null] }).lamps).toEqual(DEFAULT_EXPORT.lamps);
    // The first is taken as far as it goes; the second, which is missing, is as it starts.
    const one = parseExportSettings({ lamps: [{ on: false, x: "left" }] }).lamps;
    expect(one[0]).toEqual({ ...DEFAULT_EXPORT.lamps[0], on: false });
    expect(one[1]).toEqual(DEFAULT_EXPORT.lamps[1]);
    // Settings from before there were lamps to place.
    expect(parseExportSettings({ direction: 270, lighting: "sun" }).lamps).toEqual(DEFAULT_EXPORT.lamps);
  });
});

describe("the strength of the exporter's shadows", () => {
  it("starts half way, where a shadow is as a photograph would have it", () => {
    expect(DEFAULT_EXPORT.shadowStrength).toBe(0.5);
    // A part in shadow gets none of the lamp, and the ground is darkened by a third.
    expect(shadowDarkness(0.5)).toEqual({ parts: 1, ground: 0.3 });
  });

  it("fades the shadows away together below that, to none at all", () => {
    expect(shadowDarkness(0.25)).toEqual({ parts: 0.5, ground: 0.15 });
    expect(shadowDarkness(0)).toEqual({ parts: 0, ground: 0 });
  });

  it("goes on darkening the ground above it, when the parts have nothing more to lose", () => {
    expect(shadowDarkness(0.75)).toEqual({ parts: 1, ground: 0.6 });
    expect(shadowDarkness(1)).toEqual({ parts: 1, ground: 0.9 });
  });

  it("never gets lighter as the strength goes up, and has no jump in it", () => {
    let before = shadowDarkness(0);
    for (let step = 1; step <= 100; step++) {
      const here = shadowDarkness(step / 100);
      expect(here.ground).toBeGreaterThanOrEqual(before.ground);
      expect(here.parts).toBeGreaterThanOrEqual(before.parts);
      expect(here.ground - before.ground).toBeLessThan(0.02);
      before = here;
    }
  });

  it("is kept between none and full", () => {
    expect(parseExportSettings({ shadowStrength: 4 }).shadowStrength).toBe(1);
    expect(parseExportSettings({ shadowStrength: -1 }).shadowStrength).toBe(0);
    expect(parseExportSettings({ shadowStrength: "dark" }).shadowStrength).toBe(0.5);
    expect(shadowDarkness(9)).toEqual(shadowDarkness(1));
    expect(shadowDarkness(-9)).toEqual(shadowDarkness(0));
  });
});

describe("the exporter's lens", () => {
  it("is one of those listed, and the usual one otherwise", () => {
    expect(DEFAULT_EXPORT.lens).toBe(50);
    expect(parseExportSettings({ lens: 24 }).lens).toBe(24);
    expect(parseExportSettings({ lens: 40 }).lens).toBe(50);
    expect(parseExportSettings({ lens: "85" }).lens).toBe(50);
  });

  it("sees less the longer it is", () => {
    // A full-frame camera through a 50 mm lens sees about 27 degrees from top to bottom.
    expect(lensAngle(50)).toBeCloseTo(26.99, 2);
    expect(lensAngle(24)).toBeCloseTo(53.13, 2);
    expect(lensAngle(135)).toBeLessThan(lensAngle(85));
  });

  it("has no depth of field until it is asked for", () => {
    expect(DEFAULT_EXPORT.depthOfField).toBe(false);
    expect(parseExportSettings({ depthOfField: true, blur: 0.7 })).toMatchObject({ depthOfField: true, blur: 0.7, focus: 0 });
  });
});

describe("what goes into the picture", () => {
  const parts = [part("a"), part("b"), part("c")];

  it("is the whole model that can be seen when nothing is selected", () => {
    expect(exportedParts(parts, new Set(), new Set(["b"]), true).map((p) => p.id)).toEqual(["a", "c"]);
    expect(exportedParts(parts, new Set(), new Set(), false)).toHaveLength(3);
  });

  it("is the selected parts alone when that is asked for", () => {
    expect(exportedParts(parts, new Set(["b", "c"]), new Set(), true).map((p) => p.id)).toEqual(["b", "c"]);
    // Not asked for: the selection makes no difference.
    expect(exportedParts(parts, new Set(["b"]), new Set(), false)).toHaveLength(3);
  });

  it("is the model after all when everything selected is hidden", () => {
    expect(exportedParts(parts, new Set(["b"]), new Set(["b"]), true).map((p) => p.id)).toEqual(["a", "c"]);
  });

  it("is nothing for an empty model", () => {
    expect(exportedParts([], new Set(), new Set(), true)).toEqual([]);
  });
});

describe("the file that comes out", () => {
  it("is named after the model, with the ending of its kind", () => {
    expect(exportFileName("car.ldr", "png")).toBe("car.png");
    expect(exportFileName("Castle.MPD", "jpeg")).toBe("Castle.jpg");
    expect(exportFileName("my model", "png")).toBe("my model.png");
    expect(exportFileName("  ", "png")).toBe("model.png");
    expect(exportFileName(".ldr", "jpeg")).toBe("model.jpg");
  });

  it("is of the kind asked for", () => {
    expect(exportMimeType("png")).toBe("image/png");
    expect(exportMimeType("jpeg")).toBe("image/jpeg");
  });

  it("has a white background where it cannot have none", () => {
    expect(drawnBackground({ ...DEFAULT_EXPORT, background: null, format: "png" })).toBeNull();
    expect(drawnBackground({ ...DEFAULT_EXPORT, background: null, format: "jpeg" })).toBe("#ffffff");
    expect(drawnBackground({ ...DEFAULT_EXPORT, background: "#123456", format: "jpeg" })).toBe("#123456");
  });
});
