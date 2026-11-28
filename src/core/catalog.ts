/**
 * The parts catalog: what `catalog.json` lists, and searching it.
 *
 * The whole catalog (about 24,000 parts) is held in memory and searched with
 * a plain scan, which takes a few milliseconds. There is no index and no
 * server behind it.
 */

/** One part the library offers. */
export interface CatalogPart {
  /** Part id, e.g. "3001". Also the name of its GLB and thumbnail files. */
  readonly id: string;
  /** e.g. "Brick 2 x 4". */
  readonly description: string;
  /** Index into `Catalog.categories`. */
  readonly category: number;
  /** Extra search terms, comma separated; often ids used by other catalogs. */
  readonly keywords: string;
  /** Printed: the description says "Pattern". */
  readonly pattern: boolean;
  /** A sticker, or a part with a sticker applied. */
  readonly sticker: boolean;
  /** An alias, a fixed-colour variant, or a piece not meant to be used alone. */
  readonly secondary: boolean;
  /** The description as a search sees it: normalised. */
  readonly searchName: string;
  /** Everything a search looks in: id, description and keywords, normalised. */
  readonly searchText: string;
}

export interface Catalog {
  /** In LDraw's own order: by description, sizes in numeric order. */
  readonly parts: readonly CatalogPart[];
  readonly categories: readonly string[];
  /** Old part ids that now go by another name: old -> new. */
  readonly aliases: ReadonlyMap<string, string>;
  /** The library release the catalog was built from, e.g. "2026-10". */
  readonly libraryUpdate: string | null;
}

/** Which kinds of part a search includes, beyond the plain ones. */
export interface Visibility {
  readonly patterns: boolean;
  readonly stickers: boolean;
  /** Aliases, fixed-colour variants and internal pieces. */
  readonly secondary: boolean;
}

export const DEFAULT_VISIBILITY: Visibility = { patterns: false, stickers: false, secondary: false };

export interface Query {
  /** Words that must all appear in the id, description or keywords. */
  readonly text: string;
  /** Index into `Catalog.categories`, or null for every category. */
  readonly category: number | null;
  readonly show: Visibility;
}

/**
 * Lower case, and sizes written the way people type them: "2 x 4" becomes
 * "2x4", so that either spelling in a search finds either spelling in a name.
 */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/(?<=\d)\s*x\s*(?=\d)/g, "x")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Names of other catalogs that label an id in the keywords ("BrickLink
 * 3626p01"). The id is worth finding; the label is not, and three of them
 * contain "brick", which would otherwise match half the library.
 */
const SOURCE_LABELS = /\b(?:bricklink|rebrickable|brickowl|brickset|peeron)\b/g;

function isShown(part: CatalogPart, show: Visibility): boolean {
  return (
    (show.patterns || !part.pattern) &&
    (show.stickers || !part.sticker) &&
    (show.secondary || !part.secondary)
  );
}

/**
 * The parts that match a query, best matches first and otherwise in catalog
 * order. From best to worst:
 *
 *   1. the id is exactly the text
 *   2. the id starts with the text
 *   3. the description starts with the text      ("technic axle" -> Technic Axle 4)
 *   4. the description contains the text as typed
 *   5. the description contains every word, in any order
 *   6. a word was only found in the keywords
 *
 * A part whose id is exactly the search text is always found, even when its
 * kind is hidden or it is in another category: typing a full id means
 * wanting that part.
 */
export function searchCatalog(catalog: Catalog, query: Query): CatalogPart[] {
  const text = normalize(query.text);
  const terms = text === "" ? [] : text.split(" ");

  const exact: CatalogPart[] = [];
  const idStarts: CatalogPart[] = [];
  const nameStarts: CatalogPart[] = [];
  const namePhrase: CatalogPart[] = [];
  const inName: CatalogPart[] = [];
  const inKeywords: CatalogPart[] = [];

  for (const part of catalog.parts) {
    if (terms.length > 0 && part.id === text) {
      exact.push(part);
      continue;
    }
    if (query.category !== null && part.category !== query.category) continue;
    if (!isShown(part, query.show)) continue;
    if (terms.length === 0) {
      inName.push(part);
      continue;
    }
    if (!terms.every((term) => part.searchText.includes(term))) continue;

    const name = part.searchName;
    if (part.id.startsWith(text)) idStarts.push(part);
    else if (name.startsWith(text)) nameStarts.push(part);
    else if (name.includes(text)) namePhrase.push(part);
    else if (terms.every((term) => name.includes(term))) inName.push(part);
    else inKeywords.push(part);
  }
  return [...exact, ...idStarts, ...nameStarts, ...namePhrase, ...inName, ...inKeywords];
}

/** How many parts each category has under the given visibility. */
export function countByCategory(catalog: Catalog, show: Visibility): number[] {
  const counts = new Array<number>(catalog.categories.length).fill(0);
  for (const part of catalog.parts) {
    if (isShown(part, show)) counts[part.category]!++;
  }
  return counts;
}

function column<T>(parts: Record<string, unknown>, name: string, check: (v: unknown) => v is T): T[] {
  const values = parts[name];
  if (!Array.isArray(values) || !values.every(check)) {
    throw new Error(`catalog.json: "parts.${name}" is missing or malformed`);
  }
  return values;
}

const isString = (v: unknown): v is string => typeof v === "string";
const isNumber = (v: unknown): v is number => typeof v === "number";

/** Checks the contents of `catalog.json` and builds the catalog. */
export function parseCatalog(json: unknown): Catalog {
  const root = (json ?? {}) as Record<string, unknown>;
  if (typeof root.parts !== "object" || root.parts === null) {
    throw new Error('catalog.json must contain "parts"');
  }
  const columns = root.parts as Record<string, unknown>;
  const ids = column(columns, "id", isString);
  const descriptions = column(columns, "description", isString);
  const categoryOf = column(columns, "category", isNumber);
  const keywords = column(columns, "keywords", isString);
  const flags = column(columns, "flags", isNumber);
  if ([descriptions, categoryOf, keywords, flags].some((c) => c.length !== ids.length)) {
    throw new Error("catalog.json: the part columns have different lengths");
  }
  if (!Array.isArray(root.categories) || !root.categories.every(isString)) {
    throw new Error('catalog.json must contain a "categories" list');
  }
  const categories: string[] = root.categories;

  // The file says which bit means what; a name it does not define matches nothing.
  const bits = (root.flags ?? {}) as Record<string, unknown>;
  const bit = (name: string) => (typeof bits[name] === "number" ? bits[name] : 0);
  const pattern = bit("pattern");
  const sticker = bit("sticker");
  const secondary = bit("internal") | bit("alias") | bit("physicalColour");

  const parts = ids.map((id, i): CatalogPart => {
    const category = categoryOf[i]!;
    if (!Number.isInteger(category) || category < 0 || category >= categories.length) {
      throw new Error(`catalog.json: part ${id} has an unknown category`);
    }
    const keywordText = normalize(normalize(keywords[i]!).replace(SOURCE_LABELS, ""));
    const searchName = normalize(descriptions[i]!);
    return {
      id,
      description: descriptions[i]!,
      category,
      keywords: keywordText,
      pattern: (flags[i]! & pattern) !== 0,
      sticker: (flags[i]! & sticker) !== 0,
      secondary: (flags[i]! & secondary) !== 0,
      searchName,
      searchText: `${normalize(id)} ${searchName} ${keywordText}`,
    };
  });

  const aliases = new Map<string, string>();
  for (const [from, to] of Object.entries((root.aliases ?? {}) as Record<string, unknown>)) {
    if (typeof to === "string") aliases.set(from, to);
  }

  return {
    parts,
    categories,
    aliases,
    libraryUpdate: typeof root.libraryUpdate === "string" ? root.libraryUpdate : null,
  };
}
