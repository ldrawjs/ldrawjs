import { createSignal, type Component } from "solid-js";

/** A number as a field shows it: three decimals at most, no trailing zeros. */
function format(value: number): string {
  return String(Math.round(value * 1000) / 1000 + 0);
}

/**
 * A labelled field for one number. What is typed is a draft; it is handed
 * over when the user finishes (Enter, Tab, clicking away), and only if it is
 * a number. Anything else puts the last good value back.
 */
export const NumberField: Component<{
  label: string;
  value: number;
  /** How much the arrow keys and the spinner change the value by. */
  step: number;
  /** What the number is, for screen readers: "X position", say. */
  description: string;
  onCommit: (value: number) => void;
}> = (props) => {
  // Follows the value from outside, and can be overwritten by typing.
  const [draft, setDraft] = createSignal(() => format(props.value));

  return (
    <label class="number-field">
      <span>{props.label}</span>
      <input
        type="number"
        // A number reads from the left in every language; otherwise its minus sign ends up behind it.
        dir="ltr"
        step={props.step}
        aria-label={props.description}
        value={draft()}
        onInput={(event) => setDraft(event.currentTarget.value)}
        onChange={(event) => {
          const text = event.currentTarget.value.trim();
          const value = Number(text);
          if (text !== "" && Number.isFinite(value)) props.onCommit(value);
          else {
            // Not a number: show the real value again, in the field as well as in the draft.
            event.currentTarget.value = format(props.value);
            setDraft(format(props.value));
          }
        }}
      />
    </label>
  );
};
