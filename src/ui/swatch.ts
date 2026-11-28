import type { Color } from "../core";

/**
 * The CSS colour that fills a colour chip: the colour itself, see-through to
 * the degree the colour is, so that the chip's checkerboard shows through.
 */
export function swatchFill(color: Color): string {
  if (color.alpha === undefined) return color.value;
  const alpha = Math.round((color.alpha / 255) * 100) / 100;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.value.slice(i, i + 2), 16));
  return `rgb(${r} ${g} ${b} / ${alpha})`;
}
