import { describe, expect, it } from "vitest";

import { EditorDocument } from "./document";
import {
  copyWholeGroups,
  partsInGroup,
  rowOfPart,
  treeRows,
  uniqueGroupName,
  wholeGroups,
  withWholeGroups,
} from "./groups";

/** A document with five bricks, to group in different ways. */
function bricks() {
  const document = new EditorDocument();
  const [a, b, c, d, e] = [0, 1, 2, 3, 4].map((i) =>
    document.addPart({ part: "3001", color: 4, position: [i * 80, 0, 0] }).id,
  ) as [string, string, string, string, string];
  return { document, a, b, c, d, e };
}

const groupOf = (document: EditorDocument, id: string) => document.parts.find((part) => part.id === id)?.group;

describe("grouping", () => {
  it("puts the chosen parts in a new, numbered group", () => {
    const { document, a, b, c } = bricks();
    const first = document.groupParts([a, b])!;
    const second = document.groupParts([c])!;

    expect(first.name).toBe("Group 1");
    expect(second.name).toBe("Group 2");
    expect(groupOf(document, a)).toBe(first.id);
    expect(groupOf(document, b)).toBe(first.id);
    expect(groupOf(document, c)).toBe(second.id);
    expect(document.groups).toEqual([first, second]);
  });

  it("has nothing to do for no parts, or for exactly the parts of one group", () => {
    const { document, a, b } = bricks();
    expect(document.groupParts([])).toBeNull();
    document.groupParts([a, b]);
    expect(document.groupParts([a, b])).toBeNull();
    expect(document.groups).toHaveLength(1);
  });

  it("takes a whole group in as it is, and makes a group of groups", () => {
    const { document, a, b, c } = bricks();
    const inner = document.groupParts([a, b])!;
    const outer = document.groupParts([a, b, c])!;

    expect(groupOf(document, a)).toBe(inner.id);
    expect(groupOf(document, c)).toBe(outer.id);
    expect(document.groups.find((group) => group.id === inner.id)?.parent).toBe(outer.id);
    expect(outer.parent).toBeUndefined();
  });

  it("groups parts of one group inside that group", () => {
    const { document, a, b, c } = bricks();
    const outer = document.groupParts([a, b, c])!;
    const inner = document.groupParts([a, b])!;

    expect(inner.parent).toBe(outer.id);
    expect(groupOf(document, a)).toBe(inner.id);
    expect(groupOf(document, c)).toBe(outer.id);
  });

  it("takes a part out of its group when it is grouped with a part from elsewhere", () => {
    const { document, a, b, c } = bricks();
    const first = document.groupParts([a, b])!;
    const mixed = document.groupParts([b, c])!;

    expect(mixed.parent).toBeUndefined();
    expect(groupOf(document, a)).toBe(first.id);
    expect(groupOf(document, b)).toBe(mixed.id);
  });

  it("is one step of undo, and back again with redo", () => {
    const { document, a, b } = bricks();
    const group = document.groupParts([a, b])!;
    document.undo();
    expect(document.groups).toEqual([]);
    expect(groupOf(document, a)).toBeUndefined();
    document.redo();
    expect(document.groups).toEqual([group]);
    expect(groupOf(document, a)).toBe(group.id);
  });

  it("counts as a change that needs saving", () => {
    const { document, a, b } = bricks();
    document.markSaved();
    document.groupParts([a, b]);
    expect(document.isModified).toBe(true);
    document.undo();
    expect(document.isModified).toBe(false);
  });
});

describe("ungrouping", () => {
  it("frees the parts of a group", () => {
    const { document, a, b } = bricks();
    const group = document.groupParts([a, b])!;
    document.ungroup([group.id]);
    expect(document.groups).toEqual([]);
    expect(groupOf(document, a)).toBeUndefined();
    expect("group" in document.parts[0]!).toBe(false);
  });

  it("moves what was inside up one level, and leaves inner groups whole", () => {
    const { document, a, b, c, d } = bricks();
    const inner = document.groupParts([a, b])!;
    const middle = document.groupParts([a, b, c])!;
    const outer = document.groupParts([a, b, c, d])!;

    document.ungroup([middle.id]);
    expect(groupOf(document, a)).toBe(inner.id);
    expect(groupOf(document, c)).toBe(outer.id);
    expect(document.groups.find((group) => group.id === inner.id)?.parent).toBe(outer.id);
  });

  it("finds the groups that are selected whole, outermost only", () => {
    const { document, a, b, c, d } = bricks();
    const inner = document.groupParts([a, b])!;
    const outer = document.groupParts([a, b, c])!;
    const whole = (ids: string[]) => wholeGroups(document.parts, document.groups, new Set(ids)).map((g) => g.id);

    expect(whole([a, b, c, d])).toEqual([outer.id]);
    expect(whole([a, b])).toEqual([inner.id]);
    expect(whole([a, c])).toEqual([]);
    expect(whole([d])).toEqual([]);
  });
});

describe("groups and their parts", () => {
  it("lose a group when its last part is deleted", () => {
    const { document, a, b, c } = bricks();
    document.groupParts([a, b]);
    document.groupParts([a, b, c]);
    document.removeParts([a, b]);
    expect(document.groups.map((group) => group.name)).toEqual(["Group 2"]);
    document.undo();
    expect(document.groups).toHaveLength(2);
  });

  it("select whole when one part of the outermost group is picked", () => {
    const { document, a, b, c, d } = bricks();
    document.groupParts([a, b]);
    document.groupParts([a, b, c]);
    expect(withWholeGroups(document.parts, document.groups, [a]).sort()).toEqual([a, b, c].sort());
    expect(withWholeGroups(document.parts, document.groups, [d])).toEqual([d]);
  });

  it("list the parts of a group, sub-groups included", () => {
    const { document, a, b, c } = bricks();
    const inner = document.groupParts([a, b])!;
    const outer = document.groupParts([a, b, c])!;
    expect(partsInGroup(document.parts, document.groups, inner.id)).toEqual([a, b]);
    expect(partsInGroup(document.parts, document.groups, outer.id)).toEqual([a, b, c]);
  });

  it("keep a part in its group when it is moved or painted", () => {
    const { document, a, b } = bricks();
    const group = document.groupParts([a, b])!;
    document.updateParts(new Map([[a, { color: 1, position: [0, -24, 0] }]]));
    expect(groupOf(document, a)).toBe(group.id);
  });
});

describe("group names", () => {
  it("are kept unique by counting up the number at the end", () => {
    expect(uniqueGroupName("Wheels", [])).toBe("Wheels");
    expect(uniqueGroupName("Wheels", ["Wheels"])).toBe("Wheels 2");
    expect(uniqueGroupName("Group 1", ["Group 1", "Group 2"])).toBe("Group 3");
    expect(uniqueGroupName("  Front   axle ", [])).toBe("Front axle");
  });

  it("can be changed, and undone", () => {
    const { document, a, b, c } = bricks();
    const wheels = document.groupParts([a, b])!;
    const other = document.groupParts([c])!;

    expect(document.renameGroup(wheels.id, "Wheels")).toBe("Wheels");
    expect(document.renameGroup(other.id, "Wheels")).toBe("Wheels 2");
    expect(document.renameGroup(other.id, "   ")).toBe("Wheels 2");
    expect(document.groups.map((group) => group.name)).toEqual(["Wheels", "Wheels 2"]);
    document.undo();
    expect(document.groups.map((group) => group.name)).toEqual(["Wheels", "Group 2"]);
  });
});

describe("copying groups", () => {
  it("copies a group that is copied whole, and leaves other copies in their group", () => {
    const { document, a, b, c, d } = bricks();
    const whole = document.groupParts([a, b])!;
    const partly = document.groupParts([c, d])!;

    const { groups, copyOf } = copyWholeGroups(document.parts, document.groups, new Set([a, b, c]));
    expect(groups).toEqual([{ id: copyOf.get(whole.id), name: "Group 1" }]);
    expect(copyOf.has(partly.id)).toBe(false);
  });

  it("gives inserted groups ids and names of their own", () => {
    const { document, a, b } = bricks();
    const original = document.groupParts([a, b])!;
    const [copy] = document.insert({
      parts: [{ part: "3001", color: 4, group: "x" }],
      groups: [{ id: "x", name: "Group 1" }],
    });

    expect(document.groups.map((group) => group.name)).toEqual(["Group 1", "Group 2"]);
    expect(copy!.group).not.toBe("x");
    expect(copy!.group).not.toBe(original.id);
    // One step back takes the part and its group away together.
    document.undo();
    expect(document.groups).toEqual([original]);
  });
});

describe("the model as a tree", () => {
  it("shows a group where its first part is, with its parts under it", () => {
    const { document, a, b, c, d, e } = bricks();
    const inner = document.groupParts([b, d])!;
    const outer = document.groupParts([b, d, e])!;
    const rows = treeRows(document.parts, document.groups, new Set());

    expect(rows.map((row) => `${row.depth}:${row.kind === "group" ? row.group.name : row.part.id}`)).toEqual([
      `0:${a}`,
      `0:${outer.name}`,
      `1:${inner.name}`,
      `2:${b}`,
      `2:${d}`,
      `1:${e}`,
      `0:${c}`,
    ]);
    expect(rows.map((row) => row.index)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(rows[1]).toMatchObject({ parts: [b, d, e], open: true });
  });

  it("leaves out what is inside a closed group", () => {
    const { document, a, b, c, d } = bricks();
    const inner = document.groupParts([b, c])!;
    const outer = document.groupParts([b, c, d])!;

    const innerClosed = treeRows(document.parts, document.groups, new Set([inner.id]));
    expect(innerClosed.map((row) => row.key)).toEqual([a, `group:${outer.id}`, `group:${inner.id}`, d, "p5"]);
    expect(rowOfPart(innerClosed, b)).toBe(2);
    expect(rowOfPart(innerClosed, d)).toBe(3);

    const outerClosed = treeRows(document.parts, document.groups, new Set([outer.id, inner.id]));
    expect(outerClosed).toHaveLength(3);
    expect(rowOfPart(outerClosed, b)).toBe(1);
    expect(rowOfPart(outerClosed, "no-such-part")).toBe(-1);
  });

  it("is a plain list when there are no groups", () => {
    const { document } = bricks();
    const rows = treeRows(document.parts, document.groups, new Set());
    expect(rows.every((row) => row.kind === "part" && row.depth === 0)).toBe(true);
    expect(rows).toHaveLength(5);
  });
});
