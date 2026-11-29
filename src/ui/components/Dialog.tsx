import { onSettled, type ParentComponent } from "solid-js";

import { CloseIcon } from "./icons";
import { strings } from "../strings";

/**
 * A page that lies over the whole app until it is closed: with its button,
 * Escape, a click beside it, or `closeKey` if it has one (the key that put
 * it up, pressed again).
 */
export const Dialog: ParentComponent<{
  title: string;
  /** What kind of page it is, for its own styles. */
  class: string;
  /** A key that closes the page, by where it is on the keyboard (`event.code`). */
  closeKey?: string;
  onClose: () => void;
}> = (props) => {
  let dialog: HTMLDialogElement | undefined;

  onSettled(() => {
    // As a modal dialog it keeps the keyboard's place inside itself, and Escape closes it.
    dialog?.showModal();
    // While the page is up the editor's shortcuts must not fire behind it.
    const onKeyDown = (event: KeyboardEvent) => {
      event.stopPropagation();
      if (props.closeKey === undefined || event.code !== props.closeKey) return;
      event.preventDefault();
      dialog?.close();
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  });

  return (
    <dialog
      class={["dialog", props.class]}
      aria-label={props.title}
      ref={(element) => (dialog = element)}
      // However it was closed, the app has to hear of it.
      onClose={() => props.onClose()}
      // The dialog itself is only hit by a press on what is around the page.
      onClick={(event) => {
        if (event.target === dialog) dialog.close();
      }}
    >
      <div class="dialog-page">
        <header class="dialog-header">
          <h1>{props.title}</h1>
          <button
            type="button"
            class="icon-button"
            aria-label={strings.dialog.close}
            title={strings.dialog.close}
            onClick={() => dialog?.close()}
          >
            <CloseIcon />
          </button>
        </header>
        {props.children}
      </div>
    </dialog>
  );
};
