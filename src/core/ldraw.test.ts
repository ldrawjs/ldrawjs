import { describe, expect, it } from "vitest";

import { EditorDocument } from "./document";
import { quarterTurns } from "./geometry";
import { parseModel, resolveAliases, serializeModel } from "./ldraw";
import { IDENTITY_ROTATION, type PartInstance } from "./model";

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
    // The ends of steps are understood, and are not also kept as text.
    expect(model.parts[0]!.trailing).toBeUndefined();
    expect(model.parts[1]!.trailing).toEqual(["0 // a note about the plate"]);
    expect(model.parts[2]!.trailing).toBeUndefined();
  });

  it("puts each part in the building step it is written in", () => {
    const model = parseModel(SIMPLE, "fallback.ldr");
    // The first step is the one a part is in that says nothing.
    expect(model.parts.map((p) => p.step)).toEqual([undefined, 2, 2]);
    // LPub's ROTSTEP ends a step as STEP does. A step with nothing in it still counts.
    const more = parseModel(
      ["0 Steps", "0 STEP", "1 4 0 0 0 1 0 0 0 1 0 0 0 1 3001.dat", "0 ROTSTEP 30 45 0 ABS", "0 STEP", "1 4 0 -24 0 1 0 0 0 1 0 0 0 1 3001.dat"].join(
        "\n",
      ),
      "steps.ldr",
    );
    expect(more.parts.map((p) => p.step)).toEqual([2, 4]);
    expect(more.preamble).toEqual(["0 Steps"]);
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
        // The end of the last step is not written: there is nothing after it to keep apart from.
        "",
      ].join("\r\n"),
    );
  });

  it("writes the parts of a step together and the steps in order, wherever the parts are in the model", () => {
    const part = (y: number, step?: number): PartInstance => ({
      id: `p${y}`,
      part: "3001",
      color: 4,
      position: [0, y, 0],
      rotation: IDENTITY_ROTATION,
      ...(step === undefined ? {} : { step }),
    });
    // The third step has nothing in it, and still takes its line.
    const text = serializeModel({ preamble: ["0 Steps"], parts: [part(-48, 4), part(0), part(-24, 2), part(-72, 2)] });
    expect(text.split("\r\n").map((line) => line.split(" ").slice(0, 4).join(" "))).toEqual([
      "0 Steps",
      "1 4 0 0",
      "0 STEP",
      "1 4 0 -24",
      "1 4 0 -72",
      "0 STEP",
      "0 STEP",
      "1 4 0 -48",
      "",
    ]);
    expect(parseModel(text, "steps.ldr").parts.map((p) => p.step)).toEqual([undefined, 2, 2, 4]);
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

describe("groups in model files", () => {
  const BRICK = "1 4 0 0 0 1 0 0 0 1 0 0 0 1 3001.dat";
  const PLATE = "1 1 0 -8 0 1 0 0 0 1 0 0 0 1 3020.dat";
  const grouped = [
    "0 Grouped",
    BRICK,
    "0 !LEOCAD GROUP BEGIN Chassis",
    PLATE,
    "0 !LEOCAD GROUP BEGIN Front wheels",
    BRICK,
    "0 STEP",
    PLATE,
    "0 !LEOCAD GROUP END",
    BRICK,
    "0 !LEOCAD GROUP END",
    PLATE,
  ].join("\r\n");

  it("reads LeoCAD's group lines, one group inside another", () => {
    const model = parseModel(grouped, "grouped.ldr");
    const [chassis, wheels] = model.groups;

    expect(model.groups.map((group) => group.name)).toEqual(["Chassis", "Front wheels"]);
    expect(chassis!.parent).toBeUndefined();
    expect(wheels!.parent).toBe(chassis!.id);
    expect(model.parts.map((part) => part.group)).toEqual([
      undefined,
      chassis!.id,
      wheels!.id,
      wheels!.id,
      chassis!.id,
      undefined,
    ]);
    // The group lines are understood, so they are not also kept as text.
    expect(model.preamble).toEqual(["0 Grouped"]);
    expect(model.parts.flatMap((part) => part.trailing ?? [])).toEqual([]);
    // A step ends inside a group, and the group goes on in the next.
    expect(model.parts.map((part) => part.step)).toEqual([undefined, undefined, undefined, 2, 2, 2]);
  });

  it("writes them back exactly as they were", () => {
    const document = new EditorDocument();
    document.replace({ ...parseModel(grouped, "grouped.ldr") });
    expect(serializeModel(document)).toBe(grouped + "\r\n");
  });

  it("takes two runs of the same name to be one group", () => {
    const model = parseModel(
      ["0 !LEOCAD GROUP BEGIN Wheels", BRICK, "0 !LEOCAD GROUP END", PLATE, "0 !LEOCAD GROUP BEGIN Wheels", BRICK].join("\n"),
      "wheels.ldr",
    );
    expect(model.groups).toHaveLength(1);
    expect(model.parts.map((part) => part.group !== undefined)).toEqual([true, false, true]);
  });

  it("writes a group whose parts are apart in the model as several runs", () => {
    const document = new EditorDocument();
    const a = document.addPart({ part: "3001", color: 4 });
    document.addPart({ part: "3020", color: 1 });
    const c = document.addPart({ part: "3001", color: 4 });
    document.groupParts([a.id, c.id], "Wheels");

    const lines = serializeModel(document).trimEnd().split("\r\n").slice(2);
    expect(lines.map((line) => line.replace(/^1 .* (\S+)$/, "$1"))).toEqual([
      "0 !LEOCAD GROUP BEGIN Wheels",
      "3001.dat",
      "0 !LEOCAD GROUP END",
      "3020.dat",
      "0 !LEOCAD GROUP BEGIN Wheels",
      "3001.dat",
      "0 !LEOCAD GROUP END",
    ]);
    // And reading that gives the one group back.
    const again = parseModel(serializeModel(document), "again.ldr");
    expect(again.groups.map((group) => group.name)).toEqual(["Wheels"]);
  });

  it("puts everything a sub-model brings in into the group its reference is in", () => {
    const model = parseModel(
      [
        "0 FILE main.ldr",
        "0 !LEOCAD GROUP BEGIN Axles",
        "1 16 0 0 0 1 0 0 0 1 0 0 0 1 axle.ldr",
        "0 !LEOCAD GROUP END",
        "0 FILE axle.ldr",
        BRICK,
        PLATE,
      ].join("\n"),
      "main.mpd",
    );
    expect(model.groups).toHaveLength(1);
    expect(model.parts.map((part) => part.group)).toEqual([model.groups[0]!.id, model.groups[0]!.id]);
  });
});

describe("models from BrickLink Studio", () => {
  // As Studio writes them: type 11 lines, sub-models named without an extension.
  const studio = [
    "0 FILE Cougar.io",
    "0 Untitled Model",
    "0 Name: Cougar",
    "0 CustomBrick",
    "0 NumOfBricks 3",
    "11 71 2771293696958229364 False 0 1.000000 -84.001590 14.999800 0.000000 0.000000 -1.000000 0.000000 1.000000 0.000000 1.000000 0.000000 -0.000001 3021.dat",
    "0 STEP",
    "11 16 -8802537311485440762 False 0 0.000000 -8.000000 0.000000 1.000000 0.000000 0.000000 0.000000 1.000000 0.000000 0.000000 0.000000 1.000000 cockpit base",
    "0 NOFILE",
    "0 FILE cockpit base",
    "0 Name: cockpit base",
    "11 0 4457909208054776085 False 0 10.000000 0.000000 0.000000 1.000000 0.000000 0.000000 0.000000 1.000000 0.000000 0.000000 0.000000 1.000000 47720.dat",
    "11 72 1006728864105760912 False 0 0.000000 -24.000000 0.000000 1.000000 0.000000 0.000000 0.000000 1.000000 0.000000 0.000000 0.000000 1.000000 61780.dat",
    "0 NOFILE",
  ].join("\r\n");

  it("reads Studio's own lines for placing parts", () => {
    const model = parseModel(studio, "Cougar.ldr");
    expect(model.name).toBe("Cougar.io");
    expect(model.mergedSubmodels).toBe(1);
    expect(model.parts.map((part) => [part.part, part.color, part.position])).toEqual([
      ["3021", 71, [1, -84.00159, 14.9998]],
      ["47720", 0, [10, -8, 0]],
      ["61780", 72, [0, -32, 0]],
    ]);
    expect(model.parts[0]!.rotation).toEqual([0, 0, -1, 0, 1, 0, 1, 0, -0.000001]);
  });

  it("writes them back as ordinary LDraw", () => {
    const document = new EditorDocument();
    document.replace({ ...parseModel(studio, "Cougar.ldr") });
    const lines = serializeModel(document).split("\r\n");
    expect(lines).toContain("1 71 1 -84.00159 14.9998 0 0 -1 0 1 0 1 0 -0.000001 3021.dat");
    expect(lines.some((line) => line.startsWith("11 "))).toBe(false);
  });

  it("does not take other lines that start with 11 for parts", () => {
    const model = parseModel("11 71 3021.dat\n11 71 a b c 1 2 3 x 0 0 0 1 0 0 0 1 3021.dat", "odd.ldr");
    expect(model.parts).toEqual([]);
  });
});
