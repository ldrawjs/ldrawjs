import { createContext } from "solid-js";

import { COLOR_MODES, type ColorModeControl } from "./color-mode";
import { PANELS } from "./docks";
import type { Editor } from "./editor";
import type { FileActions } from "./files";
import { keyOf } from "./keyboard";
import { strings } from "./strings";
import { PANEL_TITLES, type Workspace } from "./workspace";

/** One line of a menu, or a line drawn between two of them. */
export type MenuItem =
  | {
      readonly label: string;
      /** The keys that do the same, as shown beside the label. */
      readonly shortcut?: string;
      readonly enabled: boolean;
      /** For something that is on or off: a tick is shown when it is on. */
      readonly checked?: boolean;
      /** For one of several of which exactly one is on: choosing it turns the others off. */
      readonly radio?: boolean;
      readonly run: () => void;
    }
  | "separator";

/** A menu to show at a point of the window. */
export interface MenuRequest {
  readonly x: number;
  readonly y: number;
  readonly items: readonly MenuItem[];
  /** Which menu of the bar along the top this is, if it dropped from there. */
  readonly owner?: string;
  /** What the menu hangs from. A press there is left to it, and does not close the menu. */
  readonly anchor?: Element;
  /** In a row of menus: puts up the next one (1) or the one before (-1), for the arrow keys. */
  readonly step?: (by: 1 | -1) => void;
}

/** How any panel puts up a menu; the app shell shows it. */
export interface MenuActions {
  open(request: MenuRequest): void;
  close(): void;
  /** The menu of the bar along the top that is down now, if one is. */
  owner(): string | null;
}

export const MenuContext = createContext<MenuActions>();

/** What can be done with the selection. What cannot be done just now is there too, greyed out. */
function selectionItems(editor: Editor): MenuItem[] {
  const t = strings.menu;
  const document = editor.document;
  const any = document.selection.size > 0;
  return [
    { label: t.group, shortcut: keyOf("group"), enabled: editor.canGroup(), run: editor.group },
    { label: t.ungroup, shortcut: keyOf("ungroup"), enabled: editor.canUngroup(), run: editor.ungroup },
    "separator",
    { label: t.duplicate, shortcut: keyOf("duplicate"), enabled: any, run: editor.duplicate },
    { label: t.hide, enabled: any, run: editor.hideSelection },
    { label: t.delete, shortcut: keyOf("delete"), enabled: any, run: editor.deleteSelection },
    "separator",
    { label: t.selectAll, shortcut: keyOf("selectAll"), enabled: document.parts.length > 0, run: editor.selectAll },
    { label: t.showAll, enabled: document.hidden.size > 0, run: editor.showAll },
  ];
}

/**
 * The menu for a right click on the selection, in the 3D view or in the
 * model tree. It is the same every time, but for the renaming of a group,
 * which is there when a group is what is selected.
 */
export function selectionMenu(editor: Editor): MenuItem[] {
  const group = editor.selectedGroup();
  const rename: MenuItem[] = group
    ? [{ label: strings.menu.rename, enabled: true, run: () => editor.startRename(group.id) }, "separator"]
    : [];
  return [...rename, ...selectionItems(editor)];
}

/** The File menu. */
export function fileMenu(files: FileActions): MenuItem[] {
  const t = strings.topBar.file;
  return [
    { label: t.newModel, enabled: true, run: files.newModel },
    { label: t.open, shortcut: keyOf("open"), enabled: true, run: () => void files.open() },
    "separator",
    { label: t.save, shortcut: keyOf("save"), enabled: true, run: () => void files.save() },
    { label: t.saveAs, shortcut: keyOf("saveAs"), enabled: true, run: () => void files.saveAs() },
  ];
}

/** The Edit menu: undo and redo, turning, and what the menu at the cursor has for the selection. */
export function editMenu(editor: Editor): MenuItem[] {
  const t = strings.topBar.edit;
  const document = editor.document;
  // Turning applies to the part being placed, or else to the selection.
  const canTurn = document.selection.size > 0 || editor.pickedPart() !== null;
  return [
    { label: t.undo, shortcut: keyOf("undo"), enabled: document.canUndo, run: editor.undo },
    { label: t.redo, shortcut: keyOf("redo"), enabled: document.canRedo, run: editor.redo },
    "separator",
    { label: t.turnLeft, shortcut: keyOf("turn"), enabled: canTurn, run: () => editor.turn(1) },
    { label: t.turnRight, shortcut: keyOf("turn", 1), enabled: canTurn, run: () => editor.turn(-1) },
    "separator",
    ...selectionItems(editor),
  ];
}

/** The View menu: light or dark, or whichever the system is set to. The one in force is ticked. */
export function viewMenu(colorMode: ColorModeControl): MenuItem[] {
  return COLOR_MODES.map((mode) => ({
    label: strings.topBar.view.colorModes[mode],
    enabled: true,
    checked: colorMode.current() === mode,
    radio: true,
    run: () => colorMode.set(mode),
  }));
}

/** The Help menu. */
export function helpMenu(editor: Editor): MenuItem[] {
  const t = strings.topBar.help;
  return [
    { label: t.shortcuts, shortcut: keyOf("help"), enabled: true, run: () => editor.showHelp(true) },
    "separator",
    { label: t.about, enabled: true, run: () => editor.showAbout(true) },
  ];
}

/** The Window menu: every kind of panel, ticked if it is open, and a way back to the layout the app starts with. */
export function windowMenu(workspace: Workspace): MenuItem[] {
  return [
    ...PANELS.map((panel) => ({
      label: PANEL_TITLES[panel],
      enabled: true,
      checked: workspace.isOpen(panel),
      run: () => workspace.toggle(panel),
    })),
    "separator",
    { label: strings.docks.resetLayout, enabled: true, run: workspace.reset },
  ];
}
