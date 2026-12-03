#!/usr/bin/env node
// The catcoin economy's rules (docs/catcoin-economy.md), without any windows: the wallet, adoption, new
// cats, the vending machine, and several VS Code windows sharing one storage. The windows are tested in
// windows.js.
//
//   node test/economy/rules.js [--src <copy of src/>]
'use strict';

const assert = require('assert');
const path = require('path');
const { test } = require('node:test');
const { loadWorld, SRC } = require('../../scripts/bundle');
const { seededRandom } = require('../sim/session');

const srcAt = process.argv.indexOf('--src');
const api = loadWorld(
  srcAt >= 0 ? path.resolve(process.argv[srcAt + 1]) : SRC,
  `export { Machine } from './machine';
   export { Wallet, coinsText } from './wallet';
   export { adoptionReward, BOXES } from './collection';
   export { newCat } from './new-cat';
   export { COATS } from './coats';`
);

const at = (day, hour, minute = 0) => new Date(2026, 0, day, hour, minute).getTime(); // local time

/** Somewhere to keep a value. */
function memory(value = null) {
  return { load: () => value, save: (v) => (value = v) };
}

const cat = (id, more = {}) => ({ id, name: id, coat: 'tuxedo', energy: 1, care: { fedAt: 0, trust: 1 }, ...more });

/** A vending machine on Monday the 5th at 17:00, with its wallet and collection; `stock(time)` moves the clock and counts its cats. */
async function shop({ coins = null, cats = null, saved = null } = {}) {
  const { Collection, Machine, Random, Wallet } = await api;
  let now = at(5, 17);
  const store = memory(saved);
  const wallet = new Wallet(memory(coins));
  const collection = new Collection(memory(cats));
  const random = new Random(seededRandom(1));
  const machine = new Machine(store, wallet, collection, random, { now: () => now });
  const stock = (time = now) => {
    now = time;
    return machine.slots().filter(Boolean).length;
  };
  return { wallet, collection, machine, store, stock };
}

const FULL = { slots: Array(6).fill(true), stockedAt: at(5, 17) };
const SOLD_OUT = { slots: Array(6).fill(false), stockedAt: at(5, 17) };

// ---- the wallet ----

test('a wallet starts with 6 catcoins and keeps what it has', async () => {
  const { Wallet } = await api;
  const store = memory();
  assert.strictEqual(new Wallet(store).coins(), 6);
  new Wallet(store).add(-6);
  assert.strictEqual(new Wallet(store).coins(), 0, 'an empty wallet is not a new one');
  new Wallet(store).add(4);
  assert.strictEqual(new Wallet(store).coins(), 4);
});

test('one catcoin, two catcoins', async () => {
  const { coinsText } = await api;
  assert.deepStrictEqual([0, 1, 2].map(coinsText), ['0 catcoins', '1 catcoin', '2 catcoins']);
});

// ---- adoption ----

test('a cat with all its hearts is worth its rarity, in every coat', async () => {
  const { adoptionReward, COATS } = await api;
  const worth = { common: 3, uncommon: 4, rare: 6, epic: 8, legendary: 12 };
  for (const coat of COATS) assert.strictEqual(adoptionReward(cat('a', { coat: coat.id })), worth[coat.rarity], coat.name);
});

test('a cat short of half a heart, or never out yet, can not be adopted', async () => {
  const { adoptionReward, Collection } = await api;
  const notYet = [cat('a', { care: { trust: 0.99 } }), cat('b', { care: undefined })];
  assert.deepStrictEqual(notYet.map(adoptionReward), [null, null]);
  const collection = new Collection(memory(notYet));
  assert.strictEqual(collection.adopt('a'), 0);
  assert.strictEqual(collection.cats().length, 2);
});

test('an adopted cat leaves for good, paid for once', async () => {
  const { Collection } = await api;
  const collection = new Collection(memory([cat('a'), cat('b')]));
  const care = collection.care.load();
  assert.strictEqual(collection.adopt('a'), 3);
  assert.strictEqual(collection.adopt('a'), 0, 'not paid for again');
  collection.care.save(care); // the window it roamed in saves it once more
  assert.deepStrictEqual(collection.cats().map((c) => c.id), ['b']);
});

test('with every cat adopted there are none: the first cats do not come back', async () => {
  const { Collection } = await api;
  const collection = new Collection(memory([cat('a')]));
  collection.adopt('a');
  assert.deepStrictEqual(collection.cats(), []);
});

test('giving up your last cat always pays for the next one', async () => {
  const { wallet, collection, machine } = await shop({ coins: 0, cats: [cat('a')] });
  wallet.add(collection.adopt('a'));
  assert.ok(machine.buy());
});

// ---- new cats ----

test('a new cat has a free name, its own id, a coat that can be had and some energy', async () => {
  const { newCat, COATS, Random } = await api;
  const random = new Random(seededRandom(1));
  const cats = [];
  for (let i = 0; i < 50; i++) cats.push(newCat(cats, random, { now: () => at(5, 17) + i }));
  assert.strictEqual(new Set(cats.map((c) => c.name)).size, 50);
  assert.strictEqual(new Set(cats.map((c) => c.id)).size, 50);
  for (const c of cats) {
    const coat = COATS.find((k) => k.id === c.coat);
    assert.ok(coat && !coat.lockedByDonation, `${c.coat} can be had`);
    assert.ok(c.energy >= 0.3 && c.energy <= 1);
  }
  assert.ok(cats.some((c) => c.shine) && cats.some((c) => !c.shine), 'some shine, most do not');
});

// ---- the vending machine ----

test('a cat comes every morning at 6:00, until every slot has one', async () => {
  const { stock } = await shop();
  assert.strictEqual(stock(), 2, 'it starts with two');
  assert.strictEqual(stock(at(6, 5, 59)), 2, 'none before 6:00');
  assert.strictEqual(stock(at(6, 6)), 3, 'one at 6:00');
  assert.strictEqual(stock(at(6, 23)), 3, 'only one a day');
  assert.strictEqual(stock(at(8, 7)), 5, 'one for every morning away');
  assert.strictEqual(stock(at(28, 7)), 6, 'no more than its slots');
});

test('mornings that pass while it is full are not made up for', async () => {
  const { machine, stock } = await shop({ saved: FULL });
  stock(at(20, 12));
  machine.buy();
  assert.strictEqual(stock(at(20, 13)), 5);
  assert.strictEqual(stock(at(21, 6)), 6);
});

test('buying takes 3 catcoins and one cat from the machine, and the cat is yours', async () => {
  const { wallet, collection, machine, store, stock } = await shop({ saved: FULL });
  const before = collection.cats();
  const { slot, cat: bought } = machine.buy();
  assert.strictEqual(wallet.coins(), 3);
  assert.deepStrictEqual(collection.cats(), [...before, bought]);
  assert.strictEqual(stock(), 5);
  assert.strictEqual(store.load().slots[slot], false, 'from the slot that shows it');
});

test('nothing is bought without catcoins, a cat in the machine and a free box', async () => {
  const { BOXES } = await api;
  const boxes = (n) => Array.from({ length: n }, (_, i) => cat(`c${i}`));
  const cases = [
    [{ coins: 2, saved: FULL }, 'A cat costs 3 catcoins'],
    [{ saved: SOLD_OUT }, 'Sold out: a new cat comes at 6:00'],
    [{ saved: FULL, cats: boxes(BOXES) }, 'Your boxes are full'],
  ];
  for (const [state, why] of cases) {
    const { wallet, collection, machine, stock } = await shop(state);
    const before = [wallet.coins(), collection.cats(), stock()];
    assert.strictEqual(machine.whyNot(), why);
    assert.strictEqual(machine.buy(), null);
    assert.deepStrictEqual([wallet.coins(), collection.cats(), stock()], before, why);
  }
  const { machine } = await shop({ coins: 3, saved: FULL, cats: boxes(BOXES - 1) });
  assert.ok(machine.buy(), 'the last box, for the last catcoins');
});

test('bug: after the clock was ahead and set right, the machine stayed sold out', async () => {
  const { stock } = await shop({ saved: { ...SOLD_OUT, stockedAt: at(60, 12) } });
  assert.strictEqual(stock(at(10, 12)), 0);
  assert.strictEqual(stock(at(12, 12)), 2);
});

test('bug: a cat that could not be saved was paid for', async () => {
  const { Collection, Machine, Random, Wallet } = await api;
  const wallet = new Wallet(memory());
  const full = new Collection({ load: () => [], save: () => {} }); // storage that is full
  const store = memory(FULL);
  assert.strictEqual(new Machine(store, wallet, full, new Random(seededRandom(1)), { now: () => at(5, 18) }).buy(), null);
  assert.strictEqual(wallet.coins(), 6);
  assert.ok(store.load().slots.every(Boolean), 'and it is still in the machine');
});

// ---- several VS Code windows ----

/** Two windows on one storage. `lag()`: from now on the other one reads it as it is now, and saves over what is really there. */
async function twoWindows(cats) {
  const { Collection, storageCatStore } = await api;
  const storage = new Map([['pixelCat.cats', JSON.stringify(cats)]]);
  let behind = null;
  const windowOn = (read) => new Collection(storageCatStore(() => ({ getItem: (k) => read().get(k) ?? null, setItem: (k, v) => storage.set(k, v) })));
  const other = windowOn(() => behind ?? storage);
  return {
    here: windowOn(() => storage),
    lag: () => (behind = new Map(storage)),
    otherSaves: () => other.care.save(other.care.load()), // as every window does all the time
  };
}

test('bug: a cat just bought was lost when another window saved', async () => {
  const { here, lag, otherSaves } = await twoWindows([cat('a')]);
  lag();
  here.add(cat('new'));
  otherSaves();
  assert.deepStrictEqual(here.cats().map((c) => c.id), ['a', 'new']);
});

test('bug: ... and so was a second one, bought right after', async () => {
  const { here, lag, otherSaves } = await twoWindows([cat('a')]);
  here.add({ id: 'new', name: 'New', coat: 'tuxedo', energy: 1 }); // has no care yet
  lag();
  here.add(cat('second'));
  otherSaves();
  assert.deepStrictEqual(here.cats().map((c) => c.id), ['a', 'new', 'second']);
});

test('bug: a cat just adopted came back when another window saved', async () => {
  const { here, lag, otherSaves } = await twoWindows([cat('a'), cat('b')]);
  lag();
  here.adopt('a');
  otherSaves();
  assert.deepStrictEqual(here.cats().map((c) => c.id), ['b']);
});
