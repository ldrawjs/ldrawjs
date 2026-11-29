import { createStore } from "solid-js";

import { en, type Strings } from "./en";

export type { Strings } from "./en";

/**
 * Every piece of text the interface shows, in the language it is in now.
 * Kept in one place: components take their text from here, never write it
 * themselves, and that is what lets the interface be translated.
 *
 * It is a store, so that text changes on the page when the language does.
 * That works for text read where it is shown (`{t.title}` in JSX, or inside
 * a function called when the text is needed). A piece of text copied into a
 * constant beforehand stays in the language it was copied in: keep hold of a
 * part of the table (`const t = strings.help`), never of a text in it.
 *
 * The copy keeps the English table itself out of the store, which writes
 * into what it is given.
 */
const [strings, setStrings] = createStore<Strings>(structuredClone(en));

export { strings };

type Table = { [key: string]: string | Table };

/** Writes one table over another, text by text, so that parts of the table held elsewhere stay good. */
function copyInto(to: Table, from: Table): void {
  for (const [key, value] of Object.entries(from)) {
    if (typeof value === "string") to[key] = value;
    else copyInto(to[key] as Table, value);
  }
}

/** Puts the whole interface into the language of a table. See `language.ts` for choosing one. */
export function loadStrings(table: Strings): void {
  setStrings((draft) => copyInto(draft as Table, table as Table));
}
