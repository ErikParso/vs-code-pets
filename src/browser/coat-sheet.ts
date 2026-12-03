// The coat sheet (debug mode): every coat in every animation (coat-sheet-art.ts), in the middle of
// the window. The sheet button in the 🐈‍⬛'s menu opens it; Esc or a click outside closes it.
import { paintSheet, sheetFrames, sheetSize } from './coat-sheet-art';
import { centredPopup, paintCanvas } from './popup';

export class CoatSheet {
  readonly popup = centredPopup('pixel-cat-coat-sheet');
  private readonly canvas = document.createElement('canvas');
  private drawn = '';

  /** `pixels`: from the Renderer. */
  constructor(private readonly pixels: () => { px: number; dpr: number }) {
    this.popup.el.appendChild(this.canvas);
  }

  show(): void {
    this.popup.show();
    this.drawn = '';
  }

  /** Redraws it if it is open and anything has changed, frames too. Called every animation frame. */
  frame(): void {
    if (!this.popup.isOpen) return;
    const { px, dpr } = this.pixels();
    const t = performance.now() / 1000;
    const { frames, blink } = sheetFrames(t);
    const key = `${px}|${dpr}|${frames.join()}|${blink}`;
    if (key === this.drawn) return;
    this.drawn = key;
    const { width, height } = sheetSize();
    paintCanvas(this.canvas, width, height, { px, dpr }, (paint) => paintSheet(paint, px, t));
  }
}
