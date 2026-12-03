// The cat distribution system: a window in the middle of VS Code's with a vending machine of cats
// (machine.ts). The vending machine in the 🐈‍⬛'s menu opens it; its X, Esc or a click outside closes it.
// Its button buys a cat: the cat's slot lights up and shows it, and the button is off for a moment. While none can be bought, hovering the
// button says why, in a tooltip.
import type { CatDef } from '../world/cat';
import type { Machine } from '../world/machine';
import { coatOf } from '../world/coats';
import { coinsText, type Wallet } from '../world/wallet';
import { DISTRIBUTION_H, DISTRIBUTION_W, distributionHit, paintDistribution, type MachineLook } from './distribution-art';
import { centredPopup, paintCanvas, spritePoint } from './popup';
import { shimmerFrame } from './shine';
import type { Tooltip } from './tooltip';

const REREAD_MS = 1000; // how often it looks again at the machine and the wallet while open
const PAUSE_MS = 1000; // how long the button is off after a cat is bought, so a double click buys just one

export class DistributionPanel {
  readonly popup = centredPopup('pixel-cat-distribution');
  private readonly canvas = document.createElement('canvas');
  private bought: { slot: number; cat: CatDef } | null = null; // the last one, since it was opened
  private look: MachineLook | null = null;
  private why: string | null = null; // why no cat can be bought
  private paused = false; // the button is, for PAUSE_MS
  private readAt = -Infinity;
  private drawn = '';
  private mouse: MouseEvent | null = null; // over the panel

  /** `pixels`: from the Renderer. */
  constructor(
    private readonly wallet: Wallet,
    private readonly machine: Machine,
    private readonly pixels: () => { px: number; dpr: number },
    private readonly tooltip: Tooltip
  ) {
    this.canvas.setAttribute('role', 'img');
    this.popup.el.appendChild(this.canvas);
    this.canvas.addEventListener('click', (e) => {
      const hit = this.hit(e);
      if (hit === 'close') this.popup.close();
      if (hit === 'buy' && !this.paused) this.buy();
      this.readAt = -Infinity; // show it at once
    });
    this.canvas.addEventListener('mousemove', (e) => {
      this.mouse = e;
      this.updateTooltip();
    });
    this.canvas.addEventListener('mouseleave', () => {
      this.mouse = null;
      this.updateTooltip();
    });
  }

  show(): void {
    this.popup.show();
    this.bought = null;
    this.readAt = -Infinity;
    this.drawn = '';
  }

  private buy(): void {
    const bought = this.machine.buy();
    if (!bought) return;
    this.bought = bought;
    this.paused = true;
    setTimeout(() => {
      this.paused = false;
      this.readAt = -Infinity; // show it at once
    }, PAUSE_MS);
  }

  private hit(e: MouseEvent): ReturnType<typeof distributionHit> {
    const { x, y } = spritePoint(e, this.pixels());
    return distributionHit(x, y);
  }

  // Over the button while no cat can be bought: why.
  private updateTooltip(): void {
    const m = this.popup.isOpen ? this.mouse : null;
    if (m && this.why && this.hit(m) === 'buy') this.tooltip.show(this.why, m.clientX, m.clientY);
    else this.tooltip.hide();
  }

  /** Redraws it if it is open and anything shown has changed. Called every animation frame. */
  frame(now: number): void {
    if (!this.popup.isOpen) return this.updateTooltip();
    const { bought } = this;
    if (!this.look || now - this.readAt >= REREAD_MS) {
      this.why = this.machine.whyNot();
      this.look = { coins: this.wallet.coins(), slots: this.machine.slots(), bought, canBuy: !this.why && !this.paused };
      this.readAt = now;
      this.updateTooltip();
    }
    const { look } = this;
    const { px, dpr } = this.pixels();
    const t = now / 1000;
    const key = `${px}|${dpr}|${JSON.stringify(look)}|${bought?.cat.shine ? shimmerFrame(t) : ''}`;
    if (key === this.drawn) return;
    this.drawn = key;
    paintCanvas(this.canvas, DISTRIBUTION_W, DISTRIBUTION_H, { px, dpr }, (paint) => paintDistribution(paint, look, t));
    const cats = look.slots.filter(Boolean).length;
    const news = bought ? `; new: ${bought.cat.name}, ${coatOf(bought.cat.coat).name}` : '';
    this.canvas.setAttribute('aria-label', `Cat distribution system: you have ${coinsText(look.coins)}; cats to buy: ${cats}${news}`);
  }
}
