#!/usr/bin/env node
// The catcoin economy as it is played: the real cat script in a fake VS Code window (test/sim/browser.js),
// clicking the cat boxes, the adoption paper and the vending machine. The rules alone: rules.js.
//
//   node test/economy/windows.js [--src <copy of src/>]
'use strict';

const assert = require('assert');
const path = require('path');
const { test } = require('node:test');
const { bundle, loadWorld, SRC } = require('../../scripts/bundle');
const { createBrowser } = require('../sim/browser');
const { layout } = require('../sim/layouts');
const { FRAME_MS } = require('../sim/session');

const srcAt = process.argv.indexOf('--src');
const srcDir = srcAt >= 0 ? path.resolve(process.argv[srcAt + 1]) : SRC;
const script = bundle(srcDir).then((code) => `'use strict';\n${code}`);
// Where things are on the panels, from the art itself.
const art = loadWorld(
  srcDir,
  `export { boxAt, boxMiddle, onHouse, panelSize } from '../browser/box-art';
   export { onAdoptionConfirm } from '../browser/adoption-art';
   export { distributionHit, DISTRIBUTION_W, DISTRIBUTION_H, paintDistribution } from '../browser/distribution-art';`
);

const SCALE = 2; // CSS px per sprite px
const COLS = 5; // of cat boxes, in a window this wide
const BOXES = 15;
const START = new Date(2026, 0, 5, 9).getTime();
const FULL = { slots: Array(6).fill(true), stockedAt: START };

const cat = (id, trust = 1, more = {}) => ({ id, name: id, coat: 'tuxedo', energy: 0.6, care: { fedAt: START, trust, playedAt: START }, ...more });

/** VS Code with `cats`, `coins` and `machine` saved, its cats out. */
async function play({ cats = [cat('Ann'), cat('Bob')], coins = 6, machine = FULL, start = START } = {}) {
  const storage = new Map(Object.entries({ cats, coins, machine }).map(([k, v]) => [`pixelCat.${k}`, JSON.stringify(v)]));
  const browser = createBrowser({ layout, seed: 1, startMs: start, storage, script: await script });
  const saved = (key) => JSON.parse(storage.get(`pixelCat.${key}`));
  const wait = async (seconds) => {
    for (let f = 0; f < (seconds * 1000) / FRAME_MS; f++) await browser.step();
    assert.deepStrictEqual(browser.errors, []);
  };
  await wait(1);
  return {
    browser,
    storage,
    wait,
    coins: () => saved('coins'),
    names: () => saved('cats').map((c) => c.name),
    packed: () => saved('cats').filter((c) => c.care?.packed).map((c) => c.name),
    /** Opens 'box' or 'distribution' from the 🐈‍⬛'s menu. */
    async open(panel) {
      browser.choose(panel);
      await wait(0.1);
    },
    /** Clicks `spot` on `panel`, `times` times in quick succession. */
    async click(panel, spot, times = 1) {
      for (let n = 1; n <= times; n++) {
        browser.mouse(panel, 'click', spot.x, spot.y, n);
        await wait(0.1);
      }
    },
    async hover(panel, spot) {
      browser.mouse(panel, 'mousemove', spot.x, spot.y);
      await wait(0.2);
    },
  };
}

/** The middle (CSS px) of where `hit` is true, on a panel `width` x `height` sprite px. */
function middleOf(width, height, hit) {
  const spots = [];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (hit(x, y)) spots.push([x, y]);
  assert.ok(spots.length, 'it is on the panel');
  const mean = (i) => (spots.reduce((sum, s) => sum + s[i], 0) / spots.length) * SCALE;
  return { x: mean(0), y: mean(1) };
}

/** Where cat `i`'s box and its house are, and the Confirm of its adoption paper. */
async function boxSpots(i) {
  const { boxAt, boxMiddle, onAdoptionConfirm, onHouse, panelSize } = await art;
  const { width, height } = panelSize(BOXES, COLS);
  return {
    box: middleOf(width, height, (x, y) => boxAt(x, y, COLS) === i && !onHouse(x, y, COLS, i)),
    house: middleOf(width, height, (x, y) => onHouse(x, y, COLS, i)),
    confirm: middleOf(width, height, (x, y) => onAdoptionConfirm(x, y, boxMiddle(i, COLS), width, height)),
  };
}

async function machineSpot(what) {
  const { distributionHit, DISTRIBUTION_W, DISTRIBUTION_H } = await art;
  return middleOf(DISTRIBUTION_W, DISTRIBUTION_H, (x, y) => distributionHit(x, y) === what);
}

const paperUp = (game) => game.browser.label('boxes').startsWith('Adoption paper');

// ---- adoption ----

test('the house opens the adoption paper; Confirm pays and the cat is gone', async () => {
  const game = await play({ cats: [cat('Ann', 1, { coat: 'koi' }), cat('Bob')] });
  const { house, confirm } = await boxSpots(0);
  await game.open('box');
  await game.hover('boxes', house);
  assert.strictEqual(game.browser.tooltip(), 'Ready for adoption');
  await game.click('boxes', house);
  assert.match(game.browser.label('boxes'), /Ann goes home with new owners, for 6 catcoins/);
  assert.strictEqual(game.browser.tooltip(), null);
  await game.click('boxes', confirm);
  await game.wait(1);
  assert.deepStrictEqual(game.names(), ['Bob']);
  assert.strictEqual(game.coins(), 12);
  assert.strictEqual(game.browser.drawn.catsInFrame, 1, 'only Bob is still out');
});

test('a click anywhere else on the paper is a no', async () => {
  const game = await play();
  const { box, house } = await boxSpots(0);
  await game.open('box');
  await game.click('boxes', house);
  await game.click('boxes', box);
  assert.ok(!paperUp(game));
  assert.deepStrictEqual([game.names(), game.coins(), game.packed()], [['Ann', 'Bob'], 6, []]);
});

test('a cat without all its hearts has no house: a click there packs it', async () => {
  const game = await play({ cats: [cat('Ann', 0.9)] });
  const { house } = await boxSpots(0);
  await game.open('box');
  await game.hover('boxes', house);
  assert.strictEqual(game.browser.tooltip(), null);
  await game.click('boxes', house);
  assert.ok(!paperUp(game));
  assert.deepStrictEqual(game.packed(), ['Ann']);
});

test('a cat adopted in another window meanwhile is not paid for again', async () => {
  const game = await play();
  const { house, confirm } = await boxSpots(0);
  await game.open('box');
  await game.click('boxes', house);
  game.storage.set('pixelCat.cats', JSON.stringify([cat('Bob')]));
  await game.click('boxes', confirm);
  assert.deepStrictEqual([game.names(), game.coins()], [['Bob'], 6]);
});

test('bug: a double click on the paper also clicked the box behind it', async () => {
  const game = await play();
  const { box, house, confirm } = await boxSpots(0);
  await game.open('box');
  await game.click('boxes', house);
  await game.click('boxes', box, 2);
  assert.deepStrictEqual(game.packed(), []);
  await game.click('boxes', house, 2);
  assert.ok(paperUp(game), 'a double click on the house leaves the paper up');
  await game.click('boxes', confirm, 2);
  assert.deepStrictEqual([game.names(), game.packed(), game.coins()], [['Bob'], [], 9]);
});

test('bug: two quick clicks on a box left the cat shut in', async () => {
  const game = await play();
  const { box } = await boxSpots(0);
  await game.open('box');
  await game.click('boxes', box);
  assert.deepStrictEqual(game.packed(), ['Ann']);
  await game.click('boxes', box, 2);
  assert.deepStrictEqual(game.packed(), ['Ann'], 'out and in again');
});

test('bug: the paper came back by itself after the cat lost a heart and got it back', async () => {
  const game = await play();
  const { house } = await boxSpots(0);
  await game.open('box');
  await game.click('boxes', house);
  game.browser.setDebug(true);
  await game.wait(1);
  game.browser.clickFish({ ctrlKey: true, shiftKey: true }); // debug: less trust
  await game.wait(1.5);
  assert.ok(!paperUp(game));
  game.browser.clickFish({ ctrlKey: true }); // ... and more
  await game.wait(1.5);
  assert.match(game.browser.label('boxes'), /Ann: trust 5 of 5 hearts.*ready for adoption/);
});

// ---- the vending machine ----

test('BUY takes 3 catcoins, shows the new cat and lets it out', async () => {
  const game = await play();
  await game.open('distribution');
  assert.match(game.browser.label('distribution'), /you have 6 catcoins; cats to buy: 6$/);
  await game.click('distribution', await machineSpot('buy'));
  const name = game.names()[2];
  assert.match(game.browser.label('distribution'), new RegExp(`you have 3 catcoins; cats to buy: 5; new: ${name}, `));
  await game.wait(1);
  assert.strictEqual(game.browser.drawn.catsInFrame, 3);

  await game.click('distribution', await machineSpot('close'));
  assert.ok(!game.browser.isOpen('distribution'));
  await game.open('distribution');
  assert.match(game.browser.label('distribution'), /cats to buy: 5$/, 'opened again, it no longer shows it');
});

test('with no cats left, one can be bought', async () => {
  const game = await play({ cats: [], coins: 3 });
  await game.open('distribution');
  await game.click('distribution', await machineSpot('buy'));
  await game.wait(1);
  assert.strictEqual(game.browser.drawn.catsInFrame, 1);
  assert.strictEqual(game.coins(), 0);
});

test('while no cat can be bought, BUY does nothing and says why', async () => {
  const buy = await machineSpot('buy');
  const cases = [
    [{ coins: 2 }, 'A cat costs 3 catcoins'],
    [{ machine: { slots: Array(6).fill(false), stockedAt: START } }, 'Sold out: a new cat comes at 6:00'],
    [{ cats: Array.from({ length: BOXES }, (_, i) => cat(`Cat${i}`)) }, 'Your boxes are full'],
  ];
  for (const [state, why] of cases) {
    const game = await play(state);
    const before = [game.names(), game.coins()];
    await game.open('distribution');
    await game.hover('distribution', buy);
    assert.strictEqual(game.browser.tooltip(), why);
    await game.click('distribution', buy);
    assert.deepStrictEqual([game.names(), game.coins()], before, why);
  }
});

test('bug: a double click on BUY bought two cats', async () => {
  const game = await play();
  const buy = await machineSpot('buy');
  await game.open('distribution');
  await game.click('distribution', buy, 3);
  assert.strictEqual(game.coins(), 3);
  await game.wait(1);
  await game.click('distribution', buy);
  assert.strictEqual(game.coins(), 0, 'a second later it buys again');
});

test('bug: the tooltip on BUY was out of date until the mouse moved', async () => {
  const start = new Date(2026, 0, 6, 5, 59, 55).getTime();
  const game = await play({ start, machine: { slots: Array(6).fill(false), stockedAt: start } });
  await game.open('distribution');
  await game.hover('distribution', await machineSpot('buy'));
  assert.match(game.browser.tooltip(), /Sold out/);
  await game.wait(6); // 6:00 passes
  assert.strictEqual(game.browser.tooltip(), null);
  assert.match(game.browser.label('distribution'), /cats to buy: 1$/);
  await game.click('distribution', await machineSpot('buy')); // the last one
  await game.wait(0.2);
  assert.match(game.browser.tooltip(), /Sold out/);
});

test('bug: the tooltip on BUY stayed up after Esc closed the machine', async () => {
  const game = await play({ coins: 0 });
  await game.open('distribution');
  await game.hover('distribution', await machineSpot('buy'));
  assert.ok(game.browser.tooltip());
  game.browser.pressEscape();
  await game.wait(0.1);
  assert.strictEqual(game.browser.tooltip(), null);
});

test('bug: 100 catcoins or more did not fit on the display', async () => {
  const { DISTRIBUTION_W, paintDistribution } = await art;
  const pixels = (coins) => {
    const all = new Map();
    const paint = (x, y, w, h, color) => {
      for (let py = y; py < y + h; py++) for (let px = x; px < x + w; px++) all.set(py * DISTRIBUTION_W + px, color);
    };
    paintDistribution(paint, { coins, slots: FULL.slots, bought: null, canBuy: true }, 0);
    return all;
  };
  const display = { left: 101, right: 127 }; // its inside, sprite px
  const none = pixels('');
  for (const coins of [0, 10, 100, 1000, 9999]) {
    const xs = [...pixels(coins)].filter(([at, color]) => none.get(at) !== color).map(([at]) => at % DISTRIBUTION_W);
    assert.ok(xs.length && Math.min(...xs) >= display.left && Math.max(...xs) <= display.right, `${coins} fits`);
  }
});

// ---- saves from before ----

test('cats saved by older versions come along: collars, coats taken out, more cats than boxes', async () => {
  const old = Array.from({ length: BOXES + 2 }, (_, i) => cat(`Old${i}`, 1, { coat: i % 2 ? 'taken-out' : 'koi', step: 'friend' }));
  const game = await play({ cats: old });
  for (const panel of ['box', 'distribution']) await game.open(panel);
  await game.wait(1);
  assert.strictEqual(game.names().length, BOXES + 2);
  assert.strictEqual(game.browser.drawn.catsInFrame, BOXES + 2);
});
