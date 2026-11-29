import { parseCatalog, type Catalog } from "./catalog";
import { parseColors, type ColorTable } from "./colors";
import { libraryUrls, loadConfig, type LibraryUrls } from "./config";

/**
 * The parts library the app runs against: where its files are, and the data
 * that is small enough to load up front.
 */
export interface Library {
  readonly urls: LibraryUrls;
  readonly colors: ColorTable;
  /** A model to show when there is nothing else to open; null for none. */
  readonly defaultModelUrl: string | null;
  /** Downloads the GLB of one part. Rejects if the part does not exist. */
  fetchPart(id: string): Promise<ArrayBuffer>;
  /**
   * Downloads the list of one part's connectors, as the file has it; see
   * `parseStuds`. Rejects if there is no such file: the library may be older
   * than the part.
   */
  fetchConnectors(id: string): Promise<unknown>;
  /**
   * The parts catalog. Downloaded the first time it is asked for, since it
   * is the one large data file and the 3D view does not need it.
   */
  loadCatalog(): Promise<Catalog>;
}

async function fetchOk(url: string): Promise<Response> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`cannot load ${url}: ${response.status} ${response.statusText}`);
  }
  return response;
}

/** Reads `config.json`, then the colour table from the library it points at. */
export async function loadLibrary(configUrl?: string): Promise<Library> {
  const config = await loadConfig(configUrl);
  const urls = libraryUrls(config);
  const colors = parseColors(await (await fetchOk(urls.colors)).json());
  let catalog: Promise<Catalog> | undefined;
  return {
    urls,
    colors,
    defaultModelUrl: config.defaultModel,
    fetchPart: async (id) => (await fetchOk(urls.part(id))).arrayBuffer(),
    fetchConnectors: async (id) => (await fetchOk(urls.connectors(id))).json(),
    loadCatalog: () => {
      if (!catalog) {
        catalog = fetchOk(urls.catalog)
          .then((response) => response.json())
          .then(parseCatalog);
        // A failed download is forgotten, so asking again tries again.
        catalog.catch(() => (catalog = undefined));
      }
      return catalog;
    },
  };
}
