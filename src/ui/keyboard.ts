import type { Editor, Nudge } from "./editor";
import type { FileActions } from "./files";
import { strings } from "./strings";

/**
 * The editor's keyboard shortcuts, in one table.
 *
 * The table is what the keyboard obeys, what the help page lists and what a
 * menu shows beside its items, so the three cannot drift apart.
 *
 * Keys are matched by their position on the keyboard (`event.code`), not by
 * the character they type, so that the shortcuts stay put on keyboards set
 * to another language.
 */

/** What a shortcut may act on. */
interface KeyContext {
  readonly editor: Editor;
  readonly files?: FileActions | undefined;
}

/** One key, alone or with modifiers, and what it does. */
export interface Key {
  /** Where the key is on the keyboard (`event.code`). */
  readonly code: string;
  /** Pressed with Ctrl, or with ⌘ on a Mac. */
  readonly command?: boolean;
  /** Pressed with Shift (true) or without it (false). Left out, Shift makes no difference. */
  readonly shift?: boolean;
  /** Returns false if there was nothing to do it with; the key is then left to the browser. */
  readonly run: (context: KeyContext) => void | false;
}

/** The keys that do one thing, or a thing and its opposite, and what the help page says of them. */
export interface Shortcut {
  readonly id: string;
  readonly label: string;
  readonly keys: readonly Key[];
}

export interface ShortcutSection {
  readonly title: string;
  readonly shortcuts: readonly Shortcut[];
}

const onMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

/** W, A, S and D move the selection, or with nothing selected the floor itself. */
const move =
  (direction: Exclude<Nudge, "up" | "down">) =>
  ({ editor }: KeyContext) =>
    editor.document.selection.size > 0 ? editor.nudge(direction) : editor.slideFloor(direction);

const backspace: Key = { code: "Backspace", run: ({ editor }) => editor.deleteSelection() };
const del: Key = { code: "Delete", run: ({ editor }) => editor.deleteSelection() };

const t = strings.help;

const table = [
  {
    title: t.sections.file,
    shortcuts: [
      {
        id: "open",
        label: t.keys.open,
        keys: [{ code: "KeyO", command: true, run: ({ files }) => (files ? void files.open() : false) }],
      },
      {
        id: "save",
        label: t.keys.save,
        keys: [{ code: "KeyS", command: true, shift: false, run: ({ files }) => (files ? void files.save() : false) }],
      },
      {
        id: "saveAs",
        label: t.keys.saveAs,
        keys: [{ code: "KeyS", command: true, shift: true, run: ({ files }) => (files ? void files.saveAs() : false) }],
      },
    ],
  },
  {
    title: t.sections.edit,
    shortcuts: [
      {
        id: "undo",
        label: t.keys.undo,
        keys: [{ code: "KeyZ", command: true, shift: false, run: ({ editor }) => editor.undo() }],
      },
      {
        id: "redo",
        label: t.keys.redo,
        keys: [
          { code: "KeyZ", command: true, shift: true, run: ({ editor }) => editor.redo() },
          { code: "KeyY", command: true, run: ({ editor }) => editor.redo() },
        ],
      },
      {
        id: "duplicate",
        label: t.keys.duplicate,
        keys: [{ code: "KeyD", command: true, run: ({ editor }) => editor.duplicate() }],
      },
      {
        id: "group",
        label: t.keys.group,
        keys: [{ code: "KeyG", command: true, shift: false, run: ({ editor }) => editor.group() }],
      },
      {
        id: "ungroup",
        label: t.keys.ungroup,
        keys: [{ code: "KeyG", command: true, shift: true, run: ({ editor }) => editor.ungroup() }],
      },
      {
        id: "selectAll",
        label: t.keys.selectAll,
        keys: [{ code: "KeyA", command: true, run: ({ editor }) => editor.selectAll() }],
      },
      {
        id: "delete",
        label: t.keys.delete,
        // The key people reach for comes first: a Mac's keyboard has ⌫ where others have Delete.
        keys: onMac ? [backspace, del] : [del, backspace],
      },
      {
        id: "cancel",
        label: t.keys.cancel,
        keys: [{ code: "Escape", run: ({ editor }) => editor.cancel() }],
      },
    ],
  },
  {
    // The arrows turn; the letters around W move. As in other brick editors.
    title: t.sections.move,
    shortcuts: [
      {
        id: "turn",
        label: t.keys.turn,
        keys: [
          { code: "ArrowLeft", run: ({ editor }) => editor.turn(1) },
          { code: "ArrowRight", run: ({ editor }) => editor.turn(-1) },
        ],
      },
      {
        id: "tip",
        label: t.keys.tip,
        keys: [
          { code: "ArrowUp", run: ({ editor }) => editor.tip(1) },
          { code: "ArrowDown", run: ({ editor }) => editor.tip(-1) },
        ],
      },
      {
        id: "move",
        label: t.keys.move,
        keys: [
          { code: "KeyW", run: move("forward") },
          { code: "KeyA", run: move("left") },
          { code: "KeyS", run: move("back") },
          { code: "KeyD", run: move("right") },
        ],
      },
      {
        id: "lift",
        label: t.keys.lift,
        keys: [
          { code: "PageUp", run: ({ editor }) => editor.nudge("up") },
          { code: "PageDown", run: ({ editor }) => editor.nudge("down") },
        ],
      },
    ],
  },
  {
    title: t.sections.help,
    shortcuts: [
      {
        id: "help",
        label: t.keys.help,
        keys: [{ code: "F1", run: ({ editor }) => editor.showHelp(true) }],
      },
    ],
  },
] as const satisfies readonly ShortcutSection[];

export type ShortcutId = (typeof table)[number]["shortcuts"][number]["id"];

export const SHORTCUTS: readonly ShortcutSection[] = table;

const ALL: readonly Shortcut[] = SHORTCUTS.flatMap((section) => section.shortcuts);

/**
 * Does what a pressed key is the shortcut for.
 *
 * Returns true if the key was used, in which case the browser's own action
 * for it should be suppressed.
 */
export function handleKey(editor: Editor, event: KeyboardEvent, files?: FileActions): boolean {
  const command = event.ctrlKey || event.metaKey;
  if (event.altKey && !command) return false;
  for (const shortcut of ALL) {
    for (const key of shortcut.keys) {
      if (key.code !== event.code || (key.command ?? false) !== command) continue;
      if (key.shift !== undefined && key.shift !== event.shiftKey) continue;
      return key.run({ editor, files }) !== false;
    }
  }
  return false;
}

/** What is printed on a key, where that is not the end of its code ("KeyW" is W). */
const KEY_NAMES: Readonly<Record<string, string | { readonly mac: string; readonly other: string }>> = {
  ArrowLeft: "←",
  ArrowRight: "→",
  ArrowUp: "↑",
  ArrowDown: "↓",
  Escape: "Esc",
  PageUp: "Page Up",
  PageDown: "Page Down",
  Delete: { mac: "⌦", other: "Del" },
  Backspace: { mac: "⌫", other: "Backspace" },
};

/** How a key is written on this computer: "⇧⌘G" on a Mac, "Ctrl+Shift+G" elsewhere. */
export function keyText(key: Pick<Key, "code" | "command" | "shift">, mac = onMac): string {
  const known = KEY_NAMES[key.code];
  const name =
    known === undefined ? key.code.replace(/^Key/, "") : typeof known === "string" ? known : mac ? known.mac : known.other;
  if (mac) return `${key.shift ? "⇧" : ""}${key.command ? "⌘" : ""}${name}`;
  return [key.command ? "Ctrl" : "", key.shift ? "Shift" : "", name].filter(Boolean).join("+");
}

/**
 * The key to show beside a menu item that does the same as a shortcut: its
 * first key, or the one at `index` where each key of the shortcut does
 * something of its own (the two arrows that turn).
 */
export function keyOf(id: ShortcutId, index = 0, mac = onMac): string {
  const key = ALL.find((shortcut) => shortcut.id === id)?.keys[index];
  return key ? keyText(key, mac) : "";
}

/** A line of the help page: something that can be done, and each way of doing it. */
export interface HelpRow {
  readonly label: string;
  readonly keys: readonly string[];
}

export interface HelpSection {
  readonly title: string;
  readonly rows: readonly HelpRow[];
}

/** Everything the help page lists: the shortcuts above, then what the mouse does. */
export function helpSections(mac = onMac): HelpSection[] {
  const shift = mac ? "⇧ " : "Shift + ";
  const alt = mac ? "⌥ " : "Alt + ";
  const m = t.mouse;
  return [
    ...SHORTCUTS.map((section) => ({
      title: section.title,
      rows: section.shortcuts.map((shortcut) => ({
        label: shortcut.label,
        keys: shortcut.keys.map((key) => keyText(key, mac)),
      })),
    })),
    {
      title: t.sections.mouse,
      rows: [
        { label: m.select, keys: [m.click] },
        { label: m.selectMore, keys: [shift + m.click] },
        { label: m.move, keys: [m.dragPart] },
        { label: m.marquee, keys: [m.dragEmpty] },
        { label: m.menu, keys: [m.rightClick] },
        { label: m.orbit, keys: [m.rightDrag, alt + m.drag] },
        { label: m.pan, keys: [m.middleDrag, shift + m.rightDrag] },
        { label: m.zoom, keys: [m.wheel] },
      ],
    },
    {
      title: t.sections.tree,
      rows: [
        { label: m.treeToggle, keys: [m.clickGroup] },
        { label: m.treeRename, keys: [m.doubleClickGroup] },
        { label: m.menu, keys: [m.rightClick] },
      ],
    },
    {
      title: t.sections.panels,
      rows: [
        { label: m.panelMove, keys: [m.dragTab] },
        { label: m.panelResize, keys: [m.dragBorder] },
      ],
    },
  ];
}
