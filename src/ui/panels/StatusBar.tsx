import { Show, useContext, type Component } from "solid-js";

import { EditorContext } from "../editor";
import { strings } from "../strings";

export const StatusBar: Component = () => {
  const editor = useContext(EditorContext);
  const t = strings.status;

  return (
    <footer class="status-bar" role="status">
      <span>
        {t.parts}: {editor.partCount()}
      </span>
      <span>
        {t.selected}: {editor.selectionCount()}
      </span>
      <span>
        {strings.snap.title}: {strings.snap.steps[editor.snapStep()]}
      </span>
      <Show when={editor.renderer() !== ""}>
        <span>
          {t.renderer}: {editor.renderer()}
        </span>
      </Show>
      <Show when={editor.pickedPart()}>
        {(part) => (
          <span class="status-hint">
            {t.placing} {part().id} · {t.placingStop}
          </span>
        )}
      </Show>
      <Show when={editor.message() !== ""}>
        <span class="status-message">{editor.message()}</span>
      </Show>
    </footer>
  );
};
