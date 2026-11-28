/**
 * Keeps a copy of the open model in the browser, so that closing the tab or
 * a crash does not lose work. It is a safety net, not a place to keep
 * models: there is one copy, of whatever was open last.
 */

import type { Editor } from "./editor";

const DATABASE = "studio";
const STORE = "autosave";
const KEY = "model";
/** How long after the last change the copy is written. */
const DELAY_MS = 400;

interface Saved {
  readonly name: string;
  readonly text: string;
  /** Whether the model had changes that were not in its file. */
  readonly modified: boolean;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const database = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = work(database.transaction(STORE, mode).objectStore(STORE));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    database.close();
  }
}

/**
 * Brings back the model that was open last time, then keeps the copy up to
 * date as the model changes. Returns a function that stops it.
 *
 * `onNothingToRestore` is called when there was no model to bring back: a
 * first visit, or a browser that will not let the page store anything.
 *
 * Failures are logged and otherwise ignored: a browser that refuses storage
 * (private windows sometimes do) must not stop the editor from working.
 */
export function startAutosave(editor: Editor, onNothingToRestore: () => void = () => {}): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  let restored = false;
  let unsubscribe = () => {};

  const save = () => {
    clearTimeout(timer);
    timer = undefined;
    const document = editor.document;
    const record: Saved = { name: document.name, text: editor.modelText(), modified: document.isModified };
    // An empty model that is not waiting to be saved is nothing worth keeping.
    const work =
      document.parts.length === 0 && !document.isModified
        ? run("readwrite", (store) => store.delete(KEY))
        : run("readwrite", (store) => store.put(record, KEY));
    work.catch((error: unknown) => console.warn("autosave failed", error));
  };
  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(save, DELAY_MS);
  };
  // Do not wait out the delay when the page is being put away.
  const onHide = () => {
    if (document.visibilityState === "hidden" && timer !== undefined) save();
  };

  run<Saved | undefined>("readonly", (store) => store.get(KEY))
    .then((saved) => {
      // Only into an untouched editor: never over something the user has already started.
      if (stopped || !saved || editor.document.parts.length > 0 || editor.document.isModified) return;
      editor.restoreModel(saved.name, saved.text, !saved.modified);
      restored = true;
    })
    .catch((error: unknown) => console.warn("autosave could not be read", error))
    .finally(() => {
      if (stopped) return;
      if (!restored) onNothingToRestore();
      unsubscribe = editor.document.subscribe(schedule);
      document.addEventListener("visibilitychange", onHide);
    });

  return () => {
    stopped = true;
    clearTimeout(timer);
    unsubscribe();
    document.removeEventListener("visibilitychange", onHide);
  };
}
