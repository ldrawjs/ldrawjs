import { Dynamic } from "@solidjs/web";
import { createMemo, For, Show, useContext, type Component } from "solid-js";

import {
  CloseIcon,
  ColorsIcon,
  DisclosureIcon,
  ModelIcon,
  PartsIcon,
  PropertiesIcon,
  TimelineIcon,
} from "../components/icons";
import { dropTargetAt, trackPointer } from "../dock-drag";
import type { DockArea, PanelId, Side } from "../docks";
import { strings } from "../strings";
import { panelTitle, WorkspaceContext } from "../workspace";

const t = strings.docks;
import { ColorsPanel } from "./ColorsPanel";
import { ModelPanel } from "./ModelPanel";
import { PartsPanel } from "./PartsPanel";
import { PropertiesPanel } from "./PropertiesPanel";
import { TimelinePanel } from "./TimelinePanel";

/** Every kind of panel there is: its picture, and what it shows. */
const PANEL_VIEWS: Readonly<Record<PanelId, { icon: Component; view: Component }>> = {
  parts: { icon: PartsIcon, view: PartsPanel },
  colors: { icon: ColorsIcon, view: ColorsPanel },
  model: { icon: ModelIcon, view: ModelPanel },
  timeline: { icon: TimelineIcon, view: TimelinePanel },
  properties: { icon: PropertiesIcon, view: PropertiesPanel },
};

/** The picture of a kind of panel. */
const PanelIcon: Component<{ panel: PanelId }> = (props) => <Dynamic component={PANEL_VIEWS[props.panel].icon} />;

/** How far a pressed tab has to go before it is being dragged, in CSS pixels. */
const DRAG_SLOP = 5;

/**
 * One side of the 3D view: the areas docked there, one above the other.
 * With nothing docked it is not there at all, and the 3D view has the room.
 */
export const DockView: Component<{ side: Side }> = (props) => {
  const workspace = useContext(WorkspaceContext);
  const dock = () => workspace.layout()[props.side];
  let element: HTMLElement | undefined;

  /** The border towards the 3D view is dragged to make the dock wider or narrower. */
  const resize = (down: PointerEvent) => {
    if (down.button !== 0 || !element) return;
    down.preventDefault();
    (down.currentTarget as HTMLElement).setPointerCapture(down.pointerId);
    const width = element.offsetWidth;
    const side = props.side;
    trackPointer(down, (dx) => workspace.resizeDock(side, width + (side === "left" ? dx : -dx)));
  };

  return (
    <Show when={dock().areas.length > 0}>
      <aside
        class={["dock", props.side]}
        data-dock={props.side}
        style={{ width: `${dock().width}px` }}
        ref={(dockElement) => (element = dockElement)}
      >
        <For each={dock().areas} keyed={(area) => area.id}>
          {(area) => <AreaView area={area()} side={props.side} />}
        </For>
        <div class="dock-resizer" onPointerDown={resize} />
      </aside>
    </Show>
  );
};

/** One area: its row of tabs, and under it the panel of the tab that is picked. */
const AreaView: Component<{ area: DockArea; side: Side }> = (props) => {
  const workspace = useContext(WorkspaceContext);
  const areas = () => workspace.layout()[props.side].areas;

  /** The nearest area above that is not folded: the one the border above this area is shared with. */
  const above = createMemo(() => {
    if (props.area.collapsed) return null;
    const all = areas();
    for (let index = all.findIndex((area) => area.id === props.area.id) - 1; index >= 0; index--) {
      if (!all[index]!.collapsed) return all[index]!;
    }
    return null;
  });

  /** What a tab being dragged would do if it were dropped now, as far as this area shows it. */
  const drop = createMemo(() => {
    const target = workspace.drag()?.target;
    if (!target) return null;
    if (target.kind === "tabs") return target.area === props.area.id ? "tabs" : null;
    if (target.before === props.area.id) return "before";
    return target.before === null && target.side === props.side && areas().at(-1)?.id === props.area.id ? "after" : null;
  });

  const resize = (down: PointerEvent) => {
    const upper = above();
    const root = (down.currentTarget as HTMLElement).closest(".workspace");
    if (down.button !== 0 || !upper || !root) return;
    down.preventDefault();
    (down.currentTarget as HTMLElement).setPointerCapture(down.pointerId);
    const measured = (id: string) => ({
      id,
      height: root.querySelector<HTMLElement>(`[data-area="${id}"]`)?.offsetHeight ?? 0,
    });
    const first = measured(upper.id);
    const second = measured(props.area.id);
    const side = props.side;
    trackPointer(down, (_dx, dy) => workspace.resizeAreas(side, first, second, dy));
  };

  // A drag that ends over the tab it began on is followed by a click, which is not one.
  let dragged = false;

  const pressTab = (down: PointerEvent, panel: PanelId) => {
    const root = (down.currentTarget as HTMLElement).closest<HTMLElement>(".workspace");
    if (down.button !== 0 || !root) return;
    let dragging = false;
    const at = (event: PointerEvent) =>
      dropTargetAt(root, workspace.current(), panel, event.clientX, event.clientY);
    trackPointer(
      down,
      (dx, dy, event) => {
        if (!dragging && Math.hypot(dx, dy) < DRAG_SLOP) return;
        dragging = true;
        workspace.setDrag({ panel, x: event.clientX, y: event.clientY, target: at(event) });
      },
      (event) => {
        if (!dragging) return;
        dragged = true;
        setTimeout(() => (dragged = false));
        workspace.setDrag(null);
        // No event: the drag was called off.
        const target = event && at(event);
        if (target) workspace.move(panel, target);
      },
    );
  };

  return (
    <section
      class={[
        "dock-area",
        {
          collapsed: props.area.collapsed,
          "drop-tabs": drop() === "tabs",
          "drop-before": drop() === "before",
          "drop-after": drop() === "after",
        },
      ]}
      data-area={props.area.id}
      data-side={props.side}
      style={{ "flex-grow": props.area.collapsed ? 0 : props.area.size }}
    >
      <Show when={above()}>
        <div class="dock-splitter" onPointerDown={resize} />
      </Show>
      <header class="dock-header">
        <button
          type="button"
          class="icon-button"
          title={props.area.collapsed ? t.unfold : t.fold}
          aria-label={props.area.collapsed ? t.unfold : t.fold}
          aria-expanded={props.area.collapsed ? "false" : "true"}
          onClick={() => workspace.toggleCollapsed(props.area.id)}
        >
          <DisclosureIcon open={!props.area.collapsed} />
        </button>
        <div class={["dock-tabs", { many: props.area.tabs.length > 1 }]} role="tablist">
          <For each={props.area.tabs}>
            {(panel) => (
                <button
                  type="button"
                  role="tab"
                  class={["dock-tab", { active: props.area.active === panel }]}
                  aria-selected={props.area.active === panel ? "true" : "false"}
                  title={panelTitle(panel)}
                  onPointerDown={(event) => pressTab(event, panel)}
                  onClick={() => {
                    if (!dragged) workspace.show(panel);
                  }}
                >
                  <PanelIcon panel={panel} />
                  <Show when={props.area.active === panel}>
                    <span>{panelTitle(panel)}</span>
                  </Show>
                </button>
            )}
          </For>
        </div>
        <button
          type="button"
          class="icon-button"
          title={t.close}
          aria-label={t.close}
          onClick={() => workspace.closeArea(props.area.id)}
        >
          <CloseIcon />
        </button>
      </header>
      <div class="dock-body" hidden={props.area.collapsed}>
        <For each={props.area.tabs}>
          {(panel) => {
            const View = PANEL_VIEWS[panel].view;
            return (
              // A tab that is not in front keeps what was typed and scrolled in it.
              <div class="dock-panel" role="tabpanel" hidden={props.area.active !== panel}>
                <View />
              </div>
            );
          }}
        </For>
      </div>
    </section>
  );
};

/**
 * What is drawn over the workspace while a tab is dragged: the tab itself at
 * the cursor, and the edge of the workspace lit up where a dock with nothing
 * on it would take the tab.
 */
export const DockDragOverlay: Component = () => {
  const workspace = useContext(WorkspaceContext);
  const emptySide = () => {
    const target = workspace.drag()?.target;
    if (target?.kind !== "area" || target.before !== null) return null;
    return workspace.layout()[target.side].areas.length === 0 ? target.side : null;
  };

  return (
    <>
      <div class={["dock-edge", "left", { shown: emptySide() === "left" }]} />
      <div class={["dock-edge", "right", { shown: emptySide() === "right" }]} />
      <Show when={workspace.drag()}>
        {(drag) => (
          <div class="drag-chip" style={{ left: `${drag().x + 12}px`, top: `${drag().y + 10}px` }}>
            <PanelIcon panel={drag().panel} />
            <span>{panelTitle(drag().panel)}</span>
          </div>
        )}
      </Show>
    </>
  );
};
