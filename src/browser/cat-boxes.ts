// The cat boxes panel: every cat in its box, wherever it is roaming, floating in the middle of
// the window. The box in the 🐈‍⬛'s menu opens it; its X, Esc or a click outside closes it.
// Clicking a cat's box shuts it in (packed: it does not roam) or lets it out again. A cat with all its
// hearts has a little house beside its box: clicking that asks, on an adoption paper, whether to give it
// up for adoption (Confirm does it, anything else doesn't): it leaves for good, for catcoins. It reads the
// collection (catBoxes), shared by every window, so all windows show the same, and it keeps up
// with meals eaten, boxes shut and cats adopted in other windows, and with hunger growing by itself.
import { catBoxes, FISH, HEARTS, type CatBox } from '../world/boxes';
import type { Clock } from '../world/clock';
import { BOXES, type Collection } from '../world/collection';
import { coinsText, type Wallet } from '../world/wallet';
import { onAdoptionConfirm, paintAdoption } from './adoption-art';
import { closeAt } from './room-art';
import { boxAt, boxMiddle, columnsFor, lookKey, onHouse, paintPanel, panelSize } from './box-art';
import { centredPopup, MAX_WIDTH, paintCanvas, spritePoint } from './popup';
import type { Tooltip } from './tooltip';

const REREAD_MS = 1000; // how often it reads the collection again while open
const MAX_COLS = 5;

export class CatBoxes {
  readonly popup = centredPopup('pixel-cat-boxes');
  private readonly canvas = document.createElement('canvas');
  private boxes: CatBox[] = [];
  private readAt = -Infinity;
  private drawn = '';
  private cols = 1;
  private mouse: { x: number; y: number; clientX: number; clientY: number } | null = null; // over the panel (x, y in sprite px)
  private adopting: string | null = null; // the id of the cat whose adoption paper is up
  private paperTurned = false; // the last click put the paper up, or away

  /** `px`: device pixels per sprite pixel; `dpr`: device pixels per CSS pixel (both from the Renderer). */
  constructor(
    private readonly collection: Collection,
    private readonly wallet: Wallet,
    private readonly clock: Clock,
    private readonly pixels: () => { px: number; dpr: number },
    private readonly tooltip: Tooltip
  ) {
    this.canvas.setAttribute('role', 'img');
    this.popup.el.appendChild(this.canvas);
    this.canvas.addEventListener('click', (e) => {
      if (e.detail > 1 && this.paperTurned) return; // a double click's second, not meant for what is there now
      const before = this.adopting;
      const { x, y } = spritePoint(e, this.pixels());
      const { px } = this.pixels();
      this.clickAt(x, y, this.canvas.width / px, this.canvas.height / px);
      this.paperTurned = this.adopting !== before;
      this.readAt = -Infinity; // show it at once
    });
    this.canvas.addEventListener('mousemove', (e) => {
      this.mouse = { ...spritePoint(e, this.pixels()), clientX: e.clientX, clientY: e.clientY };
      this.updateTooltip();
    });
    this.canvas.addEventListener('mouseleave', () => {
      this.mouse = null;
      this.updateTooltip();
    });
  }

  /** Opens it, reading and drawing everything afresh. */
  show(): void {
    this.popup.show();
    this.adopting = null;
    this.readAt = -Infinity;
    this.drawn = '';
  }

  // A click at (x, y) on the panel, `width` x `height` (all sprite px).
  private clickAt(x: number, y: number, width: number, height: number): void {
    const paper = this.paper();
    if (paper) {
      // Its Confirm does it; a click anywhere else is a no.
      if (onAdoptionConfirm(x, y, boxMiddle(paper.i, this.cols), width, height)) this.wallet.add(this.collection.adopt(paper.box.id));
      this.adopting = null;
      return;
    }
    if (closeAt(x, y, width)) return this.popup.close();
    const i = boxAt(x, y, this.cols);
    const box = this.boxes[i];
    if (!box) return; // not a cat's box
    if (!box.reward || !onHouse(x, y, this.cols, i)) return this.collection.togglePacked(box.id);
    this.adopting = box.id;
    this.updateTooltip();
  }

  // The cat whose adoption paper is up, and where its box is; null if none is (or the cat has gone
  // meanwhile, from another window, or lost a heart).
  private paper(): { box: CatBox; reward: number; i: number } | null {
    const i = this.boxes.findIndex((b) => b.id === this.adopting);
    const box = this.boxes[i];
    return box?.reward ? { box, reward: box.reward, i } : null;
  }

  // The tooltip for the house under the mouse; none for anything else.
  private updateTooltip(): void {
    const m = this.popup.isOpen && !this.paper() ? this.mouse : null;
    const i = m ? boxAt(m.x, m.y, this.cols) : -1;
    if (m && this.boxes[i]?.reward && onHouse(m.x, m.y, this.cols, i)) this.tooltip.show('Ready for adoption', m.clientX, m.clientY);
    else this.tooltip.hide();
  }

  /** Redraws it if it is open and anything shown has changed. Called every animation frame. */
  frame(now: number): void {
    if (!this.popup.isOpen) return this.updateTooltip();
    if (now - this.readAt >= REREAD_MS) {
      this.boxes = catBoxes(this.collection.records(), this.clock);
      this.readAt = now;
      if (!this.paper()) this.adopting = null;
      this.updateTooltip(); // the house under the mouse may have come or gone
    }
    const { px, dpr } = this.pixels();
    const fit = Math.floor((window.innerWidth * MAX_WIDTH * dpr) / px);
    const cols = Math.min(MAX_COLS, columnsFor(fit));
    this.cols = cols;
    const t = now / 1000;
    const key = `${px}|${dpr}|${this.adopting}|${lookKey(this.boxes, cols, t)}`;
    if (key === this.drawn) return;
    this.drawn = key;
    this.paint(cols, t, px, dpr);
  }

  private paint(cols: number, t: number, px: number, dpr: number): void {
    const spare = Math.max(0, BOXES - this.boxes.length);
    const { width, height } = panelSize(this.boxes.length + spare, cols);
    const paper = this.paper();
    paintCanvas(this.canvas, width, height, { px, dpr }, (paint) => {
      paintPanel(paint, this.boxes, spare, cols, t, px);
      if (paper) paintAdoption(paint, paper.box.name, paper.box.coat, paper.reward, boxMiddle(paper.i, cols), width, height, px);
    });
    const label = paper ? `Adoption paper: ${paper.box.name} goes home with new owners, for ${coinsText(paper.reward)}. Confirm, Cancel` : this.boxes.map(describe).join('; ');
    this.canvas.setAttribute('aria-label', label);
  }
}

function describe(b: CatBox): string {
  return `${b.name}${b.packed ? ' (packed)' : ''}: trust ${b.halfHearts / 2} of ${HEARTS} hearts, ${b.fish} of ${FISH} fish${b.reward ? ', ready for adoption' : ''}`;
}
