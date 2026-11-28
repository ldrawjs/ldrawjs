/**
 * The arithmetic of a grid that only renders the rows in view.
 *
 * With some 24,000 parts in the catalog, creating an element (and loading a
 * picture) for each is out of the question; the grid creates the few dozen
 * that are on screen and moves them as the user scrolls.
 */

export interface GridMetrics {
  /** Narrowest a cell may be, in CSS pixels. */
  readonly minCellWidth: number;
  /** Height of the text under each picture. */
  readonly labelHeight: number;
}

export interface GridLayout {
  readonly columns: number;
  /** Cells are square pictures with a label under them. */
  readonly cellWidth: number;
  readonly rowHeight: number;
  readonly rows: number;
  /** Height of the whole grid, which is what the scrollbar represents. */
  readonly totalHeight: number;
}

/** How `itemCount` cells are arranged in a container `width` pixels wide. */
export function layoutGrid(width: number, itemCount: number, metrics: GridMetrics): GridLayout {
  const columns = Math.max(1, Math.floor(width / metrics.minCellWidth));
  const cellWidth = Math.max(1, width) / columns;
  const rowHeight = cellWidth + metrics.labelHeight;
  const rows = Math.ceil(itemCount / columns);
  return { columns, cellWidth, rowHeight, rows, totalHeight: rows * rowHeight };
}

export interface VisibleRange {
  /** Index of the first item to render. */
  readonly start: number;
  /** One past the last item to render. */
  readonly end: number;
  /** Where the first rendered row sits, in pixels from the top of the grid. */
  readonly offset: number;
}

/**
 * The items to render for a scroll position: the rows in view, plus
 * `overscan` rows above and below so that scrolling does not show gaps.
 */
export function visibleRange(
  layout: GridLayout,
  itemCount: number,
  scrollTop: number,
  viewHeight: number,
  overscan = 2,
): VisibleRange {
  if (itemCount === 0 || layout.rowHeight <= 0) return { start: 0, end: 0, offset: 0 };
  const firstRow = Math.max(0, Math.floor(scrollTop / layout.rowHeight) - overscan);
  const lastRow = Math.min(
    layout.rows - 1,
    Math.floor((scrollTop + Math.max(0, viewHeight)) / layout.rowHeight) + overscan,
  );
  if (lastRow < firstRow) return { start: 0, end: 0, offset: 0 };
  return {
    start: firstRow * layout.columns,
    end: Math.min(itemCount, (lastRow + 1) * layout.columns),
    offset: firstRow * layout.rowHeight,
  };
}

/**
 * The same idea for a plain list of rows that are all `rowHeight` tall:
 * which rows to render for a scroll position.
 */
export function visibleRows(
  count: number,
  rowHeight: number,
  scrollTop: number,
  viewHeight: number,
  overscan = 4,
): VisibleRange {
  if (count === 0 || rowHeight <= 0) return { start: 0, end: 0, offset: 0 };
  const start = Math.max(0, Math.min(count - 1, Math.floor(scrollTop / rowHeight) - overscan));
  const end = Math.min(count, Math.floor((scrollTop + Math.max(0, viewHeight)) / rowHeight) + 1 + overscan);
  return { start, end: Math.max(start, end), offset: start * rowHeight };
}
