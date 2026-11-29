import { createMemo, createSignal, For, Show, type Component } from "solid-js";

import { helpTabs, type HelpTabId } from "../keyboard";
import { Dialog } from "./Dialog";
import { strings } from "../strings";

const t = strings.help;

/**
 * The help page: every keyboard shortcut, and what the mouse does. It is
 * drawn from the same table the keyboard obeys.
 *
 * There is more of it than fits a screen comfortably, so it is in pages, one
 * shown at a time: the keyboard, the mouse, and the rest of the interface.
 *
 * F1 put it up, and F1 again closes it.
 */
export const HelpPage: Component<{ onClose: () => void }> = (props) => {
  const tabs = createMemo(() => helpTabs());
  const [open, setOpen] = createSignal<HelpTabId>("keyboard");
  const shown = createMemo(() => tabs().find((tab) => tab.id === open()) ?? tabs()[0]!);

  return (
    <Dialog class="help" title={t.title} closeKey="F1" onClose={() => props.onClose()}>
      <div class="help-tabs" role="tablist" aria-label={t.title}>
        <For each={tabs()}>
          {(tab) => (
            <button
              type="button"
              role="tab"
              class={["help-tab", { active: open() === tab.id }]}
              aria-selected={open() === tab.id ? "true" : "false"}
              onClick={() => setOpen(tab.id)}
            >
              {tab.title}
            </button>
          )}
        </For>
      </div>
      <div class="help-sections" role="tabpanel" aria-label={shown().title}>
        {/* The columns are in a box of their own: one of a set height would lay what does not fit out to the side. */}
        <div class="help-columns">
          <For each={shown().sections}>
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
      </div>
      <Show when={shown().note}>{(note) => <p class="help-note">{note()}</p>}</Show>
    </Dialog>
  );
};
