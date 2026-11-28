import { describe, expect, it } from "vitest";

import { EditorDocument } from "./document";
import { quarterTurns } from "./geometry";
import { parseModel, resolveAliases, serializeModel } from "./ldraw";
import { IDENTITY_ROTATION } from "./model";

const SIMPLE = [
  "0 Little Car",
  "0 Name: car.ldr",
  "0 Author: Someone",
  "",
  "1 4 0 -24 0 1 0 0 0 1 0 0 0 1 3001.dat",
  "0 STEP",
  "1 1 20 -32 -10 0 0 1 0 1 0 -1 0 0 3020.dat",
  "0 // a note about the plate",
  "1 0x2FF8000 0 -40 0 1 0 0 0 1 0 0 0 1 3005.DAT",
  "0 STEP",
].join("\r\n");

describe("parseModel", () => {
  it("reads the parts of a plain model", () => {
    const model = parseModel(SIMPLE, "fallback.ldr");
    expect(model.parts.map((p) => [p.part, p.color, p.position])).toEqual([
      ["3001", 4, [0, -24, 0]],
      ["3020", 1, [20, -32, -10]],
      ["3005", 0x2ff8000, [0, -40, 0]],
    ]);
    expect(model.parts[0]!.rotation).toEqual(IDENTITY_ROTATION);
    expect(model.parts[1]!.rotation).toEqual(quarterTurns("y", 1));
    expect(model.mergedSubmodels).toBe(0);
    expect(model.droppedLines).toBe(0);
  });

  it("keeps the header and the lines between parts", () => {
    const model = parseModel(SIMPLE, "fallback.ldr");
    expect(model.preamble).toEqual(["0 Little Car", "0 Name: car.ldr", "0 Author: Someone", ""]);
    expect(model.parts[0]!.trailing).toEqual(["0 STEP"]);
    expect(model.parts[1]!.trailing).toEqual(["0 // a note about the plate"]);
    expect(model.parts[2]!.trailing).toEqual(["0 STEP"]);
  });

  it("names a model after its file unless the file names it", () => {
    expect(parseModel(SIMPLE, "fallback.ldr").name).toBe("fallback.ldr");
    expect(parseModel("0 FILE main.ldr\n0 Main\n", "x.mpd").name).toBe("main.ldr");
  });

  it("copes with Unix line endings, a byte order mark and odd spacing", () => {
    const text = "﻿0 Title\n  1   4  0 0 0   1 0 0  0 1 0  0 0 1   3001.dat  \n\n\n";
    const model = parseModel(text, "a.ldr");
    expect(model.parts).toHaveLength(1);
    expect(model.parts[0]!.part).toBe("3001");
    expect(model.preamble).toEqual(["0 Title"]);
  });

  it("keeps a line it cannot make sense of rather than losing it", () => {
    const model = parseModel("1 4 0 0 0 1 0 0 0 1 0 0 0 1 3001.dat\n1 4 zero 0 0 1 0 0 0 1 0 0 0 1 3001.dat\n", "a.ldr");
    expect(model.parts).toHaveLength(1);
    expect(model.parts[0]!.trailing).toEqual(["1 4 zero 0 0 1 0 0 0 1 0 0 0 1 3001.dat"]);
  });

  it("is empty for an empty file", () => {
    const model = parseModel("", "empty.ldr");
    expect(model.parts).toEqual([]);
    expect(model.preamble).toEqual([]);
  });
});

describe("parseModel with sub-models", () => {
  const MPD = [
    "0 FILE main.ldr",
    "0 Main model",
    "1 4 0 0 0 1 0 0 0 1 0 0 0 1 3001.dat",
    // The wheel assembly twice: in blue 100 to the right, and in its own colours, turned.
    "1 1 100 0 0 1 0 0 0 1 0 0 0 1 wheels.ldr",
    "1 16 0 0 200 0 0 1 0 1 0 -1 0 0 Wheels.LDR",
    "0 FILE wheels.ldr",
    "0 Wheel assembly",
    "1 16 10 0 0 1 0 0 0 1 0 0 0 1 3020.dat",
    "0 STEP",
    "1 0 0 8 30 1 0 0 0 1 0 0 0 1 axle.ldr",
    "2 24 0 0 0 1 0 0",
    "0 FILE axle.ldr",
    "1 16 0 0 5 1 0 0 0 1 0 0 0 1 3705.dat",
    "0 NOFILE",
    "1 4 0 0 0 1 0 0 0 1 0 0 0 1 9999.dat",
  ].join("\n");

  it("merges them into one flat list, each part where the nesting puts it", () => {
    const model = parseModel(MPD, "x.mpd");
    expect(model.name).toBe("main.ldr");
    expect(model.parts.map((p) => [p.part, p.color, p.position])).toEqual([
      ["3001", 4, [0, 0, 0]],
      // First reference: moved 100 along X, colour 16 becomes the reference's blue.
      ["3020", 1, [110, 0, 0]],
      // The axle keeps the black it was given; its part inherits that.
      ["3705", 0, [100, 8, 35]],
      // Second reference: a quarter turn swaps X and Z; colour 16 stays "inherit".
      ["3020", 16, [0, 0, 190]],
      ["3705", 0, [35, 8, 200]],
    ]);
    expect(model.parts[3]!.rotation).toEqual(quarterTurns("y", 1));
    // Two references to wheels, each with one to the axle.
    expect(model.mergedSubmodels).toBe(4);
  });

  it("counts what it could not keep from inside them", () => {
    // In each of the two copies of wheels: a step marker and a loose line.
    expect(parseModel(MPD, "x.mpd").droppedLines).toBe(4);
  });

  it("ignores what follows the end of the last model", () => {
    expect(parseModel(MPD, "x.mpd").parts.map((p) => p.part)).not.toContain("9999");
  });

  it("does not hang on a model that contains itself", () => {
    const loop = "0 FILE a.ldr\n1 16 0 0 0 1 0 0 0 1 0 0 0 1 a.ldr\n1 4 0 0 0 1 0 0 0 1 0 0 0 1 3001.dat\n";
    const model = parseModel(loop, "a.mpd");
    expect(model.parts.length).toBeGreaterThan(0);
    expect(model.parts.length).toBeLessThan(100);
  });
});

describe("resolveAliases", () => {
  it("swaps renamed parts for their current ids, following chains", () => {
    const aliases = new Map([["3001old", "3001a"], ["3001a", "3001"]]);
    const parts = [
      { part: "3001old", color: 4 },
      { part: "3020", color: 1 },
    ];
    const resolved = resolveAliases(parts, aliases);
    expect(resolved.map((p) => p.part)).toEqual(["3001", "3020"]);
    // A part that needs no change is passed through untouched.
    expect(resolved[1]).toBe(parts[1]);
  });
});

describe("serializeModel", () => {
  it("writes back what it read", () => {
    const document = new EditorDocument();
    document.replace(parseModel(SIMPLE, "car.ldr"));
    expect(serializeModel(document)).toBe(
      [
        "0 Little Car",
        "0 Name: car.ldr",
        "0 Author: Someone",
        "",
        "1 4 0 -24 0 1 0 0 0 1 0 0 0 1 3001.dat",
        "0 STEP",
        "1 1 20 -32 -10 0 0 1 0 1 0 -1 0 0 3020.dat",
        "0 // a note about the plate",
        // The file name comes back in lower case; the colour in hexadecimal.
        "1 0x2FF8000 0 -40 0 1 0 0 0 1 0 0 0 1 3005.dat",
        "0 STEP",
        "",
      ].join("\r\n"),
    );
  });

  it("writes numbers plainly", () => {
    const document = new EditorDocument();
    document.addPart({ part: "3001", color: 4, position: [0.5, -24.000001, 1e-9], rotation: [0.707107, 0, 0.707107, 0, 1, 0, -0.707107, 0, 0.707107] });
    const line = serializeModel(document).split("\r\n").find((l) => l.startsWith("1 "));
    expect(line).toBe("1 4 0.5 -24.000001 0 0.707107 0 0.707107 0 1 0 -0.707107 0 0.707107 3001.dat");
  });

  it("writes a new model with a header, and survives a round trip through the editor", () => {
    const document = new EditorDocument();
    const brick = document.addPart({ part: "3001", color: 4, position: [0, -24, 0] });
    document.addPart({ part: "s/3001s01", color: 1 });
    document.updateParts(new Map([[brick.id, { position: [20, -24, 0] }]]));

    const text = serializeModel(document);
    expect(text.startsWith("0 Untitled\r\n0 Name: untitled.ldr\r\n1 4 20 -24 0 ")).toBe(true);
    expect(text).toContain("s\\3001s01.dat");

    const again = parseModel(text, "untitled.ldr");
    expect(again.parts.map((p) => [p.part, p.color, p.position])).toEqual([
      ["3001", 4, [20, -24, 0]],
      ["s/3001s01", 1, [0, 0, 0]],
    ]);
  });

  it("keeps a part's trailing lines with it when the part is edited, and drops them with it", () => {
    const document = new EditorDocument();
    document.replace(parseModel(SIMPLE, "car.ldr"));
    const [first, second] = document.parts;
    document.updateParts(new Map([[first!.id, { color: 2 }]]));
    document.removeParts([second!.id]);

    const text = serializeModel(document);
    expect(text).toContain("1 2 0 -24 0 1 0 0 0 1 0 0 0 1 3001.dat\r\n0 STEP\r\n1 0x2FF8000");
    expect(text).not.toContain("a note about the plate");
  });
});
