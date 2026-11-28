/**
 * Colour slots: how a part file says which colour each piece of geometry
 * takes. The converter encodes the slot in the material's name.
 *
 *   ldraw:16          the colour the part is given
 *   ldraw:24          the edge colour that goes with it
 *   ldraw:4           a colour fixed in the part (prints, multi-colour parts)
 *   ldraw:4:edge      the edge colour that goes with a fixed colour
 *   ldraw:0x2FF8000   a fixed colour given directly as RGB
 */
export type Slot =
  | { readonly kind: "main" }
  | { readonly kind: "edge" }
  | { readonly kind: "fixed"; readonly code: number }
  | { readonly kind: "fixedEdge"; readonly code: number };

/** Reads a material name. Names that follow no convention count as the main colour. */
export function parseSlot(materialName: string): Slot {
  const match = /^ldraw:(0x[0-9a-fA-F]+|\d+)(:edge)?$/.exec(materialName);
  if (!match) return { kind: "main" };
  const code = Number(match[1]);
  const edge = match[2] !== undefined;
  if (code === 16) return { kind: edge ? "edge" : "main" };
  if (code === 24) return { kind: "edge" };
  return edge ? { kind: "fixedEdge", code } : { kind: "fixed", code };
}

/** The colour code a slot shows, on a part placed in `partColor`. */
export function slotColor(slot: Slot, partColor: number): { code: number; edge: boolean } {
  switch (slot.kind) {
    case "main":
      return { code: partColor, edge: false };
    case "edge":
      return { code: partColor, edge: true };
    case "fixed":
      return { code: slot.code, edge: false };
    case "fixedEdge":
      return { code: slot.code, edge: true };
  }
}
