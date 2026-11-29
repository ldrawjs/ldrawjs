import { createEffect, createMemo, createSignal, For, onSettled, Show, useContext, type Component } from "solid-js";

import { rowOfPart, treeRows, type TreeRow } from "../../core";
import { EmptyState } from "../components/EmptyState";
import { DisclosureIcon, EyeIcon, GroupIcon } from "../components/icons";
import { Panel } from "../components/Panel";
import { EditorContext } from "../editor";
import { MenuContext, selectionMenu } from "../menu";
import { strings } from "../strings";
import { swatchFill } from "../swatch";
import { visibleRows } from "../virtual-grid";

const t = strings.model;
/** Height of one row, in CSS pixels. Every row is the same, which is what lets the list skip most of them. */
const ROW_HEIGHT = 26;
/** How far a row moves in for every group it is inside. */
const INDENT = 14;

type GroupRow = Extract<TreeRow, { kind: "group" }>;
type PartRow = Extract<TreeRow, { kind: "part" }>;

/** The model as a tree: its parts in the order they were added, and the groups they are in. */
export const ModelPanel: Component = () => {
  const editor = useContext(EditorContext);
  const menu = useContext(MenuContext);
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

  const rows = createMemo(() => treeRows(editor.parts(), editor.groups(), editor.collapsed()));
  const range = createMemo(() => visibleRows(rows().length, ROW_HEIGHT, scrollTop(), height()));
  const shown = createMemo(() => rows().slice(range().start, range().end));

  /** Scrolls just far enough for a row to be in sight. */
  const reveal = (index: number) => {
    if (!scroller || index < 0) return;
    const top = index * ROW_HEIGHT;
    if (top < scroller.scrollTop) scroller.scrollTop = top;
    else if (top + ROW_HEIGHT > scroller.scrollTop + scroller.clientHeight) {
      scroller.scrollTop = top + ROW_HEIGHT - scroller.clientHeight;
    }
  };

  // What is picked in the 3D view is brought into sight here: a part, or the
  // group that a click on one of its parts selected.
  createEffect(
    () => ({ selection: editor.selection(), rows: rows() }),
    ({ selection, rows }) => {
      if (selection.size === 0) return;
      const group = selection.size > 1 ? editor.selectedGroup() : null;
      if (group) reveal(rows.findIndex((row) => row.kind === "group" && row.group.id === group.id));
      else if (selection.size === 1) reveal(rowOfPart(rows, [...selection][0]!));
    },
  );
  // So is a group about to be renamed.
  createEffect(
    () => ({ group: editor.renaming(), rows: rows() }),
    ({ group, rows }) => {
      if (group !== null) reveal(rows.findIndex((row) => row.kind === "group" && row.group.id === group));
    },
  );

  /** A right click acts on what it lands on: that becomes the selection unless it already is part of it. */
  const openMenu = (event: MouseEvent, ids: readonly string[]) => {
    event.preventDefault();
    event.stopPropagation();
    const selection = editor.document.selection;
    if (ids.length > 0 && !ids.every((id) => selection.has(id))) editor.select(ids, "replace");
    menu.open({ x: event.clientX, y: event.clientY, items: selectionMenu(editor) });
  };

  /** The eye at the end of a row: shows whether its parts are in view, and a click flips that. */
  const Eye: Component<{ ids: readonly string[]; hidden: boolean }> = (props) => (
    <button
      type="button"
      class="eye-button"
      title={props.hidden ? t.show : t.hide}
      aria-label={props.hidden ? t.show : t.hide}
      aria-pressed={props.hidden ? "true" : "false"}
      onClick={(event) => {
        // Hiding a part is not choosing it, and hiding a group is not opening it.
        event.stopPropagation();
        editor.setHidden(props.ids, !props.hidden);
      }}
    >
      <EyeIcon open={!props.hidden} />
    </button>
  );

  /** The field a group's name is typed into. Enter or leaving it keeps the name, Escape drops it. */
  const NameField: Component<{ group: string; name: string }> = (props) => {
    let input: HTMLInputElement | undefined;
    let done = false;
    const finish = (keep: boolean) => {
      // Taking the field away makes it lose focus, which would otherwise finish it a second time.
      if (done) return;
      done = true;
      if (keep && input) editor.renameGroup(props.group, input.value);
      else editor.startRename(null);
    };
    onSettled(() => {
      if (!input) return;
      input.value = props.name;
      input.focus();
      input.select();
    });
    return (
      <input
        class="tree-rename"
        type="text"
        aria-label={t.groupName}
        dir="auto"
        spellcheck={false}
        ref={(element) => (input = element)}
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key === "Enter") finish(true);
          else if (event.key === "Escape") finish(false);
        }}
        onBlur={() => finish(true)}
      />
    );
  };

  const GroupLine: Component<{ row: GroupRow }> = (props) => {
    const id = () => props.row.group.id;
    const selected = () => props.row.parts.filter((part) => editor.selection().has(part)).length;
    const isHidden = () => props.row.parts.every((part) => editor.hidden().has(part));
    return (
      <div
        class={[
          "tree-row",
          "tree-group",
          {
            selected: selected() === props.row.parts.length,
            partly: selected() > 0 && selected() < props.row.parts.length,
            concealed: isHidden(),
            striped: props.row.index % 2 === 1,
          },
        ]}
        style={{ height: `${ROW_HEIGHT}px`, "padding-inline-start": `${4 + props.row.depth * INDENT}px` }}
        role="option"
        aria-selected={selected() === props.row.parts.length ? "true" : "false"}
        aria-expanded={props.row.open ? "true" : "false"}
        onClick={(event) => {
          // One click closes or opens the group. The second click of a double
          // click puts it back as it was, and starts renaming instead.
          if (event.detail > 2) return;
          editor.toggleCollapsed(id());
          if (event.detail === 2) editor.startRename(id());
        }}
        onContextMenu={(event) => openMenu(event, props.row.parts)}
      >
        <DisclosureIcon open={props.row.open} />
        <GroupIcon />
        <Show
          when={editor.renaming() === id()}
          fallback={
            // A name the user typed, in whatever language: it runs the way its own letters do.
            <span class="tree-name" dir="auto" title={props.row.group.name}>
              {props.row.group.name}
            </span>
          }
        >
          <NameField group={id()} name={props.row.group.name} />
        </Show>
        <span class="tree-count">{props.row.parts.length}</span>
        <Eye ids={props.row.parts} hidden={isHidden()} />
      </div>
    );
  };

  const PartLine: Component<{ row: PartRow }> = (props) => {
    const part = () => props.row.part;
    const isHidden = () => editor.hidden().has(part().id);
    return (
      <div
        class={[
          "tree-row",
          {
            selected: editor.selection().has(part().id),
            concealed: isHidden(),
            striped: props.row.index % 2 === 1,
          },
        ]}
        // Past the arrow of the groups above, so that names line up under names.
        style={{ height: `${ROW_HEIGHT}px`, "padding-inline-start": `${4 + props.row.depth * INDENT + 16}px` }}
        role="option"
        aria-selected={editor.selection().has(part().id) ? "true" : "false"}
        onClick={(event) =>
          editor.select([part().id], event.shiftKey || event.metaKey || event.ctrlKey ? "toggle" : "replace")
        }
        onContextMenu={(event) => openMenu(event, [part().id])}
      >
        <img src={editor.library.urls.thumbnail(part().part)} alt="" loading="lazy" draggable={false} />
        <span
          class="swatch"
          style={{ "--swatch": swatchFill(editor.library.colors.resolve(part().color)) }}
          title={editor.library.colors.resolve(part().color).name}
        />
        {/* What the library calls a part is English, and reads from the left whatever the interface is in. */}
        <span class="tree-name" dir="ltr" title={`${part().part} ${editor.describePart(part().part)}`}>
          <strong>{part().part}</strong> {editor.describePart(part().part)}
        </span>
        <Eye ids={[part().id]} hidden={isHidden()} />
      </div>
    );
  };

  /** A row keeps its place in the page while its contents change, so it is told apart by kind here. */
  const Line: Component<{ row: TreeRow }> = (props) => {
    const group = () => (props.row.kind === "group" ? props.row : null);
    const part = () => (props.row.kind === "part" ? props.row : null);
    return (
      <>
        <Show when={group()}>{(row) => <GroupLine row={row()} />}</Show>
        <Show when={part()}>{(row) => <PartLine row={row()} />}</Show>
      </>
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
        onContextMenu={(event) => openMenu(event, [])}
      >
        <Show when={editor.parts().length > 0} fallback={<EmptyState text={t.empty} />}>
          <div class="tree-sizer" style={{ height: `${rows().length * ROW_HEIGHT}px` }}>
            <div style={{ transform: `translateY(${range().offset}px)` }}>
              <For each={shown()} keyed={(row) => row.key}>
                {(row) => <Line row={row()} />}
              </For>
            </div>
          </div>
        </Show>
      </div>
    </Panel>
  );
};
