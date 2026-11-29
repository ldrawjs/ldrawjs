import { createMemo, createSignal, For, Show, useContext, type Component } from "solid-js";

import { stepOf, type PartInstance } from "../../core";
import { EmptyState } from "../components/EmptyState";
import { DisclosureIcon } from "../components/icons";
import { Panel } from "../components/Panel";
import { StepButtons } from "../components/StepButtons";
import { EditorContext } from "../editor";
import { MenuContext, stepItems } from "../menu";
import { strings } from "../strings";
import { swatchFill } from "../swatch";

const t = strings.timeline;
const ROW_HEIGHT = 24;
/** What a dragged part is called on its way from one step to another. */
const DRAGGED = "application/x-ldrawjs-parts";

/**
 * The model as its building steps: each step, and under it the parts that
 * are added in it.
 *
 * A click on a step shows the model as it is at that step; the row of the
 * step being shown is marked. A step's parts are listed when it is opened,
 * which the step being shown is to begin with. A part is dragged onto
 * another step to be added there instead; if it is one of the selected
 * parts, they all go.
 */
export const TimelinePanel: Component = () => {
  const editor = useContext(EditorContext);
  const menu = useContext(MenuContext);
  /** The steps that were opened or closed by hand; the rest are open if they are the one being shown. */
  const [toggled, setToggled] = createSignal<ReadonlyMap<number, boolean>>(new Map());
  const [over, setOver] = createSignal<number | null>(null);

  /** The parts of each step. One beyond the last is there too while the model is shown at it. */
  const steps = createMemo(() => {
    const count = Math.max(editor.lastStep(), editor.step());
    const list: PartInstance[][] = Array.from({ length: count }, () => []);
    for (const part of editor.parts()) list[stepOf(part) - 1]?.push(part);
    return list;
  });
  const isOpen = (step: number) => toggled().get(step) ?? step === editor.step();

  const drop = (event: DragEvent, step: number) => {
    event.preventDefault();
    setOver(null);
    const ids = event.dataTransfer?.getData(DRAGGED);
    if (ids) editor.moveToStep(ids.split(","), step);
  };

  const StepRow: Component<{ step: number; parts: readonly PartInstance[] }> = (props) => (
    <div
      class={["tree-row", "tree-group", "step-row", { current: props.step === editor.step(), over: over() === props.step }]}
      style={{ height: `${ROW_HEIGHT}px` }}
      role="option"
      aria-selected={props.step === editor.step() ? "true" : "false"}
      onClick={() => editor.goToStep(props.step)}
      onContextMenu={(event) => {
        event.preventDefault();
        event.stopPropagation();
        menu.open({
          x: event.clientX,
          y: event.clientY,
          items: [
            {
              label: t.moveHere,
              enabled: editor.document.selection.size > 0,
              run: () => editor.moveToStep([...editor.document.selection], props.step),
            },
            "separator",
            ...stepItems(editor, props.step),
          ],
        });
      }}
      onDragOver={(event) => {
        // Only parts of the model are taken, not whatever else is dragged over the window.
        if (!event.dataTransfer?.types.includes(DRAGGED)) return;
        event.preventDefault();
        setOver(props.step);
      }}
      onDragLeave={() => setOver((current) => (current === props.step ? null : current))}
      onDrop={(event) => drop(event, props.step)}
    >
      <span
        class="disclosure"
        onClick={(event) => {
          event.stopPropagation();
          const open = isOpen(props.step);
          setToggled((before) => new Map(before).set(props.step, !open));
        }}
      >
        <DisclosureIcon open={isOpen(props.step)} />
      </span>
      <span class="tree-name">
        {t.step} {props.step}
      </span>
      <span class="tree-count">{props.parts.length}</span>
    </div>
  );

  const PartRow: Component<{ part: PartInstance }> = (props) => {
    const selected = () => editor.selection().has(props.part.id);
    // A part that is not there yet at the step being shown, or is hidden, is listed faintly.
    const unseen = () => stepOf(props.part) > editor.step() || editor.hidden().has(props.part.id);
    return (
      <div
        class={["tree-row", { selected: selected(), concealed: unseen() }]}
        style={{ height: `${ROW_HEIGHT}px`, "padding-inline-start": "24px" }}
        role="option"
        aria-selected={selected() ? "true" : "false"}
        draggable="true"
        onDragStart={(event) => {
          // One of the selected parts takes the others with it.
          const ids = selected() ? [...editor.document.selection] : [props.part.id];
          event.dataTransfer?.setData(DRAGGED, ids.join(","));
          if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
        }}
        onClick={(event) => {
          // A part of a later step is not in the 3D view to be selected.
          if (stepOf(props.part) > editor.step()) return;
          editor.select([props.part.id], event.shiftKey || event.metaKey || event.ctrlKey ? "toggle" : "replace");
        }}
      >
        <img src={editor.library.urls.thumbnail(props.part.part)} alt="" loading="lazy" draggable="false" />
        <span
          class="swatch"
          style={{ "--swatch": swatchFill(editor.library.colors.resolve(props.part.color)) }}
          title={editor.library.colors.resolve(props.part.color).name}
        />
        {/* What the library calls a part is English, and reads from the left whatever the interface is in. */}
        <span class="tree-name" dir="ltr" title={`${props.part.part} ${editor.describePart(props.part.part)}`}>
          <strong>{props.part.part}</strong> {editor.describePart(props.part.part)}
        </span>
      </div>
    );
  };

  return (
    <Panel title={t.title} fill>
      <div class="tree-header">
        <StepButtons />
      </div>
      <div class="tree" role="listbox" aria-label={t.title}>
        <Show when={editor.parts().length > 0} fallback={<EmptyState text={strings.model.empty} />}>
          <For each={steps().map((_, index) => index + 1)}>
            {(step) => (
              <>
                <StepRow step={step} parts={steps()[step - 1] ?? []} />
                <Show when={isOpen(step)}>
                  <For each={steps()[step - 1] ?? []} keyed={(part) => part.id}>
                    {(part) => <PartRow part={part()} />}
                  </For>
                </Show>
              </>
            )}
          </For>
        </Show>
      </div>
    </Panel>
  );
};
