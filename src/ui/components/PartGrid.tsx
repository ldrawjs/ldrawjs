import { createEffect, createMemo, createSignal, For, onSettled, type Component } from "solid-js";

import type { CatalogPart } from "../../core";
import { layoutGrid, visibleRange } from "../virtual-grid";

const METRICS = { minCellWidth: 84, labelHeight: 42 };

/**
 * A scrolling grid of part pictures that renders only the rows in view.
 * See `virtual-grid.ts` for the arithmetic.
 */
/** A press that moves further than this, in pixels, is taking the part out of the catalog. */
const DRAG_SLOP = 5;

export const PartGrid: Component<{
  parts: readonly CatalogPart[];
  /** Id of the highlighted part, if any. */
  selected: string | null;
  thumbnailUrl: (id: string) => string;
  /** A part was taken hold of and has begun to be dragged. */
  onTake: (part: CatalogPart) => void;
  /** The part being dragged is now held at this place on the screen. */
  onHold: (place: { clientX: number; clientY: number }) => void;
  /** It was let go where it was last held. */
  onDrop: () => void;
  /** The drag came to nothing: the browser took the pointer away. */
  onCancel: () => void;
}> = (props) => {
  /** The press that may become, or has become, a drag. */
  let press: { part: CatalogPart; x: number; y: number; dragging: boolean } | null = null;

  const onPointerDown = (part: CatalogPart, event: PointerEvent & { currentTarget: HTMLElement }) => {
    // A finger scrolls the list; only a mouse or a pen takes a part out of it.
    if (event.button !== 0 || event.pointerType === "touch") return;
    press = { part, x: event.clientX, y: event.clientY, dragging: false };
    // From here on the pointer is this cell's, wherever on the window it goes.
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: PointerEvent & { currentTarget: HTMLElement }) => {
    if (!press) return;
    if (!press.dragging) {
      if (Math.hypot(event.clientX - press.x, event.clientY - press.y) <= DRAG_SLOP) return;
      press.dragging = true;
      event.currentTarget.classList.add("dragging");
      props.onTake(press.part);
    }
    props.onHold(event);
  };
  const finish = (event: PointerEvent & { currentTarget: HTMLElement }, dropped: boolean) => {
    const was = press;
    press = null;
    event.currentTarget.classList.remove("dragging");
    if (!was?.dragging) return;
    if (dropped) props.onDrop();
    else props.onCancel();
  };

  const [width, setWidth] = createSignal(0);
  const [height, setHeight] = createSignal(0);
  const [scrollTop, setScrollTop] = createSignal(0);
  let scroller: HTMLDivElement | undefined;

  onSettled(() => {
    if (!scroller) return;
    const element = scroller;
    const measure = () => {
      setWidth(element.clientWidth);
      setHeight(element.clientHeight);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    measure();
    return () => observer.disconnect();
  });

  // A new list starts at its top. The scroll event this causes updates `scrollTop`.
  createEffect(
    () => props.parts,
    () => {
      if (scroller) scroller.scrollTop = 0;
    },
  );

  const layout = createMemo(() => layoutGrid(width(), props.parts.length, METRICS));
  const range = createMemo(() => visibleRange(layout(), props.parts.length, scrollTop(), height()));
  const visible = createMemo(() => props.parts.slice(range().start, range().end));

  return (
    <div
      class="part-grid"
      ref={(element) => (scroller = element)}
      onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
    >
      <div class="part-grid-sizer" style={{ height: `${layout().totalHeight}px` }}>
        <div
          class="part-grid-rows"
          style={{
            transform: `translateY(${range().offset}px)`,
            "grid-template-columns": `repeat(${layout().columns}, 1fr)`,
            "grid-auto-rows": `${layout().rowHeight}px`,
          }}
        >
          <For each={visible()}>
            {(part) => (
              <button
                type="button"
                class={["part-cell", { selected: props.selected === part.id }]}
                title={`${part.id} — ${part.description}`}
                onPointerDown={(event) => onPointerDown(part, event)}
                onPointerMove={onPointerMove}
                onPointerUp={(event) => finish(event, true)}
                onPointerCancel={(event) => finish(event, false)}
              >
                {/* Written out as text: as a value, `false` is taken to mean "leave the attribute off", and a picture
                    can be dragged unless it says it cannot. Dragged as a picture it is a file dropped on the app. */}
                <img src={props.thumbnailUrl(part.id)} alt="" loading="lazy" decoding="async" draggable="false" />
                <span class="part-id" dir="ltr">{part.id}</span>
                <span class="part-name" dir="ltr">{part.description}</span>
              </button>
            )}
          </For>
        </div>
      </div>
    </div>
  );
};
