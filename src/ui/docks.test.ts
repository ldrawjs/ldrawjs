import { describe, expect, it } from "vitest";

import {
  closeArea,
  closePanel,
  defaultLayout,
  findPanel,
  isOpen,
  MAX_DOCK_WIDTH,
  MIN_AREA_HEIGHT,
  MIN_DOCK_WIDTH,
  movePanel,
  openPanel,
  parseLayout,
  resizeAreas,
  resizeDock,
  showPanel,
  toggleCollapsed,
  togglePanel,
  type Layout,
} from "./docks";

/** The layout as a sketch: the tabs of each area, top to bottom, with the shown tab starred. */
function sketch(layout: Layout): { left: string[]; right: string[] } {
  const side = (name: "left" | "right") =>
    layout[name].areas.map(
      (area) => area.tabs.map((tab) => (tab === area.active ? `${tab}*` : tab)).join("+") + (area.collapsed ? " (folded)" : ""),
    );
  return { left: side("left"), right: side("right") };
}

const areaOf = (layout: Layout, panel: Parameters<typeof findPanel>[1]) => findPanel(layout, panel)!.area;

describe("the layout to begin with", () => {
  it("has the catalog on the left and the rest stacked on the right", () => {
    expect(sketch(defaultLayout())).toEqual({ left: ["parts*"], right: ["colors*", "model*", "properties*"] });
  });
});

describe("closing and opening", () => {
  it("closes a panel, and its area with it when that was the only tab", () => {
    const layout = closePanel(defaultLayout(), "model");
    expect(sketch(layout).right).toEqual(["colors*", "properties*"]);
    expect(isOpen(layout, "model")).toBe(false);
    expect(closePanel(layout, "model")).toBe(layout);
  });

  it("leaves a side with nothing on it when its last panel is closed", () => {
    expect(sketch(closePanel(defaultLayout(), "parts")).left).toEqual([]);
  });

  it("brings a closed panel back at the bottom of the side it was on", () => {
    const start = defaultLayout();
    const moved = movePanel(start, "model", { kind: "area", side: "left", before: null });
    const reopened = openPanel(closePanel(moved, "model"), "model");
    expect(sketch(reopened)).toEqual({ left: ["parts*", "model*"], right: ["colors*", "properties*"] });
    // It did not get the id of an area that is still there.
    const ids = [...reopened.left.areas, ...reopened.right.areas].map((area) => area.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("toggles, as the Window menu does", () => {
    const closed = togglePanel(defaultLayout(), "colors");
    expect(isOpen(closed, "colors")).toBe(false);
    expect(isOpen(togglePanel(closed, "colors"), "colors")).toBe(true);
  });

  it("shows the next tab when the one in front is closed", () => {
    let layout = movePanel(defaultLayout(), "model", { kind: "tabs", area: areaOf(defaultLayout(), "colors").id });
    layout = movePanel(layout, "properties", { kind: "tabs", area: areaOf(layout, "colors").id });
    expect(sketch(layout).right).toEqual(["colors+model+properties*"]);
    expect(sketch(closePanel(layout, "properties")).right).toEqual(["colors+model*"]);
    expect(sketch(closePanel(showPanel(layout, "colors"), "colors")).right).toEqual(["model*+properties"]);
  });

  it("closes every tab of an area at once", () => {
    const start = defaultLayout();
    const tabbed = movePanel(start, "model", { kind: "tabs", area: areaOf(start, "colors").id });
    const closed = closeArea(tabbed, areaOf(tabbed, "colors").id);
    expect(sketch(closed).right).toEqual(["properties*"]);
    expect(isOpen(closed, "colors") || isOpen(closed, "model")).toBe(false);
  });
});

describe("folding", () => {
  it("folds an area to its tabs and unfolds it", () => {
    const start = defaultLayout();
    const id = areaOf(start, "model").id;
    const folded = toggleCollapsed(start, id);
    expect(sketch(folded).right[1]).toBe("model* (folded)");
    expect(sketch(toggleCollapsed(folded, id)).right[1]).toBe("model*");
  });

  it("unfolds an area when one of its tabs is asked for", () => {
    const start = defaultLayout();
    const folded = toggleCollapsed(start, areaOf(start, "model").id);
    expect(areaOf(showPanel(folded, "model"), "model").collapsed).toBe(false);
    expect(areaOf(openPanel(folded, "model"), "model").collapsed).toBe(false);
    expect(showPanel(start, "model")).toBe(start);
  });
});

describe("moving a tab", () => {
  it("joins the tabs of another area, and is the one shown there", () => {
    const start = defaultLayout();
    const layout = movePanel(start, "properties", { kind: "tabs", area: areaOf(start, "model").id });
    expect(sketch(layout).right).toEqual(["colors*", "model+properties*"]);
  });

  it("crosses to the other side, and remembers that as its side", () => {
    const start = defaultLayout();
    const layout = movePanel(start, "colors", { kind: "tabs", area: areaOf(start, "parts").id });
    expect(sketch(layout)).toEqual({ left: ["parts+colors*"], right: ["model*", "properties*"] });
    expect(layout.home.colors).toBe("left");
  });

  it("leaves its tabs for an area of its own, above the area it was dropped on", () => {
    const start = defaultLayout();
    const tabbed = movePanel(start, "properties", { kind: "tabs", area: areaOf(start, "model").id });
    const layout = movePanel(tabbed, "properties", { kind: "area", side: "right", before: areaOf(tabbed, "colors").id });
    expect(sketch(layout).right).toEqual(["properties*", "colors*", "model*"]);
  });

  it("keeps its size when a whole area moves", () => {
    const start = defaultLayout();
    const layout = movePanel(start, "colors", { kind: "area", side: "right", before: null });
    expect(sketch(layout).right).toEqual(["model*", "properties*", "colors*"]);
    expect(areaOf(layout, "colors")).toBe(areaOf(start, "colors"));
  });

  it("changes nothing when dropped where it already is", () => {
    const start = defaultLayout();
    const model = areaOf(start, "model").id;
    const properties = areaOf(start, "properties").id;
    expect(movePanel(start, "model", { kind: "tabs", area: model })).toBe(start);
    expect(movePanel(start, "model", { kind: "area", side: "right", before: model })).toBe(start);
    expect(movePanel(start, "model", { kind: "area", side: "right", before: properties })).toBe(start);
    expect(movePanel(start, "properties", { kind: "area", side: "right", before: null })).toBe(start);
    expect(movePanel(start, "model", { kind: "tabs", area: "a99" })).toBe(start);
  });

  it("can fill a side that had nothing on it", () => {
    const empty = closePanel(defaultLayout(), "parts");
    const layout = movePanel(empty, "model", { kind: "area", side: "left", before: null });
    expect(sketch(layout)).toEqual({ left: ["model*"], right: ["colors*", "properties*"] });
  });
});

describe("resizing", () => {
  it("keeps a dock's width within bounds", () => {
    const start = defaultLayout();
    expect(resizeDock(start, "left", 412.4).left.width).toBe(412);
    expect(resizeDock(start, "left", 10).left.width).toBe(MIN_DOCK_WIDTH);
    expect(resizeDock(start, "right", 5000).right.width).toBe(MAX_DOCK_WIDTH);
    expect(resizeDock(start, "left", start.left.width)).toBe(start);
  });

  it("moves the border between two areas, which share what they had between them", () => {
    const start = defaultLayout();
    const [colors, model, properties] = start.right.areas as [(typeof start.right.areas)[0], (typeof start.right.areas)[0], (typeof start.right.areas)[0]];
    // 300 and 200 pixels for shares of 3 and 2; the border goes 50 pixels up.
    const layout = resizeAreas(start, "right", { id: colors.id, height: 300 }, { id: model.id, height: 200 }, -50);
    expect(layout.right.areas.map((area) => area.size)).toEqual([2.5, 2.5, properties.size]);
  });

  it("stops before either area gets too small to use", () => {
    const start = defaultLayout();
    const [colors, model] = start.right.areas;
    const layout = resizeAreas(start, "right", { id: colors!.id, height: 300 }, { id: model!.id, height: 200 }, 1000);
    const sizes = layout.right.areas.map((area) => area.size);
    expect(sizes[1]).toBeCloseTo((5 * MIN_AREA_HEIGHT) / 500);
    expect(sizes[0]! + sizes[1]!).toBeCloseTo(5);
  });
});

describe("a stored layout", () => {
  it("comes back as it was", () => {
    const start = defaultLayout();
    const layout = toggleCollapsed(
      movePanel(closePanel(start, "colors"), "properties", { kind: "tabs", area: areaOf(start, "parts").id }),
      areaOf(start, "model").id,
    );
    expect(parseLayout(JSON.parse(JSON.stringify(layout)))).toEqual(layout);
  });

  it("is refused when it is not a layout", () => {
    expect(parseLayout(null)).toBeNull();
    expect(parseLayout("left")).toBeNull();
    expect(parseLayout({ left: { areas: [] } })).toBeNull();
  });

  it("loses what makes no sense, and keeps the rest", () => {
    const layout = parseLayout({
      left: {
        width: 20,
        areas: [
          { id: "a1", tabs: ["parts", "outliner", "parts"], active: "outliner", size: -4 },
          { id: "a1", tabs: ["model"], active: "model", size: 1 },
          { id: "a2", tabs: [], active: "colors", size: 1 },
        ],
      },
      right: { width: "wide", areas: [{ id: "a3", tabs: ["parts", "colors"], active: "colors", collapsed: true, size: 2 }] },
      home: { parts: "right", model: "up" },
    })!;
    expect(sketch(layout)).toEqual({ left: ["parts*"], right: ["colors* (folded)"] });
    expect(layout.left.width).toBe(MIN_DOCK_WIDTH);
    expect(layout.left.areas[0]!.size).toBe(1);
    expect(layout.right.width).toBe(300);
    // A panel the stored layout knew nothing of has the side it has to begin with.
    expect(layout.home).toEqual({ parts: "right", colors: "right", model: "right", timeline: "right", properties: "right" });
  });
});
