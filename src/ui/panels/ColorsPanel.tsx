import { createMemo, createSignal, For, Show, useContext, type Component } from "solid-js";

import { colorMatches, paletteOf } from "../../core";
import { EmptyState } from "../components/EmptyState";
import { Panel } from "../components/Panel";
import { EditorContext } from "../editor";
import { strings } from "../strings";
import { swatchFill } from "../swatch";

const t = strings.colors;

export const ColorsPanel: Component = () => {
  const editor = useContext(EditorContext);
  const [filter, setFilter] = createSignal("");

  // The table never changes while the app runs; only the filter does.
  const palette = paletteOf(editor.library.colors);
  const sections = createMemo(() =>
    palette
      .map((section) => ({
        group: section.group,
        colors: section.colors.filter((color) => colorMatches(color, filter())),
      }))
      .filter((section) => section.colors.length > 0),
  );
  const current = createMemo(() => editor.library.colors.resolve(editor.currentColor()));

  return (
    <Panel title={t.title} fill>
      <div class="palette-controls">
        <div class="palette-current">
          <span class="swatch" style={{ "--swatch": swatchFill(current()) }} />
          <span class="palette-current-name" dir="ltr">{current().name}</span>
          <span class="palette-current-code">{current().code}</span>
        </div>
        <input
          class="search-field"
          type="search"
          placeholder={t.searchPlaceholder}
          aria-label={t.searchPlaceholder}
          value={filter()}
          onInput={(event) => setFilter(event.currentTarget.value)}
        />
      </div>

      <div class="palette">
        <Show when={sections().length > 0} fallback={<EmptyState text={t.noMatches} />}>
          <For each={sections()}>
            {(section) => (
              <section class="palette-section">
                <h3>{t.groups[section.group]}</h3>
                <div class="palette-grid">
                  <For each={section.colors}>
                    {(color) => (
                      <button
                        type="button"
                        class={["swatch", { selected: editor.currentColor() === color.code }]}
                        style={{ "--swatch": swatchFill(color) }}
                        title={`${color.name} (${color.code})`}
                        aria-label={`${color.name} (${color.code})`}
                        aria-pressed={editor.currentColor() === color.code ? "true" : "false"}
                        onClick={() => editor.paint(color.code)}
                      />
                    )}
                  </For>
                </div>
              </section>
            )}
          </For>
        </Show>
      </div>
    </Panel>
  );
};
