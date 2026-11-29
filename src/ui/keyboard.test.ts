import { describe, expect, it } from "vitest";

import { helpSections, helpTabs, keyOf, keyText, SHORTCUTS, type Key } from "./keyboard";
import { strings } from "./strings";

const keys: Key[] = SHORTCUTS.flatMap((section) => section.shortcuts.flatMap((shortcut) => shortcut.keys));

describe("the table of shortcuts", () => {
  it("never has two shortcuts on the same keys", () => {
    /** Every press a key answers to: with Shift, without, or both. */
    const presses = (key: Key) =>
      (key.shift === undefined ? [false, true] : [key.shift]).map(
        (shift) => `${key.command ? "command+" : ""}${shift ? "shift+" : ""}${key.code}`,
      );
    const all = keys.flatMap(presses);
    expect(all.filter((press, index) => all.indexOf(press) !== index)).toEqual([]);
  });

  it("gives every shortcut its own id and something to say", () => {
    const shortcuts = SHORTCUTS.flatMap((section) => section.shortcuts);
    expect(new Set(shortcuts.map((shortcut) => shortcut.id)).size).toBe(shortcuts.length);
    for (const shortcut of shortcuts) {
      expect(strings.help.keys[shortcut.id]).not.toBe("");
      expect(shortcut.keys.length).toBeGreaterThan(0);
    }
  });
});

describe("how a key is written", () => {
  it("uses the signs of a Mac keyboard on a Mac, and words elsewhere", () => {
    const ungroup = { code: "KeyG", command: true, shift: true };
    expect(keyText(ungroup, true)).toBe("⇧⌘G");
    expect(keyText(ungroup, false)).toBe("Ctrl+Shift+G");
    expect(keyText({ code: "KeyW" }, true)).toBe("W");
    expect(keyText({ code: "ArrowLeft" }, false)).toBe("←");
    expect(keyText({ code: "Delete" }, false)).toBe("Del");
    expect(keyText({ code: "Backspace" }, true)).toBe("⌫");
    expect(keyText({ code: "F1" }, false)).toBe("F1");
  });

  it("gives a menu the key of the shortcut that does the same", () => {
    expect(keyOf("group", 0, false)).toBe("Ctrl+G");
    expect(keyOf("selectAll", 0, true)).toBe("⌘A");
    // Where each key of a shortcut does something of its own, a menu item names its own.
    expect([keyOf("turn", 0, false), keyOf("turn", 1, false)]).toEqual(["←", "→"]);
  });
});

describe("the help page", () => {
  it("lists every key of every shortcut", () => {
    const listed = helpSections(false).flatMap((section) => section.rows.flatMap((row) => row.keys));
    for (const key of keys) expect(listed).toContain(keyText(key, false));
  });

  it("shows the keys of a shortcut side by side, and then what the mouse does", () => {
    const sections = helpSections(false);
    const rows = sections.flatMap((section) => section.rows);
    // Left and right on one line; up and down on another, with the keys that have always done that.
    expect(rows.find((row) => row.keys.includes("A"))?.keys).toEqual(["A", "D"]);
    expect(rows.find((row) => row.keys.includes("W"))?.keys).toEqual(["W", "S", "Page Up", "Page Down"]);
    expect(rows.find((row) => row.keys.includes("Ctrl+Y"))?.keys).toEqual(["Ctrl+Shift+Z", "Ctrl+Y"]);
    expect(rows.find((row) => row.label === "Slide the camera")?.keys).toEqual(["Middle drag", "Shift + Right drag"]);
    // Parts come out of the catalog by dragging, and in no other way.
    expect(rows.find((row) => row.keys.includes("Drag a part from the catalog"))?.label).toBe("Place it where it is let go");
    // A second click brings out the rings. A ring turns the selection; with Shift, in steps.
    expect(rows.find((row) => row.keys.includes("Click a selected part"))?.label).toBe(
      "Bring out the rings that turn it, or put them away",
    );
    expect(rows.find((row) => row.keys.includes("Drag a ring"))?.label).toBe("Turn the selected parts about that ring's axis");
    expect(rows.find((row) => row.label === "Turn them in steps")?.keys).toEqual(["Shift + Drag a ring"]);
    // While it is for moving, the selection has arrows and squares to move it by.
    expect(rows.find((row) => row.keys.includes("Drag an arrow or a square"))?.label).toBe(
      "Move the selected parts along that axis, or in that plane",
    );
    expect(helpSections(true).flatMap((section) => section.rows.flatMap((row) => row.keys))).toContain("⌥ Drag");
  });

  it("is in three pages: the keyboard, the mouse, and the rest of the interface", () => {
    const tabs = helpTabs(false);
    expect(tabs.map((tab) => [tab.id, tab.title])).toEqual([
      ["keyboard", "Keyboard"],
      ["mouse", "Mouse"],
      ["general", "General"],
    ]);
    const titles = (id: string) => tabs.find((tab) => tab.id === id)!.sections.map((section) => section.title);
    expect(titles("keyboard")).toEqual(["File", "Edit", "Move and turn", "Building steps"]);
    expect(titles("mouse")).toEqual(["Mouse, in the 3D view"]);
    expect(titles("general")).toEqual(["Mouse, in the model list", "Mouse, in the timeline", "Mouse, on the panels", "Help"]);
    // What is said about keys going by their position belongs with the keys.
    expect(tabs.map((tab) => tab.note !== undefined)).toEqual([true, false, false]);
    // Nothing is on two pages, and nothing was left off them.
    expect(tabs.flatMap((tab) => tab.sections)).toEqual(helpSections(false));
    expect(new Set(helpSections(false).map((section) => section.title)).size).toBe(helpSections(false).length);
  });
});
