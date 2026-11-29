import { For, useContext, type Component } from "solid-js";

import { ColorModeContext } from "../color-mode";
import { EditorContext } from "../editor";
import { FilesContext } from "../files";
import { GridContext } from "../grid";
import { LanguageContext } from "../language";
import { editMenu, fileMenu, helpMenu, MenuContext, viewMenu, windowMenu, type MenuItem } from "../menu";
import { strings } from "../strings";
import { WorkspaceContext } from "../workspace";

const t = strings.topBar;

/** The menus of the bar, in the order they are written across it. */
const MENUS = ["file", "edit", "view", "window", "help"] as const;
type MenuId = (typeof MENUS)[number];

/**
 * The bar along the top: the app's menus, as in a desktop application, and
 * beside them the name of the model.
 *
 * A click on a title drops its menu; while one is down, moving to another
 * title drops that one instead, and so do the left and right arrows.
 */
export const TopBar: Component = () => {
  const editor = useContext(EditorContext);
  const files = useContext(FilesContext);
  const menu = useContext(MenuContext);
  const workspace = useContext(WorkspaceContext);
  const colorMode = useContext(ColorModeContext);
  const grid = useContext(GridContext);
  const language = useContext(LanguageContext);
  let bar: HTMLElement | undefined;

  const itemsOf = (id: MenuId): MenuItem[] => {
    if (id === "file") return fileMenu(files, editor);
    if (id === "edit") return editMenu(editor);
    if (id === "view") return viewMenu(colorMode, grid, editor);
    if (id === "window") return windowMenu(workspace);
    return helpMenu(editor, language);
  };

  const open = (id: MenuId) => {
    const title = bar?.querySelector<HTMLElement>(`[data-menu="${id}"]`);
    if (!bar || !title) return;
    const rect = title.getBoundingClientRect();
    menu.open({
      // A menu hangs from the end of its title where reading starts: the right, in a language written that way.
      x: getComputedStyle(bar).direction === "rtl" ? rect.right : rect.left,
      y: rect.bottom + 3,
      items: itemsOf(id),
      owner: id,
      // A press on a title is the bar's to deal with, not a press outside the menu.
      anchor: bar,
      step: (by) => open(MENUS[(MENUS.indexOf(id) + by + MENUS.length) % MENUS.length]!),
    });
  };

  return (
    <header class="top-bar">
      <span class="app-name">{strings.appName}</span>

      <nav class="menu-bar" role="menubar" aria-label={strings.appName} ref={(element) => (bar = element)}>
        <For each={MENUS}>
          {(id) => (
            <button
              type="button"
              role="menuitem"
              aria-haspopup="menu"
              aria-expanded={menu.owner() === id ? "true" : "false"}
              class={["menu-title", { open: menu.owner() === id }]}
              data-menu={id}
              onClick={() => (menu.owner() === id ? menu.close() : open(id))}
              onPointerEnter={() => {
                const down = menu.owner();
                if (down !== null && down !== id && MENUS.includes(down as MenuId)) open(id);
              }}
            >
              {t.menus[id]}
            </button>
          )}
        </For>
      </nav>

      <span class="model-name" title={editor.modelName()}>
        {editor.modelName()}
        {editor.modified() ? ` (${strings.files.modified})` : ""}
      </span>
    </header>
  );
};
