import type { Editor, Nudge } from "./editor";
import type { FileActions } from "./files";
import { strings, type Strings } from "./strings";

/**
 * The editor's keyboard shortcuts, in one table.
 *
 * The table is what the keyboard obeys, what the help page lists and what a
 * menu shows beside its items, so the three cannot drift apart.
 *
 * A shortcut with Ctrl or ⌘ and a letter is matched by the letter the key
 * types (`event.key`): Ctrl+Z is the key with Z on it, wherever a keyboard
 * has it. On a French keyboard that key is where W is on an English one, on
 * a German one where Y is. Where the key types no Latin letter at all
 * (Hebrew, Russian, Arabic) there is no letter to go by, and the shortcut
 * goes by the key's position (`event.code`).
 *
 * Every other key is matched by its position. For W A S D that is the
 * point: they are four keys under the left hand, whatever is printed on
 * them.
 */

/** What a shortcut may act on. */
interface KeyContext {
  readonly editor: Editor;
  readonly files?: FileActions | undefined;
}

/** One key, alone or with modifiers, and what it does. */
export interface Key {
  /**
   * Where the key is on an English keyboard (`event.code`). For a letter
   * with Ctrl or ⌘ that is also which letter is meant: `KeyZ` is Z.
   */
  readonly code: string;
  /** Pressed with Ctrl, or with ⌘ on a Mac. */
  readonly command?: boolean;
  /** Pressed with Shift (true) or without it (false). Left out, Shift makes no difference. */
  readonly shift?: boolean;
  /** Returns false if there was nothing to do it with; the key is then left to the browser. */
  readonly run: (context: KeyContext) => void | false;
}

/**
 * The keys that do one thing, or a thing and its opposite. Its id is also
 * the name of what the help page says of it, in the table of the
 * interface's text: a shortcut cannot be added without saying something.
 */
export interface Shortcut {
  readonly id: keyof Strings["help"]["keys"];
  readonly keys: readonly Key[];
}

/** Shortcuts the help page lists under one heading, which the text table has under the section's id. */
export interface ShortcutSection {
  readonly id: keyof Strings["help"]["sections"];
  readonly shortcuts: readonly Shortcut[];
}

const onMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

/**
 * W, A, S and D move the selection in the plane of the screen: A and D to the
 * left and right, along whichever axis of the floor runs most nearly across
 * the screen, W and S up and down. To move a part towards the viewer or
 * away, the view is turned until that way lies across the screen.
 *
 * With nothing selected the same keys do the same to the floor, and the
 * model with it: A and D slide it along that axis, W and S raise and lower it.
 */
const move =
  (direction: Exclude<Nudge, "forward" | "back">) =>
  ({ editor }: KeyContext) => {
    if (editor.document.selection.size > 0) editor.nudge(direction);
    else editor.slideFloor(direction);
  };

const backspace: Key = { code: "Backspace", run: ({ editor }) => editor.deleteSelection() };
const del: Key = { code: "Delete", run: ({ editor }) => editor.deleteSelection() };

const t = strings.help;

const table = [
  {
    id: "file",
    shortcuts: [
      {
        id: "open",
        keys: [{ code: "KeyO", command: true, run: ({ files }) => (files ? void files.open() : false) }],
      },
      {
        id: "save",
        keys: [{ code: "KeyS", command: true, shift: false, run: ({ files }) => (files ? void files.save() : false) }],
      },
      {
        id: "saveAs",
        keys: [{ code: "KeyS", command: true, shift: true, run: ({ files }) => (files ? void files.saveAs() : false) }],
      },
      {
        id: "exportImage",
        keys: [
          {
            code: "KeyE",
            command: true,
            // Without a model there is nothing to make a picture of, and the key is left to the browser.
            run: ({ editor }) => (editor.document.parts.length > 0 ? editor.showExport(true) : false),
          },
        ],
      },
    ],
  },
  {
    id: "edit",
    shortcuts: [
      {
        id: "undo",
        keys: [{ code: "KeyZ", command: true, shift: false, run: ({ editor }) => editor.undo() }],
      },
      {
        id: "redo",
        keys: [
          { code: "KeyZ", command: true, shift: true, run: ({ editor }) => editor.redo() },
          { code: "KeyY", command: true, run: ({ editor }) => editor.redo() },
        ],
      },
      {
        id: "duplicate",
        keys: [{ code: "KeyD", command: true, run: ({ editor }) => editor.duplicate() }],
      },
      {
        id: "group",
        keys: [{ code: "KeyG", command: true, shift: false, run: ({ editor }) => editor.group() }],
      },
      {
        id: "ungroup",
        keys: [{ code: "KeyG", command: true, shift: true, run: ({ editor }) => editor.ungroup() }],
      },
      {
        id: "selectAll",
        keys: [{ code: "KeyA", command: true, run: ({ editor }) => editor.selectAll() }],
      },
      {
        id: "delete",
        // The key people reach for comes first: a Mac's keyboard has ⌫ where others have Delete.
        keys: onMac ? [backspace, del] : [del, backspace],
      },
      {
        id: "cancel",
        keys: [{ code: "Escape", run: ({ editor }) => editor.cancel() }],
      },
    ],
  },
  {
    // The arrows turn; the letters around W move. As in other brick editors.
    id: "move",
    shortcuts: [
      {
        id: "turn",
        keys: [
          { code: "ArrowLeft", run: ({ editor }) => editor.turn(1) },
          { code: "ArrowRight", run: ({ editor }) => editor.turn(-1) },
        ],
      },
      {
        id: "tip",
        keys: [
          { code: "ArrowUp", run: ({ editor }) => editor.tip(1) },
          { code: "ArrowDown", run: ({ editor }) => editor.tip(-1) },
        ],
      },
      {
        id: "move",
        keys: [
          { code: "KeyA", run: move("left") },
          { code: "KeyD", run: move("right") },
        ],
      },
      {
        id: "lift",
        keys: [
          { code: "KeyW", run: move("up") },
          { code: "KeyS", run: move("down") },
          { code: "PageUp", run: ({ editor }) => editor.nudge("up") },
          { code: "PageDown", run: ({ editor }) => editor.nudge("down") },
        ],
      },
    ],
  },
  {
    id: "steps",
    shortcuts: [
      {
        id: "step",
        keys: [
          { code: "BracketLeft", shift: false, run: ({ editor }) => editor.stepBy(-1) },
          { code: "BracketRight", shift: false, run: ({ editor }) => editor.stepBy(1) },
        ],
      },
      {
        id: "stepEnds",
        keys: [
          { code: "BracketLeft", shift: true, run: ({ editor }) => editor.goToStep(1) },
          { code: "BracketRight", shift: true, run: ({ editor }) => editor.goToStep(editor.document.lastStep) },
        ],
      },
    ],
  },
  {
    id: "help",
    shortcuts: [
      {
        id: "help",
        keys: [{ code: "F1", run: ({ editor }) => editor.showHelp(true) }],
      },
    ],
  },
] as const satisfies readonly ShortcutSection[];

export type ShortcutId = (typeof table)[number]["shortcuts"][number]["id"];

export const SHORTCUTS: readonly ShortcutSection[] = table;

const ALL: readonly Shortcut[] = SHORTCUTS.flatMap((section) => section.shortcuts);

/** The letter a shortcut with Ctrl or ⌘ is named for, in lower case; none for any other key. */
function letterOf(key: Key): string | null {
  const letter = key.command ? /^Key([A-Z])$/.exec(key.code)?.[1] : undefined;
  return letter?.toLowerCase() ?? null;
}

/**
 * Whether a pressed key is the key of a shortcut, modifiers aside.
 *
 * A letter shortcut is the key that types its letter. If the pressed key
 * types some other Latin letter, it is another key, even if it sits where
 * the letter is on an English keyboard. If it types no Latin letter, the
 * keyboard has none there, and the place is all there is to go by.
 */
function isKey(key: Key, event: Pick<KeyboardEvent, "code" | "key">): boolean {
  const letter = letterOf(key);
  if (letter === null) return key.code === event.code;
  // A key event made up for a test may have no `key` at all.
  const typed = /^[a-z]$/i.test(event.key ?? "") ? event.key.toLowerCase() : null;
  return typed === null ? key.code === event.code : typed === letter;
}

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
      if (!isKey(key, event) || (key.command ?? false) !== command) continue;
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
  BracketLeft: "[",
  BracketRight: "]",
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

/** The pages the help is divided into, so that no one of them is too much to take in. */
export type HelpTabId = keyof Strings["help"]["tabs"];

export interface HelpTab {
  readonly id: HelpTabId;
  readonly title: string;
  readonly sections: readonly HelpSection[];
  /** Something to say beneath the sections, about all of them. */
  readonly note?: string;
}

/**
 * Everything the help lists, a page at a time: what the keyboard does to the
 * model, what the mouse does in the 3D view, and what there is to know about
 * the rest of the interface. In the language of the interface at the time it
 * is asked for.
 */
export function helpTabs(mac = onMac): HelpTab[] {
  const shift = mac ? "⇧ " : "Shift + ";
  const alt = mac ? "⌥ " : "Alt + ";
  const m = t.mouse;
  const keys = (section: ShortcutSection): HelpSection => ({
    title: t.sections[section.id],
    rows: section.shortcuts.map((shortcut) => ({
      label: t.keys[shortcut.id],
      keys: shortcut.keys.map((key) => keyText(key, mac)),
    })),
  });
  // The key that puts the help up is about the interface, not about the model.
  const aboutHelp = (section: ShortcutSection) => section.id === "help";
  return [
    {
      id: "keyboard",
      title: t.tabs.keyboard,
      sections: SHORTCUTS.filter((section) => !aboutHelp(section)).map(keys),
      note: t.layoutNote,
    },
    {
      id: "mouse",
      title: t.tabs.mouse,
      sections: [
        {
          title: t.sections.mouse,
          rows: [
            { label: m.place, keys: [m.dragFromCatalog] },
            { label: m.select, keys: [m.click] },
            { label: m.selectMore, keys: [shift + m.click] },
            { label: m.move, keys: [m.dragPart] },
            { label: m.slide, keys: [m.dragHandle] },
            { label: m.turnMode, keys: [m.clickSelected] },
            { label: m.turn, keys: [m.dragRing] },
            { label: m.turnSteps, keys: [shift + m.dragRing] },
            { label: m.marquee, keys: [m.dragEmpty] },
            { label: m.menu, keys: [m.rightClick] },
            { label: m.orbit, keys: [m.rightDrag, alt + m.drag] },
            { label: m.pan, keys: [m.middleDrag, shift + m.rightDrag] },
            { label: m.zoom, keys: [m.wheel] },
          ],
        },
      ],
    },
    {
      id: "general",
      title: t.tabs.general,
      sections: [
        {
          title: t.sections.tree,
          rows: [
            { label: m.treeToggle, keys: [m.clickGroup] },
            { label: m.treeRename, keys: [m.doubleClickGroup] },
            { label: m.menu, keys: [m.rightClick] },
          ],
        },
        {
          title: t.sections.timeline,
          rows: [
            { label: m.goToStep, keys: [m.clickStep] },
            { label: m.moveToStep, keys: [m.dragToStep] },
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
        ...SHORTCUTS.filter(aboutHelp).map(keys),
      ],
    },
  ];
}

/** Every section of the help, whichever page it is on. */
export function helpSections(mac = onMac): HelpSection[] {
  return helpTabs(mac).flatMap((tab) => tab.sections);
}
