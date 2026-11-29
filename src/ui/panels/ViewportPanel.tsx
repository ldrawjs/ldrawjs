import { createEffect, createSignal, onSettled, Show, useContext, type Component } from "solid-js";

import type { Viewport } from "../../viewport";
import { ColorModeContext } from "../color-mode";
import { EditorContext } from "../editor";
import { GridContext } from "../grid";
import { MenuContext, selectionMenu } from "../menu";
import { StepButtons } from "../components/StepButtons";
import { strings } from "../strings";

/**
 * The 3D view and the library that draws it are most of the app's code, and
 * the one part of it that takes a while to arrive. They are fetched as a file
 * of their own, so that the rest of the interface is up and usable meanwhile.
 * The fetch starts as soon as the app does, not when the panel is first drawn.
 */
const viewportLayer = import("../../viewport");
// A failure is told to whoever waits for it, below. This keeps the browser from
// reporting one that nobody has started waiting for yet.
viewportLayer.catch(() => {});

/** Hosts the canvas. Everything drawn in it belongs to the viewport layer. */
export const ViewportPanel: Component = () => {
  const editor = useContext(EditorContext);
  const menu = useContext(MenuContext);
  const colorMode = useContext(ColorModeContext);
  const grid = useContext(GridContext);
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
    () => ({ view: viewport(), step: editor.snapStep() }),
    ({ view, step }) => view?.setSnapStep(step),
  );
  createEffect(
    () => ({ view: viewport(), on: editor.studSnap() }),
    ({ view, on }) => view?.setStudSnap(on),
  );
  createEffect(
    () => ({ view: viewport(), height: editor.heightStep(), angle: editor.angleStep() }),
    ({ view, height, angle }) => view?.setSteps(height, angle),
  );
  createEffect(
    () => ({ view: viewport(), on: editor.turning() }),
    ({ view, on }) => view?.setTurning(on),
  );

  createEffect(
    () => ({ view: viewport(), look: grid.settings() }),
    ({ view, look }) => view?.setGrid(look),
  );

  // The 3D view takes its colours from the page, and has to be told when the page changes them.
  createEffect(
    () => ({ view: viewport(), mode: colorMode.mode() }),
    ({ view }) => view?.refreshTheme(),
  );

  onSettled(() => {
    if (!canvas) return;
    let created: Viewport | undefined;
    let disconnect: (() => void) | undefined;
    let cancelled = false;

    const host = canvas;
    viewportLayer
      .then(({ Viewport }) =>
        Viewport.create({
          canvas: host,
          document: editor.document,
          library: editor.library,
          onError: editor.setMessage,
          // A click on a part of a group selects the group.
          onSelect: editor.pick,
          // A second click on what is selected goes between moving it and turning it.
          onClick: editor.click,
          onMove: editor.moveBy,
          onRotate: editor.rotateBy,
          // While a ring is dragged the status bar says how far, as the properties panel would name it.
          onTurning: (axis, degrees) =>
            editor.setMessage(`${strings.properties.rotation} ${axis.toUpperCase()}: ${degrees}°`),
          onMenu: ({ partId, x, y }) => {
            // A right click on a part that is not selected is about that part; anywhere
            // else it is about the selection as it stands.
            if (partId && !editor.document.selection.has(partId)) editor.pick([partId], "replace");
            menu.open({ x, y, items: selectionMenu(editor) });
          },
          // `?renderer=webgl` in the address: a way around a misbehaving WebGPU driver.
          forceWebGL: new URLSearchParams(location.search).get("renderer") === "webgl",
        }),
      )
      .then(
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
      {/* Over the 3D view, where the model being stepped through is. With one step there is nowhere to go, and it is in the way. */}
      <Show when={state() === "ready" && (editor.lastStep() > 1 || editor.step() > 1)}>
        <div class="viewport-steps">
          <StepButtons />
        </div>
      </Show>
      <Show when={state() !== "ready"}>
        <p class="viewport-placeholder">
          {state() === "failed" ? strings.viewport.failed : strings.viewport.starting}
        </p>
      </Show>
    </main>
  );
};
