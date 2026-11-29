import { createEffect, For, onSettled, Show, type Component } from "solid-js";

import type { MenuRequest } from "../menu";
import { strings } from "../strings";

/** How close to the edge of the window a menu may come, in CSS pixels. */
const MARGIN = 6;

/**
 * A menu at the cursor. It stays until an item is chosen or the user turns
 * to something else: a press anywhere outside it, Escape, the wheel, another
 * window.
 */
export const ContextMenu: Component<{ request: MenuRequest; onClose: () => void }> = (props) => {
  let menu: HTMLDivElement | undefined;

  // Placed once its size is known, so that it can be kept inside the window.
  createEffect(
    () => props.request,
    (request) => {
      if (!menu) return;
      const left = Math.min(request.x, window.innerWidth - menu.offsetWidth - MARGIN);
      const top = Math.min(request.y, window.innerHeight - menu.offsetHeight - MARGIN);
      menu.style.left = `${Math.max(MARGIN, left)}px`;
      menu.style.top = `${Math.max(MARGIN, top)}px`;
      menu.style.visibility = "visible";
      menu.focus();
    },
  );

  onSettled(() => {
    const close = () => props.onClose();
    const onPointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return close();
      // What the menu hangs from decides for itself what a press on it does.
      if (!menu?.contains(event.target) && !props.request.anchor?.contains(event.target)) close();
    };
    /** Moves the keyboard's place in the menu, skipping what is greyed out. */
    const step = (by: 1 | -1) => {
      const items = [...(menu?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? [])];
      if (items.length === 0) return;
      const at = items.indexOf(document.activeElement as HTMLButtonElement);
      const next = at < 0 ? (by > 0 ? 0 : items.length - 1) : (at + by + items.length) % items.length;
      items[next]!.focus();
    };
    // While the menu is up the keyboard is the menu's: the editor's shortcuts must not fire behind it.
    const onKeyDown = (event: KeyboardEvent) => {
      event.stopPropagation();
      if (event.key === "ArrowDown") step(1);
      else if (event.key === "ArrowUp") step(-1);
      else if (event.key === "ArrowRight") props.request.step?.(1);
      else if (event.key === "ArrowLeft") props.request.step?.(-1);
      else if (event.key === "Escape" || event.key === "Tab") close();
      // Enter and Space are left alone: they press the item the keyboard is on.
      else if (event.key === "Enter" || event.key === " ") return;
      event.preventDefault();
    };
    window.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("wheel", close, { capture: true, passive: true });
    window.addEventListener("resize", close);
    window.addEventListener("blur", close);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("wheel", close, { capture: true });
      window.removeEventListener("resize", close);
      window.removeEventListener("blur", close);
    };
  });

  return (
    <div
      class={["context-menu", { ticks: props.request.items.some((item) => item !== "separator" && item.checked !== undefined) }]}
      role="menu"
      aria-label={strings.menu.label}
      tabindex="-1"
      ref={(element) => (menu = element)}
      // The browser's own menu has no business on top of this one.
      onContextMenu={(event) => event.preventDefault()}
    >
      <For each={props.request.items}>
        {(item) => (
          <Show when={item !== "separator" && item} fallback={<hr />}>
            {(entry) => (
              <button
                type="button"
                role={entry().checked === undefined ? "menuitem" : entry().radio ? "menuitemradio" : "menuitemcheckbox"}
                aria-checked={entry().checked === undefined ? undefined : entry().checked ? "true" : "false"}
                disabled={!entry().enabled}
                onClick={() => {
                  props.onClose();
                  entry().run();
                }}
              >
                <span class="menu-tick">{entry().checked ? "✓" : ""}</span>
                <span class="menu-label">{entry().label}</span>
                <kbd>{entry().shortcut ?? ""}</kbd>
              </button>
            )}
          </Show>
        )}
      </For>
    </div>
  );
};
