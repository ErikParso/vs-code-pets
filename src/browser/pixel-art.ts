// Drawing in sprite pixels through a `Paint` function, so the same art can go on a canvas
// (popup.ts) or into an image. The cat boxes panel and the 🐈‍⬛'s menu are drawn this way.

/** Fills a w x h rectangle of sprite pixels at (x, y). */
export type Paint = (x: number, y: number, w: number, h: number, color: string) => void;

/** Paints pixel art `rows` at (x, y): `color` maps each character to a colour; '.' is see-through. */
export function paintRows(paint: Paint, rows: readonly string[], x: number, y: number, color: (ch: string, col: number) => string | undefined): void {
  rows.forEach((row, ry) => {
    for (let rx = 0; rx < row.length; rx++) {
      if (row[rx] === '.') continue;
      const c = color(row[rx], rx);
      if (c) paint(x + rx, y + ry, 1, 1, c);
    }
  });
}

const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; // 4x4

/** How far through a 4x4 pattern (x, y) is, 0..1: for mixing two colours. */
export const dither = (x: number, y: number) => DITHER[(y & 3) * 4 + (x & 3)] / 16;

/** Fills a rectangle with `colors` from top to bottom, dithered where two meet. */
export function shade(paint: Paint, x: number, y: number, w: number, h: number, colors: readonly string[]): void {
  for (let row = 0; row < h; row++) {
    const at = (row / Math.max(1, h - 1)) * (colors.length - 1);
    const i = Math.floor(at);
    const mix = Math.max(0, Math.min(0.999, (at - i - 0.5) * 2.2 + 0.5));
    const color = (col: number) => colors[Math.min(colors.length - 1, Math.floor(i + mix + dither(x + col, y + row) + 1 / 32))];
    // Pixels of one colour next to each other go in one rectangle.
    for (let col = 0, end = 1; col < w; col = end++) {
      while (end < w && color(end) === color(col)) end++;
      paint(x + col, y + row, end - col, 1, color(col));
    }
  }
}
