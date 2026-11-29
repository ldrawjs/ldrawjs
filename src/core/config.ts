/**
 * Where the app finds the parts library: the files that `ldraw-to-glb`,
 * `part-thumbnails` and `part-connectors` generate. The app itself has no server-side code; it only
 * fetches these static files.
 *
 * The setting lives in `config.json` next to `index.html`, so the same build
 * can be pointed at a different host by editing one file.
 */
export interface AppConfig {
  /** Folder that holds the library files; always ends with a slash. */
  readonly libraryUrl: string;
  /**
   * A model to show when the app is opened with nothing to restore, as an
   * address relative to the page. Null to start with an empty model.
   */
  readonly defaultModel: string | null;
}

/** The URLs of everything in the library, for one configuration. */
export interface LibraryUrls {
  readonly catalog: string;
  readonly colors: string;
  part(id: string): string;
  thumbnail(id: string): string;
  /** The list of a part's connectors: its studs, the holes for them, and more. */
  connectors(id: string): string;
}

/** Checks the contents of `config.json` and fills in what can be inferred. */
export function parseConfig(json: unknown): AppConfig {
  if (typeof json !== "object" || json === null) {
    throw new Error("config.json must contain an object");
  }
  const { libraryUrl, defaultModel } = json as Record<string, unknown>;
  if (typeof libraryUrl !== "string" || libraryUrl.trim() === "") {
    throw new Error('config.json must set "libraryUrl" to the address of the parts library');
  }
  if (defaultModel !== undefined && defaultModel !== null && typeof defaultModel !== "string") {
    throw new Error('config.json: "defaultModel" must be the address of a model file, if it is set at all');
  }
  const trimmed = libraryUrl.trim();
  return {
    libraryUrl: trimmed.endsWith("/") ? trimmed : `${trimmed}/`,
    defaultModel: defaultModel?.trim() || null,
  };
}

export function libraryUrls(config: AppConfig): LibraryUrls {
  const base = config.libraryUrl;
  return {
    catalog: `${base}catalog.json`,
    colors: `${base}colors.json`,
    part: (id) => `${base}parts/${encodeURIComponent(id)}.glb`,
    thumbnail: (id) => `${base}thumbnails/${encodeURIComponent(id)}.png`,
    connectors: (id) => `${base}connectors/${encodeURIComponent(id)}.json`,
  };
}

/** Fetches and checks `config.json`. `url` is relative to the page. */
export async function loadConfig(url = "config.json"): Promise<AppConfig> {
  const response = await fetch(url, { cache: "no-cache" });
  if (!response.ok) {
    throw new Error(`cannot load ${url}: ${response.status} ${response.statusText}`);
  }
  return parseConfig(await response.json());
}
