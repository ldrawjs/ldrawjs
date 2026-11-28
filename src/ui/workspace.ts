import { createContext, createSignal, type Accessor } from "solid-js";

import {
  closeArea,
  defaultLayout,
  isOpen,
  movePanel,
  parseLayout,
  resizeAreas,
  resizeDock,
  showPanel,
  toggleCollapsed,
  togglePanel,
  type DropTarget,
  type Layout,
  type PanelId,
  type Side,
} from "./docks";
import { strings } from "./strings";

/** What each panel is called, on its tab and in the Window menu. */
export const PANEL_TITLES: Readonly<Record<PanelId, string>> = {
  parts: strings.parts.title,
  colors: strings.colors.title,
  model: strings.model.title,
  properties: strings.properties.title,
};

/** A tab on its way to somewhere else. */
export interface TabDrag {
  readonly panel: PanelId;
  /** Where the cursor is, in the window. */
  readonly x: number;
  readonly y: number;
  /** Where the tab would land if it were let go now; null where it would stay put. */
  readonly target: DropTarget | null;
}

/** The arrangement of the panels, and the ways the interface changes it. */
export interface Workspace {
  readonly layout: Accessor<Layout>;
  /** The layout this very moment: signals only catch up after a flush. */
  current(): Layout;
  isOpen(panel: PanelId): boolean;
  /** Opens a closed panel, or closes an open one. */
  toggle(panel: PanelId): void;
  /** Brings an open panel's tab to the front. */
  show(panel: PanelId): void;
  closeArea(area: string): void;
  toggleCollapsed(area: string): void;
  move(panel: PanelId, target: DropTarget): void;
  resizeDock(side: Side, width: number): void;
  resizeAreas(side: Side, upper: AreaHeight, lower: AreaHeight, delta: number): void;
  /** Back to the arrangement the app starts with. */
  reset(): void;
  readonly drag: Accessor<TabDrag | null>;
  setDrag(drag: TabDrag | null): void;
}

type AreaHeight = { readonly id: string; readonly height: number };

export const WorkspaceContext = createContext<Workspace>();

/** A convenience for this browser only; the app is the same without it. */
const STORAGE_KEY = "ldrawjs.layout";

function restore(): Layout {
  try {
    const stored = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (stored) return parseLayout(JSON.parse(stored)) ?? defaultLayout();
  } catch {
    // Storage that is blocked, or holds something else: start afresh.
  }
  return defaultLayout();
}

function store(layout: Layout): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(layout));
  } catch {
    // The layout is simply not remembered.
  }
}

export function createWorkspace(): Workspace {
  let now = restore();
  const [layout, setLayout] = createSignal(now);
  const [drag, setDrag] = createSignal<TabDrag | null>(null);

  const change = (next: Layout) => {
    if (next === now) return;
    now = next;
    setLayout(next);
    store(next);
  };

  return {
    layout,
    current: () => now,
    isOpen: (panel) => isOpen(now, panel),
    toggle: (panel) => change(togglePanel(now, panel)),
    show: (panel) => change(showPanel(now, panel)),
    closeArea: (area) => change(closeArea(now, area)),
    toggleCollapsed: (area) => change(toggleCollapsed(now, area)),
    move: (panel, target) => change(movePanel(now, panel, target)),
    resizeDock: (side, width) => change(resizeDock(now, side, width)),
    resizeAreas: (side, upper, lower, delta) => change(resizeAreas(now, side, upper, lower, delta)),
    reset: () => change(defaultLayout()),
    drag,
    setDrag: (next) => void setDrag(next),
  };
}
