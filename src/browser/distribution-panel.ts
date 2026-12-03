// The cat distribution system: a window in the middle of VS Code's that shows how many catcoins you
// have. The vending machine in the 🐈‍⬛'s menu opens it; its X, Esc or a click outside closes it.
import type { Wallet } from '../world/wallet';
import { coinsText, DISTRIBUTION_H, DISTRIBUTION_W, paintDistribution } from './distribution-art';
import { centredPopup, paintCanvas, spritePoint } from './popup';
import { closeAt } from './room-art';

export class DistributionPanel {
  readonly popup = centredPopup('pixel-cat-distribution');
  private readonly canvas = document.createElement('canvas');
  private drawn = '';

  /** `pixels`: from the Renderer. */
  constructor(
    private readonly wallet: Wallet,
    private readonly pixels: () => { px: number; dpr: number }
  ) {
    this.canvas.setAttribute('role', 'img');
    this.popup.el.appendChild(this.canvas);
    this.canvas.addEventListener('click', (e) => {
      const { x, y } = spritePoint(e, this.pixels());
      if (closeAt(x, y, DISTRIBUTION_W)) this.popup.close();
    });
  }

  show(): void {
    this.popup.show();
    this.drawn = '';
  }

  /** Redraws it if it is open and the balance has changed. Called every animation frame. */
  frame(): void {
    if (!this.popup.isOpen) return;
    const { px, dpr } = this.pixels();
    const coins = this.wallet.coins();
    const key = `${px}|${dpr}|${coins}`;
    if (key === this.drawn) return;
    this.drawn = key;
    paintCanvas(this.canvas, DISTRIBUTION_W, DISTRIBUTION_H, { px, dpr }, (paint) => paintDistribution(paint, coins));
    this.canvas.setAttribute('aria-label', `Cat distribution system: you have ${coinsText(coins)}`);
  }
}
