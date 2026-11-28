import { createEffect, createMemo, createSignal, For, onSettled, Show, useContext, type Component } from "solid-js";

import type { PartInstance } from "../../core";
import { EmptyState } from "../components/EmptyState";
import { Panel } from "../components/Panel";
import { EditorContext } from "../editor";
import { strings } from "../strings";
import { swatchFill } from "../swatch";
import { visibleRows } from "../virtual-grid";

const t = strings.model;
/** Height of one row, in CSS pixels. Every row is the same, which is what lets the list skip most of them. */
const ROW_HEIGHT = 30;

/** The parts of the model, in the order they were added. */
export const ModelPanel: Component = () => {
  const editor = useContext(EditorContext);
  const [height, setHeight] = createSignal(0);
  const [scrollTop, setScrollTop] = createSignal(0);
  let scroller: HTMLDivElement | undefined;

  onSettled(() => {
    if (!scroller) return;
    const element = scroller;
    const measure = () => setHeight(element.clientHeight);
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    measure();
    return () => observer.disconnect();
  });

  const range = createMemo(() => visibleRows(editor.parts().length, ROW_HEIGHT, scrollTop(), height()));
  const rows = createMemo(() => editor.parts().slice(range().start, range().end));

  // A part picked in the 3D view is brought into sight here.
  createEffect(
    () => ({ selection: editor.selection(), parts: editor.parts() }),
    ({ selection, parts }) => {
      if (!scroller || selection.size !== 1) return;
      const [id] = selection;
      const top = parts.findIndex((part) => part.id === id) * ROW_HEIGHT;
      if (top < 0) return;
      if (top < scroller.scrollTop) scroller.scrollTop = top;
      else if (top + ROW_HEIGHT > scroller.scrollTop + scroller.clientHeight) {
        scroller.scrollTop = top + ROW_HEIGHT - scroller.clientHeight;
      }
    },
  );

  const Row: Component<{ part: PartInstance }> = (props) => {
    const isHidden = () => editor.hidden().has(props.part.id);
    return (
      <div
        class={["tree-row", { selected: editor.selection().has(props.part.id), concealed: isHidden() }]}
        style={{ height: `${ROW_HEIGHT}px` }}
        role="option"
        aria-selected={editor.selection().has(props.part.id) ? "true" : "false"}
        onClick={(event) =>
          editor.select(
            [props.part.id],
            event.shiftKey || event.metaKey || event.ctrlKey ? "toggle" : "replace",
          )
        }
      >
        <img src={editor.library.urls.thumbnail(props.part.part)} alt="" loading="lazy" draggable={false} />
        <span
          class="swatch"
          style={{ "--swatch": swatchFill(editor.library.colors.resolve(props.part.color)) }}
          title={editor.library.colors.resolve(props.part.color).name}
        />
        <span class="tree-name" title={`${props.part.part} ${editor.describePart(props.part.part)}`}>
          <strong>{props.part.part}</strong> {editor.describePart(props.part.part)}
        </span>
        <button
          type="button"
          class="link-button"
          onClick={(event) => {
            // Hiding a part is not choosing it.
            event.stopPropagation();
            editor.setHidden([props.part.id], !isHidden());
          }}
        >
          {isHidden() ? t.show : t.hide}
        </button>
      </div>
    );
  };

  return (
    <Panel title={t.title} fill>
      <Show when={editor.parts().length > 0}>
        <div class="tree-header">
          <span>
            {editor.parts().length.toLocaleString("en-US")}{" "}
            {editor.parts().length === 1 ? t.partsOne : t.partsMany}
            <Show when={editor.hidden().size > 0}>
              {", "}
              {editor.hidden().size} {t.hidden}
            </Show>
          </span>
          <Show when={editor.hidden().size > 0}>
            <button type="button" class="link-button" onClick={() => editor.showAll()}>
              {t.showAll}
            </button>
          </Show>
        </div>
      </Show>
      <div
        class="tree"
        role="listbox"
        aria-multiselectable="true"
        aria-label={t.title}
        ref={(element) => (scroller = element)}
        onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
      >
        <Show when={editor.parts().length > 0} fallback={<EmptyState text={t.empty} />}>
          <div class="tree-sizer" style={{ height: `${editor.parts().length * ROW_HEIGHT}px` }}>
            <div style={{ transform: `translateY(${range().offset}px)` }}>
              <For each={rows()}>{(part) => <Row part={part} />}</For>
            </div>
          </div>
        </Show>
      </div>
    </Panel>
  );
};
