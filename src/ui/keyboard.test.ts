import { describe, expect, it } from "vitest";

import { helpSections, keyOf, keyText, SHORTCUTS, type Key } from "./keyboard";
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
    expect(rows.find((row) => row.keys.includes("W"))?.keys).toEqual(["W", "A", "S", "D"]);
    expect(rows.find((row) => row.keys.includes("Ctrl+Y"))?.keys).toEqual(["Ctrl+Shift+Z", "Ctrl+Y"]);
    expect(rows.find((row) => row.label === "Slide the camera")?.keys).toEqual(["Middle drag", "Shift + Right drag"]);
    expect(helpSections(true).flatMap((section) => section.rows.flatMap((row) => row.keys))).toContain("⌥ Drag");
  });
});
