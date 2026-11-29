import { createEffect, createMemo, createSignal, For, onSettled, type Component } from "solid-js";

import type { CatalogPart } from "../../core";
import { layoutGrid, visibleRange } from "../virtual-grid";

const METRICS = { minCellWidth: 84, labelHeight: 42 };

/**
 * A scrolling grid of part pictures that renders only the rows in view.
 * See `virtual-grid.ts` for the arithmetic.
 */
export const PartGrid: Component<{
  parts: readonly CatalogPart[];
  /** Id of the highlighted part, if any. */
  selected: string | null;
  thumbnailUrl: (id: string) => string;
  onPick: (part: CatalogPart) => void;
}> = (props) => {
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
                onClick={() => props.onPick(part)}
              >
                <img src={props.thumbnailUrl(part.id)} alt="" loading="lazy" decoding="async" draggable={false} />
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
