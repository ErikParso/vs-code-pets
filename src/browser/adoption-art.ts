// The adoption paper, drawn in sprite pixels (pixel-art.ts) over the dimmed cat boxes panel: asks
// before a cat leaves with its new owners, for its reward, with a Confirm and a Cancel.
import { coatOf } from '../world/coats';
import { PALETTE } from '../world/sprites';
import { coinsText } from '../world/wallet';
import { text } from './collection-art';
import { paintRows, type Paint } from './pixel-art';
import { eachTextPixel, FONT_5X7, fontText, textWidth } from './pixel-font';

const COLOR = {
  dim: 'rgba(0, 0, 0, 0.55)', // over the panel behind the paper
  edge: '#000000',
  paper: '#f6f0dc',
  line: '#c9b894',
  label: '#9a7b52',
  ink: PALETTE.K,
  title: '#8e3a2e', // and the paw print
  reward: '#8a5a14',
  pen: '#34508a',
  sky: '#dfe8ee',
  floor: '#c99457',
  answer: '#f6f0dc',
  confirm: '#3f7d46',
  cancel: '#3a4a5a',
};

// The new owner's signature and the cat's.
// prettier-ignore
const SIGNATURE = [
  '....SSS.......SS......................',
  '....S.S......SSSS...SSS...SSS.........',
  '...SS.SS....SS..S...S.S...S.SS.....SSS',
  'SS.S...S....S...SS.SS.SS.SS..SS...SS..',
  '.S.S...S...SS....S.S...SSS....SSSSS...',
  '.S.S...SS.SS.....SSS...SS.............',
  '.SSS....SSS...........................',
  '.SS...................................',
];
// prettier-ignore
const PAW = [
  '..PP.PP..',
  '..PP.PP..',
  'PP.....PP',
  'PP.PPP.PP',
  '..PPPPP..',
  '.PPPPPPP.',
  '.PPPPPPP.',
  '..PP.PP..',
];

const W = 190;
const H = 148;
const MARGIN = 8; // kept from the panel's top and bottom
const PAD = 14;
const PHOTO = { y: 31, w: 44, h: 40 };
const FLOOR_H = 7; // the floor in the photo
const ZOOM = 1.5; // the cat's size in it
const FIELD_X = PAD + PHOTO.w + PAD;
const SIGN_W = 74; // a signature's line
const ANSWER = { y: 125, h: 13, gap: 14 };

const answerW = (label: string) => textWidth(FONT_5X7, label) + 10;
const CONFIRM_X = Math.floor((W - answerW('CONFIRM') - ANSWER.gap - answerW('CANCEL')) / 2);
const CANCEL_X = CONFIRM_X + answerW('CONFIRM') + ANSWER.gap;

// Where the paper goes on a panel `width` x `height`: in the middle, level with `middle` as far as it fits.
function paperAt(middle: number, width: number, height: number): { x: number; y: number } {
  const y = Math.min(height - H - MARGIN, Math.max(MARGIN, middle - Math.floor(H / 2)));
  return { x: Math.max(0, Math.floor((width - W) / 2)), y: Math.max(0, y) };
}

/**
 * Dims the panel (`width` x `height`) and paints the paper for cat `name` in coat `coatId`, for `reward`
 * catcoins, level with `middle` (its box's). `px`: device pixels per sprite pixel.
 */
export function paintAdoption(paint: Paint, name: string, coatId: string, reward: number, middle: number, width: number, height: number, px: number): void {
  const { x, y } = paperAt(middle, width, height);
  const fine = Math.max(1, Math.floor(px / 2)) / px; // half a sprite pixel, in whole device pixels
  const write = (s: string, tx: number, ty: number, color: string) =>
    eachTextPixel(FONT_5X7, fontText(FONT_5X7, s, 40), x + tx, y + ty, (dx, dy) => paint(dx, dy, 1, 1, color));
  const centred = (s: string, ty: number, color: string) => write(s, Math.floor((W - textWidth(FONT_5X7, s)) / 2), ty, color);
  const line = (lx: number, ly: number, w: number) => paint(x + lx, y + ly, w, 1, COLOR.line);
  const label = (s: string, lx: number, ly: number) => text(paint, fontText(FONT_5X7, s, 40), x + lx, y + ly, fine, COLOR.label);

  // The paper, with a thin border.
  paint(0, 0, width, height, COLOR.dim);
  paint(x, y, W, H, COLOR.edge);
  paint(x + 1, y + 1, W - 2, H - 2, COLOR.line);
  paint(x + 1, y + 1, W - 2, 2, COLOR.paper);
  paint(x + 1, y + H - 3, W - 2, 2, COLOR.paper);
  paint(x + 1, y + 1, 2, H - 2, COLOR.paper);
  paint(x + W - 3, y + 1, 2, H - 2, COLOR.paper);
  paint(x + 4, y + 4, W - 8, H - 8, COLOR.paper);
  centred('ADOPTION PAPER', 10, COLOR.title);
  line(12, 22, W - 24);

  paintPhoto(paint, coatId, x + PAD, y + PHOTO.y, px);
  const field = (title: string, value: string, fy: number, color: string) => {
    label(title, FIELD_X, fy);
    write(value, FIELD_X, fy + 7, color);
    line(FIELD_X, fy + 16, W - FIELD_X - PAD);
  };
  field('NAME', name, 31, COLOR.ink);
  field('REWARD', coinsText(reward), 54, COLOR.reward);
  centred('GOES HOME WITH NEW OWNERS', 82, COLOR.ink);

  const catX = W - PAD - SIGN_W;
  paintRows(paint, SIGNATURE, x + PAD + 16, y + 98, () => COLOR.pen);
  paintRows(paint, PAW, x + catX + 33, y + 99, () => COLOR.title);
  for (const [title, sx] of [['NEW OWNER', PAD], ['CAT', catX]] as const) {
    line(sx, 109, SIGN_W);
    label(title, sx, 112);
  }

  for (const [title, ax, color] of [['CONFIRM', CONFIRM_X, COLOR.confirm], ['CANCEL', CANCEL_X, COLOR.cancel]] as const) {
    paint(x + ax, y + ANSWER.y, answerW(title), ANSWER.h, COLOR.edge);
    paint(x + ax + 1, y + ANSWER.y + 1, answerW(title) - 2, ANSWER.h - 2, color);
    write(title, ax + 5, ANSWER.y + 3, COLOR.answer);
  }
}

// The cat sitting on the floor, in the middle, at ZOOM its size, or a little less: its pixels are whole device pixels.
function paintPhoto(paint: Paint, coatId: string, x: number, y: number, px: number): void {
  const { sprite, letters } = coatOf(coatId).look;
  const sit = sprite.frame('sit');
  const zoom = Math.max(1, Math.floor(ZOOM * px)) / px;
  const snap = (v: number) => Math.round(v * px) / px;
  paint(x, y, PHOTO.w, PHOTO.h, COLOR.ink);
  paint(x + 1, y + 1, PHOTO.w - 2, PHOTO.h - 2, COLOR.sky);
  paint(x + 1, y + PHOTO.h - 1 - FLOOR_H, PHOTO.w - 2, FLOOR_H, COLOR.floor);
  const cx = snap(x + (PHOTO.w - sit[0].length * zoom) / 2);
  const cy = snap(y + PHOTO.h - 4 - sit.length * zoom);
  paintRows((dx, dy, w, h, color) => paint(cx + dx * zoom, cy + dy * zoom, w * zoom, h * zoom, color), sit, 0, 0, (ch) => letters[ch]);
}

/** Whether (px, py) is on the Confirm of the paper that paintAdoption paints with the same `middle`, `width` and `height`. */
export function onAdoptionConfirm(px: number, py: number, middle: number, width: number, height: number): boolean {
  const { x, y } = paperAt(middle, width, height);
  return px >= x + CONFIRM_X && px < x + CONFIRM_X + answerW('CONFIRM') && py >= y + ANSWER.y && py < y + ANSWER.y + ANSWER.h;
}
