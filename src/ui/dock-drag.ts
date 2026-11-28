import { movePanel, SIDES, type DropTarget, type Layout, type PanelId, type Side } from "./docks";

/** How near a bare edge of the workspace a tab has to come to dock there, in CSS pixels. */
const EDGE = 48;

/**
 * Where a dragged tab would land if it were let go at a point of the window,
 * going by where the areas are on screen. Null where it would not land at
 * all, or would land where it already is.
 *
 * On an area's row of tabs it joins them; on the upper or lower half of an
 * area it becomes an area of its own above or below; on the rest of a dock,
 * or at the edge of the workspace where a dock has nothing, it goes to the
 * bottom of that dock.
 */
export function dropTargetAt(root: HTMLElement, layout: Layout, panel: PanelId, x: number, y: number): DropTarget | null {
  const target = targetAt(root, layout, x, y);
  return target && movePanel(layout, panel, target) !== layout ? target : null;
}

function targetAt(root: HTMLElement, layout: Layout, x: number, y: number): DropTarget | null {
  const inside = (rect: DOMRect) => x >= rect.left && x < rect.right && y >= rect.top && y < rect.bottom;

  for (const element of root.querySelectorAll<HTMLElement>("[data-area]")) {
    const rect = element.getBoundingClientRect();
    if (!inside(rect)) continue;
    const id = element.dataset.area!;
    const side = element.dataset.side as Side;
    const header = element.querySelector(".dock-header")?.getBoundingClientRect();
    if (!header || y < header.bottom) return { kind: "tabs", area: id };
    const areas = layout[side].areas;
    const below = areas[areas.findIndex((area) => area.id === id) + 1]?.id ?? null;
    return { kind: "area", side, before: y < (header.bottom + rect.bottom) / 2 ? id : below };
  }

  const bounds = root.getBoundingClientRect();
  if (!inside(bounds)) return null;
  for (const side of SIDES) {
    const dock = root.querySelector<HTMLElement>(`[data-dock="${side}"]`);
    const here = dock
      ? inside(dock.getBoundingClientRect())
      : side === "left"
        ? x < bounds.left + EDGE
        : x >= bounds.right - EDGE;
    if (here) return { kind: "area", side, before: null };
  }
  return null;
}

/**
 * Follows the pointer from a press until it is let go, wherever it goes.
 * `onMove` is told how far it is from where it was pressed.
 */
export function trackPointer(
  down: PointerEvent,
  onMove: (dx: number, dy: number, event: PointerEvent) => void,
  onEnd: (event: PointerEvent | null) => void = () => {},
): void {
  const move = (event: PointerEvent) => onMove(event.clientX - down.clientX, event.clientY - down.clientY, event);
  const stop = (event: PointerEvent | null) => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", stop);
    window.removeEventListener("pointercancel", cancel);
    window.removeEventListener("keydown", onKey, true);
    onEnd(event);
  };
  const cancel = () => stop(null);
  // Escape calls the whole thing off, and is not the editor's to act on meanwhile.
  const onKey = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    event.preventDefault();
    cancel();
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", stop);
  window.addEventListener("pointercancel", cancel);
  window.addEventListener("keydown", onKey, true);
}
