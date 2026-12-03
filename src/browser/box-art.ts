// The cat boxes panel, drawn in sprite pixels (pixel-art.ts): an open cardboard box per cat, its
// name on a sticker slapped on by hand, the cat peeking out over the lip (blinking now and then),
// and set in the shelf under it its trust in hearts and how full it is in fish, and beside it a
// little house once it is ready for adoption; the boxes on shelves in a room (room-art.ts).
import { FISH, HEARTS, type CatBox } from '../world/boxes';
import { coatOf } from '../world/coats';
import { PALETTE, PEEK_W } from '../world/sprites';
import { paintRows, shade, type Paint } from './pixel-art';
import type { Shine } from '../world/shine';
import { paintShine, shimmerFrame } from './shine';
import { eachTextPixel, FONT_5X7, fontText, textWidth } from './pixel-font';
import { paintFrame, paintShelf, paintSigns, paintWall, ROOM_PAD, ROOM_TOP } from './room-art';

const MAX_NAME = 8; // characters that fit on a sticker

/** The panel's own colours, besides the boxes' and the room's. */
export const PANEL = {
  slot: '#2e1a0b', // the dark inside, seen through a box's slot
  eyes: '#f2d14b', // a packed cat's, glinting through the slot
  sticker: '#f6f0dc',
  ink: '#2b1d14',
  strip: ['#150d10', '#22161a', '#2c1d20'], // behind each cat's hearts and fish, from the top down
  stripShade: '#2a160d', // the strip's edges in the shelf: in the shade...
  stripLight: '#94623c', // ... and catching the light
  empty: '#4a3338', // a heart or fish not (yet) there
  dim: 'rgba(20, 10, 25, 0.25)', // over the wall, so the boxes stand out
  shadow: 'rgba(15, 6, 12, 0.4)', // a box's, on the wall and the shelf
};

// The open cardboard box, pixel for pixel (and colour for colour) after the reference Erik
// drew: flaps folded up and out, the back edge and the dark inside, a lit lip, the lip's shadow
// on the front, a diagonal crease on the left and a "!" shine on the right. 28x20.
// k outline, L lit card, F card, E shaded card, P/O the right edge's shade, I shadow, M deep
// shadow, N the lip's dark end.
const CARD: Record<string, string> = {
  k: '#000000',
  L: '#ed9e50',
  F: '#d98c32',
  E: '#bb732a',
  P: '#c08235',
  O: '#a46d2a',
  I: '#945d27',
  M: '#794514',
  N: '#6a401d',
};
// prettier-ignore
const BOX_ART = [
  'kkk......................kkk',
  'kEFkk..................kkFIk',
  '.kEFEkkkkkkkkkkkkkkkkkkEFIk.',
  '..kEEMMMMMMMMMMMMMMMMMMEIk..',
  '...kMLLLLLLLLLLLLLLLLLLNk...',
  '..kMFFFFFFFFFFFFFFFFFFFFNk..',
  '.kMEEEEEEEEEEEEEEEEEEEEEEIk.',
  '..kkMMMMMMMMMMMMMMMMMMMMkk..',
  '....kIIIIIIIIIIIIIIIIIIk....',
  '....kIIIIIIIIIIIIIIIIIIk....',
  '....kEEEEEEEEEEEEEEEEEOk....',
  '....kEEEEFFFFFFFFFFFFFPk....',
  '....kEEEFEFFFFFFFFFFLLPk....',
  '....kEEFEFFFFFFFFFFFLLPk....',
  '....kEFEFFFFFFFFFFFFLLPk....',
  '....kEFFFFFFFFFFFFFFFFPk....',
  '....kEFFFFFFFFFFFFFFLLPk....',
  '....kEFFFFFFFFFFFFFFFFPk....',
  '....kEEEEEEEEEEEEEEEEEOk....',
  '....kkkkkkkkkkkkkkkkkkkk....',
];
// Widened by repeating its plain middle column, so a name fits on the front; the look is the same.
// Made bigger the same way: its plain middle column repeated, and a plain row of the front.
const WIDEN = 10;
const TALLER = 4;
const PLAIN_ROW = 15;
const BOX = BOX_ART.flatMap((r, y) => Array(y === PLAIN_ROW ? TALLER + 1 : 1).fill(r)).map(
  (r) => r.slice(0, 13) + r[13].repeat(WIDEN + 1) + r.slice(14)
);

// The closed box, from the same reference: its top shut, the "!" shine on the right. 20x17, as
// wide as the open one's body, and made bigger the same way. T the top's shadow, L lit edge,
// F card, B shaded bottom.
export const CLOSED_CARD: Record<string, string> = {
  k: '#000000',
  T: '#844e1f',
  L: '#eba14f',
  F: '#d78d39',
  B: '#b8752a',
};
// prettier-ignore
const CLOSED_ART = [
  '.kkkkkkkkkkkkkkkkkk.',
  'kTTTTTTTTTTTTTTTTTTk',
  'kLLLLLLLLLLLLLLLLLLk',
  'kFFFFFFFFFFFFFFFFFFk',
  'kFFFFFFFFFFFFFFFFFFk',
  'kFFFFFFFFFFFFFFFFFFk',
  'kFFFFFFFFFFFFFFFFFFk',
  'kFFFFFFFFFFFFFFFLLFk',
  'kFFFFFFFFFFFFFFFLLFk',
  'kFFFFFFFFFFFFFFFLLFk',
  'kFFFFFFFFFFFFFFFLLFk',
  'kFFFFFFFFFFFFFFFFFFk',
  'kFFFFFFFFFFFFFFFLLFk',
  'kFFFFFFFFFFFFFFFFFFk',
  'kBBBBBBBBBBBBBBBBBBk',
  'kBBBBBBBBBBBBBBBBBBk',
  'kkkkkkkkkkkkkkkkkkkk',
];
const CLOSED_PLAIN_ROW = 4;
const CLOSED = CLOSED_ART.flatMap((r, y) => Array(y === CLOSED_PLAIN_ROW ? TALLER + 1 : 1).fill(r)).map(
  (r) => r.slice(0, 10) + r[10].repeat(WIDEN + 1) + r.slice(11)
);

// The cat peeking over the lip is its sprite's (sprites/), PEEK_W wide: rows 0-9 are above the
// lip; its paws (rows 10-12) hang over it.
const PEEK_EYES = [4, 10]; // the columns its eyes start at, each 2 wide
const PEEK_RIM = 10; // the peek row level with the top of the box's lip

// Small enough for five of each under a box: a heart, and a fish with a forked tail.
export const HEART = ['PP.PP', 'PPPPP', '.PPP.', '..P..'];
const FISH_ICON = ['B.BBBB.', '.BBBBKB', 'B.LLLL.'];

const BOX_W = BOX[0].length;
const BOX_H = BOX.length;
const LIP_Y = 4; // the lip's top row: behind it the cat, over it its paws
const FRONT_L = 5; // the front's inside, between its outlines
const FRONT_R = BOX_W - 6;
// The slot cut in the front, under the lip's shadow: a closed box's cat will look out of it.
const SLOT_W = 12;
const SLOT_Y = 11; // its top row, just under the lip's shadow; it is 2 high
const STICKER_TOP = SLOT_Y + 3; // the sticker goes between here and the front's shaded bottom row
const STICKER_BOTTOM = BOX_H - 3;

// One cell (sprite px): the cat's ears at the top, then the box standing on the shelf, then, on a
// dark strip set in the shelf's front, its hearts and fish (hearts closer together than fish).
const BOX_X = 3; // the box's left, from the cell's
const HOUSE_X = BOX_X + FRONT_R + 3; // its left, from the cell's
const CELL_W = BOX_W + 12;
const BOX_TOP = PEEK_RIM - LIP_Y; // the flap tips, from the top of the cell
const SHELF_Y = BOX_TOP + BOX_H; // the shelf the boxes stand on: its front's top row
const STRIP_Y = SHELF_Y + 5; // the hearts and fish's strip
const HEART_PITCH = HEART[0].length + 1; // from heart to heart
const FISH_PITCH = FISH_ICON[0].length + 1; // ... and fish to fish
const STRIP_W = (FISH - 1) * FISH_PITCH + FISH_ICON[0].length + 4; // a little wider than the box
const STRIP_H = 1 + HEART.length + 1 + FISH_ICON.length + 1;
const CELL_H = STRIP_Y + STRIP_H + 2;
const GAP_X = 8;
const GAP_Y = 8;
const PAD = ROOM_PAD;
const TITLE = 'YOUR CATS';
const TOP = ROOM_TOP; // where the first row of boxes starts

/** The panel's size in sprite pixels, for `count` boxes in `cols` columns. */
export function panelSize(count: number, cols: number): { width: number; height: number } {
  const rows = Math.max(1, Math.ceil(count / cols));
  return {
    width: PAD * 2 + cols * CELL_W + (cols - 1) * GAP_X,
    height: TOP + rows * CELL_H + (rows - 1) * GAP_Y + PAD,
  };
}

/** The most columns that fit in `width` sprite pixels (at least one). */
export function columnsFor(width: number): number {
  return Math.max(1, Math.floor((width - PAD * 2 + GAP_X) / (CELL_W + GAP_X)));
}

function nameHash(name: string): number {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

// Numbers in 0..1 that are always the same for the same name: how its box looks never changes.
function boxRandom(name: string): () => number {
  let s = nameHash(name) ^ 0x9e3779b9;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

// Each cat blinks on its own beat, from its name: every 3-5 s, for 0.15 s.
function blinking(name: string, t: number): boolean {
  const h = nameHash(name);
  const period = 3 + (h % 2000) / 1000;
  return (t + (h % 997) / 100) % period < 0.15;
}

/** Changes whenever the panel would look different: when this is the same, there's no need to redraw. */
export function lookKey(boxes: readonly CatBox[], cols: number, t: number): string {
  // A shiny cat showing in its open box shimmers: then it looks different every shimmerFrame.
  const shimmer = boxes.some((b) => !b.packed && b.shine) ? shimmerFrame(t) : '';
  return `${cols}|${JSON.stringify(boxes)}|${boxes.map((b) => +blinking(b.name, t)).join('')}|${shimmer}`;
}

/** Which box's tile (with its hearts and fish) is at (x, y) in the panel (sprite px), in `cols` columns; -1 for none. */
export function boxAt(x: number, y: number, cols: number): number {
  const col = Math.floor((x - PAD) / (CELL_W + GAP_X));
  const row = Math.floor((y - TOP) / (CELL_H + GAP_Y));
  return col >= 0 && col < cols && row >= 0 ? row * cols + col : -1;
}

/** The middle of box `i`, in `cols` columns, from the top of the panel (sprite px). */
export function boxMiddle(i: number, cols: number): number {
  return TOP + Math.floor(i / cols) * (CELL_H + GAP_Y) + BOX_TOP + Math.floor(BOX_H / 2);
}

/** Whether (x, y) in the panel (sprite px), in `cols` columns, is on box `i`'s house. */
export function onHouse(x: number, y: number, cols: number, i: number): boolean {
  const bx = PAD + (i % cols) * (CELL_W + GAP_X) + HOUSE_X;
  const by = TOP + Math.floor(i / cols) * (CELL_H + GAP_Y) + BOX_TOP + BOX_H - HOUSE.length;
  return x >= bx && x < bx + HOUSE[0].length && y >= by && y < by + HOUSE.length;
}

/**
 * Paints the whole panel at `t` seconds: a brick wall, signs with the title and an X to close it,
 * and the boxes in `cols` columns on shelves, the cats' boxes first, then `spare` empty ones.
 * `px`: device pixels per sprite pixel. The stickers are drawn in finer pixels: half a sprite
 * pixel, in whole device pixels.
 */
export function paintPanel(paint: Paint, boxes: readonly CatBox[], spare: number, cols: number, t: number, px: number): void {
  const fine = Math.max(1, Math.floor(px / 2)) / px;
  const count = boxes.length + spare;
  const { width, height } = panelSize(count, cols);
  paintWall(paint, width, height);
  paint(0, 0, width, height, PANEL.dim);
  paintSigns(paint, TITLE, width);
  for (let r = 0; r < Math.ceil(count / cols); r++) paintShelf(paint, TOP + r * (CELL_H + GAP_Y) + SHELF_Y, width, CELL_H - SHELF_Y);
  for (let i = 0; i < count; i++) {
    const x = PAD + (i % cols) * (CELL_W + GAP_X);
    const y = TOP + Math.floor(i / cols) * (CELL_H + GAP_Y);
    paintCell(paint, boxes[i] ?? null, x, y, t, fine);
  }
  paintFrame(paint, width, height);
}

/** An open box with a cat in coat `coatId` peeking out, OPEN_BOX_W x OPEN_BOX_H sprite px. */
export const OPEN_BOX_W = BOX_W;
export const OPEN_BOX_H = BOX_TOP + BOX_H;

/**
 * Paints an open box with a cat in coat `coatId` peeking out over its lip, eyes shut if `blink`,
 * with its `shine` (shine.ts) at `t` s if it has one. (x, y) is the top left of OPEN_BOX_W x OPEN_BOX_H: the cat's ears at the top, the box's flap tips BOX_TOP below.
 */
export function paintOpenBox(paint: Paint, coatId: string, blink: boolean, x: number, y: number, shine?: Shine, t = 0): void {
  const card = (ch: string) => CARD[ch];
  const bx = x;
  const by = y + BOX_TOP;
  const peekX = bx + Math.floor((BOX_W - PEEK_W) / 2);

  // Behind the cat: the flaps, the back edge and the dark inside.
  paintRows(paint, BOX.slice(0, LIP_Y), bx, by, card);

  // The cat, from the chin up (the rest of it is in the box).
  const { sprite, letters: palette } = coatOf(coatId).look;
  const peek = sprite.peek(blink);
  paintRows(paint, peek.slice(0, PEEK_RIM), peekX, by + LIP_Y - PEEK_RIM, (ch) => palette[ch]);
  if (shine) paintShine(paint, peek.slice(0, PEEK_RIM), peekX, by + LIP_Y - PEEK_RIM, shine, t);

  // In front of it: the lip and the front.
  paintRows(paint, BOX.slice(LIP_Y), bx, by + LIP_Y, card);

  // The slot, one long cut under the lip.
  paintSlot(paint, bx, by);

  // Its paws over the lip.
  paintRows(paint, peek.slice(PEEK_RIM), peekX, by + LIP_Y, (ch) => palette[ch]);
  if (shine) paintShine(paint, peek.slice(PEEK_RIM), peekX, by + LIP_Y, shine, t);
}

// The slot cut in a box's front (`bx`, `by`: the box's left and flap tips), one long cut under the lip.
function paintSlot(paint: Paint, bx: number, by: number): void {
  paint(bx + Math.floor((BOX_W - SLOT_W) / 2), by + SLOT_Y, SLOT_W, 2, PANEL.slot);
}

// A box: with `box`, its cat, sticker, hearts and fish; with null, an empty box, for a cat to come.
function paintCell(paint: Paint, box: CatBox | null, x: number, y: number, t: number, fine: number): void {
  const bx = x + BOX_X; // the box's left (the left flap's tip)
  const by = y + BOX_TOP; // the box's top (the flap tips)

  // Its shadow: on the wall, and slanting back over the shelf.
  const right = bx + FRONT_R + 2;
  paint(right, by + 11, 4, BOX_H - 19, PANEL.shadow);
  for (let i = 0; i < 8; i++) paint(right, by + BOX_H - 1 - i, 8 - Math.floor(i / 2), 1, PANEL.shadow);

  const peekX = bx + Math.floor((BOX_W - PEEK_W) / 2);
  if (!box || box.packed) {
    // Closed, standing where an open box would: same bottom, centred.
    const cx = bx + Math.floor((BOX_W - CLOSED[0].length) / 2);
    const cy = by + BOX_H - CLOSED.length;
    paintRows(paint, CLOSED, cx, cy, (ch) => CLOSED_CARD[ch]);
    paintSlot(paint, bx, by); // where an open box has it, so a cat looking out is at the same height either way
    if (!box) return;
    // A packed cat looks out through the slot: its eyes, where they are when it peeks, glinting
    // in the dark (and gone when it blinks).
    if (!blinking(box.name, t)) for (const ex of PEEK_EYES) paint(peekX + ex, by + SLOT_Y, 2, 2, PANEL.eyes);
  } else {
    paintOpenBox(paint, box.coat, blinking(box.name, t), bx, y, box.shine, t);
  }

  paintSticker(paint, box.name, bx + FRONT_L, bx + FRONT_R, by + STICKER_TOP, by + STICKER_BOTTOM, fine);
  if (box.reward) paintRows(paint, HOUSE, x + HOUSE_X, by + BOX_H - HOUSE.length, (ch) => HOUSE_COLORS[ch]);

  // In the shelf's front, on a dark strip a little wider than the box: its trust in hearts (full ones,
  // maybe a half, then empty) over its food in fish (one for each fifth of a meal left, then empty).
  const left = bx + Math.floor((BOX_W - STRIP_W) / 2);
  const top = y + STRIP_Y;
  paint(left - 1, top - 1, STRIP_W + 2, STRIP_H + 2, PANEL.stripShade);
  paint(left - 1, top + STRIP_H, STRIP_W + 2, 1, PANEL.stripLight);
  shade(paint, left, top, STRIP_W, STRIP_H, PANEL.strip);
  const heartsX = left + Math.floor((STRIP_W - (HEARTS * HEART_PITCH - 1)) / 2);
  for (let i = 0; i < HEARTS; i++) {
    const filled = box.halfHearts - 2 * i; // >= 2 full, 1 half, <= 0 empty
    paintRows(paint, HEART, heartsX + i * HEART_PITCH, top + 1, (ch, col) => (filled >= 2 || (filled === 1 && col <= 2) ? PALETTE[ch] : PANEL.empty));
  }
  for (let i = 0; i < FISH; i++) paintRows(paint, FISH_ICON, left + 2 + i * FISH_PITCH, top + 2 + HEART.length, (ch) => (i < box.fish ? PALETTE[ch] : PANEL.empty));
}

// The name sticker: a slip of paper just big enough for the name, slapped on by hand somewhere in
// the rectangle x1..x2, y1..y2 (sprite px, inclusive), a pixel crooked: one end a pixel lower than
// the other, from a step somewhere along it. Each cat's sticker always sits the same way. It is
// drawn in fine pixels, `fine` sprite px each, so the name can be smaller than the box's pixels.
function paintSticker(paint: Paint, catName: string, x1: number, x2: number, y1: number, y2: number, fine: number): void {
  const font = FONT_5X7;
  const name = fontText(font, catName, MAX_NAME);
  const w = textWidth(font, name) + 4; // in fine px
  const h = font.h + 4;
  const room = Math.floor((x2 - x1 + 1) / fine) - w;
  const roomY = Math.floor((y2 - y1 + 1) / fine) - h - 1;
  const random = boxRandom(catName);
  const ox = Math.floor(random() * (Math.max(0, room) + 1));
  const oy = Math.floor(random() * (Math.max(0, roomY) + 1));
  const step = 3 + Math.floor(random() * (w - 6)); // the first column of the lower part
  const leftLow = random() < 0.5;
  const dot = (fx: number, fy: number, fw: number, fh: number, color: string) =>
    paint(x1 + (ox + fx) * fine, y1 + (oy + fy) * fine, fw * fine, fh * fine, color);
  dot(0, leftLow ? 1 : 0, step, h, PANEL.sticker);
  dot(step, leftLow ? 0 : 1, w - step, h, PANEL.sticker);
  // The name goes on straight, where both parts have it: a step through it would break it.
  eachTextPixel(font, name, 2, 2, (fx, fy) => dot(fx, fy, 1, 1, PANEL.ink));
}

// Standing on the shelf just right of a box whose cat is ready for adoption: a little house (k outline,
// r roof, w walls, d the dark inside) with a cat looking out, the same one for every cat.
const HOUSE_COLORS: Record<string, string> = { ...PALETTE, k: '#2b1d14', r: '#c8503c', w: '#f6e2c0', d: '#4a2e20' };
// prettier-ignore
const HOUSE = [
  '......k......',
  '.....krk.....',
  '....krrrk....',
  '...krrrrrk...',
  '..krrrrrrrk..',
  '.krrrrrrrrrk.',
  'kkkkkkkkkkkkk',
  '.kwdddddddwk.',
  '.kwdOdddOdwk.',
  '.kwdOOOOOdwk.',
  '.kwdOKOKOdwk.',
  '.kwdOOPOOdwk.',
  '.kkkkkkkkkkk.',
];
