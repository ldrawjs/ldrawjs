import { Color, Line2NodeMaterial, MeshStandardMaterial } from "three/webgpu";

import type { ColorTable, Finish } from "../core";
import { slotColor, type Slot } from "./slots";

/** How each finish is approximated: [metalness, roughness]. */
const SURFACE: Record<Finish, readonly [number, number]> = {
  solid: [0, 0.35],
  material: [0, 0.35],
  rubber: [0, 0.9],
  pearlescent: [0.3, 0.3],
  matteMetallic: [0.5, 0.6],
  metal: [0.5, 0.35],
  chrome: [0.6, 0.15],
};

/** Width of edge lines, in CSS pixels. */
const EDGE_WIDTH = 1.25;
const SELECTED_EDGE_WIDTH = 2.5;

/**
 * The state a part is drawn in: as usual, picked out because it is
 * selected, or see-through because it has not been placed yet.
 */
export type Look = "normal" | "selected" | "ghost";

/**
 * One material per LDraw colour and look, shared by every part that uses it,
 * so that the number of materials stays in the hundreds however large the
 * model is.
 */
export class MaterialLibrary {
  readonly #colors: ColorTable;
  readonly #surfaces = new Map<string, MeshStandardMaterial>();
  readonly #edges = new Map<string, Line2NodeMaterial>();
  readonly #highlight = new Color("#4c8dff");
  /** How many times their usual width edge lines are drawn at. */
  #edgeScale = 1;

  constructor(colors: ColorTable) {
    this.#colors = colors;
  }

  /** The colour selected parts are picked out in. */
  setHighlight(color: string): void {
    this.#highlight.set(color);
    for (const [key, material] of this.#surfaces) {
      if (key.endsWith(":selected")) material.emissive.copy(this.#highlight);
    }
    this.#edges.get("selected")?.color.copy(this.#highlight);
  }

  /**
   * Draws edge lines so many times their usual width. Their width is in
   * pixels of the screen, so a picture drawn larger than the screen shows it
   * needs them wider to look the same.
   */
  setEdgeScale(scale: number): void {
    this.#edgeScale = scale;
    for (const [key, material] of this.#edges) {
      material.linewidth = (key === "selected" ? SELECTED_EDGE_WIDTH : EDGE_WIDTH) * scale;
    }
  }

  /** The material for a surface in one colour slot of a part placed in `partColor`. */
  surface(slot: Slot, partColor: number, look: Look = "normal"): MeshStandardMaterial {
    const code = slotColor(slot, partColor).code;
    const key = `${code}:${look}`;
    let material = this.#surfaces.get(key);
    if (!material) {
      material = this.#createSurface(code, look);
      this.#surfaces.set(key, material);
    }
    return material;
  }

  /** The material for edge lines in one colour slot of a part placed in `partColor`. */
  edge(slot: Slot, partColor: number, look: Look = "normal"): Line2NodeMaterial {
    // Every selected part has the same edges, whatever its colour.
    const code = slotColor(slot, partColor).code;
    const key = look === "selected" ? "selected" : String(code);
    let material = this.#edges.get(key);
    if (!material) {
      // Lines with a real width: plain GPU lines are one device pixel wide,
      // which all but disappears on a high-density screen.
      material =
        look === "selected"
          ? new Line2NodeMaterial({
              name: "selected:edge",
              color: this.#highlight,
              linewidth: SELECTED_EDGE_WIDTH * this.#edgeScale,
            })
          : new Line2NodeMaterial({
              name: `ldraw:${code}:edge`,
              color: this.#colors.resolve(code).edge,
              linewidth: EDGE_WIDTH * this.#edgeScale,
            });
      this.#edges.set(key, material);
    }
    return material;
  }

  dispose(): void {
    for (const material of this.#surfaces.values()) material.dispose();
    for (const material of this.#edges.values()) material.dispose();
    this.#surfaces.clear();
    this.#edges.clear();
  }

  #createSurface(code: number, look: Look): MeshStandardMaterial {
    const color = this.#colors.resolve(code);
    const [metalness, roughness] = SURFACE[color.finish];
    const opacity = look === "ghost" ? 0.55 : (color.alpha ?? 255) / 255;
    const material = new MeshStandardMaterial({
      name: `ldraw:${code}${look === "normal" ? "" : `:${look}`}`,
      color: color.value,
      metalness,
      roughness,
      transparent: opacity < 1,
      opacity,
      // See-through parts must not hide what is behind them.
      depthWrite: opacity === 1,
      // Push surfaces back a touch so the edge lines lying on them win.
      polygonOffset: true,
      polygonOffsetFactor: 2,
      polygonOffsetUnits: 4,
    });
    if (look === "selected") {
      material.emissive.copy(this.#highlight);
      material.emissiveIntensity = 0.1;
    }
    return material;
  }
}
