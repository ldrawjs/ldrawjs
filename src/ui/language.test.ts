import { createRoot, flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";

import { helpSections } from "./keyboard";
import { applyLanguage, createLanguage, LANGUAGE_IDS, LANGUAGES, pickLanguage, type LanguageControl } from "./language";
import { helpMenu, isCommand, isSubmenu } from "./menu";
import { strings } from "./strings";
import { en } from "./strings/en";
import { panelTitle } from "./workspace";

/** Every text of a table, by the path to it: "help.keys.open". */
function texts(table: object, path = ""): Map<string, string> {
  const found = new Map<string, string>();
  for (const [key, value] of Object.entries(table)) {
    const at = path === "" ? key : `${path}.${key}`;
    if (typeof value === "string") found.set(at, value);
    else for (const [inner, text] of texts(value as object, at)) found.set(inner, text);
  }
  return found;
}

// The text of the interface is shared by everything in this file: leave it in English.
afterEach(() => applyLanguage("en"));

/** Something that only fills in the two things the Help menu asks of the editor. */
const editor = { showHelp: () => {}, showAbout: () => {}, setMessage: () => {} } as never;

describe("the language the interface starts in", () => {
  it("is the first of the user's own languages that the interface has", () => {
    expect(pickLanguage(null, ["he-IL", "en-US"])).toBe("he");
    expect(pickLanguage(null, ["en-GB", "he"])).toBe("en");
    // A language the interface does not have is passed over for the next one.
    expect(pickLanguage(null, ["xx-XX", "he"])).toBe("he");
    expect(pickLanguage(null, ["HE_il"])).toBe("he");
    // The code browsers used for Hebrew before it was "he".
    expect(pickLanguage(null, ["iw"])).toBe("he");
    expect(pickLanguage(null, ["de-AT"])).toBe("de");
    expect(pickLanguage(null, ["fr-CA", "en"])).toBe("fr");
    expect(pickLanguage(null, ["es-419"])).toBe("es");
    expect(pickLanguage(null, ["ar-EG"])).toBe("ar");
    expect(pickLanguage(null, ["zh-Hans-CN"])).toBe("zh");
    expect(pickLanguage(null, ["zh-TW"])).toBe("zh");
    expect(pickLanguage(null, ["ja-JP"])).toBe("ja");
    expect(pickLanguage(null, ["ko-KR"])).toBe("ko");
    expect(pickLanguage(null, ["pt-BR"])).toBe("pt");
    expect(pickLanguage(null, ["pt-PT"])).toBe("pt");
    expect(pickLanguage(null, ["it-CH", "de"])).toBe("it");
    expect(pickLanguage(null, ["nl-BE"])).toBe("nl");
    expect(pickLanguage(null, ["pl"])).toBe("pl");
    expect(pickLanguage(null, ["ru-RU"])).toBe("ru");
  });

  it("is English when the interface has none of them", () => {
    expect(pickLanguage(null, ["xx-XX", "yy"])).toBe("en");
    expect(pickLanguage(null, [])).toBe("en");
  });

  it("is the one chosen here before, whatever the browser prefers", () => {
    expect(pickLanguage("en", ["he-IL"])).toBe("en");
    expect(pickLanguage("he", ["en-US"])).toBe("he");
    // Something stored that is not a language of the interface counts for nothing.
    expect(pickLanguage("xx", ["he-IL"])).toBe("he");
    expect(pickLanguage(7, ["en"])).toBe("en");
  });
});

describe("the translations", () => {
  it("say everything the English table says, and nothing else", async () => {
    const wanted = [...texts(en).keys()].sort();
    for (const id of LANGUAGE_IDS) {
      const translated = texts(await LANGUAGES[id].load());
      expect([...translated.keys()].sort(), id).toEqual(wanted);
      for (const [at, text] of translated) expect(text.trim(), `${id}: ${at}`).not.toBe("");
    }
  });

  it("call a new group by a name that ends in its number, so that the next one can count up", async () => {
    for (const id of LANGUAGE_IDS) expect((await LANGUAGES[id].load()).model.newGroup, id).toMatch(/\S 1$/);
  });
});

describe("changing the language", () => {
  /** Stands in for the browser's storage, which Node does not have. Returns what was stored. */
  function remember(): Map<string, string> {
    const stored = new Map<string, string>();
    const storage = {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => void stored.set(key, value),
    };
    Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });
    return stored;
  }

  function setup() {
    let language!: LanguageControl;
    const dispose = createRoot((dispose) => {
      language = createLanguage("en");
      return dispose;
    });
    return { language, dispose };
  }

  it("changes the text everywhere it is looked up, and is remembered", async () => {
    const stored = remember();
    const { language, dispose } = setup();
    // A part of the table held from before the change must follow it too.
    const held = strings.topBar.menus;
    expect(held.file).toBe("File");

    // The language's text is fetched first; until it is here nothing has changed.
    const changed = language.set("he");
    expect(language.current()).toBe("en");
    expect(held.file).toBe("File");
    await changed;
    flush();
    expect(language.current()).toBe("he");
    expect(language.language()).toBe("he");
    expect([...stored.values()]).toEqual(["he"]);
    expect(held.file).toBe("קובץ");
    expect(panelTitle("parts")).toBe("חלקים");
    expect(helpSections(false)[0]!.title).toBe("קובץ");
    expect(helpSections(false)[0]!.rows[0]!.label).toBe("פתיחת מודל");

    await language.set("en");
    flush();
    expect(held.file).toBe("File");
    expect(panelTitle("parts")).toBe("Parts");
    // Changing to another language left the English table as it was.
    expect(en.topBar.menus.file).toBe("File");
    dispose();
  });

  it("ends up in the language asked for last, however the fetches come back", async () => {
    remember();
    const { language, dispose } = setup();
    const first = language.set("he");
    const second = language.set("de");
    await Promise.all([first, second]);
    flush();
    expect(language.current()).toBe("de");
    expect(strings.topBar.menus.file).toBe("Datei");

    // Asking for the language it is in, while another is on its way, calls that one off.
    const third = language.set("he");
    await language.set("de");
    await third;
    expect(language.current()).toBe("de");
    expect(strings.topBar.menus.file).toBe("Datei");
    dispose();
  });

  it("is offered in the Help menu, each language under its own name", async () => {
    remember();
    const { language, dispose } = setup();
    const offered = () =>
      helpMenu(editor, language)
        .filter(isSubmenu)
        .find((item) => item.label === strings.topBar.help.language)!
        .items.filter(isCommand);

    expect(offered().map((item) => item.label)).toEqual(LANGUAGE_IDS.map((id) => LANGUAGES[id].name));
    expect(offered().filter((item) => item.checked).map((item) => item.label)).toEqual(["English"]);

    offered().find((item) => item.label === "עברית")!.run();
    await vi.waitFor(() => expect(language.current()).toBe("he"));
    flush();
    // The names of the languages stay as they were; the menu around them is in Hebrew now.
    expect(offered().filter((item) => item.checked).map((item) => item.label)).toEqual(["עברית"]);
    expect(strings.topBar.help.language).toBe("שפה");
    dispose();
  });
});
