// The cat distribution system, drawn in sprite pixels (pixel-art.ts): a red vending machine against a
// brick wall, seen a little from above and from its right. It has six lit windows with a cat's
// silhouette in each, or dark ones if empty; beside them your catcoins, the round button that buys a
// cat, and the price.
import type { CatDef } from '../world/cat';
import { coatOf } from '../world/coats';
import { PRICE } from '../world/machine';
import { basic, type CatFrame } from '../world/sprites';
import { paintRows, type Paint } from './pixel-art';
import { eachTextPixel, FONT_5X7, textWidth } from './pixel-font';
import { closeAt, paintFrame, paintSign, paintWall, ROOM_PAD } from './room-art';
import { paintShine } from './shine';

// A catcoin, a cat's face on it: k outline, L lit edge, Y gold, D shade, F the face.
const COIN_COLORS: Record<string, string> = { k: '#2b1d14', L: '#ffe98a', Y: '#f2c53d', D: '#c98f1f', F: '#8a5a14' };
// prettier-ignore
const COIN = [
  '..kkkkk..',
  '.kLLYYYk.',
  'kLYFYFYDk',
  'kLYFFFYDk',
  'kYYFFFYDk',
  'kYYYYYYDk',
  '.kYYYDDk.',
  '..kkkkk..',
];

const EDGE = '#140c14';
const SHADOW = 'rgba(10,4,14,0.6)';
const RED = ['#ff9d86', '#ee6157', '#d1414d', '#ab2d49', '#7c2040', '#4a1430']; // the machine, light to dark
const BUTTON = ['#0c3d27', '#14592f', '#1f7a38', '#33a047', '#5cc65a', '#98e87c', '#dcffc0']; // dark to light
const BUTTON_OFF = ['#2a2a31', '#3a3a42', '#4c4c55', '#60606a', '#777782', '#94949e', '#b8b8c0'];

/** A window's colours: its back wall from top to bottom, its left wall, the corners, and its floor from front to back. */
interface WindowColors {
  back: string[];
  side: [string, string];
  corner: string;
  floor: string[];
  lamp: string;
  glare: number; // how strong the reflections on the glass are
}
const STOCKED: WindowColors = {
  back: ['#b4ecf2', '#74c2d8', '#4790b8', '#33658f'],
  side: ['#2b5578', '#356a90'],
  corner: '#234766',
  floor: ['#cfe6ec', '#8fb4c6', '#82a9bd', '#7199b0', '#5f87a0', '#234766'],
  lamp: '#ffffff',
  glare: 0.2,
};
const EMPTY: WindowColors = {
  back: ['#26303f', '#1c2431', '#151a25'],
  side: ['#10141c', '#151b26'],
  corner: '#0c1018',
  floor: ['#3c4757', '#262e3b', '#232a36', '#1f2631', '#1b212b', '#0c1018'],
  lamp: '#3c4757',
  glare: 0.07,
};
const BOUGHT: WindowColors = {
  back: ['#ffffff', '#fff3bd', '#ffdf86', '#f9bd5c'],
  side: ['#c98a42', '#dda050'],
  corner: '#a8682f',
  floor: ['#fff0b8', '#f6c878', '#eebb68', '#e0a650', '#d09445', '#a8682f'],
  lamp: '#ffffff',
  glare: 0.28,
};
const SILHOUETTE = '#1b2740';
const SILHOUETTE_LIT = '#3f5f8c'; // its top edges, under the lamp

/** How the cat in each window stands, sits or sleeps. */
const POSES: readonly CatFrame[] = ['walkA', 'sit', 'sleep1', 'walkA', 'sit', 'sleep1'];

/** The panel's size in sprite pixels. */
export const DISTRIBUTION_W = 182;
export const DISTRIBUTION_H = 236;
const FLOOR_Y = 198;
const FRONT = { x: 13, y: 33, w: 126, h: 182 }; // the machine's front
const DEPTH = 26; // how far right its side goes back...
const RISE = DEPTH / 2; // ... and up
const COLS = 2;
const SLOT = { x: FRONT.x + 7, y: FRONT.y + 37, w: 35, h: 31, gap: 3 };
const CONTROLS = { x: FRONT.x + 84, y: SLOT.y, w: 35, h: 3 * SLOT.h + 2 * SLOT.gap };
const BUY = { x: CONTROLS.x + 17, y: CONTROLS.y + 43, r: 15.5 }; // its middle

/** What the machine shows. */
export interface MachineLook {
  coins: number;
  slots: readonly boolean[]; // whether each has a cat in it
  bought: { slot: number; cat: CatDef } | null; // the cat just bought, shown in its slot
  canBuy: boolean;
}

/** Paints the panel at `t` s (for a shiny cat's shine). */
export function paintDistribution(paint: Paint, look: MachineLook, t: number): void {
  paintRoom(paint);
  paintCabinet(paint);
  paintTitle(paint);
  look.slots.forEach((full, i) => paintWindow(paint, i, full, look.bought?.slot === i ? look.bought.cat : null, t));
  paintControls(paint, look);
  paintBottom(paint);
  paint(FRONT.x + 5, FRONT.y + 3, 1, FRONT.h - 8, 'rgba(255,255,255,0.18)'); // a sheen down its edge
  paintSign(paint, 'X', DISTRIBUTION_W - ROOM_PAD - textWidth(FONT_5X7, 'X'), ROOM_PAD);
  paintFrame(paint, DISTRIBUTION_W, DISTRIBUTION_H);
}

/** What is at (x, y) in the panel (sprite px) to click. */
export function distributionHit(x: number, y: number): 'close' | 'buy' | null {
  if (closeAt(x, y, DISTRIBUTION_W)) return 'close';
  return Math.hypot(x - BUY.x - 0.5, y - BUY.y - 0.5) <= BUY.r + 1 ? 'buy' : null;
}

function write(paint: Paint, text: string, x: number, y: number, color: string): void {
  eachTextPixel(FONT_5X7, text, x, y, (px, py) => paint(px, py, 1, 1, color));
}

const centred = (text: string, x: number, w: number) => x + Math.floor((w - textWidth(FONT_5X7, text)) / 2);

const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; // 4x4
const dither = (x: number, y: number) => DITHER[(y & 3) * 4 + (x & 3)] / 16;

/** Fills a rectangle with `colors` from top to bottom, dithered where two meet. */
function shade(paint: Paint, x: number, y: number, w: number, h: number, colors: readonly string[]): void {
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

/** A hole in the machine's front, its edges catching the light. */
function paintHole(paint: Paint, x: number, y: number, w: number, h: number): void {
  paint(x - 1, y - 1, w + 2, h + 2, RED[4]);
  paint(x - 1, y + h, w + 2, 1, RED[1]);
  paint(x + w, y - 1, 1, h + 2, RED[1]);
  paint(x, y, w, h, EDGE);
}

// The wall, lit by the machine, the floor, and the machine's shadow on both.
function paintRoom(paint: Paint): void {
  const { x, y, w, h } = FRONT;
  paintWall(paint, DISTRIBUTION_W, DISTRIBUTION_H);
  paint(0, 0, DISTRIBUTION_W, DISTRIBUTION_H, 'rgba(20,10,25,0.35)');
  for (let i = 0; i < 4; i++) paint(x - 12 + i * 3, y - 8 + i * 2, w + DEPTH + 24 - i * 6, 150 - i * 8, 'rgba(255,190,120,0.07)');
  shade(paint, 0, FLOOR_Y, DISTRIBUTION_W, DISTRIBUTION_H - FLOOR_Y, ['#3d3440', '#4d424e', '#5b4e59']);
  paint(0, FLOOR_Y, DISTRIBUTION_W, 1, '#1d151f');
  paint(0, FLOOR_Y + 1, DISTRIBUTION_W, 1, '#6a5c66');
  paint(x + w + DEPTH, y - RISE + 8, 7, FLOOR_Y - y + RISE - 8, 'rgba(10,4,14,0.5)');
  for (let i = 0; i < RISE + 4; i++) paint(x - 3 + i * 2, y + h + 4 - i, w + 10, 1, SHADOW);
}

// The machine without anything on its front.
function paintCabinet(paint: Paint): void {
  const { x, y, w, h } = FRONT;
  for (const fx of [x + 6, x + w - 18]) {
    paint(fx, y + h, 12, 4, EDGE);
    paint(fx + 1, y + h, 10, 2, '#4d5258');
  }
  paint(x + w + DEPTH - 9, y + h - RISE + 4, 7, 4, EDGE);

  // Its side, going back, with a pressed-in panel and vents.
  for (let i = 0; i < DEPTH; i++) {
    const sx = x + w + i;
    const sy = y - Math.floor(i / 2);
    paint(sx, sy - 1, 1, h + 1, EDGE);
    if (i === DEPTH - 1) continue;
    shade(paint, sx, sy, 1, h - 1, i < 1 ? [RED[2], RED[3]] : i < 10 ? [RED[3], RED[4], RED[4]] : [RED[4], RED[4], RED[5]]);
    if (i < 5 || i > DEPTH - 6) continue;
    paint(sx, sy + 14, 1, 1, RED[5]);
    paint(sx, sy + h - 16, 1, 1, RED[2]);
    if (i === 5 || i === DEPTH - 6) paint(sx, sy + 14, 1, h - 30, i === 5 ? RED[5] : RED[3]);
    if (i <= 8 || i >= DEPTH - 9) continue;
    for (let v = 0; v < 6; v++) {
      paint(sx, sy + h - 50 + v * 4, 1, 2, EDGE);
      paint(sx, sy + h - 48 + v * 4, 1, 1, RED[3]);
    }
  }
  // Its top, going back.
  for (let i = 0; i < RISE; i++) {
    paint(x + i * 2, y - 1 - i, w + 2, 1, i === RISE - 1 ? EDGE : i < 3 ? RED[0] : i < 8 ? RED[1] : RED[2]);
    paint(x + i * 2, y - 1 - i, 2, 1, EDGE);
  }
  // Its front, with rounded edges.
  paint(x, y, w, h, EDGE);
  shade(paint, x + 1, y + 1, w - 2, h - 2, [RED[2], RED[2], RED[2], RED[3]]);
  paint(x + 1, y + 1, w - 2, 1, RED[0]);
  paint(x + 1, y + 1, 1, h - 2, RED[0]);
  paint(x + 2, y + 2, 2, h - 4, RED[1]);
  paint(x + w - 2, y + 2, 1, h - 3, RED[4]);
  paint(x + w - 4, y + 2, 2, h - 4, RED[3]);
  paint(x + 1, y + h - 2, w - 2, 1, RED[4]);
}

// The lit sign at the top, with a paw on either side.
function paintTitle(paint: Paint): void {
  const x = FRONT.x + 6;
  const y = FRONT.y + 6;
  const w = FRONT.w - 12;
  const h = 25;
  paintHole(paint, x, y, w, h);
  shade(paint, x + 1, y + 1, w - 2, h - 2, ['#fff9dc', '#ffeeb0', '#ffdb84', '#f8bd62']);
  paint(x + 1, y + 1, w - 2, 1, '#ffffff');
  ['CAT DISTRIBUTION', 'SYSTEM'].forEach((line, i) => write(paint, line, centred(line, x, w), y + 4 + i * 10, RED[4]));
  for (const px of [x + 12, x + w - 24]) {
    paint(px + 3, y + 17, 5, 3, RED[2]);
    paint(px + 4, y + 16, 3, 1, RED[2]);
    for (const [dx, dy] of [[1, 15], [3, 13], [6, 13], [8, 15]]) paint(px + dx, y + dy, 2, 2, RED[2]);
  }
}

// Window `i`: a little room behind glass, with the cat just bought (`cat`), a silhouette (`full`) or nothing.
function paintWindow(paint: Paint, i: number, full: boolean, cat: CatDef | null, t: number): void {
  const left = SLOT.x + (i % COLS) * (SLOT.w + SLOT.gap);
  const top = SLOT.y + Math.floor(i / COLS) * (SLOT.h + SLOT.gap);
  paintHole(paint, left, top, SLOT.w, SLOT.h);
  const x = left + 1;
  const y = top + 1;
  const w = SLOT.w - 2;
  const h = SLOT.h - 2;
  const colors = cat ? BOUGHT : full ? STOCKED : EMPTY;

  const sideW = 7;
  const floorH = colors.floor.length;
  shade(paint, x, y, w, h, colors.back);
  for (let c = 0; c < sideW; c++) paint(x + c, y, 1, h - Math.round((c * floorH) / sideW), colors.side[c < 4 ? 0 : 1]);
  paint(x + sideW, y, 1, h - floorH, colors.corner);
  colors.floor.forEach((color, r) => {
    const from = Math.round((r * sideW) / floorH);
    paint(x + from, y + h - 1 - r, w - from, 1, color);
  });
  paint(x + sideW + 2, y, w - sideW - 4, 2, colors.lamp);
  paint(x, y, w, 1, 'rgba(10,10,30,0.45)');

  if (cat || full) {
    const coat = cat && coatOf(cat.coat).look;
    const rows = (coat?.sprite ?? basic).frame(POSES[i]);
    const cx = left + 2 + Math.floor((SLOT.w - rows[0].length) / 2);
    const cy = y + h - 2 - rows.length;
    paint(cx + 1, y + h - 3, 22, 2, 'rgba(15,10,30,0.4)');
    const lit = (r: number, c: number) => r === 0 || rows[r - 1][c] === '.';
    if (coat) paintRows(paint, rows, cx, cy, (ch) => coat.letters[ch]);
    else rows.forEach((row, r) => paintRows(paint, [row], cx, cy + r, (_, c) => (lit(r, c) ? SILHOUETTE_LIT : SILHOUETTE)));
    if (cat?.shine) paintShine(paint, rows, cx, cy, cat.shine, t);
  }

  // Two slanting reflections on the glass.
  for (let r = 0; r < h; r++) {
    for (const [at, width] of [[25, 5], [18, 2]]) {
      const from = Math.max(0, at - Math.floor(r * 0.7));
      const to = Math.min(w, at - Math.floor(r * 0.7) + width);
      if (to > from) paint(x + from, y + r, to - from, 1, `rgba(255,255,255,${colors.glare})`);
    }
  }
}

// The steel plate beside the windows: your catcoins, the button, the price and a coin slot.
function paintControls(paint: Paint, { coins, canBuy }: MachineLook): void {
  const { x, y, w, h } = CONTROLS;
  const coin = (cx: number, cy: number) => paintRows(paint, COIN, cx, cy, (ch) => COIN_COLORS[ch]);
  paintHole(paint, x, y, w, h);
  shade(paint, x, y, w, h, ['#5d5f6d', '#4c4d5b', '#3b3b49']);
  paint(x, y, w, 1, '#7f8292');
  paint(x, y, 1, h, '#727484');
  for (const [sx, sy] of [[2, 2], [w - 4, 2], [2, h - 4], [w - 4, h - 4]]) {
    paint(x + sx, y + sy, 2, 2, '#25252f');
    paint(x + sx, y + sy, 1, 1, '#a5a8b8');
  }

  const balance = String(coins);
  paint(x + 3, y + 5, w - 6, 20, EDGE);
  paint(x + 3, y + 25, w - 6, 1, '#74768a');
  shade(paint, x + 4, y + 6, w - 8, 18, ['#14211b', '#1c3226']);
  coin(x + 13, y + 7);
  write(paint, balance, centred(balance, x, w), y + 16, '#ffd75e');

  paintButton(paint, canBuy);

  paint(x + 6, y + 64, w - 12, 12, EDGE);
  shade(paint, x + 7, y + 65, w - 14, 10, ['#fffaf0', '#e9dcc0']);
  write(paint, String(PRICE), x + 10, y + 67, COIN_COLORS.k);
  coin(x + 17, y + 66);

  paint(x + 10, y + 81, 15, 13, EDGE);
  shade(paint, x + 11, y + 82, 13, 11, ['#d9dce6', '#a3a6b5', '#757787']);
  paint(x + 11, y + 82, 13, 1, '#ffffff');
  paint(x + 16, y + 84, 3, 7, '#8d90a0');
  paint(x + 17, y + 84, 1, 7, EDGE);
}

// The round button: a dome in a chrome ring, lit from the top left.
function paintButton(paint: Paint, on: boolean): void {
  const { x, y, r } = BUY;
  const colors = on ? BUTTON : BUTTON_OFF;
  const dome = r - 3;
  const color = (dx: number, dy: number, d: number) => {
    if (d > r || (d > dome && d <= r - 2)) return EDGE;
    if (d > dome) return dx + dy < -8 ? '#eef0f6' : dx + dy < 4 ? '#a9acba' : dx + dy < 14 ? '#6f7180' : '#4a4b58';
    const up = Math.sqrt(1 - (d / dome) ** 2 * 0.92);
    const light = 0.62 * (up - (dx * 0.5 + dy * 0.72) / dome);
    return colors[Math.min(6, Math.floor(Math.max(0, Math.min(0.999, light)) * 6 + dither(dx, dy) * 0.5))];
  };
  const reach = Math.ceil(r);
  for (let dy = -reach; dy <= reach; dy++) {
    for (let dx = -reach; dx <= reach; dx++) {
      const d = Math.hypot(dx, dy);
      if (d <= r + 1) paint(x + dx, y + dy, 1, 1, color(dx, dy, d));
    }
  }
  if (on) {
    paint(x - 6, y - 10, 7, 1, '#f4ffe6');
    paint(x - 8, y - 9, 5, 1, '#f4ffe6');
  }
  write(paint, 'BUY', x - 8, y - 2, on ? BUTTON[0] : BUTTON_OFF[1]);
  write(paint, 'BUY', x - 8, y - 3, on ? '#ffffff' : '#a8a8b2');
}

// The flap and the vents under the windows, just for looks.
function paintBottom(paint: Paint): void {
  const x = SLOT.x;
  const y = SLOT.y + CONTROLS.h + 7;
  const w = COLS * SLOT.w + SLOT.gap;
  const h = 23;
  paintHole(paint, x, y, w, h);
  shade(paint, x + 1, y + 1, w - 2, h - 2, ['#0d0a12', '#1b1722', '#2b2633']);
  paint(x + 3, y + 4, w - 6, h - 6, '#0b0910');
  shade(paint, x + 4, y + 5, w - 8, h - 8, ['#575a69', '#434553', '#32333f']);
  paint(x + 4, y + 5, w - 8, 1, '#8d90a2');
  write(paint, 'PUSH', centred('PUSH', x, w), y + 9, '#a9acbb');
  for (let i = 0; i < 5; i++) {
    paint(CONTROLS.x + 3, y + 2 + i * 4, CONTROLS.w - 6, 2, RED[5]);
    paint(CONTROLS.x + 3, y + 4 + i * 4, CONTROLS.w - 6, 1, RED[1]);
  }
}
