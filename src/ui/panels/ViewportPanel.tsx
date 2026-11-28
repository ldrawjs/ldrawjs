import { createEffect, createSignal, onSettled, Show, useContext, type Component } from "solid-js";

import { Viewport } from "../../viewport";
import { EditorContext } from "../editor";
import { strings } from "../strings";

/** Hosts the canvas. Everything drawn in it belongs to the viewport layer. */
export const ViewportPanel: Component = () => {
  const editor = useContext(EditorContext);
  const [state, setState] = createSignal<"starting" | "ready" | "failed">("starting");
  // The viewport itself, once the graphics device is ready.
  const [viewport, setViewport] = createSignal<Viewport | null>(null);
  let canvas: HTMLCanvasElement | undefined;

  // The part picked in the catalog follows the cursor in the 3D view.
  createEffect(
    () => ({
      view: viewport(),
      part: editor.pickedPart(),
      color: editor.currentColor(),
      rotation: editor.placementRotation(),
    }),
    ({ view, part, color, rotation }) =>
      view?.setPlacement(part ? { part: part.id, color, rotation } : null),
  );
  createEffect(
    () => ({ view: viewport(), step: editor.gridStep() }),
    ({ view, step }) => view?.setGridStep(step),
  );

  onSettled(() => {
    if (!canvas) return;
    let created: Viewport | undefined;
    let disconnect: (() => void) | undefined;
    let cancelled = false;

    Viewport.create({
      canvas,
      document: editor.document,
      library: editor.library,
      onError: editor.setMessage,
      onSelect: editor.select,
      onPlace: editor.placeAt,
      onMove: editor.moveBy,
      // `?renderer=webgl` in the address: a way around a misbehaving WebGPU driver.
      forceWebGL: new URLSearchParams(location.search).get("renderer") === "webgl",
    }).then(
      (view) => {
        // The panel may have gone away while the graphics device was starting.
        if (cancelled) return view.dispose();
        created = view;
        disconnect = editor.connectView(view);
        if (import.meta.env.DEV) Object.assign(globalThis, { viewport: view });
        editor.setRenderer(view.backend);
        setViewport(view);
        setState("ready");
      },
      (error: unknown) => {
        console.error(error);
        if (!cancelled) setState("failed");
      },
    );

    return () => {
      cancelled = true;
      disconnect?.();
      created?.dispose();
    };
  });

  return (
    <main class="viewport" aria-label={strings.viewport.label}>
      <canvas ref={(element) => (canvas = element)} />
      <Show when={state() !== "ready"}>
        <p class="viewport-placeholder">
          {state() === "failed" ? strings.viewport.failed : strings.viewport.starting}
        </p>
      </Show>
    </main>
  );
};
