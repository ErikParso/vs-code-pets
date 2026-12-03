// A cat's frame in its coat, drawn in sprite pixels (pixel-art.ts): what the
// renderer builds its sprites from, and what the coat sheet (coat-sheet-art.ts) shows.
import { coatOf } from '../world/coats';
import type { CatFrame } from '../world/sprites';
import { paintRows, type Paint } from './pixel-art';

/** Paints `frame` in coat `coatId` (coats.ts), with the coat's sprite, at (x, y). */
export function paintCatFrame(paint: Paint, coatId: string, frame: CatFrame, x: number, y: number): void {
  const { sprite, letters } = coatOf(coatId).look;
  paintRows(paint, sprite.frame(frame), x, y, (ch) => letters[ch]);
}
