import { useContext, type Component } from "solid-js";

import { EditorContext } from "../editor";
import { strings } from "../strings";
import { StepIcon } from "./icons";

const t = strings.timeline;

/**
 * The four buttons that go between building steps, with the step the model
 * is shown at between them: to the first, one back, one on, to the last.
 * One on from the last step is a new step with nothing in it yet, which is
 * where the next part goes.
 */
export const StepButtons: Component = () => {
  const editor = useContext(EditorContext);
  const Go: Component<{ to: "first" | "previous" | "next" | "last"; enabled: boolean; run: () => void }> = (props) => (
    <button type="button" class="icon-button" title={t[props.to]} aria-label={t[props.to]} disabled={!props.enabled} onClick={props.run}>
      <StepIcon to={props.to} />
    </button>
  );
  return (
    // The buttons go from earlier to later the same way round in every language, as on a tape deck.
    <div class="step-buttons" dir="ltr" role="group" aria-label={t.menu}>
      <Go to="first" enabled={editor.step() > 1} run={() => editor.goToStep(1)} />
      <Go to="previous" enabled={editor.step() > 1} run={() => editor.stepBy(-1)} />
      <span class="step-number">
        {t.step} {editor.step()} / {editor.lastStep()}
      </span>
      <Go to="next" enabled={editor.step() <= editor.lastStep()} run={() => editor.stepBy(1)} />
      <Go to="last" enabled={editor.step() !== editor.lastStep()} run={() => editor.goToStep(editor.lastStep())} />
    </div>
  );
};
