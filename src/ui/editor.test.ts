import { createRoot, flush } from "solid-js";
import { describe, expect, it } from "vitest";

import {
  anglesOf,
  ColorTable,
  EditorDocument,
  IDENTITY_ROTATION,
  libraryUrls,
  parseCatalog,
  quarterTurns,
  type Box,
  type CatalogPart,
  type Library,
  type PointXZ,
  type Vec3,
} from "../core";
import { createEditor, type Editor } from "./editor";
import { isModelFile } from "./files";
import { handleKey } from "./keyboard";
import type { LanguageControl } from "./language";
import { editMenu, fileMenu, helpMenu, isCommand, isSubmenu, selectionMenu, stepItems, type MenuItem } from "./menu";

/** A catalog with two parts, one of which used to go by another id. */
const catalog = parseCatalog({
  categories: ["Brick"],
  parts: {
    id: ["3001", "3005"],
    description: ["Brick 2 x 4", "Brick 1 x 1"],
    category: [0, 0],
    keywords: ["", ""],
    flags: [0, 0],
  },
  aliases: { "3001old": "3001" },
});

/** A library that is never actually fetched from. */
const library: Library = {
  urls: libraryUrls({ libraryUrl: "/library/", defaultModel: null }),
  colors: new ColorTable([]),
  defaultModelUrl: null,
  fetchPart: () => Promise.reject(new Error("not available in tests")),
  fetchConnectors: () => Promise.reject(new Error("not available in tests")),
  loadCatalog: () => Promise.resolve(catalog),
};

const BRICK: CatalogPart = {
  id: "3001",
  description: "Brick 2 x 4",
  category: 0,
  keywords: "",
  pattern: false,
  sticker: false,
  secondary: false,
  searchName: "brick 2x4",
  searchText: "3001 brick 2x4 ",
};

const BRICK_BOX: Box = { min: [-40, -4, -20], max: [40, 24, 20] };

/** Creates an editor inside a reactive root and lets its setup settle. */
function setup(document = new EditorDocument()) {
  let editor!: Editor;
  const dispose = createRoot((dispose) => {
    editor = createEditor(document, library);
    return dispose;
  });
  flush();
  return { editor, document, dispose };
}

/** An interface that is in English and stays in it. */
const ENGLISH: LanguageControl = { language: () => "en", current: () => "en", set: async () => {} };

/** Stands in for the 3D view: every part is a 2 x 4, seen from a given side. */
function lookFrom(editor: Editor, view: PointXZ, slides: Vec3[] = []) {
  return editor.connectView({
    boxOf: () => BRICK_BOX,
    viewDirection: () => view,
    slide: (direction) => void slides.push(direction),
  });
}

const FRONT: PointXZ = { x: 0, z: 1 };

describe("placing", () => {
  it("places the picked part, in the current colour, as often as asked", () => {
    const { editor, document, dispose } = setup();

    // Nothing picked: there is nothing to place.
    editor.placeAt([0, -24, 0]);
    expect(document.parts).toEqual([]);

    // Picked and placed within the same event, before any flush.
    editor.pickPart(BRICK);
    editor.placeAt([0, -24, 0]);
    editor.setCurrentColor(1);
    editor.placeAt([80, -24, 0]);

    expect(document.parts.map((p) => [p.part, p.color, p.position])).toEqual([
      ["3001", 4, [0, -24, 0]],
      ["3001", 1, [80, -24, 0]],
    ]);
    flush();
    expect(editor.partCount()).toBe(2);
    expect(editor.pickedPart()).toBe(BRICK);
    dispose();
  });

  /** Stands in for the 3D view: a part held anywhere over it would land at `landing`, once its shape is `ready`. */
  function viewThatLands(editor: Editor, landing: () => Vec3 | null, ready: Promise<void> = Promise.resolve()) {
    const held: (object | null)[] = [];
    editor.connectView({
      boxOf: () => BRICK_BOX,
      viewDirection: () => FRONT,
      slide: () => {},
      aimPlacement: (place) => {
        held.push(place);
        const at = place ? landing() : null;
        return at && { position: at, rotation: IDENTITY_ROTATION };
      },
      placementReady: () => ready,
    });
    return held;
  }
  const AT = { clientX: 400, clientY: 300 };

  it("places a part dragged out of the catalog where it is let go, once, and lets go of it", () => {
    const { editor, document, dispose } = setup();
    const held = viewThatLands(editor, () => [20, -48, 0]);

    editor.pickPart(BRICK);
    editor.aimPart({ clientX: 10, clientY: 10 });
    editor.aimPart(AT);
    expect(held).toEqual([{ clientX: 10, clientY: 10 }, AT]);
    // Held, not placed: nothing is in the model until it is let go.
    expect(document.parts).toEqual([]);

    editor.dropPart();
    expect(document.parts.map((p) => [p.part, p.position])).toEqual([["3001", [20, -48, 0]]]);
    flush();
    expect(editor.pickedPart()).toBeNull();

    // Letting go again, with nothing held, places nothing more. One undo takes the part away.
    editor.dropPart();
    expect(document.parts).toHaveLength(1);
    editor.undo();
    expect(document.parts).toEqual([]);
    dispose();
  });

  it("places nothing when the part is let go where it would not land", async () => {
    const { editor, document, dispose } = setup();
    let over: Vec3 | null = [0, -24, 0];
    viewThatLands(editor, () => over);

    // Over the model, and then off the 3D view: over the catalog again, say.
    editor.pickPart(BRICK);
    editor.aimPart(AT);
    over = null;
    editor.aimPart({ clientX: 5, clientY: 5 });
    editor.dropPart();
    // The view is asked once more, in case it could not say before; it still has nowhere.
    await Promise.resolve();
    await Promise.resolve();
    expect(document.parts).toEqual([]);
    flush();
    expect(editor.pickedPart()).toBeNull();

    // Escape while dragging: the part is no longer held, and letting go of the button does nothing.
    over = [0, -24, 0];
    editor.pickPart(BRICK);
    editor.aimPart(AT);
    editor.cancel();
    editor.aimPart(AT);
    editor.dropPart();
    await Promise.resolve();
    expect(document.parts).toEqual([]);
    dispose();
  });

  it("puts a part down where it was let go even when that was before the 3D view could show it", async () => {
    const { editor, document, dispose } = setup();
    // The part's shape has not arrived: until it has, the view cannot say where the part would land.
    let arrived = false;
    let arrive!: () => void;
    const ready = new Promise<void>((resolve) => (arrive = resolve));
    viewThatLands(editor, () => (arrived ? [40, -24, 20] : null), ready);

    editor.pickPart(BRICK);
    editor.aimPart(AT);
    editor.dropPart();
    // Not yet; and it is still the part in hand.
    expect(document.parts).toEqual([]);

    arrived = true;
    arrive();
    await ready;
    await Promise.resolve();
    expect(document.parts.map((p) => p.position)).toEqual([[40, -24, 20]]);
    flush();
    expect(editor.pickedPart()).toBeNull();
    dispose();
  });

  it("does not put a part down late if another was taken in the meantime", async () => {
    const { editor, document, dispose } = setup();
    let arrive!: () => void;
    const ready = new Promise<void>((resolve) => (arrive = resolve));
    let lands = false;
    editor.connectView({
      boxOf: () => BRICK_BOX,
      viewDirection: () => FRONT,
      slide: () => {},
      aimPlacement: () => (lands ? { position: [40, -24, 20], rotation: IDENTITY_ROTATION } : null),
      placementReady: () => ready,
    });

    editor.pickPart(BRICK);
    editor.aimPart(AT);
    editor.dropPart();
    // Taken again before the first one's shape arrived.
    editor.pickPart(BRICK);
    lands = true;
    arrive();
    await ready;
    await Promise.resolve();
    expect(document.parts).toEqual([]);
    flush();
    expect(editor.pickedPart()).toBe(BRICK);
    dispose();
  });

  it("opens a dropped file only if it is a model", () => {
    for (const name of ["car.ldr", "Castle.MPD", "3001.dat", "model.io", " spaced.ldr "]) expect(isModelFile(name)).toBe(true);
    // A picture dragged out of the catalog arrives as a file named like this.
    for (const name of ["3001.png", "photo.jpg", "notes.txt", "ldr", "car.ldr.png", ""]) expect(isModelFile(name)).toBe(false);
  });

  it("turns the part being placed rather than the selection", () => {
    const { editor, document, dispose } = setup();
    const existing = document.addPart({ part: "3001", color: 4 });
    document.setSelection([existing.id]);

    editor.pickPart(BRICK);
    editor.turn(1);
    editor.placeAt([0, -24, 0]);

    expect(document.parts[0]!.rotation).toEqual(IDENTITY_ROTATION);
    expect(document.parts[1]!.rotation).toEqual(quarterTurns("y", -1));
    flush();
    expect(editor.placementRotation()).toEqual(quarterTurns("y", -1));

    // Picking again starts the right way up.
    editor.pickPart(BRICK);
    editor.placeAt([80, -24, 0]);
    expect(document.parts[2]!.rotation).toEqual(IDENTITY_ROTATION);
    dispose();
  });
});

describe("selecting", () => {
  it("replaces, adds to and toggles the selection", () => {
    const { editor, document, dispose } = setup();
    const a = document.addPart({ part: "3001", color: 4 });
    const b = document.addPart({ part: "3001", color: 4 });
    const c = document.addPart({ part: "3001", color: 4 });

    editor.select([a.id], "replace");
    editor.select([b.id], "replace");
    expect([...document.selection]).toEqual([b.id]);

    editor.select([a.id, c.id], "add");
    expect(document.selection.size).toBe(3);

    editor.select([a.id], "toggle");
    editor.select([a.id, b.id], "toggle");
    expect(new Set(document.selection)).toEqual(new Set([a.id, c.id]));

    // A click on nothing clears; with Shift held it leaves things alone.
    editor.select([], "toggle");
    expect(document.selection.size).toBe(2);
    editor.select([], "replace");
    expect(document.selection.size).toBe(0);

    editor.selectAll();
    expect(document.selection.size).toBe(3);
    dispose();
  });
});

describe("editing the selection", () => {
  it("moves the selected parts, and only those", () => {
    const { editor, document, dispose } = setup();
    const a = document.addPart({ part: "3001", color: 4, position: [0, -24, 0] });
    const b = document.addPart({ part: "3001", color: 4, position: [100, -24, 0] });
    editor.select([a.id], "replace");

    editor.moveBy([20, 0, -40]);
    expect(document.parts[0]!.position).toEqual([20, -24, -40]);
    expect(document.parts[1]).toBe(b);
    dispose();
  });

  it("nudges by the snap step, in the direction the user sees", () => {
    const { editor, document, dispose } = setup();
    const a = document.addPart({ part: "3001", color: 4, position: [0, -24, 0] });
    editor.select([a.id], "replace");
    const position = () => document.parts[0]!.position;

    lookFrom(editor, FRONT);
    editor.nudge("forward");
    expect(position()).toEqual([0, -24, 20]);
    editor.nudge("right");
    expect(position()).toEqual([20, -24, 20]);
    editor.nudge("back");
    editor.nudge("left");
    expect(position()).toEqual([0, -24, 0]);

    // Seen from the other side, "forward" is the opposite way.
    lookFrom(editor, { x: 0.1, z: -1 });
    editor.nudge("forward");
    expect(position()).toEqual([0, -24, -20]);

    // A finer snap makes smaller steps; up and down always move by a plate.
    editor.setSnapStep(5);
    editor.nudge("back");
    expect(position()).toEqual([0, -24, -15]);
    editor.nudge("up");
    expect(position()).toEqual([0, -32, -15]);
    editor.nudge("down");
    editor.nudge("down");
    expect(position()).toEqual([0, -16, -15]);
    dispose();
  });

  it("turns the selection about the vertical, there and back", () => {
    const { editor, document, dispose } = setup();
    lookFrom(editor, FRONT);
    const a = document.addPart({ part: "3001", color: 4, position: [0, -24, 0] });
    editor.select([a.id], "replace");

    editor.turn(1);
    expect(document.parts[0]!.rotation).toEqual(quarterTurns("y", -1));
    expect(document.parts[0]!.position).toEqual([0, -24, 0]);
    editor.turn(-1);
    expect(document.parts[0]!.rotation).toEqual(IDENTITY_ROTATION);
    dispose();
  });

  it("turns the selection by any angle about an axis, as the rings do, in one step that can be undone", () => {
    const { editor, document, dispose } = setup();
    lookFrom(editor, FRONT);
    const a = document.addPart({ part: "3001", color: 4, position: [0, -24, 0] });
    const b = document.addPart({ part: "3001", color: 4, position: [80, -24, 0] });
    editor.select([a.id, b.id], "replace");

    editor.rotateBy("y", 30);
    expect(document.parts.map((part) => anglesOf(part.rotation))).toEqual([
      { x: 0, y: 30, z: 0 },
      { x: 0, y: 30, z: 0 },
    ]);
    // About a point of the first part: that one stays where it is, the other goes round it.
    expect(document.parts[0]!.position).toEqual([0, -24, 0]);
    expect(document.parts[1]!.position[0]).toBeCloseTo(80 * Math.cos(Math.PI / 6), 3);
    expect(document.parts[1]!.position[2]).toBeCloseTo(-80 * Math.sin(Math.PI / 6), 3);

    // Tipped about X the part is left where the turn puts it, not stood back on the floor.
    editor.select([a.id], "replace");
    editor.rotateBy("x", 90);
    expect(document.parts[0]!.position).toEqual([0, -14, -10]);

    editor.undo();
    editor.undo();
    expect(document.parts.map((part) => [part.position, part.rotation])).toEqual([
      [[0, -24, 0], IDENTITY_ROTATION],
      [[80, -24, 0], IDENTITY_ROTATION],
    ]);
    dispose();
  });

  it("selects with one click, and with a second click on the same goes between moving and turning", () => {
    const { editor, document, dispose } = setup();
    const a = document.addPart({ part: "3001", color: 4, position: [0, -24, 0] });
    const b = document.addPart({ part: "3001", color: 4, position: [80, -24, 0] });

    editor.click(a.id, "replace");
    flush();
    expect([...document.selection]).toEqual([a.id]);
    expect(editor.turning()).toBe(false);

    // The same part again: nothing new is selected, and it is now for turning.
    editor.click(a.id, "replace");
    flush();
    expect([...document.selection]).toEqual([a.id]);
    expect(editor.turning()).toBe(true);

    // Turning it leaves it for turning: the next ring can be taken straight away.
    editor.rotateBy("y", 30);
    flush();
    expect(editor.turning()).toBe(true);

    // And once more: back to moving.
    editor.click(a.id, "replace");
    flush();
    expect(editor.turning()).toBe(false);

    // Another part is a first click again, whatever the one before was for.
    editor.click(a.id, "replace");
    editor.click(b.id, "replace");
    flush();
    expect([...document.selection]).toEqual([b.id]);
    expect(editor.turning()).toBe(false);
    dispose();
  });

  it("is for moving again whenever what is selected changes", () => {
    const { editor, document, dispose } = setup();
    const a = document.addPart({ part: "3001", color: 4, position: [0, -24, 0] });
    const b = document.addPart({ part: "3001", color: 4, position: [80, -24, 0] });
    const turnA = () => {
      editor.click(a.id, "replace");
      editor.click(a.id, "replace");
      flush();
      expect(editor.turning()).toBe(true);
    };

    // A click on nothing.
    turnA();
    editor.click(null, "replace");
    flush();
    expect(document.selection.size).toBe(0);
    expect(editor.turning()).toBe(false);

    // A part added to the selection with Shift.
    turnA();
    editor.click(b.id, "toggle");
    flush();
    expect(document.selection.size).toBe(2);
    expect(editor.turning()).toBe(false);

    // A rectangle dragged around other parts.
    turnA();
    editor.pick([b.id], "replace");
    flush();
    expect(editor.turning()).toBe(false);

    // A part picked from the catalog: a press now places it.
    turnA();
    editor.pickPart(catalog.parts[0]!);
    flush();
    expect(editor.turning()).toBe(false);
    dispose();
  });

  it("clicks a whole group into turning, and a part of it with the rest selected too", () => {
    const { editor, document, dispose } = setup();
    const a = document.addPart({ part: "3001", color: 4, position: [0, -24, 0] });
    const b = document.addPart({ part: "3001", color: 4, position: [80, -24, 0] });
    document.setSelection([a.id, b.id]);
    editor.group();
    document.clearSelection();
    flush();

    // The first click on one part selects the group; the second, on the other part, is still a click on what is selected.
    editor.click(a.id, "replace");
    flush();
    expect(document.selection.size).toBe(2);
    expect(editor.turning()).toBe(false);
    editor.click(b.id, "replace");
    flush();
    expect(editor.turning()).toBe(true);
    dispose();
  });

  it("cancels turning before it lets go of the selection, as Escape does", () => {
    const { editor, document, dispose } = setup();
    const a = document.addPart({ part: "3001", color: 4, position: [0, -24, 0] });
    editor.click(a.id, "replace");
    editor.click(a.id, "replace");
    flush();

    editor.cancel();
    flush();
    expect(editor.turning()).toBe(false);
    expect(document.selection.size).toBe(1);

    editor.cancel();
    flush();
    expect(document.selection.size).toBe(0);
    dispose();
  });

  it("turns nothing by no angle, and nothing with nothing selected", () => {
    const { editor, document, dispose } = setup();
    lookFrom(editor, FRONT);
    const a = document.addPart({ part: "3001", color: 4, position: [0, -24, 0] });
    const before = document.parts;

    editor.rotateBy("y", 45);
    expect(document.parts).toBe(before);
    editor.select([a.id], "replace");
    editor.rotateBy("y", 0);
    expect(document.parts).toBe(before);
    dispose();
  });

  it("tips the selection over and leaves it standing on the same level", () => {
    const { editor, document, dispose } = setup();
    lookFrom(editor, FRONT);
    const a = document.addPart({ part: "3001", color: 4, position: [0, -24, 0] });
    editor.select([a.id], "replace");

    editor.tip(1);
    const tipped = document.parts[0]!;
    expect(tipped.rotation).not.toEqual(IDENTITY_ROTATION);
    // Seen from the front it tips about X, so it is still 80 wide; its origin moved up or down
    // by exactly what keeps the underside on the ground.
    expect(tipped.position[0]).toBe(0);
    editor.tip(-1);
    expect(document.parts[0]!.rotation).toEqual(IDENTITY_ROTATION);
    expect(document.parts[0]!.position).toEqual([0, -24, 0]);
    dispose();
  });

  it("duplicates the selection to the side, as one undo step, and selects the copies", () => {
    const { editor, document, dispose } = setup();
    lookFrom(editor, FRONT);
    const a = document.addPart({ part: "3001", color: 4, position: [0, -24, 0] });
    const b = document.addPart({ part: "3020", color: 1, position: [0, -32, 0] });
    editor.select([a.id, b.id], "replace");

    editor.duplicate();
    expect(document.parts).toHaveLength(4);
    expect(document.parts.slice(2).map((p) => [p.part, p.color, p.position])).toEqual([
      ["3001", 4, [20, -24, 0]],
      ["3020", 1, [20, -32, 0]],
    ]);
    expect(new Set(document.selection)).toEqual(new Set(document.parts.slice(2).map((p) => p.id)));

    editor.undo();
    expect(document.parts).toEqual([a, b]);

    // With nothing selected it does nothing, and records nothing.
    editor.select([], "replace");
    editor.duplicate();
    expect(document.parts).toHaveLength(2);
    dispose();
  });

  it("paints the selected parts and makes the colour current", () => {
    const { editor, document, dispose } = setup();
    const a = document.addPart({ part: "3001", color: 4 });
    const b = document.addPart({ part: "3001", color: 4 });
    editor.select([a.id], "replace");

    editor.paint(1);
    expect(document.parts.map((p) => p.color)).toEqual([1, 4]);
    expect(document.parts[1]).toBe(b);
    flush();
    expect(editor.currentColor()).toBe(1);

    // New parts follow, and it can be undone.
    editor.pickPart(BRICK);
    editor.placeAt([0, -24, 0]);
    expect(document.parts[2]!.color).toBe(1);
    editor.undo();
    editor.undo();
    expect(document.parts.map((p) => p.color)).toEqual([4, 4]);
    dispose();
  });

  it("only changes the current colour when nothing is selected", () => {
    const { editor, document, dispose } = setup();
    document.addPart({ part: "3001", color: 4 });
    editor.paint(14);
    expect(document.parts[0]!.color).toBe(4);
    expect(document.canUndo).toBe(true); // the placed part, not the paint
    document.undo();
    expect(document.canUndo).toBe(false);
    flush();
    expect(editor.currentColor()).toBe(14);
    dispose();
  });

  it("deletes the selected parts", () => {
    const { editor, document, dispose } = setup();
    const a = document.addPart({ part: "3001", color: 4 });
    const b = document.addPart({ part: "3020", color: 1 });
    editor.select([a.id], "replace");

    editor.deleteSelection();
    expect(document.parts).toEqual([b]);
    editor.deleteSelection();
    expect(document.parts).toEqual([b]);
    dispose();
  });
});

describe("the model tree and properties", () => {
  it("offers the parts, the selection and the hidden parts as live lists", () => {
    const { editor, document, dispose } = setup();
    const a = document.addPart({ part: "3001", color: 4 });
    const b = document.addPart({ part: "3005", color: 1 });
    editor.select([a.id], "replace");
    flush();
    expect(editor.parts()).toEqual([a, b]);
    expect([...editor.selection()]).toEqual([a.id]);

    editor.setHidden([a.id], true);
    flush();
    expect([...editor.hidden()]).toEqual([a.id]);
    // Hiding deselects, and is not something to undo or to save.
    expect(editor.selection().size).toBe(0);
    expect(document.isModified).toBe(true); // from adding the parts, not from hiding
    editor.undo();
    expect(document.parts).toEqual([a]);

    editor.showAll();
    flush();
    expect(editor.hidden().size).toBe(0);
    dispose();
  });

  it("names parts from the catalog once it has loaded", async () => {
    const { editor, dispose } = setup();
    // The catalog arrives a moment after the editor starts.
    await Promise.resolve();
    await Promise.resolve();
    flush();
    expect(editor.catalog()).not.toBeNull();
    expect(editor.describePart("3001")).toBe("Brick 2 x 4");
    expect(editor.describePart("no-such-part")).toBe("");
    dispose();
  });

  it("sets the exact position and orientation of the one selected part", () => {
    const { editor, document, dispose } = setup();
    const a = document.addPart({ part: "3001", color: 4, position: [0, -24, 0] });
    const b = document.addPart({ part: "3005", color: 1 });
    editor.select([a.id], "replace");

    editor.setPosition([15, -24, 7.5]);
    editor.setRotation(quarterTurns("y", 1));
    expect(document.parts[0]).toMatchObject({ position: [15, -24, 7.5], rotation: quarterTurns("y", 1) });
    expect(document.parts[1]).toBe(b);

    // With several parts selected, or none, there is no single part to set.
    editor.select([a.id, b.id], "replace");
    editor.setPosition([0, 0, 0]);
    editor.select([], "replace");
    editor.setPosition([0, 0, 0]);
    expect(document.parts[0]!.position).toEqual([15, -24, 7.5]);
    dispose();
  });
});

describe("undo and redo", () => {
  it("reports whether there is anything to undo or redo", () => {
    const { editor, document, dispose } = setup();
    expect(editor.canUndo()).toBe(false);

    document.addPart({ part: "3001", color: 4 });
    flush();
    expect(editor.canUndo()).toBe(true);
    expect(editor.canRedo()).toBe(false);

    editor.undo();
    flush();
    expect(editor.canUndo()).toBe(false);
    expect(editor.canRedo()).toBe(true);
    expect(editor.partCount()).toBe(0);

    editor.redo();
    flush();
    expect(editor.partCount()).toBe(1);
    dispose();
  });
});

describe("cancel", () => {
  it("cancels placing first, and the selection only after that", () => {
    const { editor, document, dispose } = setup();
    const a = document.addPart({ part: "3001", color: 4 });
    editor.select([a.id], "replace");
    editor.pickPart(BRICK);

    editor.cancel();
    flush();
    expect(editor.pickedPart()).toBeNull();
    expect(document.selection.size).toBe(1);

    editor.cancel();
    expect(document.selection.size).toBe(0);
    dispose();
  });
});

describe("model files", () => {
  const FILE = [
    "0 Little Car",
    "1 4 0 -24 0 1 0 0 0 1 0 0 0 1 3001old.dat",
    "0 STEP",
    "1 1 0 -48 0 1 0 0 0 1 0 0 0 1 3005.dat",
    "1 2 0 -72 0 1 0 0 0 1 0 0 0 1 no-such-part.dat",
  ].join("\r\n");

  it("opens a model, bringing renamed parts up to date and counting unknown ones", async () => {
    const { editor, document, dispose } = setup();
    document.addPart({ part: "3005", color: 4 });

    const report = await editor.loadModel("car.ldr", FILE);

    expect(report).toEqual({ name: "car.ldr", parts: 3, mergedSubmodels: 0, droppedLines: 0, unknownParts: 1 });
    expect(document.parts.map((p) => p.part)).toEqual(["3001", "3005", "no-such-part"]);
    expect(document.isModified).toBe(false);
    expect(document.canUndo).toBe(false);
    flush();
    expect(editor.modelName()).toBe("car.ldr");
    expect(editor.modified()).toBe(false);
    expect(editor.partCount()).toBe(3);
    dispose();
  });

  it("writes the model back as LDraw text, with what it did not interpret", async () => {
    const { editor, dispose } = setup();
    await editor.loadModel("car.ldr", FILE);
    const text = editor.modelText();
    // The renamed part is written under its current name.
    expect(text).toBe(FILE.replace("3001old", "3001") + "\r\n");
    dispose();
  });

  it("tracks whether there is something to save", async () => {
    const { editor, document, dispose } = setup();
    await editor.loadModel("car.ldr", FILE);
    editor.select([document.parts[0]!.id], "replace");
    editor.paint(14);
    flush();
    expect(editor.modified()).toBe(true);

    editor.markSaved("car-yellow.ldr");
    flush();
    expect(editor.modified()).toBe(false);
    expect(editor.modelName()).toBe("car-yellow.ldr");
    dispose();
  });

  it("starts a new, empty, untitled model", async () => {
    const { editor, document, dispose } = setup();
    await editor.loadModel("car.ldr", FILE);
    editor.newModel();
    expect(document.parts).toEqual([]);
    expect(document.name).toBe("untitled.ldr");
    expect(document.isModified).toBe(false);
    expect(editor.modelText()).toBe("0 Untitled\r\n0 Name: untitled.ldr\r\n");
    dispose();
  });

  it("brings a backed-up model back as it was, saved or not", () => {
    const { editor, document, dispose } = setup();
    editor.restoreModel("car.ldr", FILE, false);
    expect(document.parts).toHaveLength(3);
    expect(document.name).toBe("car.ldr");
    expect(document.isModified).toBe(true);
    // Nothing is looked up: the text is taken as the editor wrote it.
    expect(document.parts[0]!.part).toBe("3001old");

    editor.restoreModel("car.ldr", FILE, true);
    expect(document.isModified).toBe(false);
    dispose();
  });
});

describe("the editor's signals", () => {
  it("mirror the document", () => {
    const { editor, document, dispose } = setup();
    expect(editor.partCount()).toBe(0);

    const brick = document.addPart({ part: "3001", color: 4 });
    document.addPart({ part: "3020", color: 1 });
    document.setSelection([brick.id]);
    flush();
    expect(editor.partCount()).toBe(2);
    expect(editor.selectionCount()).toBe(1);

    document.removeParts([brick.id]);
    flush();
    expect(editor.partCount()).toBe(1);
    expect(editor.selectionCount()).toBe(0);
    dispose();
  });

  it("start from the document's current contents", () => {
    const document = new EditorDocument();
    document.addPart({ part: "3001", color: 4 });
    const { editor, dispose } = setup(document);
    expect(editor.partCount()).toBe(1);
    dispose();
  });

  it("stop following the document once disposed", () => {
    const { editor, document, dispose } = setup();
    dispose();
    document.addPart({ part: "3001", color: 4 });
    flush();
    expect(editor.partCount()).toBe(0);
  });

  it("keep interface state apart from the document", () => {
    const { editor, document, dispose } = setup();
    expect(editor.snapStep()).toBe(20);

    editor.setSnapStep(5);
    editor.setRenderer("WebGPU");
    editor.setMessage("Could not load part 3001");
    flush();
    expect(editor.snapStep()).toBe(5);
    expect(editor.renderer()).toBe("WebGPU");
    expect(editor.message()).toBe("Could not load part 3001");
    expect(document.parts).toEqual([]);
    expect(document.canUndo).toBe(false);
    dispose();
  });
});

describe("groups", () => {
  /** Five bricks in a row, and an editor looking at them from the front. */
  function bricks() {
    const context = setup();
    lookFrom(context.editor, FRONT);
    const ids = [0, 1, 2, 3, 4].map(
      (i) => context.document.addPart({ part: "3001", color: 4, position: [i * 80, -24, 0] }).id,
    ) as [string, string, string, string, string];
    return { ...context, ids };
  }
  const groupOf = (document: EditorDocument, id: string) => document.parts.find((part) => part.id === id)?.group;

  it("groups the selection and takes the group apart again", () => {
    const { editor, document, ids, dispose } = bricks();
    const [a, b, c] = ids;
    expect(editor.canGroup()).toBe(false);
    expect(editor.canUngroup()).toBe(false);

    editor.select([a, b], "replace");
    expect(editor.canGroup()).toBe(true);
    editor.group();
    flush();
    expect(editor.groups().map((group) => group.name)).toEqual(["Group 1"]);
    expect(groupOf(document, a)).toBe(editor.groups()[0]!.id);
    // The parts stay selected, and now they are a group: there is nothing more to group.
    expect(new Set(document.selection)).toEqual(new Set([a, b]));
    expect(editor.canGroup()).toBe(false);
    expect(editor.canUngroup()).toBe(true);
    expect(editor.selectedGroup()?.name).toBe("Group 1");

    // With a part from outside as well, the selection is no longer just that group.
    editor.select([c], "add");
    expect(editor.selectedGroup()).toBeNull();
    expect(editor.canGroup()).toBe(true);

    editor.select([a, b], "replace");
    editor.ungroup();
    flush();
    expect(editor.groups()).toEqual([]);
    expect(groupOf(document, a)).toBeUndefined();
    dispose();
  });

  it("selects a whole group when the 3D view picks one of its parts", () => {
    const { editor, document, ids, dispose } = bricks();
    const [a, b, c, d] = ids;
    editor.select([a, b], "replace");
    editor.group();

    editor.pick([a], "replace");
    expect(new Set(document.selection)).toEqual(new Set([a, b]));
    // Shift and a click on another part adds it; on the group, takes the group out.
    editor.pick([c], "toggle");
    expect(document.selection.size).toBe(3);
    editor.pick([b], "toggle");
    expect([...document.selection]).toEqual([c]);
    // A rectangle that touches the group takes all of it.
    editor.pick([b, d], "add");
    expect(new Set(document.selection)).toEqual(new Set([a, b, c, d]));
    // The model tree still selects exactly what was clicked.
    editor.select([a], "replace");
    expect([...document.selection]).toEqual([a]);
    dispose();
  });

  it("duplicates a group as a group of its own, in one step", () => {
    const { editor, document, ids, dispose } = bricks();
    const [a, b, c] = ids;
    editor.select([a, b], "replace");
    editor.group();
    const original = document.groups[0]!;

    editor.duplicate();
    expect(document.groups.map((group) => group.name)).toEqual(["Group 1", "Group 2"]);
    const copies = document.parts.slice(5);
    expect(copies.map((copy) => copy.group)).toEqual([document.groups[1]!.id, document.groups[1]!.id]);
    expect(new Set(document.selection)).toEqual(new Set(copies.map((copy) => copy.id)));
    editor.undo();
    expect(document.groups).toEqual([original]);

    // A copy of one part of a group stays in the group; a copy of a loose part stays loose.
    editor.select([a, c], "replace");
    editor.duplicate();
    expect(document.groups).toEqual([original]);
    expect(document.parts.slice(5).map((copy) => copy.group)).toEqual([original.id, undefined]);
    dispose();
  });

  it("renames a group, opening whatever it is inside first", () => {
    const { editor, document, ids, dispose } = bricks();
    const [a, b, c] = ids;
    editor.select([a, b], "replace");
    editor.group();
    editor.select([a, b, c], "replace");
    editor.group();
    const [inner, outer] = document.groups as [typeof document.groups[0], typeof document.groups[0]];

    editor.toggleCollapsed(outer.id);
    editor.toggleCollapsed(inner.id);
    flush();
    expect(editor.collapsed()).toEqual(new Set([outer.id, inner.id]));

    editor.startRename(inner.id);
    flush();
    expect(editor.renaming()).toBe(inner.id);
    expect(editor.collapsed()).toEqual(new Set([inner.id]));

    editor.renameGroup(inner.id, "Front wheels");
    flush();
    expect(editor.renaming()).toBeNull();
    expect(editor.groups().find((group) => group.id === inner.id)?.name).toBe("Front wheels");

    editor.toggleCollapsed(inner.id);
    flush();
    expect(editor.collapsed().size).toBe(0);
    dispose();
  });

  it("keeps groups through saving and opening", async () => {
    const { editor, document, ids, dispose } = bricks();
    editor.select([ids[1], ids[2]], "replace");
    editor.group();
    editor.renameGroup(document.groups[0]!.id, "Axle");
    const text = editor.modelText();
    expect(text).toContain("0 !LEOCAD GROUP BEGIN Axle\r\n");

    await editor.loadModel("again.ldr", text);
    expect(document.groups.map((group) => group.name)).toEqual(["Axle"]);
    expect(document.parts.map((part) => part.group !== undefined)).toEqual([false, true, true, false, false]);
    expect(document.isModified).toBe(false);

    editor.restoreModel("again.ldr", text, false);
    expect(document.groups.map((group) => group.name)).toEqual(["Axle"]);
    dispose();
  });

  it("offers a menu that follows the selection", () => {
    const { editor, document, ids, dispose } = bricks();
    const [a, b] = ids;
    const menu = () =>
      Object.fromEntries(
        selectionMenu(editor)
          .filter(isCommand)
          .map((item) => [item.label, item]),
      );

    expect(menu()).toMatchObject({
      Group: { enabled: false },
      Ungroup: { enabled: false },
      Duplicate: { enabled: false },
      Hide: { enabled: false },
      Delete: { enabled: false },
      "Select All": { enabled: true },
      "Show All": { enabled: false },
    });
    expect(menu().Rename).toBeUndefined();

    editor.select([a, b], "replace");
    expect(menu()).toMatchObject({ Group: { enabled: true }, Ungroup: { enabled: false } });
    menu().Group!.run();
    expect(menu()).toMatchObject({ Group: { enabled: false }, Ungroup: { enabled: true }, Rename: { enabled: true } });

    menu().Rename!.run();
    flush();
    expect(editor.renaming()).toBe(document.groups[0]!.id);

    menu().Hide!.run();
    expect(document.hidden.size).toBe(2);
    expect(menu()["Show All"]!.enabled).toBe(true);
    menu()["Show All"]!.run();
    expect(document.hidden.size).toBe(0);
    dispose();
  });
});

describe("the menus of the top bar", () => {
  const entries = (items: readonly MenuItem[]) => items.filter(isCommand);
  const entry = (items: readonly MenuItem[], label: string) => entries(items).find((item) => item.label === label)!;
  /** The lines of the submenu a menu has under a label. */
  const submenu = (items: readonly MenuItem[], label: string) =>
    items.filter(isSubmenu).find((item) => item.label === label)!.items;

  it("File runs the file actions", () => {
    const calls: string[] = [];
    const files = {
      newModel: () => void calls.push("new"),
      open: async () => void calls.push("open"),
      openFile: async () => void calls.push("openFile"),
      save: async () => void calls.push("save"),
      saveAs: async () => void calls.push("saveAs"),
      openDefault: async () => void calls.push("openDefault"),
    };
    for (const item of entries(fileMenu(files))) item.run();
    expect(calls).toEqual(["new", "open", "save", "saveAs"]);
  });

  it("File opens the image exporter, once there is a model to make a picture of", () => {
    const { editor, document, dispose } = setup();
    const files = {
      newModel: () => {},
      open: async () => {},
      openFile: async () => {},
      save: async () => {},
      saveAs: async () => {},
      openDefault: async () => {},
    };
    const exportImage = () => entry(fileMenu(files, editor), "Export Image…");
    expect(exportImage().enabled).toBe(false);
    expect(editor.exportOpen()).toBe(false);

    document.addPart({ part: "3001", color: 4, position: [0, -24, 0] });
    expect(exportImage().enabled).toBe(true);
    exportImage().run();
    flush();
    expect(editor.exportOpen()).toBe(true);

    editor.showExport(false);
    flush();
    expect(editor.exportOpen()).toBe(false);
    // The exporter starts from where the 3D view's camera is, when the view can say.
    expect(editor.viewCamera()).toBeNull();
    dispose();
  });

  it("Edit greys out what cannot be done, and does the rest", () => {
    const { editor, document, dispose } = setup();
    lookFrom(editor, FRONT);
    let menu = editMenu(editor);
    for (const label of ["Undo", "Redo", "Turn Left", "Turn Right", "Duplicate", "Delete", "Group"]) {
      expect(entry(menu, label).enabled, label).toBe(false);
    }

    const a = document.addPart({ part: "3001", color: 4 });
    document.addPart({ part: "3001", color: 4 });
    editor.select([a.id], "replace");
    menu = editMenu(editor);
    expect(entry(menu, "Undo").enabled).toBe(true);
    expect(entry(menu, "Turn Left").enabled).toBe(true);
    // The two arrows turn opposite ways, and each item names its own.
    expect(entry(menu, "Turn Left").shortcut).toBe("←");
    expect(entry(menu, "Turn Right").shortcut).toBe("→");

    entry(menu, "Turn Left").run();
    expect(document.parts[0]!.rotation).toEqual(quarterTurns("y", -1));
    entry(editMenu(editor), "Undo").run();
    expect(document.parts[0]!.rotation).toEqual(IDENTITY_ROTATION);
    expect(entry(editMenu(editor), "Redo").enabled).toBe(true);

    // Renaming a group belongs to the menu at the cursor, not here.
    entry(editMenu(editor), "Select All").run();
    entry(editMenu(editor), "Group").run();
    expect(document.groups).toHaveLength(1);
    expect(entries(selectionMenu(editor)).some((item) => item.label === "Rename")).toBe(true);
    expect(entries(editMenu(editor)).some((item) => item.label === "Rename")).toBe(false);
    dispose();
  });

  it("Edit turns the pull of studs off and on again, with a tick while it is on", () => {
    const { editor, dispose } = setup();
    const toStuds = () => entry(submenu(editMenu(editor), "Snap"), "Snap to Studs");
    expect(editor.studSnap()).toBe(true);
    expect(toStuds().checked).toBe(true);
    expect(toStuds().radio).toBeUndefined();

    toStuds().run();
    flush();
    expect(editor.studSnap()).toBe(false);
    expect(toStuds().checked).toBe(false);

    toStuds().run();
    flush();
    expect(editor.studSnap()).toBe(true);
    // The step of the grid is its own setting, and stays as it was.
    expect(editor.snapStep()).toBe(20);
    dispose();
  });

  it("Edit sets the step that parts move and snap by, and ticks the one in force", () => {
    const { editor, document, dispose } = setup();
    lookFrom(editor, FRONT);
    const snap = () => submenu(editMenu(editor), "Snap");
    // The steps are a choice of one; what else the submenu has is not.
    const steps = () => entries(snap()).filter((item) => item.radio);
    const ticked = () => steps().filter((item) => item.checked).map((item) => item.label);

    expect(steps().map((item) => [item.label, item.detail])).toEqual([
      ["1 Stud", "20 LDU"],
      ["1/2 Stud", "10 LDU"],
      ["1/4 Stud", "5 LDU"],
      ["Fine", "1 LDU"],
    ]);
    expect(ticked()).toEqual(["1 Stud"]);

    entry(snap(), "1/2 Stud").run();
    flush();
    expect(editor.snapStep()).toBe(10);
    expect(ticked()).toEqual(["1/2 Stud"]);

    // What was chosen is what a nudge goes by.
    const a = document.addPart({ part: "3001", color: 4, position: [0, -24, 0] });
    editor.select([a.id], "replace");
    editor.nudge("right");
    expect(document.parts[0]!.position).toEqual([10, -24, 0]);
    dispose();
  });

  it("Help opens the page of shortcuts", () => {
    const { editor, dispose } = setup();
    entries(helpMenu(editor, ENGLISH))[0]!.run();
    flush();
    expect(editor.helpOpen()).toBe(true);
    dispose();
  });

  it("Help opens the about page, and leaves the page of shortcuts down", () => {
    const { editor, dispose } = setup();
    expect(editor.aboutOpen()).toBe(false);
    entry(helpMenu(editor, ENGLISH), "About ldrawjs studio").run();
    flush();
    expect(editor.aboutOpen()).toBe(true);
    expect(editor.helpOpen()).toBe(false);
    editor.showAbout(false);
    flush();
    expect(editor.aboutOpen()).toBe(false);
    dispose();
  });
});

describe("keyboard shortcuts", () => {
  /** A key press, as far as the shortcut handler looks at it. */
  function key(code: string, modifiers: Partial<KeyboardEvent> = {}): KeyboardEvent {
    return { code, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, ...modifiers } as KeyboardEvent;
  }

  describe("with Ctrl or ⌘ and a letter", () => {
    /** An editor with one part moved once: something to undo, and then to redo. */
    function moved() {
      const made = setup();
      lookFrom(made.editor, FRONT);
      const a = made.document.addPart({ part: "3001", color: 4, position: [0, -24, 0] });
      made.editor.select([a.id], "replace");
      made.editor.nudge("right");
      return { ...made, x: () => made.document.parts[0]!.position[0] };
    }
    const ctrl = (code: string, typed: string, more: Partial<KeyboardEvent> = {}) =>
      key(code, { key: typed, ctrlKey: true, ...more });

    it("go by the letter on the key where the keyboard is English", () => {
      const { editor, x, dispose } = moved();
      expect(handleKey(editor, ctrl("KeyZ", "z"))).toBe(true);
      expect(x()).toBe(0);
      expect(handleKey(editor, ctrl("KeyY", "y"))).toBe(true);
      expect(x()).toBe(20);
      dispose();
    });

    it("undo with the key that has Z on it on a French keyboard, where W is on an English one", () => {
      const { editor, x, dispose } = moved();
      expect(handleKey(editor, ctrl("KeyW", "z"))).toBe(true);
      expect(x()).toBe(0);
      // With Shift it is redo, and the key then types a capital.
      expect(handleKey(editor, ctrl("KeyW", "Z", { shiftKey: true }))).toBe(true);
      expect(x()).toBe(20);
      // The key where Z is on an English keyboard has W on it: not a shortcut of the editor's, and left to the browser.
      expect(handleKey(editor, ctrl("KeyZ", "w"))).toBe(false);
      expect(x()).toBe(20);
      dispose();
    });

    it("undo with Z and redo with Y on a German keyboard, where the two have changed places", () => {
      const { editor, x, dispose } = moved();
      // Going by position, this key would be redo.
      expect(handleKey(editor, ctrl("KeyY", "z"))).toBe(true);
      expect(x()).toBe(0);
      expect(handleKey(editor, ctrl("KeyZ", "y"))).toBe(true);
      expect(x()).toBe(20);
      dispose();
    });

    it("go by where the key is on a keyboard that has no Latin letters", () => {
      const { editor, x, dispose } = moved();
      // Hebrew, Russian and Arabic: what the key in the place of Z types on each.
      for (const typed of ["ז", "я", "ئ"]) {
        expect(handleKey(editor, ctrl("KeyZ", typed))).toBe(true);
        expect(x()).toBe(0);
        expect(handleKey(editor, ctrl("KeyZ", typed, { shiftKey: true }))).toBe(true);
        expect(x()).toBe(20);
      }
      // A key that types nothing by itself, or one the browser has no name for, goes by its place too.
      expect(handleKey(editor, ctrl("KeyZ", "Dead"))).toBe(true);
      expect(handleKey(editor, ctrl("KeyZ", "Unidentified", { shiftKey: true }))).toBe(true);
      dispose();
    });

    it("work with ⌘ as with Ctrl, and for the other letters as for Z", () => {
      const { editor, document, dispose } = moved();
      expect(handleKey(editor, key("KeyW", { key: "z", metaKey: true }))).toBe(true);
      expect(document.parts[0]!.position[0]).toBe(0);
      // Select All on a French keyboard: A is where Q is on an English one.
      document.clearSelection();
      expect(handleKey(editor, ctrl("KeyQ", "a"))).toBe(true);
      expect(document.selection.size).toBe(1);
      // Duplicate, whose letter is in the same place on all three.
      expect(handleKey(editor, ctrl("KeyD", "d"))).toBe(true);
      expect(document.parts).toHaveLength(2);
      dispose();
    });
  });

  it("move with the four keys under the left hand, whatever letters are on them", () => {
    const { editor, document, dispose } = setup();
    lookFrom(editor, FRONT);
    const a = document.addPart({ part: "3001", color: 4, position: [0, -24, 0] });
    editor.select([a.id], "replace");
    const y = () => document.parts[0]!.position[1];
    const x = () => document.parts[0]!.position[0];

    // A French keyboard has Z Q S D printed on those four keys.
    expect(handleKey(editor, key("KeyW", { key: "z" }))).toBe(true);
    expect(y()).toBe(-32);
    expect(handleKey(editor, key("KeyS", { key: "s" }))).toBe(true);
    expect(y()).toBe(-24);
    expect(handleKey(editor, key("KeyA", { key: "q" }))).toBe(true);
    expect(x()).toBe(-20);
    expect(handleKey(editor, key("KeyD", { key: "d" }))).toBe(true);
    expect(x()).toBe(0);
    // And the key with W on it, which is elsewhere, moves nothing.
    expect(handleKey(editor, key("KeyZ", { key: "w" }))).toBe(false);
    expect([x(), y()]).toEqual([0, -24]);
    dispose();
  });

  it("move with W A S D, and up and down with Page Up and Page Down as well", () => {
    const { editor, document, dispose } = setup();
    lookFrom(editor, FRONT);
    const a = document.addPart({ part: "3001", color: 4, position: [0, -24, 0] });
    editor.select([a.id], "replace");

    // A and D across the screen, W and S up and down.
    expect(handleKey(editor, key("KeyW"))).toBe(true);
    expect(document.parts[0]!.position).toEqual([0, -32, 0]);
    handleKey(editor, key("KeyD"));
    expect(document.parts[0]!.position).toEqual([20, -32, 0]);
    handleKey(editor, key("KeyS"));
    handleKey(editor, key("KeyA"));
    expect(document.parts[0]!.position).toEqual([0, -24, 0]);
    // Page Up and Page Down do what W and S do.
    handleKey(editor, key("PageUp"));
    expect(document.parts[0]!.position).toEqual([0, -32, 0]);
    handleKey(editor, key("PageDown"));
    expect(document.parts[0]!.position).toEqual([0, -24, 0]);
    dispose();
  });

  it("move left and right along the axis that runs across the screen, whichever side the model is seen from", () => {
    const { editor, document, dispose } = setup();
    const a = document.addPart({ part: "3001", color: 4, position: [0, -24, 0] });
    editor.select([a.id], "replace");
    const position = () => document.parts[0]!.position;

    // From the front, "right" is along X.
    lookFrom(editor, FRONT);
    handleKey(editor, key("KeyD"));
    expect(position()).toEqual([20, -24, 0]);
    handleKey(editor, key("KeyA"));

    // A little off to one side it still goes along X, not at a slant: the nearest axis is the one.
    lookFrom(editor, { x: 0.4, z: 1 });
    handleKey(editor, key("KeyD"));
    expect(position()).toEqual([20, -24, 0]);
    handleKey(editor, key("KeyA"));

    // From the side, the axis across the screen is Z, and the same key moves along that.
    lookFrom(editor, { x: 1, z: 0.2 });
    handleKey(editor, key("KeyD"));
    expect(position()).toEqual([0, -24, -20]);
    handleKey(editor, key("KeyA"));
    expect(position()).toEqual([0, -24, 0]);

    // Up is up from wherever the model is seen.
    handleKey(editor, key("KeyW"));
    expect(position()).toEqual([0, -32, 0]);
    dispose();
  });

  it("slide the floor with W A S D when nothing is selected, the way they would move a part", () => {
    const { editor, document, dispose } = setup();
    const slides: Vec3[] = [];
    lookFrom(editor, FRONT, slides);
    const a = document.addPart({ part: "3001", color: 4, position: [0, -24, 0] });
    const before = document.parts;

    for (const code of ["KeyW", "KeyA", "KeyS", "KeyD"]) expect(handleKey(editor, key(code))).toBe(true);
    // Up (LDraw's Y points down), left along X, down, right; and the model is as it was.
    expect(slides).toEqual([
      [0, -1, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [1, 0, 0],
    ]);
    expect(document.parts).toBe(before);

    // With a selection the same keys are about the parts again.
    editor.select([a.id], "replace");
    handleKey(editor, key("KeyW"));
    expect(slides).toHaveLength(4);
    expect(document.parts[0]!.position).toEqual([0, -32, 0]);
    // Page Up and Page Down are for parts only.
    document.setSelection([]);
    handleKey(editor, key("PageUp"));
    expect(slides).toHaveLength(4);
    dispose();
  });

  it("slide the floor left and right along the axis that runs across the screen, as parts go", () => {
    const { editor, dispose } = setup();
    const slides: Vec3[] = [];
    const press = (view: PointXZ, code: string) => {
      lookFrom(editor, view, slides);
      handleKey(editor, key(code));
      return slides.at(-1);
    };

    // A little off to one side it still goes along X, not at a slant.
    expect(press({ x: 0.4, z: 1 }, "KeyD")).toEqual([1, 0, 0]);
    // From the side, the axis across the screen is Z.
    expect(press({ x: 1, z: 0.2 }, "KeyD")).toEqual([0, 0, -1]);
    expect(press({ x: 1, z: 0.2 }, "KeyA")).toEqual([0, 0, 1]);
    // From behind, right on the screen is the other way along X.
    expect(press({ x: 0, z: -1 }, "KeyD")).toEqual([-1, 0, 0]);
    // Up is up from wherever the model is seen.
    expect(press({ x: 1, z: 0.2 }, "KeyW")).toEqual([0, -1, 0]);
    dispose();
  });

  it("open the image exporter with Ctrl or Cmd and E, when there is a model", () => {
    const { editor, document, dispose } = setup();
    // An empty model: the key is not taken, and is left to the browser.
    expect(handleKey(editor, key("KeyE", { ctrlKey: true }))).toBe(false);
    expect(editor.exportOpen()).toBe(false);

    document.addPart({ part: "3001", color: 4, position: [0, -24, 0] });
    expect(handleKey(editor, key("KeyE", { ctrlKey: true }))).toBe(true);
    flush();
    expect(editor.exportOpen()).toBe(true);
    // E by itself is nothing.
    editor.showExport(false);
    expect(handleKey(editor, key("KeyE"))).toBe(false);
    dispose();
  });

  it("open the help page with F1", () => {
    const { editor, dispose } = setup();
    expect(editor.helpOpen()).toBe(false);
    expect(handleKey(editor, key("F1"))).toBe(true);
    flush();
    expect(editor.helpOpen()).toBe(true);
    editor.showHelp(false);
    flush();
    expect(editor.helpOpen()).toBe(false);
    dispose();
  });

  it("turn with the arrows, undo and redo with the command key", () => {
    const { editor, document, dispose } = setup();
    lookFrom(editor, FRONT);
    const a = document.addPart({ part: "3001", color: 4, position: [0, -24, 0] });
    editor.select([a.id], "replace");

    handleKey(editor, key("ArrowLeft"));
    expect(document.parts[0]!.rotation).toEqual(quarterTurns("y", -1));
    handleKey(editor, key("KeyZ", { metaKey: true }));
    expect(document.parts[0]!.rotation).toEqual(IDENTITY_ROTATION);
    handleKey(editor, key("KeyZ", { ctrlKey: true, shiftKey: true }));
    expect(document.parts[0]!.rotation).toEqual(quarterTurns("y", -1));
    handleKey(editor, key("ArrowRight"));
    expect(document.parts[0]!.rotation).toEqual(IDENTITY_ROTATION);
    dispose();
  });

  it("group with the command key and G, and ungroup with Shift as well", () => {
    const { editor, document, dispose } = setup();
    const a = document.addPart({ part: "3001", color: 4 });
    const b = document.addPart({ part: "3001", color: 4 });
    editor.select([a.id, b.id], "replace");

    expect(handleKey(editor, key("KeyG", { metaKey: true }))).toBe(true);
    expect(document.groups).toHaveLength(1);
    expect(handleKey(editor, key("KeyG", { ctrlKey: true, shiftKey: true }))).toBe(true);
    expect(document.groups).toHaveLength(0);
    // G on its own is not a shortcut.
    expect(handleKey(editor, key("KeyG"))).toBe(false);
    dispose();
  });

  it("tell the command key apart: Ctrl+D duplicates, D alone moves", () => {
    const { editor, document, dispose } = setup();
    lookFrom(editor, FRONT);
    const a = document.addPart({ part: "3001", color: 4, position: [0, -24, 0] });
    editor.select([a.id], "replace");

    handleKey(editor, key("KeyD", { ctrlKey: true }));
    expect(document.parts).toHaveLength(2);
    handleKey(editor, key("KeyA", { metaKey: true }));
    expect(document.selection.size).toBe(2);
    handleKey(editor, key("Delete"));
    expect(document.parts).toEqual([]);
    dispose();
  });

  it("save and open through the file actions", () => {
    const { editor, dispose } = setup();
    const calls: string[] = [];
    const files = {
      newModel: () => calls.push("new"),
      open: async () => void calls.push("open"),
      openFile: async () => void calls.push("openFile"),
      save: async () => void calls.push("save"),
      saveAs: async () => void calls.push("saveAs"),
      openDefault: async () => void calls.push("openDefault"),
    };
    expect(handleKey(editor, key("KeyS", { metaKey: true }), files)).toBe(true);
    expect(handleKey(editor, key("KeyS", { ctrlKey: true, shiftKey: true }), files)).toBe(true);
    expect(handleKey(editor, key("KeyO", { ctrlKey: true }), files)).toBe(true);
    expect(calls).toEqual(["save", "saveAs", "open"]);
    // S alone still moves the selection, and without file actions the browser keeps its keys.
    expect(handleKey(editor, key("KeyS", { metaKey: true }))).toBe(false);
    dispose();
  });

  it("leave other keys to the browser", () => {
    const { editor, dispose } = setup();
    expect(handleKey(editor, key("KeyQ"))).toBe(false);
    expect(handleKey(editor, key("KeyR", { metaKey: true }))).toBe(false);
    expect(handleKey(editor, key("KeyW", { altKey: true }))).toBe(false);
    dispose();
  });
});

describe("building steps", () => {
  /** A model of three bricks, one in each of three steps, shown at the last. */
  function threeSteps() {
    const made = setup();
    made.document.replace({
      name: "steps.ldr",
      preamble: [],
      parts: [
        { part: "3001", color: 4 },
        { part: "3001", color: 1, step: 2 },
        { part: "3001", color: 2, step: 3 },
      ],
    });
    flush();
    return made;
  }
  const steps = (document: EditorDocument) => document.parts.map((part) => part.step ?? 1);
  const press = (code: string, shiftKey = false) => ({ code, key: "", shiftKey, ctrlKey: false, metaKey: false, altKey: false }) as KeyboardEvent;

  it("says which step the model is shown at, and goes between them", () => {
    const { editor, dispose } = threeSteps();
    expect([editor.step(), editor.lastStep()]).toEqual([3, 3]);
    editor.stepBy(-1);
    flush();
    expect(editor.step()).toBe(2);
    editor.goToStep(1);
    editor.stepBy(-1);
    flush();
    expect(editor.step()).toBe(1);
    // One on from the last is a new step, and there it stops.
    editor.goToStep(3);
    editor.stepBy(1);
    editor.stepBy(1);
    flush();
    expect(editor.step()).toBe(4);
    dispose();
  });

  it("goes by the bracket keys: one step, or with Shift all the way", () => {
    const { editor, dispose } = threeSteps();
    expect(handleKey(editor, press("BracketLeft"))).toBe(true);
    expect(editor.document.step).toBe(2);
    handleKey(editor, press("BracketLeft", true));
    expect(editor.document.step).toBe(1);
    handleKey(editor, press("BracketRight"));
    expect(editor.document.step).toBe(2);
    handleKey(editor, press("BracketRight", true));
    expect(editor.document.step).toBe(3);
    dispose();
  });

  it("adds what is placed to the step being shown", () => {
    const { editor, document, dispose } = threeSteps();
    editor.goToStep(2);
    editor.pickPart(BRICK);
    editor.placeAt([0, -72, 0]);
    expect(document.parts.at(-1)!.step).toBe(2);
    dispose();
  });

  it("makes a new step and shows the model at it", () => {
    const { editor, document, dispose } = threeSteps();
    editor.goToStep(2);
    editor.insertStep("before");
    // What was the second step is now the third, and the second has nothing in it.
    expect([steps(document), document.step]).toEqual([[1, 3, 4], 2]);
    editor.insertStep("after");
    expect([steps(document), document.step]).toEqual([[1, 4, 5], 3]);
    // The two together are one change to take back.
    document.undo();
    expect(steps(document)).toEqual([1, 3, 4]);
    dispose();
  });

  it("takes a step away", () => {
    const { editor, document, dispose } = threeSteps();
    editor.removeStep();
    expect([steps(document), document.step]).toEqual([[1, 2, 2], 3]);
    editor.removeStep(1);
    expect(steps(document)).toEqual([1, 1, 1]);
    dispose();
  });

  it("has the selected parts added earlier or later", () => {
    const { editor, document, dispose } = threeSteps();
    const second = document.parts[1]!.id;
    editor.select([second], "replace");
    editor.shiftSelection(-1);
    expect(steps(document)).toEqual([1, 1, 3]);
    editor.shiftSelection(1);
    editor.shiftSelection(1);
    expect(steps(document)).toEqual([1, 3, 3]);
    // Moved beyond the step being shown, a part is no longer there to be selected.
    editor.shiftSelection(1);
    expect([steps(document), document.selection.size]).toEqual([[1, 4, 3], 0]);
    editor.moveToStep([second], 2);
    expect(steps(document)).toEqual([1, 2, 3]);
    dispose();
  });

  it("offers the steps in the View menu, with what cannot be done greyed out", () => {
    const { editor, dispose } = threeSteps();
    const lines = () => stepItems(editor).filter(isCommand);
    const line = (label: string) => lines().find((item) => item.label === label)!;
    expect(line("Next Step").enabled).toBe(true);
    expect(line("Last Step").enabled).toBe(false);
    expect(line("Show Later").enabled).toBe(false);
    line("First Step").run();
    flush();
    expect(editor.step()).toBe(1);
    expect(line("First Step").enabled).toBe(false);
    expect(line("Previous Step").enabled).toBe(false);
    // On a step of the timeline the making and removing are about that step.
    stepItems(editor, 3).filter(isCommand).find((item) => item.label === "Remove Step")!.run();
    expect(editor.document.lastStep).toBe(2);
    dispose();
  });
});
