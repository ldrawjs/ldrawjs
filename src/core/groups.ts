/**
 * Groups of parts, worked out as plain data.
 *
 * A part belongs to at most one group, and a group can sit inside another.
 * Nothing here changes anything: each function takes the parts and groups as
 * they are and returns what they should become, and the document applies it.
 *
 * In a file a group is identified by its name (that is how LeoCAD, whose
 * meta-commands are used to store groups, writes them), so names are kept
 * unique.
 */

import type { PartGroup, PartInstance } from "./model";

/** Deeper nesting than this is taken to be groups that contain each other. */
const MAX_DEPTH = 64;

type GroupIndex = ReadonlyMap<string, PartGroup>;

function indexOf(groups: readonly PartGroup[]): GroupIndex {
  return new Map(groups.map((group) => [group.id, group]));
}

/** The groups a group sits in, itself first and the outermost last. */
function chainOf(index: GroupIndex, id: string | undefined): PartGroup[] {
  const chain: PartGroup[] = [];
  let group = id === undefined ? undefined : index.get(id);
  while (group && chain.length < MAX_DEPTH && !chain.includes(group)) {
    chain.push(group);
    group = group.parent === undefined ? undefined : index.get(group.parent);
  }
  return chain;
}

/** For every group, how many parts it holds (sub-groups included) and how many of those are chosen. */
function countParts(
  parts: readonly PartInstance[],
  index: GroupIndex,
  chosen: ReadonlySet<string>,
): Map<string, { total: number; chosen: number }> {
  const counts = new Map<string, { total: number; chosen: number }>();
  for (const part of parts) {
    for (const group of chainOf(index, part.group)) {
      let count = counts.get(group.id);
      if (!count) counts.set(group.id, (count = { total: 0, chosen: 0 }));
      count.total++;
      if (chosen.has(part.id)) count.chosen++;
    }
  }
  return counts;
}

/**
 * A name no other group has. If `wanted` is taken, the number at its end is
 * counted up ("Group 1" becomes "Group 2"), or one is added ("Wheels 2").
 */
export function uniqueGroupName(wanted: string, taken: Iterable<string>): string {
  const used = new Set(taken);
  const name = wanted.trim().replace(/\s+/g, " ") || "Group";
  if (!used.has(name)) return name;
  const stem = name.replace(/\s*\d+$/, "") || name;
  for (let number = 2; ; number++) {
    const candidate = `${stem} ${number}`;
    if (!used.has(candidate)) return candidate;
  }
}

/** The ids given, plus every part that shares an outermost group with one of them. */
export function withWholeGroups(
  parts: readonly PartInstance[],
  groups: readonly PartGroup[],
  ids: Iterable<string>,
): string[] {
  const wanted = new Set(ids);
  if (groups.length === 0) return [...wanted];
  const index = indexOf(groups);
  const outermost = (part: PartInstance) => chainOf(index, part.group).at(-1)?.id;
  const touched = new Set<string>();
  for (const part of parts) {
    const top = wanted.has(part.id) ? outermost(part) : undefined;
    if (top !== undefined) touched.add(top);
  }
  for (const part of parts) {
    const top = outermost(part);
    if (top !== undefined && touched.has(top)) wanted.add(part.id);
  }
  return [...wanted];
}

/** The ids of the parts in a group, sub-groups included, in model order. */
export function partsInGroup(
  parts: readonly PartInstance[],
  groups: readonly PartGroup[],
  groupId: string,
): string[] {
  const index = indexOf(groups);
  return parts
    .filter((part) => chainOf(index, part.group).some((group) => group.id === groupId))
    .map((part) => part.id);
}

/**
 * The groups whose every part is chosen, leaving out those that sit inside
 * another such group. These are what "ungroup" takes apart.
 */
export function wholeGroups(
  parts: readonly PartInstance[],
  groups: readonly PartGroup[],
  chosen: ReadonlySet<string>,
): PartGroup[] {
  if (groups.length === 0 || chosen.size === 0) return [];
  const counts = countParts(parts, indexOf(groups), chosen);
  const whole = (id: string | undefined) => {
    const count = id === undefined ? undefined : counts.get(id);
    return count !== undefined && count.total === count.chosen;
  };
  return groups.filter((group) => whole(group.id) && !whole(group.parent));
}

/** What grouping or ungrouping leaves the model as. */
export interface Regrouped {
  readonly parts: readonly PartInstance[];
  readonly groups: readonly PartGroup[];
}

/**
 * Puts the chosen parts in a new group. Null if that would change nothing:
 * no parts, or exactly the parts of one existing group.
 *
 * A group that is chosen whole goes into the new group as it is; parts chosen
 * out of a group leave it. The new group sits in the innermost group that
 * held everything chosen, so that grouping two parts inside a group makes a
 * group inside it.
 */
export function groupParts(
  parts: readonly PartInstance[],
  groups: readonly PartGroup[],
  chosen: ReadonlySet<string>,
  created: { readonly id: string; readonly name: string },
): Regrouped | null {
  const index = indexOf(groups);
  const whole = wholeGroups(parts, groups, chosen);
  const wholeIds = new Set(whole.map((group) => group.id));
  // Parts that are not inside a group that moves as a whole move on their own.
  const loose = parts.filter(
    (part) => chosen.has(part.id) && !chainOf(index, part.group).some((group) => wholeIds.has(group.id)),
  );
  if (whole.length + loose.length === 0) return null;
  if (whole.length === 1 && loose.length === 0) return null;

  // Where each thing that moves sat, outermost group first.
  const homes = [
    ...whole.map((group) => chainOf(index, group.parent).reverse()),
    ...loose.map((part) => chainOf(index, part.group).reverse()),
  ];
  let shared = homes[0]!;
  for (const home of homes) {
    let length = 0;
    while (length < shared.length && length < home.length && shared[length] === home[length]) length++;
    shared = shared.slice(0, length);
  }
  const parent = shared.at(-1)?.id;

  const looseIds = new Set(loose.map((part) => part.id));
  return {
    parts: parts.map((part) => (looseIds.has(part.id) ? { ...part, group: created.id } : part)),
    groups: [
      ...groups.map((group) => (wholeIds.has(group.id) ? { ...group, parent: created.id } : group)),
      { id: created.id, name: created.name, ...(parent === undefined ? {} : { parent }) },
    ],
  };
}

/** Takes groups apart: what was in each moves up to the group that held it. */
export function dissolveGroups(
  parts: readonly PartInstance[],
  groups: readonly PartGroup[],
  ids: Iterable<string>,
): Regrouped {
  const doomed = new Set(ids);
  const index = indexOf(groups);
  /** The nearest group around `id` that stays. */
  const survivor = (id: string | undefined) => chainOf(index, id).find((group) => !doomed.has(group.id))?.id;
  const moved = <T extends { readonly id: string }>(item: T, key: "group" | "parent", from: string | undefined): T => {
    if (from === undefined || !doomed.has(from)) return item;
    const { [key]: _, ...rest } = item as T & { group?: string; parent?: string };
    const to = survivor(from);
    return (to === undefined ? rest : { ...rest, [key]: to }) as T;
  };
  return {
    parts: parts.map((part) => moved(part, "group", part.group)),
    groups: groups
      .filter((group) => !doomed.has(group.id))
      .map((group) => moved(group, "parent", group.parent)),
  };
}

/**
 * The groups without those that hold no parts, and without references to
 * groups that are not there. Returns the list it was given if it was fine.
 */
export function pruneGroups(parts: readonly PartInstance[], groups: readonly PartGroup[]): readonly PartGroup[] {
  if (groups.length === 0) return groups;
  const index = indexOf(groups);
  const counts = countParts(parts, index, new Set());
  const empty = groups.filter((group) => !counts.has(group.id)).map((group) => group.id);
  const orphaned = groups.some((group) => group.parent !== undefined && !index.has(group.parent));
  if (empty.length === 0 && !orphaned) return groups;
  return dissolveGroups([], groups, empty).groups.map((group) => {
    if (group.parent === undefined || index.has(group.parent)) return group;
    const { parent: _, ...rest } = group;
    return rest;
  });
}

/**
 * Copies of the groups that are being copied whole, for the copies of their
 * parts to go into. `copyOf` maps a group's id to the id of its copy; a part
 * whose group is not in it is copied into the same group as the original.
 *
 * The ids of the copies are only placeholders: the document gives them real
 * ones, and names that are not taken.
 */
export function copyWholeGroups(
  parts: readonly PartInstance[],
  groups: readonly PartGroup[],
  copied: ReadonlySet<string>,
): { groups: PartGroup[]; copyOf: Map<string, string> } {
  const counts = countParts(parts, indexOf(groups), copied);
  const copyOf = new Map<string, string>();
  for (const group of groups) {
    const count = counts.get(group.id);
    if (count && count.total === count.chosen) copyOf.set(group.id, `copy-of-${group.id}`);
  }
  return {
    copyOf,
    groups: groups
      .filter((group) => copyOf.has(group.id))
      .map((group) => {
        const parent = group.parent === undefined ? undefined : (copyOf.get(group.parent) ?? group.parent);
        return { id: copyOf.get(group.id)!, name: group.name, ...(parent === undefined ? {} : { parent }) };
      }),
  };
}

/** One line of the model shown as a tree: a group's heading, or a part. */
export type TreeRow =
  | {
      readonly kind: "group";
      /** Stays the same for as long as the group exists. */
      readonly key: string;
      /** Where the row is in the list. */
      readonly index: number;
      /** How many groups this one sits in. */
      readonly depth: number;
      readonly group: PartGroup;
      /** The parts in the group, sub-groups included. */
      readonly parts: readonly string[];
      readonly open: boolean;
    }
  | {
      readonly kind: "part";
      readonly key: string;
      readonly index: number;
      readonly depth: number;
      readonly part: PartInstance;
    };

interface TreeNode {
  readonly group: PartGroup;
  readonly children: (TreeNode | PartInstance)[];
  readonly parts: string[];
}

/**
 * The model as the list of rows a tree view shows: parts in model order, a
 * group where its first part is, and nothing of what is inside a closed
 * group.
 */
export function treeRows(
  parts: readonly PartInstance[],
  groups: readonly PartGroup[],
  closed: ReadonlySet<string>,
): TreeRow[] {
  const index = indexOf(groups);
  const top: (TreeNode | PartInstance)[] = [];
  const nodes = new Map<string, TreeNode>();
  for (const part of parts) {
    let siblings = top;
    // From the outermost group in: each gets its place when its first part turns up.
    for (const group of groups.length === 0 ? [] : chainOf(index, part.group).reverse()) {
      let node = nodes.get(group.id);
      if (!node) {
        nodes.set(group.id, (node = { group, children: [], parts: [] }));
        siblings.push(node);
      }
      node.parts.push(part.id);
      siblings = node.children;
    }
    siblings.push(part);
  }

  const rows: TreeRow[] = [];
  const walk = (children: readonly (TreeNode | PartInstance)[], depth: number) => {
    for (const child of children) {
      if ("children" in child) {
        const open = !closed.has(child.group.id);
        rows.push({
          kind: "group",
          key: `group:${child.group.id}`,
          index: rows.length,
          depth,
          group: child.group,
          parts: child.parts,
          open,
        });
        if (open) walk(child.children, depth + 1);
      } else {
        rows.push({ kind: "part", key: child.id, index: rows.length, depth, part: child });
      }
    }
  };
  walk(top, 0);
  return rows;
}

/**
 * The index of the row that shows a part: its own, or that of the closed
 * group it is inside. -1 if the part is not in the rows at all.
 */
export function rowOfPart(rows: readonly TreeRow[], partId: string): number {
  // The outermost closed group around a part comes before any other row that holds it.
  return rows.findIndex((row) =>
    row.kind === "part" ? row.part.id === partId : !row.open && row.parts.includes(partId),
  );
}
