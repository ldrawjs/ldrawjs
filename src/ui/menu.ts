import { createContext } from "solid-js";

import { stepOf } from "../core";
import { COLOR_MODES, type ColorModeControl } from "./color-mode";
import { PANELS } from "./docks";
import { ANGLE_STEPS, HEIGHT_STEPS, SNAP_STEPS, type Editor } from "./editor";
import type { FileActions } from "./files";
import {
  GRID_COLOR_NAMES,
  GRID_COLORS,
  GRID_SIZES,
  GRID_SPACINGS,
  gridColorName,
  type GridControl,
} from "./grid";
import { keyOf } from "./keyboard";
import { LANGUAGE_IDS, LANGUAGES, type LanguageControl } from "./language";
import { strings } from "./strings";
import { panelTitle, type Workspace } from "./workspace";

/** A line of a menu that does something when it is chosen. */
export interface MenuCommand {
  readonly label: string;
  /** The keys that do the same, as shown beside the label. */
  readonly shortcut?: string;
  /** Something more to say of the line, shown where the keys would be: the size of a step, say. */
  readonly detail?: string;
  readonly enabled: boolean;
  /** For something that is on or off: a tick is shown when it is on. */
  readonly checked?: boolean;
  /** For one of several of which exactly one is on: choosing it turns the others off. */
  readonly radio?: boolean;
  readonly run: () => void;
}

/** A line of a menu that opens a further menu beside it. That one has no submenus of its own. */
export interface Submenu {
  readonly label: string;
  readonly enabled: boolean;
  readonly items: readonly (MenuCommand | "separator")[];
}

/** One line of a menu, or a line drawn between two of them. */
export type MenuItem = MenuCommand | Submenu | "separator";

export function isSubmenu(item: MenuItem): item is Submenu {
  return item !== "separator" && "items" in item;
}

export function isCommand(item: MenuItem): item is MenuCommand {
  return item !== "separator" && "run" in item;
}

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
export function fileMenu(files: FileActions, editor?: Editor): MenuItem[] {
  const t = strings.topBar.file;
  // A picture needs something to be of.
  const exporting: MenuItem[] = editor
    ? [
        "separator",
        {
          label: t.exportImage,
          shortcut: keyOf("exportImage"),
          enabled: editor.document.parts.length > 0,
          run: () => editor.showExport(true),
        },
      ]
    : [];
  return [
    { label: t.newModel, enabled: true, run: files.newModel },
    { label: t.open, shortcut: keyOf("open"), enabled: true, run: () => void files.open() },
    "separator",
    { label: t.save, shortcut: keyOf("save"), enabled: true, run: () => void files.save() },
    { label: t.saveAs, shortcut: keyOf("saveAs"), enabled: true, run: () => void files.saveAs() },
    ...exporting,
  ];
}

/**
 * What parts snap to: a submenu. The step of the grid, with the one in
 * force ticked, and under it whether studs pull a part onto them.
 */
function snapMenu(editor: Editor): Submenu {
  const t = strings.snap;
  const toStuds = editor.studSnap();
  return {
    label: t.title,
    enabled: true,
    items: [
      ...SNAP_STEPS.map((step) => ({
        label: t.steps[step],
        detail: `${step} ${t.unit}`,
        enabled: true,
        checked: editor.snapStep() === step,
        radio: true,
        run: () => editor.setSnapStep(step),
      })),
      "separator",
      { label: t.toStuds, enabled: true, checked: toStuds, run: () => editor.setStudSnap(!toStuds) },
    ],
  };
}

/** The step that parts move by up and down: a submenu, with the one in force ticked. */
function heightMenu(editor: Editor): Submenu {
  const t = strings.snap;
  return {
    label: t.height.title,
    enabled: true,
    items: HEIGHT_STEPS.map((step) => ({
      label: t.height.steps[step],
      detail: `${step} ${t.unit}`,
      enabled: true,
      checked: editor.heightStep() === step,
      radio: true,
      run: () => editor.setHeightStep(step),
    })),
  };
}

/** The step the rings turn by with Shift held: a submenu, with the one in force ticked. */
function angleMenu(editor: Editor): Submenu {
  return {
    label: strings.snap.angle,
    enabled: true,
    items: ANGLE_STEPS.map((step) => ({
      label: `${step}°`,
      enabled: true,
      checked: editor.angleStep() === step,
      radio: true,
      run: () => editor.setAngleStep(step),
    })),
  };
}

/**
 * The Edit menu: undo and redo, turning, what the menu at the cursor has for
 * the selection, and the step that moving and placing go by.
 */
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
    "separator",
    snapMenu(editor),
    heightMenu(editor),
    angleMenu(editor),
  ];
}

/** Light or dark, or whichever the system is set to: a submenu, with the one in force ticked. */
function colorModeMenu(colorMode: ColorModeControl): Submenu {
  const t = strings.topBar.view;
  return {
    label: t.colorMode,
    enabled: true,
    items: COLOR_MODES.map((mode) => ({
      label: t.colorModes[mode],
      enabled: true,
      checked: colorMode.current() === mode,
      radio: true,
      run: () => colorMode.set(mode),
    })),
  };
}

/**
 * The floor grid of the 3D view: whether it is drawn, and how. While it is
 * not drawn the rest is greyed out, since none of it would show.
 */
function gridItems(grid: GridControl): MenuItem[] {
  const t = strings.topBar.view.grid;
  const now = grid.current();
  const unit = strings.snap.unit;
  const named = gridColorName(now.color);
  return [
    { label: t.show, enabled: true, checked: now.visible, run: () => grid.set({ visible: !grid.current().visible }) },
    {
      label: t.size,
      enabled: now.visible,
      items: GRID_SIZES.map((size) => ({
        label: t.sizes[size],
        detail: `${size} ${unit}`,
        enabled: true,
        checked: now.size === size,
        radio: true,
        run: () => grid.set({ size }),
      })),
    },
    {
      label: t.spacing,
      enabled: now.visible,
      items: GRID_SPACINGS.map((spacing) => ({
        label: t.spacings[spacing],
        detail: `${spacing} ${unit}`,
        enabled: true,
        checked: now.spacing === spacing,
        radio: true,
        run: () => grid.set({ spacing }),
      })),
    },
    {
      label: t.color,
      enabled: now.visible,
      items: [
        // The colours that go with the light or dark of the page.
        {
          label: t.colors.auto,
          enabled: true,
          checked: now.color === null,
          radio: true,
          run: () => grid.set({ color: null }),
        },
        ...GRID_COLOR_NAMES.map((name) => ({
          label: t.colors[name],
          enabled: true,
          checked: named === name,
          radio: true,
          run: () => grid.set({ color: GRID_COLORS[name] }),
        })),
        "separator",
        // Any colour at all, from the browser's own picker. Ticked when the colour is none of those above.
        {
          label: t.colors.custom,
          enabled: true,
          checked: now.color !== null && named === null,
          radio: true,
          run: grid.pickColor,
        },
      ],
    },
  ];
}

/** The View menu: how the app is drawn, and the floor grid of the 3D view. */
/**
 * The building steps: going from one to the next, making and removing
 * them, and having the selected parts added earlier or later. `at` is the
 * step the making and removing are about; the one being looked at, if none
 * is given.
 */
export function stepItems(editor: Editor, at?: number): (MenuCommand | "separator")[] {
  const t = strings.timeline;
  const step = editor.step();
  const last = editor.lastStep();
  const about = at ?? step;
  const any = editor.document.selection.size > 0;
  const earliest = Math.min(...editor.document.parts.filter((part) => editor.document.selection.has(part.id)).map(stepOf));
  return [
    { label: t.first, shortcut: keyOf("stepEnds"), enabled: step > 1, run: () => editor.goToStep(1) },
    { label: t.previous, shortcut: keyOf("step"), enabled: step > 1, run: () => editor.stepBy(-1) },
    { label: t.next, shortcut: keyOf("step", 1), enabled: step <= last, run: () => editor.stepBy(1) },
    { label: t.last, shortcut: keyOf("stepEnds", 1), enabled: step !== last, run: () => editor.goToStep(last) },
    "separator",
    { label: t.insertBefore, enabled: true, run: () => editor.insertStep("before", about) },
    { label: t.insertAfter, enabled: about <= last, run: () => editor.insertStep("after", about) },
    // With one step there is none to join it to.
    { label: t.remove, enabled: last > 1 && about <= last, run: () => editor.removeStep(about) },
    "separator",
    { label: t.earlier, enabled: any && earliest > 1, run: () => editor.shiftSelection(-1) },
    { label: t.later, enabled: any, run: () => editor.shiftSelection(1) },
  ];
}

export function viewMenu(colorMode: ColorModeControl, grid: GridControl, editor?: Editor): MenuItem[] {
  const steps: MenuItem[] = editor
    ? [{ label: strings.timeline.menu, enabled: true, items: stepItems(editor) }, "separator"]
    : [];
  return [...steps, colorModeMenu(colorMode), "separator", ...gridItems(grid)];
}

/** The languages the interface has, each under its own name for itself, the one in force ticked. */
function languageMenu(editor: Editor, language: LanguageControl): Submenu {
  return {
    label: strings.topBar.help.language,
    enabled: true,
    items: LANGUAGE_IDS.map((id) => ({
      label: LANGUAGES[id].name,
      enabled: true,
      checked: language.current() === id,
      radio: true,
      // The language's text has to be fetched first. If it cannot be, the interface stays as it is and says so.
      run: () =>
        void language.set(id).catch((error: unknown) => {
          console.error(error);
          editor.setMessage(`${strings.files.failed}: ${LANGUAGES[id].name}`);
        }),
    })),
  };
}

/** The Help menu. */
export function helpMenu(editor: Editor, language: LanguageControl): MenuItem[] {
  const t = strings.topBar.help;
  return [
    { label: t.shortcuts, shortcut: keyOf("help"), enabled: true, run: () => editor.showHelp(true) },
    "separator",
    languageMenu(editor, language),
    "separator",
    { label: t.about, enabled: true, run: () => editor.showAbout(true) },
  ];
}

/** The Window menu: every kind of panel, ticked if it is open, and a way back to the layout the app starts with. */
export function windowMenu(workspace: Workspace): MenuItem[] {
  return [
    ...PANELS.map((panel) => ({
      label: panelTitle(panel),
      enabled: true,
      checked: workspace.isOpen(panel),
      run: () => workspace.toggle(panel),
    })),
    "separator",
    { label: strings.docks.resetLayout, enabled: true, run: workspace.reset },
  ];
}
