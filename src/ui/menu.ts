import { createContext } from "solid-js";

import type { Editor } from "./editor";
import { keyOf } from "./keyboard";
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
    { label: t.group, shortcut: keyOf("group"), enabled: editor.canGroup(), run: editor.group },
    {
      label: t.ungroup,
      shortcut: keyOf("ungroup"),
      enabled: editor.canUngroup(),
      run: editor.ungroup,
    },
    "separator",
    { label: t.duplicate, shortcut: keyOf("duplicate"), enabled: any, run: editor.duplicate },
    { label: t.hide, enabled: any, run: editor.hideSelection },
    { label: t.delete, shortcut: keyOf("delete"), enabled: any, run: editor.deleteSelection },
    "separator",
    {
      label: t.selectAll,
      shortcut: keyOf("selectAll"),
      enabled: document.parts.length > 0,
      run: editor.selectAll,
    },
    { label: t.showAll, enabled: document.hidden.size > 0, run: editor.showAll },
  ];
}
