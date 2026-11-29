import { For, useContext, type Component } from "solid-js";

import { ColorModeContext } from "../color-mode";
import { EditorContext, GRID_STEPS, type GridStep } from "../editor";
import { FilesContext } from "../files";
import { editMenu, fileMenu, helpMenu, MenuContext, viewMenu, windowMenu, type MenuItem } from "../menu";
import { strings } from "../strings";
import { WorkspaceContext } from "../workspace";

/** The menus of the bar, in the order they are written across it. */
const MENUS = ["file", "edit", "view", "window", "help"] as const;
type MenuId = (typeof MENUS)[number];

/**
 * The bar along the top: the app's menus, as in a desktop application, and
 * beside them the grid step and the name of the model.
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
  const t = strings.topBar;
  let bar: HTMLElement | undefined;

  const itemsOf = (id: MenuId): MenuItem[] => {
    if (id === "file") return fileMenu(files);
    if (id === "edit") return editMenu(editor);
    if (id === "view") return viewMenu(colorMode);
    if (id === "window") return windowMenu(workspace);
    return helpMenu(editor);
  };

  const open = (id: MenuId) => {
    const title = bar?.querySelector<HTMLElement>(`[data-menu="${id}"]`);
    if (!bar || !title) return;
    const rect = title.getBoundingClientRect();
    menu.open({
      x: rect.left,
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

      <label class="top-bar-field">
        <span>{t.grid}</span>
        <select
          value={String(editor.gridStep())}
          onChange={(event) => editor.setGridStep(Number(event.currentTarget.value) as GridStep)}
        >
          <For each={GRID_STEPS}>
            {(step) => (
              <option value={String(step)}>
                {step} {t.gridStepUnit}
              </option>
            )}
          </For>
        </select>
      </label>
    </header>
  );
};
