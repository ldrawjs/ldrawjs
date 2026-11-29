import { describe, expect, it, vi } from "vitest";

import { EditorDocument } from "./document";
import { IDENTITY_ROTATION, ORIGIN } from "./model";

describe("EditorDocument", () => {
  it("starts empty", () => {
    const document = new EditorDocument();
    expect(document.parts).toEqual([]);
    expect(document.selection.size).toBe(0);
  });

  it("adds parts with unique ids and default placement", () => {
    const document = new EditorDocument();
    const brick = document.addPart({ part: "3001", color: 4 });
    const plate = document.addPart({ part: "3020", color: 1, position: [20, -8, 0] });

    expect(brick.id).not.toBe(plate.id);
    expect(brick.position).toEqual(ORIGIN);
    expect(brick.rotation).toEqual(IDENTITY_ROTATION);
    expect(plate.position).toEqual([20, -8, 0]);
    expect(document.parts).toEqual([brick, plate]);
  });

  it("never reuses the id of a removed part", () => {
    const document = new EditorDocument();
    const first = document.addPart({ part: "3001", color: 4 });
    document.removeParts([first.id]);
    const second = document.addPart({ part: "3001", color: 4 });
    expect(second.id).not.toBe(first.id);
  });

  it("selects only parts that exist", () => {
    const document = new EditorDocument();
    const brick = document.addPart({ part: "3001", color: 4 });
    document.setSelection([brick.id, "no-such-part"]);
    expect([...document.selection]).toEqual([brick.id]);
  });

  it("removing a part also deselects it", () => {
    const document = new EditorDocument();
    const brick = document.addPart({ part: "3001", color: 4 });
    const plate = document.addPart({ part: "3020", color: 1 });
    document.setSelection([brick.id, plate.id]);

    document.removeParts([brick.id]);

    expect(document.parts).toEqual([plate]);
    expect([...document.selection]).toEqual([plate.id]);
  });

  it("notifies listeners on change, and only on change", () => {
    const document = new EditorDocument();
    const listener = vi.fn();
    const unsubscribe = document.subscribe(listener);

    const brick = document.addPart({ part: "3001", color: 4 });
    expect(listener).toHaveBeenCalledTimes(1);

    document.setSelection([brick.id]);
    expect(listener).toHaveBeenCalledTimes(2);

    // Nothing actually changes in any of these.
    document.setSelection([brick.id]);
    document.removeParts(["no-such-part"]);
    document.clearSelection();
    document.clearSelection();
    expect(listener).toHaveBeenCalledTimes(3);

    unsubscribe();
    document.removeParts([brick.id]);
    expect(listener).toHaveBeenCalledTimes(3);
  });

  it("hands out snapshots that later edits do not alter", () => {
    const document = new EditorDocument();
    document.addPart({ part: "3001", color: 4 });
    const before = document.parts;
    document.addPart({ part: "3020", color: 1 });
    expect(before).toHaveLength(1);
    expect(document.parts).toHaveLength(2);
  });

  it("changes properties of parts and leaves the rest alone", () => {
    const document = new EditorDocument();
    const brick = document.addPart({ part: "3001", color: 4 });
    const plate = document.addPart({ part: "3020", color: 1 });
    const listener = vi.fn();
    document.subscribe(listener);

    document.updateParts(new Map([[brick.id, { position: [20, -24, 0] }], ["no-such-part", { color: 2 }]]));

    expect(document.parts[0]).toMatchObject({ id: brick.id, position: [20, -24, 0], color: 4 });
    // The untouched part is the very same object, which is what makes history cheap.
    expect(document.parts[1]).toBe(plate);
    expect(listener).toHaveBeenCalledTimes(1);

    // A change that changes nothing is not a change.
    document.updateParts(new Map([[brick.id, { position: [20, -24, 0], color: 4 }]]));
    expect(listener).toHaveBeenCalledTimes(1);
    expect(document.parts[0]).toBe(document.parts[0]);
  });
});

describe("history", () => {
  it("undoes and redoes changes to the parts", () => {
    const document = new EditorDocument();
    expect(document.canUndo).toBe(false);
    const brick = document.addPart({ part: "3001", color: 4 });
    document.updateParts(new Map([[brick.id, { color: 1 }]]));
    document.removeParts([brick.id]);
    expect(document.parts).toEqual([]);

    expect(document.undo()).toBe(true);
    expect(document.parts.map((p) => p.color)).toEqual([1]);
    document.undo();
    expect(document.parts.map((p) => p.color)).toEqual([4]);
    document.undo();
    expect(document.parts).toEqual([]);
    expect(document.undo()).toBe(false);
    expect(document.canRedo).toBe(true);

    document.redo();
    document.redo();
    expect(document.parts.map((p) => p.color)).toEqual([1]);
    document.redo();
    expect(document.parts).toEqual([]);
    expect(document.redo()).toBe(false);
  });

  it("brings a deleted part back as the same part", () => {
    const document = new EditorDocument();
    const brick = document.addPart({ part: "3001", color: 4 });
    document.removeParts([brick.id]);
    document.undo();
    expect(document.parts[0]).toBe(brick);
  });

  it("forgets what could be redone once something new is done", () => {
    const document = new EditorDocument();
    document.addPart({ part: "3001", color: 4 });
    document.undo();
    document.addPart({ part: "3020", color: 1 });
    expect(document.canRedo).toBe(false);
    expect(document.parts.map((p) => p.part)).toEqual(["3020"]);
  });

  it("does not record selection changes, but drops selected parts that undo removes", () => {
    const document = new EditorDocument();
    const brick = document.addPart({ part: "3001", color: 4 });
    document.setSelection([brick.id]);
    document.clearSelection();
    document.setSelection([brick.id]);

    document.undo();
    expect(document.parts).toEqual([]);
    expect(document.selection.size).toBe(0);
    expect(document.canUndo).toBe(false);
  });

  it("groups several changes into one step and one notification", () => {
    const document = new EditorDocument();
    document.addPart({ part: "3001", color: 4 });
    const listener = vi.fn();
    document.subscribe(listener);

    document.edit(() => {
      const a = document.addPart({ part: "3020", color: 1 });
      const b = document.addPart({ part: "3020", color: 1 });
      document.setSelection([a.id, b.id]);
      // Nobody is told until the whole edit is done.
      expect(listener).not.toHaveBeenCalled();
    });

    expect(listener).toHaveBeenCalledTimes(1);
    expect(document.parts).toHaveLength(3);
    expect(document.selection.size).toBe(2);
    document.undo();
    expect(document.parts).toHaveLength(1);
  });

  it("records nothing for an edit that changes nothing", () => {
    const document = new EditorDocument();
    const listener = vi.fn();
    document.subscribe(listener);
    document.edit(() => {
      document.removeParts(["no-such-part"]);
    });
    expect(listener).not.toHaveBeenCalled();
    expect(document.canUndo).toBe(false);
  });

  it("keeps a limited number of steps", () => {
    const document = new EditorDocument();
    for (let i = 0; i < 250; i++) document.addPart({ part: "3001", color: 4 });
    let steps = 0;
    while (document.undo()) steps++;
    expect(steps).toBe(200);
    expect(document.parts).toHaveLength(50);
  });
});

describe("whole models", () => {
  const content = {
    name: "car.ldr",
    preamble: ["0 Car", "0 Name: car.ldr"],
    parts: [
      { part: "3001", color: 4, position: [0, -24, 0] as const, trailing: ["0 STEP"] },
      { part: "3020", color: 1 },
    ],
  };

  it("starts as an untitled model with nothing to save", () => {
    const document = new EditorDocument();
    expect(document.name).toBe("untitled.ldr");
    expect(document.isModified).toBe(false);
    expect(document.preamble[0]).toBe("0 Untitled");
  });

  it("replaces everything when a model is opened, and starts the history over", () => {
    const document = new EditorDocument();
    const old = document.addPart({ part: "3005", color: 2 });
    document.setSelection([old.id]);
    const generation = document.generation;

    document.replace(content);

    expect(document.name).toBe("car.ldr");
    expect(document.preamble).toEqual(["0 Car", "0 Name: car.ldr"]);
    expect(document.parts.map((p) => p.part)).toEqual(["3001", "3020"]);
    expect(document.parts[0]!.trailing).toEqual(["0 STEP"]);
    expect(document.parts[1]!.trailing).toBeUndefined();
    expect(document.selection.size).toBe(0);
    expect(document.canUndo).toBe(false);
    expect(document.isModified).toBe(false);
    expect(document.generation).toBe(generation + 1);
    // Ids are never reused, even across models.
    expect(document.parts.map((p) => p.id)).not.toContain(old.id);
  });

  it("knows when there is something to save", () => {
    const document = new EditorDocument();
    document.replace(content);

    const added = document.addPart({ part: "3005", color: 2 });
    expect(document.isModified).toBe(true);
    // Undoing back to what was opened means there is nothing to save again.
    document.undo();
    expect(document.isModified).toBe(false);
    document.redo();
    expect(document.isModified).toBe(true);

    document.markSaved("car2.ldr");
    expect(document.isModified).toBe(false);
    expect(document.name).toBe("car2.ldr");
    document.removeParts([added.id]);
    expect(document.isModified).toBe(true);
    // Selecting is not a change to the model.
    document.undo();
    document.setSelection([added.id]);
    expect(document.isModified).toBe(false);
  });

  it("can hold a model that was never saved", () => {
    const document = new EditorDocument();
    document.replace({ ...content, saved: false });
    expect(document.isModified).toBe(true);
    document.markSaved();
    expect(document.isModified).toBe(false);
  });

  it("tells listeners once when the model is replaced or saved", () => {
    const document = new EditorDocument();
    const listener = vi.fn();
    document.subscribe(listener);
    document.replace(content);
    expect(listener).toHaveBeenCalledTimes(1);
    document.markSaved();
    expect(listener).toHaveBeenCalledTimes(2);
  });
});

describe("hidden parts", () => {
  it("hides and shows parts without touching the model or its history", () => {
    const document = new EditorDocument();
    const a = document.addPart({ part: "3001", color: 4 });
    const b = document.addPart({ part: "3020", color: 1 });
    document.markSaved();
    const listener = vi.fn();
    document.subscribe(listener);

    document.setHidden([a.id, "no-such-part"], true);
    expect([...document.hidden]).toEqual([a.id]);
    expect(document.parts).toEqual([a, b]);
    expect(document.isModified).toBe(false);
    expect(listener).toHaveBeenCalledTimes(1);

    // Hiding what is already hidden changes nothing.
    document.setHidden([a.id], true);
    expect(listener).toHaveBeenCalledTimes(1);

    document.setHidden([a.id], false);
    expect(document.hidden.size).toBe(0);
    document.undo();
    // The only thing to undo was adding the second part.
    expect(document.parts).toEqual([a]);
  });

  it("takes a part out of the selection when it is hidden", () => {
    const document = new EditorDocument();
    const a = document.addPart({ part: "3001", color: 4 });
    const b = document.addPart({ part: "3020", color: 1 });
    document.setSelection([a.id, b.id]);
    document.setHidden([a.id], true);
    expect([...document.selection]).toEqual([b.id]);
  });

  it("forgets hidden parts that are deleted, and shows everything on request", () => {
    const document = new EditorDocument();
    const a = document.addPart({ part: "3001", color: 4 });
    const b = document.addPart({ part: "3020", color: 1 });
    document.setHidden([a.id, b.id], true);
    document.removeParts([a.id]);
    expect([...document.hidden]).toEqual([b.id]);
    document.showAll();
    expect(document.hidden.size).toBe(0);
    document.setHidden([b.id], true);
    document.replace({ name: "x.ldr", preamble: [], parts: [] });
    expect(document.hidden.size).toBe(0);
  });
});

describe("building steps", () => {
  /** Three bricks, one in each of three steps. */
  function threeSteps(): EditorDocument {
    const document = new EditorDocument();
    document.replace({
      name: "steps.ldr",
      preamble: [],
      parts: [
        { part: "3001", color: 4 },
        { part: "3001", color: 1, step: 2 },
        { part: "3001", color: 2, step: 3 },
      ],
    });
    return document;
  }
  const steps = (document: EditorDocument) => document.parts.map((part) => part.step ?? 1);

  it("opens a model at its last step, with everything in it to be seen", () => {
    const document = threeSteps();
    expect([document.step, document.lastStep]).toEqual([3, 3]);
    expect(document.parts.every((part) => document.isVisible(part))).toBe(true);
    // A model without steps is all one step, and its parts say nothing about it.
    const plain = new EditorDocument();
    plain.addPart({ part: "3001", color: 4 });
    expect([plain.step, plain.lastStep, plain.parts[0]!.step]).toEqual([1, 1, undefined]);
  });

  it("shows only what has been added by the step it is at", () => {
    const document = threeSteps();
    document.setStep(2);
    expect(document.parts.map((part) => document.isVisible(part))).toEqual([true, true, false]);
    document.setStep(1);
    expect(document.parts.map((part) => document.isVisible(part))).toEqual([true, false, false]);
    // A hidden part is not seen at any step.
    document.setStep(3);
    document.setHidden([document.parts[0]!.id], true);
    expect(document.isVisible(document.parts[0]!)).toBe(false);
  });

  it("goes no lower than the first step, and one beyond the last and no further", () => {
    const document = threeSteps();
    document.setStep(0);
    expect(document.step).toBe(1);
    document.setStep(99);
    expect(document.step).toBe(4);
  });

  it("tells listeners when the step changes, and not when it does not", () => {
    const document = threeSteps();
    const listener = vi.fn();
    document.subscribe(listener);
    document.setStep(2);
    document.setStep(2);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("takes out of the selection what is not there at the step gone to", () => {
    const document = threeSteps();
    document.setSelection(document.parts.map((part) => part.id));
    document.setStep(2);
    expect([...document.selection]).toEqual([document.parts[0]!.id, document.parts[1]!.id]);
  });

  it("adds a new part in the step it is at", () => {
    const document = threeSteps();
    document.setStep(2);
    expect(document.addPart({ part: "3020", color: 4 }).step).toBe(2);
    // One beyond the last: a new step, which the part makes the last.
    document.setStep(4);
    expect(document.addPart({ part: "3020", color: 4 }).step).toBe(4);
    expect(document.lastStep).toBe(4);
    // A part that says where it goes, goes there.
    expect(document.addPart({ part: "3020", color: 4, step: 1 }).step).toBeUndefined();
  });

  it("moves parts to another step, as one change that can be taken back", () => {
    const document = threeSteps();
    const [first, , third] = document.parts;
    document.updateParts(new Map([[third!.id, { step: 1 }], [first!.id, { step: 2 }]]));
    expect(steps(document)).toEqual([2, 2, 1]);
    // In the first step it says nothing again.
    expect(document.parts[2]!.step).toBeUndefined();
    document.undo();
    expect(steps(document)).toEqual([1, 2, 3]);
  });

  it("makes room for a step, and takes one away", () => {
    const document = threeSteps();
    document.insertStep(2);
    expect(steps(document)).toEqual([1, 3, 4]);
    document.removeStep(2);
    expect(steps(document)).toEqual([1, 2, 3]);
    // A step that goes takes its parts to the one before it.
    document.removeStep(3);
    expect(steps(document)).toEqual([1, 2, 2]);
    // The first has none before it: the second joins it.
    document.removeStep(1);
    expect(steps(document)).toEqual([1, 1, 1]);
    // And with one step left there is nothing to take away.
    const before = document.parts;
    document.removeStep(1);
    expect(document.parts).toBe(before);
  });

  it("does not stay at a step that undoing took away", () => {
    const document = threeSteps();
    document.setStep(4);
    document.addPart({ part: "3020", color: 4 });
    document.setStep(5);
    document.undo();
    expect([document.lastStep, document.step]).toEqual([3, 4]);
  });
});
