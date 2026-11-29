import {
  createMemo,
  createSignal,
  Errored,
  For,
  Loading,
  Show,
  useContext,
  type Component,
} from "solid-js";

import {
  countByCategory,
  DEFAULT_VISIBILITY,
  searchCatalog,
  type Catalog,
  type Visibility,
} from "../../core";
import { EmptyState } from "../components/EmptyState";
import { Panel } from "../components/Panel";
import { PartGrid } from "../components/PartGrid";
import { EditorContext } from "../editor";
import { strings } from "../strings";

const t = strings.parts;

/** The three kinds of part the catalog leaves out unless asked. */
const KINDS = [
  { key: "patterns", label: "showPatterns" },
  { key: "stickers", label: "showStickers" },
  { key: "secondary", label: "showSecondary" },
] as const satisfies readonly { key: keyof Visibility; label: keyof typeof t }[];

/** Search box, filters and the grid of matching parts. */
const CatalogBrowser: Component<{ catalog: Catalog }> = (props) => {
  const editor = useContext(EditorContext);
  const [text, setText] = createSignal("");
  const [category, setCategory] = createSignal<number | null>(null);
  const [show, setShow] = createSignal<Visibility>(DEFAULT_VISIBILITY);

  const results = createMemo(() =>
    searchCatalog(props.catalog, { text: text(), category: category(), show: show() }),
  );
  const counts = createMemo(() => countByCategory(props.catalog, show()));

  return (
    <>
      <div class="catalog-controls">
        <input
          class="search-field"
          type="search"
          placeholder={t.searchPlaceholder}
          aria-label={t.searchPlaceholder}
          value={text()}
          onInput={(event) => setText(event.currentTarget.value)}
        />
        <select
          class="category-field"
          aria-label={t.category}
          value={category() === null ? "" : String(category())}
          onChange={(event) =>
            setCategory(event.currentTarget.value === "" ? null : Number(event.currentTarget.value))
          }
        >
          <option value="">{t.allCategories}</option>
          <For each={props.catalog.categories}>
            {(name, index) => (
              <Show when={(counts()[index()] ?? 0) > 0}>
                <option value={String(index())}>
                  {name} ({counts()[index()]})
                </option>
              </Show>
            )}
          </For>
        </select>
        <div class="catalog-kinds">
          <For each={KINDS}>
            {(kind) => (
              <label>
                <input
                  type="checkbox"
                  checked={show()[kind.key]}
                  onChange={(event) => {
                    // Build on the latest value: reads lag behind writes until the next flush.
                    const checked = event.currentTarget.checked;
                    setShow((previous) => ({ ...previous, [kind.key]: checked }));
                  }}
                />
                {t[kind.label]}
              </label>
            )}
          </For>
        </div>
        <div class="catalog-count" role="status">
          {results().length.toLocaleString("en-US")} {results().length === 1 ? t.countOne : t.countMany}
        </div>
      </div>

      <Show when={results().length > 0} fallback={<EmptyState text={t.noMatches} />}>
        <PartGrid
          parts={results()}
          selected={editor.pickedPart()?.id ?? null}
          thumbnailUrl={editor.library.urls.thumbnail}
          onTake={editor.pickPart}
          onHold={editor.aimPart}
          onDrop={editor.dropPart}
          onCancel={() => editor.pickPart(null)}
        />
      </Show>

      <Show when={editor.pickedPart()}>
        {(part) => (
          <div class="catalog-picked" dir="ltr">
            <strong>{part().id}</strong> {part().description}
          </div>
        )}
      </Show>
    </>
  );
};

export const PartsPanel: Component = () => {
  const editor = useContext(EditorContext);
  // The catalog is the one large data file; it loads while the rest of the app is already usable.
  const catalog = createMemo(() => editor.library.loadCatalog());

  return (
    <Panel title={t.title} fill>
      <Errored fallback={() => <EmptyState text={t.failed} />}>
        <Loading fallback={<EmptyState text={t.loading} />}>
          <CatalogBrowser catalog={catalog()} />
        </Loading>
      </Errored>
    </Panel>
  );
};
