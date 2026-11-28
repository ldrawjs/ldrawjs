import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import {
  Box3,
  Vector3,
  type BufferGeometry,
  type LineSegments,
  type Material,
  type Mesh,
  type Object3D,
} from "three/webgpu";

import { parseSlot, type Slot } from "./slots";

/** One drawable piece of a part, in one colour slot. */
export type PartPrimitive =
  | { readonly kind: "surface"; readonly geometry: BufferGeometry; readonly slot: Slot }
  | { readonly kind: "edges"; readonly geometry: LineSegmentsGeometry; readonly slot: Slot };

/**
 * Rebuilds indexed line segments as the start and end point of every segment,
 * which is what lines drawn with a width need.
 */
function toWideLines(lines: BufferGeometry): LineSegmentsGeometry {
  const position = lines.getAttribute("position");
  const index = lines.getIndex();
  const count = index ? index.count : position.count;
  const points = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const vertex = index ? index.getX(i) : i;
    points[i * 3] = position.getX(vertex);
    points[i * 3 + 1] = position.getY(vertex);
    points[i * 3 + 2] = position.getZ(vertex);
  }
  return new LineSegmentsGeometry().setPositions(points);
}

/**
 * The geometry of one part, ready to be placed any number of times.
 * Every placement shares these buffers; only materials and position differ.
 */
export interface PartTemplate {
  /** Positions are stored as integers; this turns them into metres. */
  readonly scale: number;
  readonly primitives: readonly PartPrimitive[];
  /** The box around the part, in metres, relative to its origin. */
  readonly bounds: Box3;
}

function isDrawable(object: Object3D): object is Mesh | LineSegments {
  return "isMesh" in object || "isLineSegments" in object;
}

/** Loads part files once each and keeps their geometry for reuse. */
export class PartCache {
  readonly #fetchPart: (id: string) => Promise<ArrayBuffer>;
  readonly #loader = new GLTFLoader();
  readonly #templates = new Map<string, Promise<PartTemplate>>();

  constructor(fetchPart: (id: string) => Promise<ArrayBuffer>) {
    this.#fetchPart = fetchPart;
  }

  /** The template of a part. A failed load is forgotten, so it can be retried. */
  get(id: string): Promise<PartTemplate> {
    let template = this.#templates.get(id);
    if (!template) {
      template = this.#load(id);
      this.#templates.set(id, template);
      template.catch(() => this.#templates.delete(id));
    }
    return template;
  }

  dispose(): void {
    for (const template of this.#templates.values()) {
      template.then(
        (loaded) => loaded.primitives.forEach((primitive) => primitive.geometry.dispose()),
        () => {},
      );
    }
    this.#templates.clear();
  }

  async #load(id: string): Promise<PartTemplate> {
    const gltf = await this.#loader.parseAsync(await this.#fetchPart(id), "");
    // Only the default scene: a second one, if present, holds conditional lines.
    const scene = gltf.scene;
    scene.updateMatrixWorld(true);

    const primitives: PartPrimitive[] = [];
    let scale = 1;
    scene.traverse((object) => {
      if (!isDrawable(object)) return;
      // The converter writes one uniform scale, on the node that owns the mesh.
      scale = object.getWorldScale(new Vector3()).x;
      const material = object.material as Material;
      const slot = parseSlot(material.name);
      if ("isLineSegments" in object) {
        primitives.push({ kind: "edges", geometry: toWideLines(object.geometry), slot });
        object.geometry.dispose();
      } else {
        primitives.push({ kind: "surface", geometry: object.geometry, slot });
      }
      // The file's own materials are placeholders; the scene supplies real ones.
      material.dispose();
    });
    if (primitives.length === 0) throw new Error(`part ${id} has no geometry`);

    const bounds = new Box3();
    for (const primitive of primitives) {
      if (!primitive.geometry.boundingBox) primitive.geometry.computeBoundingBox();
      if (primitive.geometry.boundingBox) bounds.union(primitive.geometry.boundingBox);
    }
    bounds.min.multiplyScalar(scale);
    bounds.max.multiplyScalar(scale);
    return { scale, primitives, bounds };
  }
}
