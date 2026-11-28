import { describe, expect, it } from "vitest";

import { layoutGrid, visibleRange, visibleRows } from "./virtual-grid";

const METRICS = { minCellWidth: 80, labelHeight: 40 };

describe("layoutGrid", () => {
  it("fits as many columns as the width allows and shares the width between them", () => {
    const layout = layoutGrid(276, 100, METRICS);
    expect(layout.columns).toBe(3);
    expect(layout.cellWidth).toBe(92);
    expect(layout.rowHeight).toBe(132);
    expect(layout.rows).toBe(34);
    expect(layout.totalHeight).toBe(34 * 132);
  });

  it("always has at least one column", () => {
    expect(layoutGrid(50, 10, METRICS).columns).toBe(1);
    expect(layoutGrid(0, 10, METRICS).columns).toBe(1);
  });

  it("is empty for no items", () => {
    expect(layoutGrid(276, 0, METRICS).totalHeight).toBe(0);
  });
});

describe("visibleRange", () => {
  const layout = layoutGrid(276, 100, METRICS); // 3 columns, rows of 132 px

  it("renders the rows in view plus the overscan", () => {
    // Rows 0-3 are in a 400 px view; with one row of overscan, 0-4.
    expect(visibleRange(layout, 100, 0, 400, 1)).toEqual({ start: 0, end: 15, offset: 0 });
  });

  it("follows the scroll position", () => {
    // 1320 px down is the top of row 10; one row of overscan each side: rows 9-14.
    expect(visibleRange(layout, 100, 1320, 400, 1)).toEqual({ start: 27, end: 45, offset: 9 * 132 });
  });

  it("stops at the last item", () => {
    const range = visibleRange(layout, 100, layout.totalHeight - 400, 400, 1);
    expect(range.end).toBe(100);
    expect(range.start).toBeLessThan(100);
  });

  it("renders a bounded number of items however long the list is", () => {
    const huge = layoutGrid(276, 24000, METRICS);
    for (const scrollTop of [0, 5000, 500000, huge.totalHeight - 600]) {
      const range = visibleRange(huge, 24000, scrollTop, 600);
      expect(range.end - range.start).toBeLessThanOrEqual(30);
      expect(range.end - range.start).toBeGreaterThan(0);
    }
  });

  it("renders nothing for an empty list or before the view has a size", () => {
    expect(visibleRange(layoutGrid(276, 0, METRICS), 0, 0, 400)).toEqual({ start: 0, end: 0, offset: 0 });
    expect(visibleRange(layout, 100, 0, 0, 0).end).toBe(3);
  });
});

describe("visibleRows", () => {
  it("renders the rows in view plus the overscan", () => {
    // Rows of 28 px in a 280 px view: rows 0-10 are touched, plus two below.
    expect(visibleRows(1000, 28, 0, 280, 2)).toEqual({ start: 0, end: 13, offset: 0 });
    // Scrolled to row 100.
    expect(visibleRows(1000, 28, 2800, 280, 2)).toEqual({ start: 98, end: 113, offset: 98 * 28 });
  });

  it("stops at the ends of the list", () => {
    expect(visibleRows(5, 28, 0, 280, 2)).toEqual({ start: 0, end: 5, offset: 0 });
    const last = visibleRows(1000, 28, 1000 * 28 - 280, 280, 2);
    expect(last.end).toBe(1000);
    // Scrolled past the end, as can happen right after the list shrinks.
    expect(visibleRows(3, 28, 5000, 280, 2).end).toBe(3);
  });

  it("renders nothing for an empty list", () => {
    expect(visibleRows(0, 28, 0, 280)).toEqual({ start: 0, end: 0, offset: 0 });
  });

  it("renders a bounded number of rows however long the list is", () => {
    const range = visibleRows(100000, 28, 1234567, 600);
    expect(range.end - range.start).toBeLessThan(40);
  });
});
