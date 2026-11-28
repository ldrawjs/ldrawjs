import { createContext } from "solid-js";

import type { Editor } from "./editor";
import { strings } from "./strings";

/** One line of a menu, or a line drawn between two of them. */
export type MenuItem =
  | {
      readonly label: string;
      /** The keys that do the same, as shown beside the label. */
      readonly shortcut?: string;
      readonly enabled: boolean;
      readonly run: () => void;
    }
  | "separator";

/** A menu to show at a point of the window. */
export interface MenuRequest {
  readonly x: number;
  readonly y: number;
  readonly items: readonly MenuItem[];
}

/** How any panel puts up a menu; the app shell shows it. */
export interface MenuActions {
  open(request: MenuRequest): void;
  close(): void;
}

export const MenuContext = createContext<MenuActions>();

const onMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

/** How a shortcut is written on this computer: "⇧⌘G" on a Mac, "Ctrl+Shift+G" elsewhere. */
export function shortcut(key: string, modifiers: { command?: boolean; shift?: boolean } = {}): string {
  if (onMac) return `${modifiers.shift ? "⇧" : ""}${modifiers.command ? "⌘" : ""}${key}`;
  return [modifiers.command ? "Ctrl" : "", modifiers.shift ? "Shift" : "", key].filter(Boolean).join("+");
}

/**
 * The menu for a right click on the selection, in the 3D view or in the
 * model tree. What cannot be done just now is shown, but greyed out, so that
 * the menu is the same every time.
 */
export function selectionMenu(editor: Editor): MenuItem[] {
  const t = strings.menu;
  const document = editor.document;
  const any = document.selection.size > 0;
  const group = editor.selectedGroup();
  return [
    ...(group ? ([{ label: t.rename, enabled: true, run: () => editor.startRename(group.id) }, "separator"] as const) : []),
    { label: t.group, shortcut: shortcut("G", { command: true }), enabled: editor.canGroup(), run: editor.group },
    {
      label: t.ungroup,
      shortcut: shortcut("G", { command: true, shift: true }),
      enabled: editor.canUngroup(),
      run: editor.ungroup,
    },
    "separator",
    { label: t.duplicate, shortcut: shortcut("D", { command: true }), enabled: any, run: editor.duplicate },
    { label: t.hide, enabled: any, run: editor.hideSelection },
    { label: t.delete, shortcut: onMac ? "⌫" : "Del", enabled: any, run: editor.deleteSelection },
    "separator",
    {
      label: t.selectAll,
      shortcut: shortcut("A", { command: true }),
      enabled: document.parts.length > 0,
      run: editor.selectAll,
    },
    { label: t.showAll, enabled: document.hidden.size > 0, run: editor.showAll },
  ];
}
