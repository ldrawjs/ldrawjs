import { createEffect, createSignal, For, onSettled, Show, useContext, type Component, type ParentComponent } from "solid-js";

import type { ExportView } from "../../viewport/export-view";
import { EditorContext } from "../editor";
import {
  backgroundName,
  drawnBackground,
  EXPORT_BACKGROUND_NAMES,
  EXPORT_BACKGROUNDS,
  EXPORT_BRIGHTNESS,
  EXPORT_FORMATS,
  EXPORT_LAMP_BRIGHTNESS,
  EXPORT_LENSES,
  EXPORT_LIGHTINGS,
  EXPORT_PIXELS,
  EXPORT_SIZES,
  exportedParts,
  exportFileName,
  exportMimeType,
  lensAngle,
  parseExportSettings,
  shadowDarkness,
  storedExportSettings,
  storeExportSettings,
  withLamp,
  type ExportLamp,
  type ExportSettings,
} from "../export";
import { saveBlob } from "../files";
import { strings } from "../strings";
import { Dialog } from "./Dialog";

const t = strings.exporter;

/** What the two kinds of picture file call themselves, in every language. */
const FORMAT_NAMES = { png: "PNG", jpeg: "JPEG" } as const;
/** A background of the user's own starts from this, until they pick another. */
const FIRST_CUSTOM_BACKGROUND = "#7aa2d6";

/** One line of the settings: what it is, and the control that sets it. */
const Row: ParentComponent<{ label: string }> = (props) => (
  <label class="export-row">
    <span>{props.label}</span>
    {props.children}
  </label>
);

/** A setting that is a number between two others, set by sliding. */
const Slide: Component<{
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  disabled?: boolean;
  onInput: (value: number) => void;
}> = (props) => (
  <Row label={props.label}>
    <input
      type="range"
      min={props.min}
      max={props.max}
      step={props.step}
      disabled={props.disabled}
      value={props.value}
      onInput={(event) => props.onInput(Number(event.currentTarget.value))}
    />
  </Row>
);

/** A setting that is on or off. */
const Check: Component<{ label: string; checked: boolean; disabled?: boolean; onChange: (on: boolean) => void }> = (
  props,
) => (
  <label class={["export-check", { disabled: props.disabled }]}>
    <input
      type="checkbox"
      checked={props.checked}
      disabled={props.disabled}
      onChange={(event) => props.onChange(event.currentTarget.checked)}
    />
    <span>{props.label}</span>
  </label>
);

/**
 * The image exporter: the model, or what of it is selected, in a viewer of
 * its own, where how it is lit and drawn can be set without touching the
 * editor, and from which a picture of it is saved at any size.
 *
 * The viewer and the library that draws it are fetched when the page is
 * first opened, as the editor's own 3D view is when the app starts.
 */
export const ExportPage: Component<{ onClose: () => void }> = (props) => {
  const editor = useContext(EditorContext);
  // The settings this very moment: a signal only catches up after a flush.
  let now = storedExportSettings();
  const [settings, setSettings] = createSignal(now);
  const [state, setState] = createSignal<"starting" | "ready" | "failed">("starting");
  const [view, setView] = createSignal<ExportView | null>(null);
  const [busy, setBusy] = createSignal(false);
  /** How large the picture can be shown: the room there is for it on the page. */
  const [room, setRoom] = createSignal({ width: 0, height: 0 });
  let stage: HTMLDivElement | undefined;
  let canvas: HTMLCanvasElement | undefined;
  /** The camera is put where the editor's is once, when the first model has arrived. */
  let placed = false;

  // What the page was opened on. The editor cannot be reached while it is up, so this does not change.
  const model = editor.document;
  /** What is not in the picture: the parts that are hidden, and those of steps the model has not come to. */
  const unseen = new Set(model.parts.filter((part) => !model.isVisible(part)).map((part) => part.id));
  const selected = [...model.selection].some((id) => !unseen.has(id));
  const startingCamera = editor.viewCamera();

  const take = (next: ExportSettings) => {
    now = next;
    storeExportSettings(now);
    setSettings(now);
  };
  const change = (changed: Partial<ExportSettings>) => take(parseExportSettings({ ...now, ...changed }));
  const changeLamp = (index: 0 | 1, changed: Partial<ExportLamp>) => take(withLamp(now, index, changed));
  /** Light that is the same everywhere has no lamps in it, and nothing to cast a shadow. */
  const flat = () => settings().lighting === "flat";

  /** The picture on the page: as large as fits, in the shape it will be saved in. */
  const frame = () => {
    const { width, height } = settings();
    const scale = Math.min(room().width / width, room().height / height);
    // The view draws the model on nothing; what is behind it is the page's to show.
    const background = drawnBackground(settings());
    return {
      width: `${Math.floor(width * scale)}px`,
      height: `${Math.floor(height * scale)}px`,
      ...(background === null ? {} : { background }),
    };
  };

  createEffect(
    () => ({ shown: view(), look: settings() }),
    ({ shown, look }) =>
      shown?.setLook({ ...look, fov: lensAngle(look.lens), shadowDarkness: shadowDarkness(look.shadowStrength) }),
  );
  createEffect(
    () => ({ shown: view(), selectionOnly: settings().selectionOnly }),
    ({ shown, selectionOnly }) => {
      if (!shown) return;
      const parts = exportedParts(model.parts, model.selection, unseen, selectionOnly);
      void shown.setParts(parts).then(({ missing }) => {
        if (missing > 0) editor.setMessage(`${strings.files.failed}: ${missing} ${strings.files.partsUnknown}`);
        // The same side of the model that the editor shows, with all of it in the picture.
        if (!placed && startingCamera) shown.setCamera(startingCamera);
        placed = true;
        shown.fit();
      });
    },
  );

  onSettled(() => {
    if (!canvas || !stage) return;
    let created: ExportView | undefined;
    let cancelled = false;
    const host = canvas;

    const observer = new ResizeObserver(([entry]) => {
      if (entry) setRoom({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(stage);

    import("../../viewport/export-view")
      .then(({ ExportView }) =>
        ExportView.create({
          canvas: host,
          library: editor.library,
          // `?renderer=webgl` in the address: a way around a misbehaving WebGPU driver.
          forceWebGL: new URLSearchParams(location.search).get("renderer") === "webgl",
        }),
      )
      .then(
        (made) => {
          // The page may have been closed while the graphics device was starting.
          if (cancelled) return made.dispose();
          created = made;
          if (import.meta.env.DEV) Object.assign(globalThis, { exportView: made });
          setView(made);
          setState("ready");
        },
        (error: unknown) => {
          console.error(error);
          if (!cancelled) setState("failed");
        },
      );

    return () => {
      cancelled = true;
      observer.disconnect();
      created?.dispose();
    };
  });

  const save = async () => {
    const shown = view();
    if (!shown || busy()) return;
    setBusy(true);
    try {
      const blob = await shown.capture(now.width, now.height, exportMimeType(now.format), drawnBackground(now));
      const name = exportFileName(model.name, now.format);
      const how = await saveBlob(blob, name, FORMAT_NAMES[now.format]);
      if (how) editor.setMessage(`${strings.files[how]} ${name}`);
    } catch (error) {
      console.error(error);
      editor.setMessage(`${strings.files.failed}: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setBusy(false);
    }
  };

  const background = () => backgroundName(settings().background);
  const sizeKey = () => `${settings().width}x${settings().height}`;
  const isListedSize = () => EXPORT_SIZES.some(([width, height]) => `${width}x${height}` === sizeKey());
  const pixels = (event: { currentTarget: HTMLInputElement }, side: "width" | "height") => {
    const value = Number(event.currentTarget.value);
    if (Number.isFinite(value) && event.currentTarget.value.trim() !== "") change({ [side]: value });
    // What was typed may have been brought into range: show what is in force.
    event.currentTarget.value = String(now[side]);
  };

  return (
    <Dialog class="exporter" title={t.title} onClose={() => props.onClose()}>
      <div class="export-body">
        <div class="export-stage" ref={(element) => (stage = element)}>
          {/* A see-through picture is shown on squares, as picture editors do. */}
          <div class={["export-frame", { clear: drawnBackground(settings()) === null }]} style={frame()}>
            <canvas ref={(element) => (canvas = element)} />
          </div>
          <Show when={state() !== "ready"}>
            <p class="viewport-placeholder">{state() === "failed" ? t.failed : t.starting}</p>
          </Show>
          <p class="export-hint">{t.hint}</p>
        </div>

        <aside class="export-panel">
          <div class="export-settings">
            <section class="export-section">
              <h2>{t.sections.model}</h2>
              {/* With nothing selected there is only the whole model to show. */}
              <Check
                label={t.selectionOnly}
                checked={selected && settings().selectionOnly}
                disabled={!selected}
                onChange={(on) => change({ selectionOnly: on })}
              />
              <Check label={t.edges} checked={settings().edges} onChange={(on) => change({ edges: on })} />
            </section>

            <section class="export-section">
              <h2>{t.sections.lighting}</h2>
              <Row label={t.style}>
                <select
                  value={settings().lighting}
                  onChange={(event) => change({ lighting: event.currentTarget.value as ExportSettings["lighting"] })}
                >
                  <For each={EXPORT_LIGHTINGS}>{(lighting) => <option value={lighting}>{t.lights[lighting]}</option>}</For>
                </select>
              </Row>
              <Slide
                label={t.brightness}
                min={EXPORT_BRIGHTNESS.min}
                max={EXPORT_BRIGHTNESS.max}
                step={0.05}
                value={settings().brightness}
                onInput={(brightness) => change({ brightness })}
              />
              <Check
                label={t.shadows}
                checked={settings().shadows && !flat()}
                disabled={flat()}
                onChange={(on) => change({ shadows: on })}
              />
              <Slide
                label={t.shadowStrength}
                min={0}
                max={1}
                step={0.02}
                disabled={flat() || !settings().shadows}
                value={settings().shadowStrength}
                onInput={(shadowStrength) => change({ shadowStrength })}
              />
            </section>

            {/* Each lamp is there to be turned on or off; with both off there is the light all round and no more. */}
            <For each={[0, 1] as const}>
              {(index) => {
                const lamp = () => settings().lamps[index];
                const off = () => flat() || !lamp().on;
                return (
                  <section class="export-section">
                    <h2>{`${t.lamp} ${index + 1}`}</h2>
                    <Check
                      label={t.lampOn}
                      checked={lamp().on && !flat()}
                      disabled={flat()}
                      onChange={(on) => changeLamp(index, { on })}
                    />
                    <Slide
                      label={t.brightness}
                      min={EXPORT_LAMP_BRIGHTNESS.min}
                      max={EXPORT_LAMP_BRIGHTNESS.max}
                      step={0.05}
                      disabled={off()}
                      value={lamp().brightness}
                      onInput={(brightness) => changeLamp(index, { brightness })}
                    />
                    {/* Where the lamp stands, from the middle of the model: to its right, above it, in front of it. */}
                    <For each={["x", "y", "z"] as const}>
                      {(axis) => (
                        <Slide
                          label={axis.toUpperCase()}
                          min={-1}
                          max={1}
                          step={0.05}
                          disabled={off()}
                          value={lamp()[axis]}
                          onInput={(value) => changeLamp(index, { [axis]: value })}
                        />
                      )}
                    </For>
                  </section>
                );
              }}
            </For>

            <section class="export-section">
              <h2>{t.sections.camera}</h2>
              <Row label={t.lens}>
                <select
                  dir="ltr"
                  value={String(settings().lens)}
                  onChange={(event) => change({ lens: Number(event.currentTarget.value) as ExportSettings["lens"] })}
                >
                  <For each={EXPORT_LENSES}>{(lens) => <option value={String(lens)}>{`${lens} mm`}</option>}</For>
                </select>
              </Row>
              <Check
                label={t.depthOfField}
                checked={settings().depthOfField}
                onChange={(on) => change({ depthOfField: on })}
              />
              <Slide
                label={t.blur}
                min={0}
                max={1}
                step={0.02}
                disabled={!settings().depthOfField}
                value={settings().blur}
                onInput={(blur) => change({ blur })}
              />
              <Slide
                label={t.focus}
                min={-1}
                max={1}
                step={0.02}
                disabled={!settings().depthOfField}
                value={settings().focus}
                onInput={(focus) => change({ focus })}
              />
            </section>

            <section class="export-section">
              <h2>{t.sections.background}</h2>
              <Row label={t.sections.background}>
                <select
                  value={background()}
                  onChange={(event) => {
                    const chosen = event.currentTarget.value;
                    if (chosen === "transparent") change({ background: null });
                    else if (chosen === "custom") change({ background: FIRST_CUSTOM_BACKGROUND });
                    else change({ background: EXPORT_BACKGROUNDS[chosen as keyof typeof EXPORT_BACKGROUNDS] });
                  }}
                >
                  <option value="transparent">{t.backgrounds.transparent}</option>
                  <For each={EXPORT_BACKGROUND_NAMES}>{(name) => <option value={name}>{t.backgrounds[name]}</option>}</For>
                  <option value="custom">{t.backgrounds.custom}</option>
                </select>
              </Row>
              <Show when={background() === "custom"}>
                <Row label={t.color}>
                  <input
                    type="color"
                    value={settings().background ?? FIRST_CUSTOM_BACKGROUND}
                    onInput={(event) => change({ background: event.currentTarget.value })}
                  />
                </Row>
              </Show>
            </section>

            <section class="export-section">
              <h2>{t.sections.output}</h2>
              <Row label={t.size}>
                <select
                  dir="ltr"
                  value={isListedSize() ? sizeKey() : "custom"}
                  onChange={(event) => {
                    const [width, height] = event.currentTarget.value.split("x").map(Number);
                    // "Custom" leaves the size as it is, for the two fields below to change.
                    if (width && height) change({ width, height });
                  }}
                >
                  <For each={EXPORT_SIZES}>
                    {([width, height]) => <option value={`${width}x${height}`}>{`${width} × ${height}`}</option>}
                  </For>
                  <option value="custom">{t.customSize}</option>
                </select>
              </Row>
              <Row label={t.width}>
                <input
                  type="number"
                  dir="ltr"
                  min={EXPORT_PIXELS.min}
                  max={EXPORT_PIXELS.max}
                  value={settings().width}
                  onChange={(event) => pixels(event, "width")}
                />
              </Row>
              <Row label={t.height}>
                <input
                  type="number"
                  dir="ltr"
                  min={EXPORT_PIXELS.min}
                  max={EXPORT_PIXELS.max}
                  value={settings().height}
                  onChange={(event) => pixels(event, "height")}
                />
              </Row>
              <Row label={t.format}>
                <select
                  dir="ltr"
                  value={settings().format}
                  onChange={(event) => change({ format: event.currentTarget.value as ExportSettings["format"] })}
                >
                  <For each={EXPORT_FORMATS}>{(format) => <option value={format}>{FORMAT_NAMES[format]}</option>}</For>
                </select>
              </Row>
            </section>
          </div>

          <div class="export-actions">
            <button type="button" class="export-button" disabled={state() !== "ready"} onClick={() => view()?.fit()}>
              {t.fit}
            </button>
            <button
              type="button"
              class="export-button primary"
              disabled={state() !== "ready" || busy()}
              onClick={() => void save()}
            >
              {busy() ? t.exporting : t.export}
            </button>
          </div>
        </aside>
      </div>
    </Dialog>
  );
};
