// The cat boxes panel: every cat in its box, wherever it is roaming, floating in the middle of
// the window. The box in the 🐈‍⬛'s menu opens it; its X, Esc or a click outside closes it.
// Clicking a cat's box shuts it in (packed: it does not roam) or lets it out again. A box may have a
// button beside it (press); while it cannot be pressed yet, hovering it says why, in a tooltip. What
// can't be undone is asked first (ask), on a sign: Yes does it, anything else doesn't. It reads the
// collection (catBoxes), shared by every window, so all windows show the same, and it keeps up
// with meals eaten, boxes shut and steps taken in other windows, and with hunger growing by itself.
import { catBoxes, FISH, HEARTS, type CatBox } from '../world/boxes';
import type { Clock } from '../world/clock';
import { BOXES, type Collection } from '../world/collection';
import { closeAt } from './room-art';
import { boxAt, columnsFor, lookKey, onButton, onConfirmYes, paintConfirm, paintPanel, panelSize } from './box-art';
import { centredPopup, MAX_WIDTH, paintCanvas, spritePoint } from './popup';
import type { Tooltip } from './tooltip';

const REREAD_MS = 1000; // how often it reads the collection again while open
const MAX_COLS = 5;

/** Something it asks first: about which cat, and what a Yes does. */
interface Question {
  id: string; // the cat's
  text: string;
  yes: () => void;
}

export class CatBoxes {
  readonly popup = centredPopup('pixel-cat-boxes');
  private readonly canvas = document.createElement('canvas');
  private boxes: CatBox[] = [];
  private readAt = -Infinity;
  private drawn = '';
  private cols = 1;
  private mouse: { x: number; y: number; clientX: number; clientY: number } | null = null; // over the panel (x, y in sprite px)
  private question: Question | null = null; // what it is asking, if anything

  /** `px`: device pixels per sprite pixel; `dpr`: device pixels per CSS pixel (both from the Renderer). */
  constructor(
    private readonly collection: Collection,
    private readonly clock: Clock,
    private readonly pixels: () => { px: number; dpr: number },
    private readonly tooltip: Tooltip
  ) {
    this.canvas.setAttribute('role', 'img');
    this.popup.el.appendChild(this.canvas);
    this.canvas.addEventListener('click', (e) => {
      const { x, y } = spritePoint(e, this.pixels());
      const { px } = this.pixels();
      this.clickAt(x, y, this.canvas.width / px, this.canvas.height / px);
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
    this.question = null;
    this.readAt = -Infinity;
    this.drawn = '';
  }

  // A click at (x, y) on the panel, `width` x `height` (all sprite px).
  private clickAt(x: number, y: number, width: number, height: number): void {
    const asking = this.asking();
    if (asking) {
      // Its Yes does it; a click anywhere else is a no.
      if (onConfirmYes(x, y, asking.question.text, asking.i, this.cols, width, height)) asking.question.yes();
      this.question = null;
      return;
    }
    if (closeAt(x, y, width)) return this.popup.close();
    const i = boxAt(x, y, this.cols);
    const box = this.boxes[i];
    if (!box) return; // not a cat's box
    if (!box.button || !onButton(x, y, this.cols, i)) return this.collection.togglePacked(box.id);
    if (!box.button.why) this.press(box);
    this.updateTooltip();
  }

  // The button beside `box` is pressed. No kind of button does anything yet (ButtonKind, boxes.ts).
  private press(box: CatBox): void {}

  // Asks `text` about `box`'s cat, on a sign over the panel, before doing `yes`.
  private ask(box: CatBox, text: string, yes: () => void): void {
    this.question = { id: box.id, text, yes };
  }

  // What it is asking, and where the cat's box is; null if it is not asking (or the cat has
  // gone meanwhile, from another window).
  private asking(): { question: Question; i: number } | null {
    const { question } = this;
    const i = this.boxes.findIndex((b) => b.id === question?.id);
    return question && i >= 0 ? { question, i } : null;
  }

  // The tooltip for the button under the mouse: why it cannot be pressed yet; none for anything else.
  private updateTooltip(): void {
    const m = this.popup.isOpen && !this.asking() ? this.mouse : null;
    const i = m ? boxAt(m.x, m.y, this.cols) : -1;
    const why = m && this.boxes[i] && onButton(m.x, m.y, this.cols, i) ? this.boxes[i].button?.why : null;
    if (m && why) this.tooltip.show(why, m.clientX, m.clientY);
    else this.tooltip.hide();
  }

  /** Redraws it if it is open and anything shown has changed. Called every animation frame. */
  frame(now: number): void {
    if (!this.popup.isOpen) return this.updateTooltip();
    if (now - this.readAt >= REREAD_MS) {
      this.boxes = catBoxes(this.collection.records(), this.clock);
      this.readAt = now;
      this.updateTooltip(); // what it says may have changed (or the button come on)
    }
    const { px, dpr } = this.pixels();
    const fit = Math.floor((window.innerWidth * MAX_WIDTH * dpr) / px);
    const cols = Math.min(MAX_COLS, columnsFor(fit));
    this.cols = cols;
    const t = now / 1000;
    const key = `${px}|${dpr}|${this.question?.id}|${this.question?.text}|${lookKey(this.boxes, cols, t)}`;
    if (key === this.drawn) return;
    this.drawn = key;
    this.paint(cols, t, px, dpr);
  }

  private paint(cols: number, t: number, px: number, dpr: number): void {
    const spare = Math.max(0, BOXES - this.boxes.length);
    const { width, height } = panelSize(this.boxes.length + spare, cols);
    const asking = this.asking();
    paintCanvas(this.canvas, width, height, { px, dpr }, (paint) => {
      paintPanel(paint, this.boxes, spare, cols, t, px);
      if (asking) paintConfirm(paint, asking.question.text, asking.i, cols, width, height);
    });
    const label = asking ? `${asking.question.text} Yes, No` : this.boxes.map(describe).join('; ');
    this.canvas.setAttribute('aria-label', label);
  }
}

function describe(b: CatBox): string {
  return (
    `${b.name}${b.packed ? ' (packed)' : ''}: trust ${b.halfHearts / 2} of ${HEARTS} hearts, ${b.fish} of ${FISH} fish`
  );
}
