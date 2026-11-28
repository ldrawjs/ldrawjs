import { describe, expect, it } from "vitest";

import {
  countByCategory,
  DEFAULT_VISIBILITY,
  normalize,
  parseCatalog,
  searchCatalog,
  type Query,
  type Visibility,
} from "./catalog";

const FLAGS = { pattern: 1, sticker: 2, internal: 4, alias: 8, physicalColour: 16, thirdParty: 32, shortcut: 64 };

/** [id, description, category index, keywords, flags] */
type Row = [string, string, number, string, number];

const ROWS: Row[] = [
  ["3005", "Brick 1 x 1", 0, "", 0],
  ["3004", "Brick 1 x 2", 0, "", 0],
  ["3004p01", "Brick 1 x 2 with Smile Pattern", 0, "set 1234", FLAGS.pattern],
  ["3001", "Brick 2 x 4", 0, "", 0],
  ["3001d02", "Brick 2 x 4 with Logo Sticker", 0, "", FLAGS.sticker],
  ["3020", "Plate 2 x 4", 1, "flat, Rebrickable 3020", 0],
  ["30200", "Plate 2 x 4 Old Type", 1, "", FLAGS.alias],
  ["3626bp01", "Minifig Head with Standard Grin Pattern", 2, "BrickLink 3626p01", FLAGS.pattern],
  ["973c01", "Minifig Torso with Arms", 2, "", FLAGS.shortcut],
  ["4070", "Brick 1 x 1 with Headlight", 0, "erling brick", 0],
  ["u9386", "Electric Technic Motor with Axle", 0, "", 0],
  ["3705", "Technic Axle 4", 0, "", 0],
  ["6587", "Technic Axle 3 with Stud", 0, "", 0],
  ["32073", "Technic Pin with Axle", 0, "technic axle pin", 0],
];

function build(rows: Row[] = ROWS) {
  return parseCatalog({
    version: 1,
    libraryUpdate: "2026-10",
    flags: FLAGS,
    categories: ["Brick", "Plate", "Minifig"],
    parts: {
      id: rows.map((r) => r[0]),
      description: rows.map((r) => r[1]),
      category: rows.map((r) => r[2]),
      keywords: rows.map((r) => r[3]),
      flags: rows.map((r) => r[4]),
    },
    aliases: { "3001old": "3001" },
  });
}

const catalog = build();
const ALL: Visibility = { patterns: true, stickers: true, secondary: true };

function search(text: string, options: Partial<Query> = {}): string[] {
  const query: Query = { text, category: null, show: DEFAULT_VISIBILITY, ...options };
  return searchCatalog(catalog, query).map((part) => part.id);
}

describe("normalize", () => {
  it("lower-cases and tightens sizes", () => {
    expect(normalize("Brick  2 x  4")).toBe("brick 2x4");
    expect(normalize("Panel 1 x 2 x 3")).toBe("panel 1x2x3");
    expect(normalize("2X4")).toBe("2x4");
  });

  it("leaves an x that is not between digits alone", () => {
    expect(normalize("Axle x Hub")).toBe("axle x hub");
    expect(normalize("Technic Axle 4")).toBe("technic axle 4");
  });
});

describe("parseCatalog", () => {
  it("reads parts, categories and aliases", () => {
    expect(catalog.parts).toHaveLength(ROWS.length);
    expect(catalog.categories).toEqual(["Brick", "Plate", "Minifig"]);
    expect(catalog.aliases.get("3001old")).toBe("3001");
    expect(catalog.libraryUpdate).toBe("2026-10");
  });

  it("turns the flag bits into what the editor cares about", () => {
    const byId = new Map(catalog.parts.map((part) => [part.id, part]));
    expect(byId.get("3004p01")).toMatchObject({ pattern: true, sticker: false, secondary: false });
    expect(byId.get("3001d02")).toMatchObject({ pattern: false, sticker: true });
    expect(byId.get("30200")).toMatchObject({ secondary: true });
    // An assembled part is an ordinary part as far as the catalog goes.
    expect(byId.get("973c01")).toMatchObject({ pattern: false, sticker: false, secondary: false });
  });

  it("rejects a file whose columns do not line up", () => {
    expect(() => parseCatalog(null)).toThrow(/parts/);
    expect(() => parseCatalog({ parts: { id: ["1"] }, categories: [] })).toThrow(/description/);
    expect(() =>
      parseCatalog({
        categories: ["A"],
        parts: { id: ["1", "2"], description: ["a"], category: [0], keywords: [""], flags: [0] },
      }),
    ).toThrow(/different lengths/);
    expect(() =>
      parseCatalog({
        categories: ["A"],
        parts: { id: ["1"], description: ["a"], category: [3], keywords: [""], flags: [0] },
      }),
    ).toThrow(/unknown category/);
  });
});

describe("searchCatalog", () => {
  it("lists the plain parts, in catalog order, when nothing is typed", () => {
    expect(search("")).toEqual([
      "3005", "3004", "3001", "3020", "973c01", "4070", "u9386", "3705", "6587", "32073",
    ]);
  });

  it("includes hidden kinds when asked to", () => {
    expect(search("", { show: ALL })).toHaveLength(ROWS.length);
    expect(search("", { show: { ...DEFAULT_VISIBILITY, patterns: true } })).toContain("3004p01");
    expect(search("", { show: { ...DEFAULT_VISIBILITY, stickers: true } })).toContain("3001d02");
    expect(search("", { show: { ...DEFAULT_VISIBILITY, secondary: true } })).toContain("30200");
  });

  it("needs every word, in any order, in either spelling of a size", () => {
    expect(search("brick 2x4")).toEqual(["3001"]);
    expect(search("2 x 4 brick")).toEqual(["3001"]);
    expect(search("2X4")).toEqual(["3001", "3020"]);
    expect(search("brick plate")).toEqual([]);
  });

  it("limits the search to a category", () => {
    expect(search("2x4", { category: 1 })).toEqual(["3020"]);
    expect(search("", { category: 2 })).toEqual(["973c01"]);
  });

  it("puts ids that start with the text before matches in the name", () => {
    // "3020" by id, then nothing else; "30" matches three ids.
    expect(search("30")).toEqual(["3005", "3004", "3001", "3020"]);
    expect(search("302")).toEqual(["3020"]);
  });

  it("ranks a description that starts with the text above one that merely contains the words", () => {
    // Catalog order would put the electric motor first.
    expect(search("technic axle")).toEqual(["3705", "6587", "u9386", "32073"]);
    // "axle 4" as typed appears in one name only.
    expect(search("axle 4")).toEqual(["3705"]);
    // Words out of order still match, after the phrase matches.
    expect(search("axle technic")).toEqual(["u9386", "3705", "6587", "32073"]);
  });

  it("finds parts by keyword, after matches in the name", () => {
    expect(search("erling")).toEqual(["4070"]);
    expect(search("flat")).toEqual(["3020"]);
    // The id another catalog uses for a part finds it.
    expect(search("3626p01", { show: ALL })).toEqual(["3626bp01"]);
  });

  it("ignores the names of other catalogs in the keywords", () => {
    // "Rebrickable 3020" must not make the plate a match for "brick".
    expect(search("brick 2x4")).toEqual(["3001"]);
    expect(search("rebrickable")).toEqual([]);
    expect(search("bricklink", { show: ALL })).toEqual([]);
  });

  it("always finds a part by its exact id, whatever is hidden", () => {
    expect(search("3626bp01")).toEqual(["3626bp01"]);
    expect(search("3626BP01")).toEqual(["3626bp01"]);
    expect(search("30200", { category: 0 })).toEqual(["30200"]);
    // A partial id still respects the filters.
    expect(search("3626bp")).toEqual([]);
    expect(search("3626bp", { show: ALL })).toEqual(["3626bp01"]);
  });
});

describe("countByCategory", () => {
  it("counts what the visibility lets through", () => {
    expect(countByCategory(catalog, DEFAULT_VISIBILITY)).toEqual([8, 1, 1]);
    expect(countByCategory(catalog, ALL)).toEqual([10, 2, 2]);
  });
});
