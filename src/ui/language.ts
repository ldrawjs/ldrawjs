import { createContext, createSignal, type Accessor } from "solid-js";

import { loadStrings, type Strings } from "./strings";
import { en } from "./strings/en";

/** One language the interface can be in. */
interface Language {
  /** What the language calls itself: that is how it is listed, whatever language the list is read in. */
  readonly name: string;
  /** The way its writing runs: the whole interface is laid out to match. */
  readonly direction: "ltr" | "rtl";
  /**
   * Fetches the language's table of text. Each table is a file of its own,
   * downloaded when its language is first wanted: nobody uses more than one
   * or two of them, and together they are larger than the rest of the
   * interface's own code. English is the exception: it is part of the app,
   * as what the interface falls back on.
   */
  load(): Promise<Strings>;
}

/**
 * The languages the interface has, by their codes (the first part of a
 * locale such as "he-IL"). A new language is a table of its own in
 * `strings/` and a line here.
 */
export const LANGUAGES = {
  en: { name: "English", direction: "ltr", load: () => Promise.resolve(en) },
  de: { name: "Deutsch", direction: "ltr", load: () => import("./strings/de").then((table) => table.de) },
  es: { name: "Español", direction: "ltr", load: () => import("./strings/es").then((table) => table.es) },
  fr: { name: "Français", direction: "ltr", load: () => import("./strings/fr").then((table) => table.fr) },
  it: { name: "Italiano", direction: "ltr", load: () => import("./strings/it").then((table) => table.it) },
  nl: { name: "Nederlands", direction: "ltr", load: () => import("./strings/nl").then((table) => table.nl) },
  pl: { name: "Polski", direction: "ltr", load: () => import("./strings/pl").then((table) => table.pl) },
  // As written in Brazil, also for a browser that asks for Portugal's: closer than English.
  pt: { name: "Português (Brasil)", direction: "ltr", load: () => import("./strings/pt").then((table) => table.pt) },
  ru: { name: "Русский", direction: "ltr", load: () => import("./strings/ru").then((table) => table.ru) },
  he: { name: "עברית", direction: "rtl", load: () => import("./strings/he").then((table) => table.he) },
  ar: { name: "العربية", direction: "rtl", load: () => import("./strings/ar").then((table) => table.ar) },
  ja: { name: "日本語", direction: "ltr", load: () => import("./strings/ja").then((table) => table.ja) },
  ko: { name: "한국어", direction: "ltr", load: () => import("./strings/ko").then((table) => table.ko) },
  // Simplified characters, also for a browser that asks for traditional ones: closer than English.
  zh: { name: "简体中文", direction: "ltr", load: () => import("./strings/zh").then((table) => table.zh) },
} as const satisfies Record<string, Language>;

export type LanguageId = keyof typeof LANGUAGES;

export const LANGUAGE_IDS = Object.keys(LANGUAGES) as LanguageId[];

/** The language of last resort: the one the interface was written in, and the one that needs no fetching. */
const FALLBACK: LanguageId = "en";

/** A convenience for this browser only; the app is the same without it. */
const STORAGE_KEY = "ldrawjs.language";

/** Codes that browsers still send for a language that has had another since. */
const OLD_CODES: Readonly<Record<string, string>> = { iw: "he" };

/** The language of a locale ("he-IL", "en_GB"), if the interface has it. */
function languageOf(locale: unknown): LanguageId | null {
  if (typeof locale !== "string") return null;
  const code = locale.trim().toLowerCase().split(/[-_]/)[0] ?? "";
  const id = OLD_CODES[code] ?? code;
  return LANGUAGE_IDS.find((candidate) => candidate === id) ?? null;
}

/**
 * The language to start in: the one chosen here before, or failing that the
 * first of the user's own languages (in their order of preference) that the
 * interface has, or failing that English.
 */
export function pickLanguage(stored: unknown, preferred: readonly string[]): LanguageId {
  const chosen = languageOf(stored);
  if (chosen) return chosen;
  for (const locale of preferred) {
    const language = languageOf(locale);
    if (language) return language;
  }
  return FALLBACK;
}

function store(language: LanguageId): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, language);
  } catch {
    // The choice is simply not remembered.
  }
}

/**
 * Puts the interface into a language whose table is at hand: its text, and
 * on the page itself the language and the direction of writing, which the
 * stylesheet and the browser lay everything out by.
 */
function show(id: LanguageId, table: Strings): void {
  loadStrings(table);
  const root = globalThis.document?.documentElement;
  if (!root) return;
  root.lang = id;
  root.dir = LANGUAGES[id].direction;
}

/** Fetches a language's table and puts the interface into it. Rejects, changing nothing, if it cannot be fetched. */
export async function applyLanguage(id: LanguageId): Promise<void> {
  show(id, await LANGUAGES[id].load());
}

/**
 * Puts the interface into the language for this browser, as `pickLanguage`
 * has it, and says which that was. If its table cannot be fetched the
 * interface stays in English: a language is not worth failing to start over.
 */
export async function startLanguage(): Promise<LanguageId> {
  let stored: string | null = null;
  try {
    stored = globalThis.localStorage?.getItem(STORAGE_KEY) ?? null;
  } catch {
    // Storage that is blocked: go by the browser's languages.
  }
  const browser = globalThis.navigator;
  const wanted = pickLanguage(stored, browser?.languages ?? (browser?.language ? [browser.language] : []));
  try {
    await applyLanguage(wanted);
    return wanted;
  } catch (error) {
    console.error(error);
    return FALLBACK;
  }
}

/** The language of the interface, and the way the interface changes it. */
export interface LanguageControl {
  readonly language: Accessor<LanguageId>;
  /** The language this very moment: signals only catch up after a flush. */
  current(): LanguageId;
  /**
   * Changes the language, once its table has been fetched. Rejects, with the
   * interface as it was, if it cannot be.
   */
  set(language: LanguageId): Promise<void>;
}

export const LanguageContext = createContext<LanguageControl>();

/**
 * `start` is the language the interface is already in: `main.tsx` applies it
 * before anything is drawn, so that the app does not start in one language
 * and jump to another.
 */
export function createLanguage(start: LanguageId): LanguageControl {
  let now = start;
  /** The language asked for last. It is the one to end up in, however the fetches come back. */
  let wanted = start;
  const [language, setLanguage] = createSignal(now);

  return {
    language,
    current: () => now,
    set: async (next) => {
      wanted = next;
      if (next === now) return;
      let table: Strings;
      try {
        table = await LANGUAGES[next].load();
      } catch (error) {
        // Nothing has changed: what is wanted is again what is shown.
        if (wanted === next) wanted = now;
        throw error;
      }
      // Another language was chosen while this one was on its way.
      if (wanted !== next) return;
      now = next;
      show(next, table);
      store(next);
      setLanguage(next);
    },
  };
}
