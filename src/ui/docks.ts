/**
 * Where the panels are, worked out as plain data.
 *
 * Panels are docked at the two sides of the 3D view. A side (a dock) is a
 * column of areas; an area shows one panel, or several as tabs. A panel that
 * is in no area is closed.
 *
 * Nothing here touches the screen: each function takes the layout as it is
 * and returns what it should become, and returns the very same layout when
 * there is nothing to change.
 */

export const PANELS = ["parts", "colors", "model", "timeline", "properties"] as const;
export type PanelId = (typeof PANELS)[number];

export const SIDES = ["left", "right"] as const;
export type Side = (typeof SIDES)[number];

/** One box in a dock: a row of tabs and the panel of the tab that is picked. */
export interface DockArea {
  readonly id: string;
  readonly tabs: readonly PanelId[];
  readonly active: PanelId;
  /** Folded up to its row of tabs. */
  readonly collapsed: boolean;
  /** Its share of the dock's height, against the other areas that are not folded. */
  readonly size: number;
}

export interface Dock {
  /** In CSS pixels. */
  readonly width: number;
  readonly areas: readonly DockArea[];
}

export interface Layout {
  readonly left: Dock;
  readonly right: Dock;
  /** The side each panel was last on, which is where it comes back when it is opened again. */
  readonly home: Readonly<Record<PanelId, Side>>;
}

/** Where a dragged tab would land. */
export type DropTarget =
  /** Among the tabs of an area. */
  | { readonly kind: "tabs"; readonly area: string }
  /** As an area of its own, above the area `before`, or at the bottom of the dock. */
  | { readonly kind: "area"; readonly side: Side; readonly before: string | null };

export const MIN_DOCK_WIDTH = 180;
export const MAX_DOCK_WIDTH = 640;
const DEFAULT_DOCK_WIDTH = 300;
/** The least height, in CSS pixels, that dragging a border leaves an area. */
export const MIN_AREA_HEIGHT = 64;

export function defaultLayout(): Layout {
  const area = (id: string, panel: PanelId, size: number): DockArea => ({
    id,
    tabs: [panel],
    active: panel,
    collapsed: false,
    size,
  });
  return {
    left: { width: DEFAULT_DOCK_WIDTH, areas: [area("a1", "parts", 1)] },
    // The palette has the most in it and gets the most room.
    right: {
      width: DEFAULT_DOCK_WIDTH,
      // The timeline is not out to begin with: a model has steps only once someone gives it some.
      areas: [area("a2", "colors", 3), area("a3", "model", 2), area("a4", "properties", 3)],
    },
    home: { parts: "left", colors: "right", model: "right", timeline: "right", properties: "right" },
  };
}

/** Where a panel is, or null if it is closed. */
export function findPanel(layout: Layout, panel: PanelId): { side: Side; area: DockArea } | null {
  for (const side of SIDES) {
    const area = layout[side].areas.find((candidate) => candidate.tabs.includes(panel));
    if (area) return { side, area };
  }
  return null;
}

function findArea(layout: Layout, id: string): { side: Side; area: DockArea } | null {
  for (const side of SIDES) {
    const area = layout[side].areas.find((candidate) => candidate.id === id);
    if (area) return { side, area };
  }
  return null;
}

export function isOpen(layout: Layout, panel: PanelId): boolean {
  return findPanel(layout, panel) !== null;
}

/** An id no area has. */
function freshId(layout: Layout): string {
  const numbers = SIDES.flatMap((side) => layout[side].areas.map((area) => Number(area.id.slice(1)) || 0));
  return `a${Math.max(0, ...numbers) + 1}`;
}

function withAreas(layout: Layout, side: Side, areas: readonly DockArea[]): Layout {
  return { ...layout, [side]: { ...layout[side], areas } };
}

function replaceArea(layout: Layout, side: Side, area: DockArea): Layout {
  return withAreas(
    layout,
    side,
    layout[side].areas.map((candidate) => (candidate.id === area.id ? area : candidate)),
  );
}

/** The size for an area that joins a dock: as much as the areas there have on average. */
function shareOf(dock: Dock): number {
  if (dock.areas.length === 0) return 1;
  return dock.areas.reduce((sum, area) => sum + area.size, 0) / dock.areas.length;
}

/** Takes a panel out of the area it is in; the area goes too if that was its last tab. */
function without(layout: Layout, panel: PanelId): Layout {
  const found = findPanel(layout, panel);
  if (!found) return layout;
  const { side, area } = found;
  const at = area.tabs.indexOf(panel);
  const tabs = area.tabs.filter((tab) => tab !== panel);
  if (tabs.length === 0) {
    return withAreas(
      layout,
      side,
      layout[side].areas.filter((candidate) => candidate.id !== area.id),
    );
  }
  // The tab that takes the place of the one that left is the one shown.
  const active = area.active === panel ? tabs[Math.min(at, tabs.length - 1)]! : area.active;
  return replaceArea(layout, side, { ...area, tabs, active });
}

function withHome(layout: Layout, panel: PanelId, side: Side): Layout {
  return layout.home[panel] === side ? layout : { ...layout, home: { ...layout.home, [panel]: side } };
}

/** Closes a panel. It is remembered which side it was on. */
export function closePanel(layout: Layout, panel: PanelId): Layout {
  const found = findPanel(layout, panel);
  if (!found) return layout;
  return withHome(without(layout, panel), panel, found.side);
}

/** Closes an area, and with it every panel it has as a tab. */
export function closeArea(layout: Layout, id: string): Layout {
  const found = findArea(layout, id);
  if (!found) return layout;
  return found.area.tabs.reduce((next, panel) => closePanel(next, panel), layout);
}

/** Brings a panel into sight: unfolds its area and picks its tab. */
export function showPanel(layout: Layout, panel: PanelId): Layout {
  const found = findPanel(layout, panel);
  if (!found) return layout;
  const { side, area } = found;
  if (area.active === panel && !area.collapsed) return layout;
  return replaceArea(layout, side, { ...area, active: panel, collapsed: false });
}

/** Opens a closed panel, as an area of its own at the bottom of the side it was last on. */
export function openPanel(layout: Layout, panel: PanelId): Layout {
  if (isOpen(layout, panel)) return showPanel(layout, panel);
  const side = layout.home[panel];
  const dock = layout[side];
  const area: DockArea = { id: freshId(layout), tabs: [panel], active: panel, collapsed: false, size: shareOf(dock) };
  return withAreas(layout, side, [...dock.areas, area]);
}

export function togglePanel(layout: Layout, panel: PanelId): Layout {
  return isOpen(layout, panel) ? closePanel(layout, panel) : openPanel(layout, panel);
}

/** Folds an area up to its tabs, or unfolds it. */
export function toggleCollapsed(layout: Layout, id: string): Layout {
  const found = findArea(layout, id);
  if (!found) return layout;
  return replaceArea(layout, found.side, { ...found.area, collapsed: !found.area.collapsed });
}

/**
 * Moves a panel to where its tab was dropped: in with the tabs of another
 * area, or into an area of its own. Returns the same layout if the panel is
 * there already.
 */
export function movePanel(layout: Layout, panel: PanelId, target: DropTarget): Layout {
  const source = findPanel(layout, panel);
  if (!source) return layout;
  const alone = source.area.tabs.length === 1;

  if (target.kind === "tabs") {
    const destination = findArea(layout, target.area);
    if (!destination || destination.area.id === source.area.id) return layout;
    const next = without(layout, panel);
    const area = { ...destination.area, tabs: [...destination.area.tabs, panel], active: panel, collapsed: false };
    return withHome(replaceArea(next, destination.side, area), panel, destination.side);
  }

  if (target.before !== null && !findArea(layout, target.before)) return layout;
  if (alone && target.side === source.side) {
    // An area of its own, dropped on either of its own borders, stays where it is.
    const areas = layout[source.side].areas;
    const following = areas[areas.indexOf(source.area) + 1]?.id ?? null;
    if (target.before === source.area.id || target.before === following) return layout;
  }
  const next = without(layout, panel);
  const dock = next[target.side];
  const area: DockArea = alone
    ? source.area
    : { id: freshId(layout), tabs: [panel], active: panel, collapsed: false, size: shareOf(dock) };
  const at = target.before === null ? -1 : dock.areas.findIndex((candidate) => candidate.id === target.before);
  const areas = at < 0 ? [...dock.areas, area] : [...dock.areas.slice(0, at), area, ...dock.areas.slice(at)];
  return withHome(withAreas(next, target.side, areas), panel, target.side);
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export function resizeDock(layout: Layout, side: Side, width: number): Layout {
  const next = Math.round(clamp(width, MIN_DOCK_WIDTH, MAX_DOCK_WIDTH));
  return next === layout[side].width ? layout : { ...layout, [side]: { ...layout[side], width: next } };
}

/**
 * Moves the border between two areas of a dock by `delta` pixels, downwards
 * if positive. The two heights are what the areas measured when the drag
 * began, with the shares they had then (`upperSize` and `lowerSize` in the
 * layout may have moved on since): between them the two keep what they had.
 */
export function resizeAreas(
  layout: Layout,
  side: Side,
  upper: { readonly id: string; readonly height: number },
  lower: { readonly id: string; readonly height: number },
  delta: number,
): Layout {
  const first = layout[side].areas.find((area) => area.id === upper.id);
  const second = layout[side].areas.find((area) => area.id === lower.id);
  const height = upper.height + lower.height;
  if (!first || !second || height < 2 * MIN_AREA_HEIGHT) return layout;
  const share = first.size + second.size;
  const size = (share * clamp(upper.height + delta, MIN_AREA_HEIGHT, height - MIN_AREA_HEIGHT)) / height;
  if (size === first.size) return layout;
  return withAreas(
    layout,
    side,
    layout[side].areas.map((area) =>
      area === first ? { ...area, size } : area === second ? { ...area, size: share - size } : area,
    ),
  );
}

/**
 * A layout from what was stored, with anything that makes no sense left out:
 * a panel that does not exist, one listed twice, an area with no tabs. Null
 * if it is not a layout at all.
 */
export function parseLayout(value: unknown): Layout | null {
  if (typeof value !== "object" || value === null) return null;
  const stored = value as { [key: string]: unknown };
  const fallback = defaultLayout();
  const seen = new Set<PanelId>();
  const ids = new Set<string>();

  const dock = (side: Side): Dock | null => {
    const from = stored[side] as { width?: unknown; areas?: unknown } | null | undefined;
    if (typeof from !== "object" || from === null || !Array.isArray(from.areas)) return null;
    const areas: DockArea[] = [];
    for (const item of from.areas as { [key: string]: unknown }[]) {
      if (typeof item !== "object" || item === null || !Array.isArray(item.tabs)) continue;
      const tabs = (item.tabs as unknown[]).filter(
        (tab): tab is PanelId => PANELS.includes(tab as PanelId) && !seen.has(tab as PanelId),
      );
      const unique = tabs.filter((tab, index) => tabs.indexOf(tab) === index);
      const id = typeof item.id === "string" && /^a\d+$/.test(item.id) && !ids.has(item.id) ? item.id : null;
      if (unique.length === 0 || id === null) continue;
      unique.forEach((tab) => seen.add(tab));
      ids.add(id);
      const size = typeof item.size === "number" && Number.isFinite(item.size) && item.size > 0 ? item.size : 1;
      areas.push({
        id,
        tabs: unique,
        active: unique.includes(item.active as PanelId) ? (item.active as PanelId) : unique[0]!,
        collapsed: item.collapsed === true,
        size,
      });
    }
    const width = typeof from.width === "number" && Number.isFinite(from.width) ? from.width : DEFAULT_DOCK_WIDTH;
    return { width: Math.round(clamp(width, MIN_DOCK_WIDTH, MAX_DOCK_WIDTH)), areas };
  };

  const left = dock("left");
  const right = dock("right");
  if (!left || !right) return null;
  const from = (typeof stored.home === "object" && stored.home !== null ? stored.home : {}) as { [key: string]: unknown };
  const home = { ...fallback.home };
  for (const panel of PANELS) {
    const side = from[panel];
    if (side === "left" || side === "right") home[panel] = side;
  }
  return { left, right, home };
}
