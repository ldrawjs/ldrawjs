import { For, type Component } from "solid-js";

import { helpSections } from "../keyboard";
import { Dialog } from "./Dialog";
import { strings } from "../strings";

const t = strings.help;

/**
 * The help page: every keyboard shortcut, and what the mouse does. It is
 * drawn from the same table the keyboard obeys.
 *
 * F1 put it up, and F1 again closes it.
 */
export const HelpPage: Component<{ onClose: () => void }> = (props) => {
  return (
    <Dialog class="help" title={t.title} closeKey="F1" onClose={() => props.onClose()}>
      <div class="help-sections">
        <For each={helpSections()}>
          {(section) => (
            <section>
              <h2>{section.title}</h2>
              <dl>
                <For each={section.rows}>
                  {(row) => (
                    <div class="help-row">
                      <dt>{row.label}</dt>
                      <dd>
                        {/* "⌘Z" reads from the left in every language; "drag" reads the way the language does. */}
                        <For each={row.keys}>{(key) => <kbd dir="auto">{key}</kbd>}</For>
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
    </Dialog>
  );
};
