import { describe, expect, it } from "vitest";

import { parseSlot, slotColor } from "./slots";

describe("parseSlot", () => {
  it("reads the converter's material names", () => {
    expect(parseSlot("ldraw:16")).toEqual({ kind: "main" });
    expect(parseSlot("ldraw:24")).toEqual({ kind: "edge" });
    expect(parseSlot("ldraw:4")).toEqual({ kind: "fixed", code: 4 });
    expect(parseSlot("ldraw:4:edge")).toEqual({ kind: "fixedEdge", code: 4 });
    expect(parseSlot("ldraw:0x2FF8000")).toEqual({ kind: "fixed", code: 0x2ff8000 });
  });

  it("treats any other name as the part's own colour", () => {
    expect(parseSlot("")).toEqual({ kind: "main" });
    expect(parseSlot("Material.001")).toEqual({ kind: "main" });
    expect(parseSlot("ldraw:red")).toEqual({ kind: "main" });
  });
});

describe("slotColor", () => {
  it("gives the part's colour to its main and edge slots", () => {
    expect(slotColor({ kind: "main" }, 4)).toEqual({ code: 4, edge: false });
    expect(slotColor({ kind: "edge" }, 4)).toEqual({ code: 4, edge: true });
  });

  it("keeps fixed colours whatever the part's colour", () => {
    expect(slotColor({ kind: "fixed", code: 0 }, 4)).toEqual({ code: 0, edge: false });
    expect(slotColor({ kind: "fixedEdge", code: 0 }, 4)).toEqual({ code: 0, edge: true });
  });
});
