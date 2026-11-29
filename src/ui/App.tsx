import { createSignal, onSettled, Show, type Component } from "solid-js";

import { EditorDocument, type Library } from "../core";
import { startAutosave } from "./autosave";
import { ColorModeContext, createColorMode } from "./color-mode";
import { AboutPage } from "./components/AboutPage";
import { ContextMenu } from "./components/ContextMenu";
import { ExportPage } from "./components/ExportPage";
import { HelpPage } from "./components/HelpPage";
import { createEditor, EditorContext } from "./editor";
import { createFileActions, FilesContext, isModelFile } from "./files";
import { createGrid, GridContext } from "./grid";
import { handleKey } from "./keyboard";
import { createLanguage, LanguageContext, type LanguageId } from "./language";
import { MenuContext, type MenuActions, type MenuRequest } from "./menu";
import { DockDragOverlay, DockView } from "./panels/Docks";
import { StatusBar } from "./panels/StatusBar";
import { TopBar } from "./panels/TopBar";
import { ViewportPanel } from "./panels/ViewportPanel";
import { createWorkspace, WorkspaceContext } from "./workspace";

/**
 * The application shell: lays out the panels around the 3D view.
 *
 * `library` is loaded once before the app starts and never changes.
 * `language` is the one the interface has already been put into.
 */
export const App: Component<{ library: Library; language: LanguageId }> = (props) => {
  // One document for the lifetime of the app; opening a file replaces its
  // contents, not the object.
  const editor = createEditor(new EditorDocument(), props.library);
  // A handle for the browser console while developing.
  if (import.meta.env.DEV) Object.assign(globalThis, { studio: editor });

  const files = createFileActions(editor);
  // Where the panels are docked; remembered by this browser.
  const workspace = createWorkspace();
  // Light, dark or as the system has it; remembered by this browser too.
  const colorMode = createColorMode();
  // How the floor grid of the 3D view is drawn; remembered by this browser as well.
  const grid = createGrid();
  const language = createLanguage(props.language);

  // One menu at a time, wherever it was asked for.
  const [menu, setMenu] = createSignal<MenuRequest | null>(null);
  const menus: MenuActions = {
    open: (request) => void setMenu(request),
    close: () => void setMenu(null),
    owner: () => menu()?.owner ?? null,
  };

  // Bring back the model from last time, and keep a copy of this one as it changes.
  // On a first visit there is nothing to bring back, and the example model is shown instead.
  onSettled(() => startAutosave(editor, () => void files.openDefault()));

  /**
   * A model file dropped anywhere on the window is opened. Anything else
   * that is dropped is left alone: a picture dragged from somewhere is a
   * file too, and opened as a model it would put an empty one in place of
   * the model that is open.
   */
  const onDrop = (event: DragEvent) => {
    // Either way the browser must not go and show the file in place of the app.
    event.preventDefault();
    const file = event.dataTransfer?.files[0];
    if (file && isModelFile(file.name)) void files.openFile(file);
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
          <WorkspaceContext value={workspace}>
            <ColorModeContext value={colorMode}>
              <GridContext value={grid}>
                <LanguageContext value={language}>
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
                    <TopBar />
                    <div class="workspace">
                      <DockView side="left" />
                      <div class="area-viewport">
                        <ViewportPanel />
                      </div>
                      <DockView side="right" />
                      <DockDragOverlay />
                    </div>
                    <div class="area-status">
                      <StatusBar />
                    </div>
                  </div>
                  <Show when={menu()}>{(request) => <ContextMenu request={request()} onClose={menus.close} />}</Show>
                  <Show when={editor.helpOpen()}>
                    <HelpPage onClose={() => editor.showHelp(false)} />
                  </Show>
                  <Show when={editor.exportOpen()}>
                    <ExportPage onClose={() => editor.showExport(false)} />
                  </Show>
                  <Show when={editor.aboutOpen()}>
                    <AboutPage onClose={() => editor.showAbout(false)} />
                  </Show>
                </LanguageContext>
              </GridContext>
            </ColorModeContext>
          </WorkspaceContext>
        </FilesContext>
      </MenuContext>
    </EditorContext>
  );
};
