import { createEffect, createSignal, For, onSettled, Show, type Component } from "solid-js";

import { isCommand, isSubmenu, type MenuCommand, type MenuItem, type MenuRequest, type Submenu } from "../menu";
import { strings } from "../strings";

/** How close to the edge of the window a menu may come, in CSS pixels. */
const MARGIN = 6;

/** The padding and border of a menu: what lies between its edge and its lines. */
const INSET = 5;

/**
 * How long a submenu stays after the cursor has left its line for another:
 * time enough to cut the corner to it across the lines in between.
 */
const SUBMENU_GRACE_MS = 250;

/** A submenu that is out. */
interface OpenSubmenu {
  readonly submenu: Submenu;
  /** The line of the menu it hangs from. */
  readonly line: HTMLButtonElement;
  /** Put up from the keyboard, which then moves into it. */
  readonly byKeyboard: boolean;
}

/** Whether the interface is in a language written from right to left; menus then open the other way. */
const rightToLeft = (element: Element) => getComputedStyle(element).direction === "rtl";

/** Whether any line of a menu can be ticked; the menu then keeps a column for the ticks. */
const hasTicks = (items: readonly MenuItem[]) => items.some((item) => isCommand(item) && item.checked !== undefined);

/** The lines of one menu. */
const Lines: Component<{
  items: readonly MenuItem[];
  /** The submenu of these lines that is out, if one is. */
  open?: Submenu | undefined;
  onChoose: (command: MenuCommand) => void;
  onSubmenu?: (submenu: Submenu, line: HTMLButtonElement, byKeyboard: boolean) => void;
  onEnter?: (item: MenuCommand | Submenu, line: HTMLButtonElement) => void;
}> = (props) => (
  <For each={props.items}>
    {(item) => {
      if (item === "separator") return <hr />;
      if (isSubmenu(item)) {
        return (
          <button
            type="button"
            role="menuitem"
            aria-haspopup="menu"
            aria-expanded={props.open === item ? "true" : "false"}
            class={{ open: props.open === item }}
            disabled={!item.enabled}
            // A click that no pointer made (its count of presses is 0) came from Enter, Space or the right arrow.
            onClick={(event) => props.onSubmenu?.(item, event.currentTarget, event.detail === 0)}
            onPointerEnter={(event) => props.onEnter?.(item, event.currentTarget)}
          >
            <span class="menu-tick" />
            <span class="menu-label">{item.label}</span>
            <span class="menu-arrow" aria-hidden="true">
              ▸
            </span>
          </button>
        );
      }
      return (
        <button
          type="button"
          role={item.checked === undefined ? "menuitem" : item.radio ? "menuitemradio" : "menuitemcheckbox"}
          aria-checked={item.checked === undefined ? undefined : item.checked ? "true" : "false"}
          disabled={!item.enabled}
          onClick={() => props.onChoose(item)}
          onPointerEnter={(event) => props.onEnter?.(item, event.currentTarget)}
        >
          <span class="menu-tick">{item.checked ? "✓" : ""}</span>
          <span class="menu-label">{item.label}</span>
          {/* Keys are written from the left in every language ("⌘Z"); a detail runs the way its own letters do. */}
          <Show
            when={item.shortcut}
            fallback={
              <span class="menu-detail" dir="auto">
                {item.detail ?? ""}
              </span>
            }
          >
            <kbd dir="ltr">{item.shortcut}</kbd>
          </Show>
        </button>
      );
    }}
  </For>
);

/**
 * A menu at the cursor. It stays until an item is chosen or the user turns
 * to something else: a press anywhere outside it, Escape, the wheel, another
 * window.
 *
 * A line of it may open a submenu, which comes out beside the line: when the
 * cursor rests on the line, on a click, or with the right arrow.
 */
export const ContextMenu: Component<{ request: MenuRequest; onClose: () => void }> = (props) => {
  let menu: HTMLDivElement | undefined;
  let nested: HTMLDivElement | undefined;
  let grace: ReturnType<typeof setTimeout> | undefined;
  const [open, setOpen] = createSignal<OpenSubmenu | null>(null);

  const keepSubmenu = () => {
    clearTimeout(grace);
    grace = undefined;
  };
  const closeSubmenu = () => {
    keepSubmenu();
    setOpen(null);
  };
  const openSubmenu = (submenu: Submenu, line: HTMLButtonElement, byKeyboard: boolean) => {
    keepSubmenu();
    setOpen({ submenu, line, byKeyboard });
  };

  /** The cursor has come onto a line of the menu itself. */
  const onEnter = (item: MenuCommand | Submenu, line: HTMLButtonElement) => {
    // A line that is greyed out is still told of the cursor; its submenu stays in.
    if (isSubmenu(item) && item.enabled) return openSubmenu(item, line, false);
    // On its way to the submenu the cursor may cross other lines; only one it stays on closes it.
    if (open() && grace === undefined) grace = setTimeout(closeSubmenu, SUBMENU_GRACE_MS);
  };

  const choose = (command: MenuCommand) => {
    props.onClose();
    command.run();
  };

  // Placed once its size is known, so that it can be kept inside the window.
  createEffect(
    () => props.request,
    (request) => {
      // Another menu in this one's place: a submenu of the one before has nothing to hang from.
      closeSubmenu();
      if (!menu) return;
      // A menu runs on from the point it was asked for at, the way writing does.
      const from = rightToLeft(menu) ? request.x - menu.offsetWidth : request.x;
      const left = Math.min(from, window.innerWidth - menu.offsetWidth - MARGIN);
      const top = Math.min(request.y, window.innerHeight - menu.offsetHeight - MARGIN);
      menu.style.left = `${Math.max(MARGIN, left)}px`;
      menu.style.top = `${Math.max(MARGIN, top)}px`;
      menu.style.visibility = "visible";
      menu.focus();
    },
  );

  // A submenu goes beside its line, on the side writing runs towards, its first line level with it;
  // on the other side where there is no room.
  createEffect(
    () => open(),
    (now) => {
      if (!now || !nested) return;
      const line = now.line.getBoundingClientRect();
      const toRight = line.right + INSET;
      const toLeft = line.left - INSET - nested.offsetWidth;
      const fitsRight = toRight + nested.offsetWidth <= window.innerWidth - MARGIN;
      const fitsLeft = toLeft >= MARGIN;
      const left = rightToLeft(nested) ? (fitsLeft || !fitsRight ? toLeft : toRight) : fitsRight || !fitsLeft ? toRight : toLeft;
      const top = Math.min(line.top - INSET, window.innerHeight - nested.offsetHeight - MARGIN);
      nested.style.left = `${Math.max(MARGIN, left)}px`;
      nested.style.top = `${Math.max(MARGIN, top)}px`;
      nested.style.visibility = "visible";
      if (!now.byKeyboard) return;
      // The keyboard goes to what is ticked, or else to the first line.
      const lines = nested.querySelectorAll<HTMLButtonElement>("button:not(:disabled)");
      ([...lines].find((candidate) => candidate.getAttribute("aria-checked") === "true") ?? lines[0])?.focus();
    },
  );

  onSettled(() => {
    const close = () => props.onClose();
    const onPointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return close();
      const inside = menu?.contains(event.target) || nested?.contains(event.target);
      // What the menu hangs from decides for itself what a press on it does.
      if (!inside && !props.request.anchor?.contains(event.target)) close();
    };
    /** Moves the keyboard's place in a menu, skipping what is greyed out. */
    const step = (list: HTMLElement | undefined, by: 1 | -1) => {
      const items = [...(list?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? [])];
      if (items.length === 0) return;
      const at = items.indexOf(document.activeElement as HTMLButtonElement);
      const next = at < 0 ? (by > 0 ? 0 : items.length - 1) : (at + by + items.length) % items.length;
      items[next]!.focus();
    };
    /** Out of the submenu, and back to the line it hung from. */
    const leaveSubmenu = () => {
      const line = open()?.line;
      closeSubmenu();
      line?.focus();
    };
    // While the menu is up the keyboard is the menu's: the editor's shortcuts must not fire behind it.
    const onKeyDown = (event: KeyboardEvent) => {
      event.stopPropagation();
      const at = document.activeElement;
      const inSubmenu = open() !== null && nested !== undefined && nested.contains(at);
      // The arrow that points the way writing runs goes onward; the other one goes back.
      const rtl = menu !== undefined && rightToLeft(menu);
      const onward = rtl ? "ArrowLeft" : "ArrowRight";
      const back = rtl ? "ArrowRight" : "ArrowLeft";
      if (event.key === "ArrowDown") step(inSubmenu ? nested : menu, 1);
      else if (event.key === "ArrowUp") step(inSubmenu ? nested : menu, -1);
      else if (event.key === onward) {
        // On a line with a submenu the arrow goes into it; anywhere else, on to the next menu of the bar.
        if (!inSubmenu && at instanceof HTMLButtonElement && at.getAttribute("aria-haspopup") === "menu") at.click();
        else props.request.step?.(1);
      } else if (event.key === back) {
        if (inSubmenu) leaveSubmenu();
        else props.request.step?.(-1);
      } else if (event.key === "Escape") {
        if (inSubmenu) leaveSubmenu();
        else close();
      } else if (event.key === "Tab") close();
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
      keepSubmenu();
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("wheel", close, { capture: true });
      window.removeEventListener("resize", close);
      window.removeEventListener("blur", close);
    };
  });

  return (
    <>
      <div
        class={["context-menu", { ticks: hasTicks(props.request.items) }]}
        role="menu"
        aria-label={strings.menu.label}
        tabindex="-1"
        ref={(element) => (menu = element)}
        // The browser's own menu has no business on top of this one.
        onContextMenu={(event) => event.preventDefault()}
      >
        <Lines
          items={props.request.items}
          open={open()?.submenu}
          onChoose={choose}
          onSubmenu={openSubmenu}
          onEnter={onEnter}
        />
      </div>
      <Show when={open()}>
        {(now) => (
          <div
            class={["context-menu", { ticks: hasTicks(now().submenu.items) }]}
            role="menu"
            aria-label={now().submenu.label}
            ref={(element) => (nested = element)}
            onContextMenu={(event) => event.preventDefault()}
            // The cursor made it across: the submenu stays.
            onPointerEnter={keepSubmenu}
          >
            <Lines items={now().submenu.items} onChoose={choose} />
          </div>
        )}
      </Show>
    </>
  );
};
