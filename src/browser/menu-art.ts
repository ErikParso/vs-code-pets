// The 🐈‍⬛'s menu buttons, each a tile in a dark frame. The fish button: a metal bucket with a fish
// lying across the top. The box button: a pile of closed boxes, a cat's eyes and name sticker on
// two, the third still empty. The yarn button: a wicker basket of balls of yarn. The cards button: a
// fan of collectible cards. The distribution button: a vending machine of cats. The sheet button (debug mode): a cat sitting.
import { basicStriped, PALETTE, PROPS } from '../world/sprites';
import { CLOSED_CARD, PANEL } from './box-art';
import { paintRows, type Paint } from './pixel-art';

const MENU = { frameDark: '#16111c', frameLight: '#4a3d5a', inside: '#2b2235' };

// The bucket: H light, G metal, D shade; the fish in the game's colours.
const BUCKET_COLORS: Record<string, string> = { ...PALETTE, H: '#c9d1d9', G: '#9aa3ad', D: '#5f6770' };
// prettier-ignore
const BUCKET = [
  ...PROPS.fishA.map((r) => `.....${r}.....`),
  '.KKKKKKKKKKKKKKKKKK.',
  '.KHHHHHHHHHHHHHHHHK.',
  '.KKKKKKKKKKKKKKKKKK.',
  '..KHHGGGGGGGGGGGDK..',
  '..KHGGGGGGGGGGGGDK..',
  '..KHGGGGGGGGGGGGDK..',
  '..KKKKKKKKKKKKKKKK..',
  '...KHGGGGGGGGGGDK...',
  '...KHGGGGGGGGGGDK...',
  '...KHGGGGGGGGGGDK...',
  '....KKKKKKKKKKKK....',
];

// The pile: the closed box's colours (B its shade), S the slot, Y eyes, Q a sticker.
const PILE_COLORS: Record<string, string> = { ...CLOSED_CARD, S: PANEL.slot, Y: PANEL.eyes, Q: PANEL.sticker };
const CAT_BOX = ['kkkkkkkkkk', 'kLLLLLLLLk', 'kFSYSSYSFk', 'kFFFFFFFFk', 'kFQQQQQFFk', 'kBBBBBBBBk', 'kkkkkkkkkk'];
const EMPTY_BOX = ['kkkkkkkkkk', 'kLLLLLLLLk', 'kFSSSSSSFk', 'kFFFFFFFFk', 'kFFFFFFLFk', 'kBBBBBBBBk', 'kkkkkkkkkk'];
const PILE = [...CAT_BOX.map((r) => `.....${r}.....`), ...EMPTY_BOX.map((r, y) => r + CAT_BOX[y])];

// The basket: T wicker, U its shade; balls of yarn in it, blue (B, N), the game's red (R, S) and
// green (E, F), the red one's loose end hanging over the front.
const YARN_COLORS: Record<string, string> = { ...PALETTE, N: '#2d6aa3', E: '#5fb35a', F: '#3a7d37', T: '#c99457', U: '#8a5a2e' };
// prettier-ignore
const YARN = [
  '........KKK.........',
  '.......KRRSK........',
  '....KKKRSSRRKKKK....',
  '...KBBKSRRSRKEEFK...',
  '..KBNNKRRSSRKFFEEK..',
  '..KNBBNKSRRKFEEFEK..',
  '..KBBNNBKKKKEEFFEK..',
  '.KKKKKKKKKKRKKKKKKK.',
  '.KTTTTTTTTTTRTTTTTK.',
  '.KUTUUTUUTUURUUTUUK.',
  '.KTUTTUTTUTRUTTUTTK.',
  '..KUTUUTUUTRUTUUTK..',
  '..KTUTTUTTUTRUTTUK..',
  '...KKKKKKKKKKKKKK...',
];

// The cards: two collectible cards, a rare one (blue) behind an uncommon one (green) with a cat's
// face and its name plate.
const CARDS_COLORS: Record<string, string> = { ...PALETTE, k: '#000000', G: '#5cc46a', B: '#4f9bd9', w: '#f6f0dc' };
// prettier-ignore
const CARDS = [
  '....kkkkkkkk........',
  '...kBBBBBBBBk.......',
  '...kBkkkkkkBk.......',
  '...kBk..kkkkkkkk....',
  '...kBk.kGGGGGGGGk...',
  '...kBk.kGkkkkkkGk...',
  '...kBk.kGkK..KkGk...',
  '...kBk.kGkKOOKkGk...',
  '...kBk.kGkOKKOkGk...',
  '...kBBBkGkOPPOkGk...',
  '...kkkkkGkkkkkkGk...',
  '.......kGwwwwwwGk...',
  '.......kGwkkkkwGk...',
  '.......kGwwwwwwGk...',
  '.......kGGGGGGGGk...',
  '........kkkkkkkk....',
];

// The vending machine: R its body, D its shade, cats' heads (O, w, B) on two shelves (s) behind the
// glass (g), a catcoin (Y) over the slot, and the hatch they come out of.
const MACHINE_COLORS: Record<string, string> = { k: '#000000', R: '#d9506e', D: '#9c2f4b', g: '#2a4c70', s: '#6b7178', O: '#e8913a', w: '#f6f0dc', B: '#858c9a', Y: '#f2c53d' };
// prettier-ignore
const MACHINE = [
  'kkkkkkkkkkkkkkkk',
  'kRRRRRRRRRRRRRRk',
  'kRkkkkkkkkkRRRRk',
  'kRkOgOgwgwkRYYRk',
  'kRkOOOgwwwkRYYRk',
  'kRkssssssskRRRRk',
  'kRkBgBgOgOkRkkRk',
  'kRkBBBgOOOkRRRRk',
  'kRkssssssskRwwRk',
  'kRkkkkkkkkkRwwRk',
  'kRRRRRRRRRRRRRRk',
  'kRRkkkkkkkRRRRRk',
  'kRRkkkkkkkRRRRRk',
  'kDDDDDDDDDDDDDDk',
  'kkkkkkkkkkkkkkkk',
  '.kk..........kk.',
];

/** The 🐈‍⬛'s menu buttons, in order. The sheet shows only in debug mode. */
export type MenuButton = 'fish' | 'yarn' | 'box' | 'cards' | 'distribution' | 'sheet';

const ICONS = {
  fish: [BUCKET, BUCKET_COLORS],
  yarn: [YARN, YARN_COLORS],
  box: [PILE, PILE_COLORS],
  cards: [CARDS, CARDS_COLORS],
  distribution: [MACHINE, MACHINE_COLORS],
  sheet: [basicStriped.frame('sit'), PALETTE], // just a cat
} as const;

export const BUTTON_W = BUCKET[0].length + 8;
export const BUTTON_H = BUCKET.length + 8;

/** Paints one of the 🐈‍⬛'s menu buttons, BUTTON_W x BUTTON_H sprite px. */
export function paintButton(paint: Paint, button: MenuButton): void {
  paint(0, 0, BUTTON_W, BUTTON_H, MENU.frameDark);
  paint(1, 1, BUTTON_W - 2, BUTTON_H - 2, MENU.frameLight);
  paint(2, 2, BUTTON_W - 4, BUTTON_H - 4, MENU.inside);
  const [art, colors] = ICONS[button];
  paintRows(paint, art, Math.floor((BUTTON_W - art[0].length) / 2), Math.floor((BUTTON_H - art.length) / 2), (ch) => colors[ch]);
}
