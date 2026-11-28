import { For, onSettled, type Component } from "solid-js";

import { helpSections } from "../keyboard";
import { CloseIcon } from "./icons";
import { strings } from "../strings";

/**
 * The help page: every keyboard shortcut, and what the mouse does. It is
 * drawn from the same table the keyboard obeys.
 *
 * It lies over the whole app until it is closed: with its button, Escape,
 * F1 again, or a click beside it.
 */
export const HelpPage: Component<{ onClose: () => void }> = (props) => {
  let dialog: HTMLDialogElement | undefined;
  const t = strings.help;
  const sections = helpSections();

  onSettled(() => {
    // As a modal dialog it keeps the keyboard's place inside itself, and Escape closes it.
    dialog?.showModal();
    // While the page is up the editor's shortcuts must not fire behind it.
    const onKeyDown = (event: KeyboardEvent) => {
      event.stopPropagation();
      if (event.code !== "F1") return;
      event.preventDefault();
      dialog?.close();
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  });

  return (
    <dialog
      class="help"
      aria-label={t.title}
      ref={(element) => (dialog = element)}
      // However it was closed, the app has to hear of it.
      onClose={() => props.onClose()}
      // The dialog itself is only hit by a press on what is around the page.
      onClick={(event) => {
        if (event.target === dialog) dialog.close();
      }}
    >
      <div class="help-page">
        <header class="help-header">
          <h1>{t.title}</h1>
          <button type="button" class="icon-button" aria-label={t.close} title={t.close} onClick={() => dialog?.close()}>
            <CloseIcon />
          </button>
        </header>
        <div class="help-sections">
          <For each={sections}>
            {(section) => (
              <section>
                <h2>{section.title}</h2>
                <dl>
                  <For each={section.rows}>
                    {(row) => (
                      <div class="help-row">
                        <dt>{row.label}</dt>
                        <dd>
                          <For each={row.keys}>{(key) => <kbd>{key}</kbd>}</For>
                        </dd>
                      </div>
                    )}
                  </For>
                </dl>
              </section>
            )}
          </For>
        </div>
        <p class="help-note">{t.layoutNote}</p>
      </div>
    </dialog>
  );
};
