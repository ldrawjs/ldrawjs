/**
 * Opening and saving model files: the part of the editor that talks to the
 * browser about files.
 *
 * Where the browser lets a page keep hold of a file (Chrome and Edge do),
 * Save writes straight back to the file that was opened. Elsewhere, opening
 * goes through an ordinary file chooser and saving downloads a copy.
 */

import { createContext } from "solid-js";

import type { Editor, LoadReport } from "./editor";
import { strings } from "./strings";

export interface FileActions {
  newModel(): void;
  /** Asks the user for a file and opens it. */
  open(): Promise<void>;
  /** Opens a file the page was handed, as when one is dropped on the window. */
  openFile(file: File): Promise<void>;
  save(): Promise<void>;
  saveAs(): Promise<void>;
  /**
   * Shows the model the app is configured to open with, if there is one and
   * the editor is still untouched. For a first visit, when there is nothing
   * of the user's own to bring back.
   */
  openDefault(): Promise<void>;
}

/** The parts of the File System Access API used here; not every browser has them. */
interface PickerWindow {
  showOpenFilePicker?: (options?: object) => Promise<FileSystemFileHandle[]>;
  showSaveFilePicker?: (options?: object) => Promise<FileSystemFileHandle>;
}

const FILE_TYPES = [
  { description: "LDraw models", accept: { "application/x-ldraw": [".ldr", ".mpd", ".dat"] } },
];

/**
 * Whether a file is one this app opens, going by its name: an LDraw model,
 * or a Studio file, which is not opened but is answered with how to turn it
 * into one.
 */
export function isModelFile(name: string): boolean {
  return /\.(ldr|mpd|dat|io)$/i.test(name.trim());
}

/** The user closing a file dialog is not an error. */
function wasCancelled(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

/** Asks for a file with a plain file input, for browsers without a file picker. */
function chooseWithInput(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".ldr,.mpd,.dat";
    input.addEventListener("change", () => resolve(input.files?.[0] ?? null));
    input.addEventListener("cancel", () => resolve(null));
    input.click();
  });
}

/** Hands the text to the browser as a file to download. */
function download(name: string, text: string): void {
  downloadBlob(name, new Blob([text], { type: "application/x-ldraw" }));
}

/**
 * Saves something that is not a model: a picture of one. Where the browser
 * lets a page write files the user is asked where to; elsewhere it is
 * downloaded. Says which it was, or null if the user closed the dialog.
 */
export async function saveBlob(blob: Blob, name: string, description: string): Promise<"saved" | "downloaded" | null> {
  const pickers = window as unknown as PickerWindow;
  if (!pickers.showSaveFilePicker) {
    downloadBlob(name, blob);
    return "downloaded";
  }
  const extension = name.slice(name.lastIndexOf("."));
  try {
    const target = await pickers.showSaveFilePicker({
      suggestedName: name,
      types: [{ description, accept: { [blob.type]: [extension] } }],
    });
    const writable = await target.createWritable();
    await writable.write(blob);
    await writable.close();
    return "saved";
  } catch (error) {
    if (wasCancelled(error)) return null;
    throw error;
  }
}

function downloadBlob(name: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  // Give the download a moment to start before the address stops working.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** The model is always written as a single flat model, whatever it was read from. */
function ldrName(name: string): string {
  // `.io` is what a model that came out of Studio calls itself inside the file.
  return name.replace(/\.(mpd|dat|io)$/i, ".ldr");
}

function describe(report: LoadReport): string {
  const t = strings.files;
  const notes: string[] = [];
  if (report.mergedSubmodels > 0) notes.push(`${report.mergedSubmodels} ${t.submodelsMerged}`);
  if (report.droppedLines > 0) notes.push(`${report.droppedLines} ${t.linesDropped}`);
  if (report.unknownParts > 0) notes.push(`${report.unknownParts} ${t.partsUnknown}`);
  const summary = `${t.opened} ${report.name}: ${report.parts} ${t.parts}`;
  return notes.length > 0 ? `${summary} (${notes.join(", ")})` : summary;
}

export function createFileActions(editor: Editor): FileActions {
  const pickers = window as unknown as PickerWindow;
  /** The file Save writes to, when the browser lets us keep hold of one. */
  let handle: FileSystemFileHandle | null = null;

  /** True if it is all right to throw away the model that is open. */
  const mayDiscard = () => !editor.document.isModified || window.confirm(strings.files.discardChanges);

  const openText = async (name: string, text: string, from: FileSystemFileHandle | null) => {
    if (/\.io$/i.test(name)) return editor.setMessage(strings.files.studioFilesUnsupported);
    const report = await editor.loadModel(name, text);
    // A file whose sub-models were merged is no longer what was read. Saving
    // over it would destroy its structure, so Save must ask for a new place.
    handle = report.mergedSubmodels > 0 ? null : from;
    editor.setMessage(describe(report));
  };

  const write = async (target: FileSystemFileHandle) => {
    const writable = await target.createWritable();
    await writable.write(editor.modelText());
    await writable.close();
    handle = target;
    editor.markSaved(target.name);
    editor.setMessage(`${strings.files.saved} ${target.name}`);
  };

  const saveAs = async () => {
    const name = ldrName(editor.document.name);
    if (!pickers.showSaveFilePicker) {
      download(name, editor.modelText());
      editor.markSaved(name);
      editor.setMessage(`${strings.files.downloaded} ${name}`);
      return;
    }
    const target = await pickers.showSaveFilePicker({ suggestedName: name, types: FILE_TYPES });
    await write(target);
  };

  /** Runs a file operation, reporting anything that goes wrong other than the user cancelling. */
  const guarded = (operation: () => Promise<void>) => async () => {
    try {
      await operation();
    } catch (error) {
      if (wasCancelled(error)) return;
      console.error(error);
      editor.setMessage(`${strings.files.failed}: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  return {
    newModel: () => {
      if (!mayDiscard()) return;
      handle = null;
      editor.newModel();
      editor.setMessage("");
    },
    open: guarded(async () => {
      if (!mayDiscard()) return;
      if (pickers.showOpenFilePicker) {
        const [picked] = await pickers.showOpenFilePicker({ types: FILE_TYPES });
        if (!picked) return;
        const file = await picked.getFile();
        await openText(file.name, await file.text(), picked);
      } else {
        const file = await chooseWithInput();
        if (file) await openText(file.name, await file.text(), null);
      }
    }),
    openFile: (file) =>
      guarded(async () => {
        if (!mayDiscard()) return;
        await openText(file.name, await file.text(), null);
      })(),
    save: guarded(async () => {
      if (handle) await write(handle);
      else await saveAs();
    }),
    saveAs: guarded(saveAs),
    openDefault: async () => {
      const url = editor.library.defaultModelUrl;
      if (!url) return;
      try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
        const text = await response.text();
        // The user may have started on something while it was on its way.
        if (editor.document.parts.length > 0 || editor.document.isModified) return;
        await editor.loadModel(url.slice(url.lastIndexOf("/") + 1), text);
        handle = null;
      } catch (error) {
        // An example that fails to arrive is not worth an error message: the editor is simply empty.
        console.warn(`could not load the default model ${url}`, error);
      }
    },
  };
}

/** Provided once by the app shell, next to the editor. */
export const FilesContext = createContext<FileActions>();
