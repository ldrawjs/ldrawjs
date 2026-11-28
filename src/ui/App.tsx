import { createSignal, onSettled, Show, type Component } from "solid-js";

import { EditorDocument, type Library } from "../core";
import { startAutosave } from "./autosave";
import { ContextMenu } from "./components/ContextMenu";
import { HelpPage } from "./components/HelpPage";
import { createEditor, EditorContext } from "./editor";
import { createFileActions, FilesContext } from "./files";
import { handleKey } from "./keyboard";
import { MenuContext, type MenuActions, type MenuRequest } from "./menu";
import { ColorsPanel } from "./panels/ColorsPanel";
import { ModelPanel } from "./panels/ModelPanel";
import { PartsPanel } from "./panels/PartsPanel";
import { PropertiesPanel } from "./panels/PropertiesPanel";
import { StatusBar } from "./panels/StatusBar";
import { Toolbar } from "./panels/Toolbar";
import { ViewportPanel } from "./panels/ViewportPanel";

/**
 * The application shell: lays out the panels around the 3D view.
 *
 * `library` is loaded once before the app starts and never changes.
 */
export const App: Component<{ library: Library }> = (props) => {
  // One document for the lifetime of the app; opening a file replaces its
  // contents, not the object.
  const editor = createEditor(new EditorDocument(), props.library);
  // A handle for the browser console while developing.
  if (import.meta.env.DEV) Object.assign(globalThis, { studio: editor });

  const files = createFileActions(editor);

  // One menu at a time, wherever it was asked for.
  const [menu, setMenu] = createSignal<MenuRequest | null>(null);
  const menus: MenuActions = { open: (request) => void setMenu(request), close: () => void setMenu(null) };

  // Bring back the model from last time, and keep a copy of this one as it changes.
  // On a first visit there is nothing to bring back, and the example model is shown instead.
  onSettled(() => startAutosave(editor, () => void files.openDefault()));

  /** A model file dropped anywhere on the window is opened. */
  const onDrop = (event: DragEvent) => {
    const file = event.dataTransfer?.files[0];
    if (!file) return;
    event.preventDefault();
    void files.openFile(file);
  };

  onSettled(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // Keys typed into a field belong to the field.
      const target = event.target;
      if (target instanceof HTMLElement && target.closest("input, select, textarea, [contenteditable]")) {
        return;
      }
      if (handleKey(editor, event, files)) event.preventDefault();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  return (
    <EditorContext value={editor}>
      <MenuContext value={menus}>
        <FilesContext value={files}>
          <div
            class="app"
            onDragOver={(event) => event.preventDefault()}
            onDrop={onDrop}
            // This is an application, not a page: the browser's menu (Back, Reload, View Source)
            // has no place in it. Fields keep theirs, for copy and paste.
            onContextMenu={(event) => {
              if (!(event.target instanceof Element) || !event.target.closest("input, textarea")) {
                event.preventDefault();
              }
            }}
          >
            <div class="area-toolbar">
              <Toolbar />
            </div>
            <aside class="area-left">
              <PartsPanel />
            </aside>
            <div class="area-viewport">
              <ViewportPanel />
            </div>
            <aside class="area-right">
              <ColorsPanel />
              <ModelPanel />
              <PropertiesPanel />
            </aside>
            <div class="area-status">
              <StatusBar />
            </div>
          </div>
          <Show when={menu()}>{(request) => <ContextMenu request={request()} onClose={menus.close} />}</Show>
          <Show when={editor.helpOpen()}>
            <HelpPage onClose={() => editor.showHelp(false)} />
          </Show>
        </FilesContext>
      </MenuContext>
    </EditorContext>
  );
};
