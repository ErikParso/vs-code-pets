// The cat distribution system, drawn in sprite pixels (pixel-art.ts): how many catcoins you have,
// beside a catcoin, on the brick wall of the room the boxes are kept in (room-art.ts).
import { paintRows, type Paint } from './pixel-art';
import { eachTextPixel, FONT_5X7, textWidth } from './pixel-font';
import { paintFrame, paintSigns, paintWall, ROOM_PAD, ROOM_TOP } from './room-art';

const TITLE = 'CAT DISTRIBUTION SYSTEM';

// A catcoin, a cat's face on it: k outline, L lit edge, Y gold, D shade, F the face, E its eyes and nose.
const COIN_COLORS: Record<string, string> = { k: '#2b1d14', L: '#ffe98a', Y: '#f2c53d', D: '#c98f1f', F: '#8a5a14', E: '#ffe98a' };
// prettier-ignore
const COIN = [
  '.....kkkkkk.....',
  '...kkLLLLLLkk...',
  '..kLLYYYYYYYYk..',
  '.kLYYYYYYYYYYDk.',
  '.kLYFYYYYYYFYDk.',
  'kLYYFFYYYYFFYYDk',
  'kLYYFFFFFFFFYYDk',
  'kLYYFEFFFFEFYYDk',
  'kLYYFFFFFFFFYYDk',
  'kLYYFFFEEFFFYYDk',
  'kLYYYFFFFFFYYYDk',
  '.kLYYYYYYYYYYDk.',
  '.kYYYYYYYYYYYDk.',
  '..kYYYYYYYYDDk..',
  '...kkDDDDDDkk...',
  '.....kkkkkk.....',
];

const PLATE = { edge: '#000000', inside: '#1f1f1f', text: '#f6f0dc' };
const PLATE_PAD = 5;
const PLATE_H = COIN.length + 2 * PLATE_PAD;
const COIN_GAP = 6; // between the coin and the text

/** The panel's size in sprite pixels. */
export const DISTRIBUTION_W = ROOM_PAD * 2 + textWidth(FONT_5X7, TITLE) + 24; // the title, and room for the X
export const DISTRIBUTION_H = ROOM_TOP + PLATE_H + ROOM_PAD + 4;

/** "6 catcoins". */
export function coinsText(coins: number): string {
  return `${coins} catcoin${coins === 1 ? '' : 's'}`;
}

/** Paints the panel, with `coins` in your wallet. */
export function paintDistribution(paint: Paint, coins: number): void {
  paintWall(paint, DISTRIBUTION_W, DISTRIBUTION_H);
  paintSigns(paint, TITLE, DISTRIBUTION_W);
  const label = coinsText(coins).toUpperCase();
  const w = PLATE_PAD * 2 + COIN[0].length + COIN_GAP + textWidth(FONT_5X7, label) + 2;
  const x = Math.floor((DISTRIBUTION_W - w) / 2);
  const y = ROOM_TOP + 2;
  paint(x, y, w, PLATE_H, PLATE.edge);
  paint(x + 1, y + 1, w - 2, PLATE_H - 2, PLATE.inside);
  paintRows(paint, COIN, x + PLATE_PAD, y + PLATE_PAD, (ch) => COIN_COLORS[ch]);
  const ty = y + Math.floor((PLATE_H - FONT_5X7.h) / 2);
  eachTextPixel(FONT_5X7, label, x + PLATE_PAD + COIN[0].length + COIN_GAP, ty, (px, py) => paint(px, py, 1, 1, PLATE.text));
  paintFrame(paint, DISTRIBUTION_W, DISTRIBUTION_H);
}
