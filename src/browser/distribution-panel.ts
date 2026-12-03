// The cat distribution system: a window in the middle of VS Code's with a vending machine of cats
// (machine.ts). The vending machine in the 🐈‍⬛'s menu opens it; its X, Esc or a click outside closes it.
// Its button buys a cat: the cat's slot lights up and shows it. While none can be bought, hovering the
// button says why, in a tooltip.
import type { CatDef } from '../world/cat';
import type { Machine } from '../world/machine';
import { coatOf } from '../world/coats';
import { coinsText, type Wallet } from '../world/wallet';
import { DISTRIBUTION_H, DISTRIBUTION_W, distributionHit, paintDistribution, type MachineLook } from './distribution-art';
import { centredPopup, paintCanvas, spritePoint } from './popup';
import { shimmerFrame } from './shine';
import type { Tooltip } from './tooltip';

export class DistributionPanel {
  readonly popup = centredPopup('pixel-cat-distribution');
  private readonly canvas = document.createElement('canvas');
  private bought: { slot: number; cat: CatDef } | null = null; // the last one, since it was opened
  private drawn = '';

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
      const { x, y } = spritePoint(e, this.pixels());
      const hit = distributionHit(x, y);
      if (hit === 'close') this.popup.close();
      else if (hit === 'buy') this.bought = this.machine.buy() ?? this.bought;
    });
    this.canvas.addEventListener('mousemove', (e) => {
      const { x, y } = spritePoint(e, this.pixels());
      const why = distributionHit(x, y) === 'buy' ? this.machine.whyNot() : null;
      if (why) this.tooltip.show(why, e.clientX, e.clientY);
      else this.tooltip.hide();
    });
    this.canvas.addEventListener('mouseleave', () => this.tooltip.hide());
  }

  show(): void {
    this.popup.show();
    this.bought = null;
    this.drawn = '';
  }

  /** Redraws it if it is open and anything shown has changed. Called every animation frame. */
  frame(now: number): void {
    if (!this.popup.isOpen) return;
    const { px, dpr } = this.pixels();
    const { bought } = this;
    const t = now / 1000;
    const look: MachineLook = { coins: this.wallet.coins(), slots: this.machine.slots(), bought, canBuy: !this.machine.whyNot() };
    const key = `${px}|${dpr}|${JSON.stringify(look)}|${bought?.cat.shine ? shimmerFrame(t) : ''}`;
    if (key === this.drawn) return;
    this.drawn = key;
    paintCanvas(this.canvas, DISTRIBUTION_W, DISTRIBUTION_H, { px, dpr }, (paint) => paintDistribution(paint, look, t));
    const cats = look.slots.filter(Boolean).length;
    const news = bought ? `; new: ${bought.cat.name}, ${coatOf(bought.cat.coat).name}` : '';
    this.canvas.setAttribute('aria-label', `Cat distribution system: you have ${coinsText(look.coins)}; cats to buy: ${cats}${news}`);
  }
}
