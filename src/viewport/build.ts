import { LineSegments2 } from "three/addons/lines/webgpu/LineSegments2.js";
import { Group, Mesh } from "three/webgpu";

import type { Look, MaterialLibrary } from "./materials";
import type { PartTemplate } from "./part-cache";

/**
 * One part as something to put in a scene: its surfaces and its edge lines,
 * in a colour and a look. The geometry is the template's, shared by every
 * copy of the part; each drawable remembers which piece of the template it
 * is (`userData.primitive`).
 */
export function buildPart(template: PartTemplate, materials: MaterialLibrary, color: number, look: Look): Group {
  const body = new Group();
  body.scale.setScalar(template.scale);
  for (const primitive of template.primitives) {
    const object =
      primitive.kind === "edges"
        ? new LineSegments2(primitive.geometry, materials.edge(primitive.slot, color, look))
        : new Mesh(primitive.geometry, materials.surface(primitive.slot, color, look));
    object.userData.primitive = primitive;
    body.add(object);
  }
  return body;
}
