import { describe, expect, it } from "vitest";

import { colorMatches, paletteGroupOf, paletteOf, parseColors, type Color } from "./colors";

const sample = {
  version: 1,
  colors: [
    { code: 36, name: "Trans Red", value: "#C91A09", edge: "#660D05", finish: "solid", alpha: 128 },
    { code: 0, name: "Black", value: "#1B2A34", edge: "#808080", finish: "solid" },
    { code: 334, name: "Chrome Gold", value: "#DFC176", edge: "#C2982E", finish: "chrome" },
  ],
};

describe("parseColors", () => {
  it("lists the colours by code", () => {
    const table = parseColors(sample);
    expect(table.all.map((color) => color.code)).toEqual([0, 36, 334]);
    expect(table.get(36)).toEqual(sample.colors[0]);
    expect(table.get(0)?.alpha).toBeUndefined();
    expect(table.get(334)?.finish).toBe("chrome");
  });

  it("treats a finish it does not know as solid", () => {
    const table = parseColors({
      colors: [{ code: 1, name: "X", value: "#000000", edge: "#FFFFFF", finish: "holographic" }],
    });
    expect(table.get(1)?.finish).toBe("solid");
  });

  it("rejects a file that is not a colour table", () => {
    expect(() => parseColors(null)).toThrow(/colors/);
    expect(() => parseColors({ colors: "no" })).toThrow(/colors/);
    expect(() => parseColors({ colors: [{ code: 1, name: "X", value: "red", edge: "#000000" }] })).toThrow(
      /entry 0/,
    );
  });
});

describe("ColorTable.resolve", () => {
  const table = parseColors(sample);

  it("returns the table's entry when there is one", () => {
    expect(table.resolve(0).name).toBe("Black");
  });

  it("reads the value out of a direct colour code", () => {
    const direct = table.resolve(0x2ff8000);
    expect(direct.value).toBe("#FF8000");
    expect(direct.code).toBe(0x2ff8000);
    expect(table.resolve(0x2000a0b).value).toBe("#000A0B");
  });

  it("falls back to grey for a code nobody defines", () => {
    const unknown = table.resolve(9999);
    expect(unknown.value).toBe("#7F7F7F");
    expect(unknown.code).toBe(9999);
    expect(table.get(9999)).toBeUndefined();
  });
});

describe("the palette", () => {
  const color = (code: number, name: string, value: string, extra: Partial<Color> = {}): Color => ({
    code,
    name,
    value,
    edge: "#333333",
    finish: "solid",
    ...extra,
  });
  const table = parseColors({
    colors: [
      color(16, "Main Colour", "#FFFF80"),
      color(24, "Edge Colour", "#7F7F7F"),
      color(4, "Red", "#C91A09"),
      color(320, "Dark Red", "#720E0F"),
      color(1, "Blue", "#1E5AA8"),
      color(15, "White", "#FFFFFF"),
      color(0, "Black", "#1B2A34"),
      color(71, "Light Bluish Grey", "#969696"),
      color(36, "Trans Red", "#C91A09", { alpha: 128 }),
      color(334, "Chrome Gold", "#DFC176", { finish: "chrome" }),
      color(179, "Flat Silver", "#898788", { finish: "pearlescent" }),
      color(256, "Rubber Black", "#212121", { finish: "rubber" }),
      color(66, "Rubber Trans Yellow", "#F5CD2F", { finish: "rubber", alpha: 128 }),
      color(114, "Glitter Trans Dark Pink", "#DF6695", { finish: "material", alpha: 128 }),
    ],
  });

  it("sorts each colour into a section by how it looks", () => {
    const of = (code: number) => paletteGroupOf(table.get(code)!);
    expect(of(4)).toBe("solid");
    expect(of(36)).toBe("transparent");
    expect(of(334)).toBe("metallic");
    expect(of(179)).toBe("metallic");
    expect(of(256)).toBe("rubber");
    // A see-through rubber is still a rubber, a see-through glitter still special.
    expect(of(66)).toBe("rubber");
    expect(of(114)).toBe("special");
  });

  it("leaves out the placeholder codes that only mean something inside part files", () => {
    const codes = paletteOf(table).flatMap((section) => section.colors.map((c) => c.code));
    expect(codes).not.toContain(16);
    expect(codes).not.toContain(24);
    expect(codes).toHaveLength(12);
  });

  it("shows the sections in a fixed order, greys first and then by hue", () => {
    const palette = paletteOf(table);
    expect(palette.map((section) => section.group)).toEqual([
      "solid",
      "transparent",
      "metallic",
      "rubber",
      "special",
    ]);
    // Black, grey, white; then dark red before red; then blue.
    expect(palette[0]!.colors.map((c) => c.name)).toEqual([
      "Black",
      "Light Bluish Grey",
      "White",
      "Dark Red",
      "Red",
      "Blue",
    ]);
  });

  it("finds colours by part of the name or by the exact code", () => {
    const red = table.get(4)!;
    expect(colorMatches(red, "")).toBe(true);
    expect(colorMatches(red, "re")).toBe(true);
    expect(colorMatches(red, " RED ")).toBe(true);
    expect(colorMatches(red, "4")).toBe(true);
    expect(colorMatches(table.get(114)!, "4")).toBe(false);
    expect(colorMatches(red, "blue")).toBe(false);
  });
});
