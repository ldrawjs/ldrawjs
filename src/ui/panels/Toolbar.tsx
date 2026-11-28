import { For, useContext, type Component } from "solid-js";

import { EditorContext, GRID_STEPS, type GridStep } from "../editor";
import { FilesContext } from "../files";
import { strings } from "../strings";

/** A command button. `enabled` is read where it is used, so it stays live. */
const Action: Component<{
  label: string;
  enabled: boolean;
  onRun: () => void;
  /** Shown on hover, and read out in place of a label that is a symbol. */
  title?: string;
  symbol?: boolean;
}> = (props) => (
  <button
    type="button"
    class={["toolbar-button", { symbol: props.symbol === true }]}
    disabled={!props.enabled}
    title={props.title}
    aria-label={props.title}
    onClick={() => props.onRun()}
  >
    {props.label}
  </button>
);

export const Toolbar: Component = () => {
  const editor = useContext(EditorContext);
  const files = useContext(FilesContext);
  const t = strings.toolbar;
  const hasSelection = () => editor.selectionCount() > 0;
  // Turning applies to the part being placed, or else to the selection.
  const canTurn = () => hasSelection() || editor.pickedPart() !== null;

  return (
    <header class="toolbar" role="toolbar" aria-label={strings.appName}>
      <span class="app-name">{strings.appName}</span>

      <div class="toolbar-group" role="group" aria-label={t.file}>
        <Action label={t.newModel} enabled onRun={files.newModel} />
        <Action label={t.open} enabled onRun={() => void files.open()} />
        <Action label={t.save} enabled onRun={() => void files.save()} />
        <Action label={t.saveAs} enabled onRun={() => void files.saveAs()} />
      </div>

      <div class="toolbar-group" role="group" aria-label={t.edit}>
        <Action label={t.undo} enabled={editor.canUndo()} onRun={editor.undo} />
        <Action label={t.redo} enabled={editor.canRedo()} onRun={editor.redo} />
        <Action label={t.duplicate} enabled={hasSelection()} onRun={editor.duplicate} />
        <Action label={t.delete} enabled={hasSelection()} onRun={editor.deleteSelection} />
      </div>

      <div class="toolbar-group" role="group" aria-label={t.turn}>
        <Action label="↺" symbol title={t.turnLeft} enabled={canTurn()} onRun={() => editor.turn(1)} />
        <Action label="↻" symbol title={t.turnRight} enabled={canTurn()} onRun={() => editor.turn(-1)} />
      </div>

      <label class="toolbar-group toolbar-field">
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

      <div class="toolbar-group" role="group" aria-label={t.help}>
        <Action label={t.help} enabled onRun={() => editor.showHelp(true)} />
      </div>

      <span class="model-name" title={editor.modelName()}>
        {editor.modelName()}
        {editor.modified() ? ` (${strings.files.modified})` : ""}
      </span>
    </header>
  );
};
