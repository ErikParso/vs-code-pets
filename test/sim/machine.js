#!/usr/bin/env node
// The vending machine's rules (src/world/machine.ts): a cat every morning at 6:00, VS Code open or
// not, and what buying one does, with another VS Code window open too.
//
//   node test/sim/machine.js
'use strict';

const assert = require('assert');
const { loadWorld, SRC } = require('../../scripts/bundle');
const { seededRandom } = require('./session');

const at = (day, hour, minute = 0) => new Date(2026, 0, day, hour, minute).getTime(); // local time

async function main() {
  const { Collection, Machine, Random, Wallet, storageCatStore } = await loadWorld(SRC, "export { Machine } from './machine'; export { Wallet } from './wallet';");
  const memory = () => {
    let value = null;
    return { load: () => value, save: (v) => (value = v) };
  };
  let now = at(5, 17);
  const wallet = new Wallet(memory());
  const collection = new Collection(memory());
  const machine = new Machine(memory(), wallet, collection, new Random(seededRandom(1)), { now: () => now });
  const stockAt = (time) => {
    now = time;
    return machine.slots().filter(Boolean).length;
  };

  assert.strictEqual(stockAt(at(5, 17)), 2, 'it starts with two cats');
  assert.strictEqual(stockAt(at(6, 5, 59)), 2, 'none comes before 6:00');
  assert.strictEqual(stockAt(at(6, 6)), 3, 'one comes at 6:00');
  assert.strictEqual(stockAt(at(6, 23)), 3, 'only one a day');
  assert.strictEqual(stockAt(at(8, 7)), 5, 'one for every morning away');
  assert.strictEqual(stockAt(at(28, 7)), 6, 'no more than its slots');

  const cats = collection.cats().length;
  const { cat } = machine.buy();
  assert.strictEqual(stockAt(now), 5, 'a cat bought leaves its slot');
  assert.strictEqual(wallet.coins(), 3, 'it costs 3 catcoins');
  assert.deepStrictEqual(collection.cats()[cats], cat, 'it joins your cats');
  machine.buy();
  assert.strictEqual(machine.buy(), null, 'none without catcoins');
  assert.strictEqual(stockAt(now), 4, 'and then none leaves its slot');

  const full = new Collection({ load: () => [], save: () => {} }); // storage that is full: nothing is saved
  const rich = new Wallet(memory());
  assert.strictEqual(new Machine(memory(), rich, full, new Random(seededRandom(1)), { now: () => now }).buy(), null);
  assert.strictEqual(rich.coins(), 6, 'a cat that could not be saved costs nothing');

  stockAt(at(60, 12)); // the clock is a month ahead...
  wallet.add(9);
  for (let i = 0; i < 3; i++) machine.buy();
  assert.strictEqual(stockAt(at(29, 12)), 3);
  assert.strictEqual(stockAt(at(30, 12)), 4, '... and set right: cats keep coming');

  // Another window's copy of the storage is a moment behind when it saves the cats, as it does all the time.
  const storage = new Map();
  let behind = null;
  const windowOn = (read) => new Collection(storageCatStore(() => ({ getItem: (k) => read().get(k) ?? null, setItem: (k, v) => storage.set(k, v) })));
  const here = windowOn(() => storage);
  const there = windowOn(() => behind ?? storage);
  here.cats();
  here.add({ ...cat, id: 'bought-just-before' });
  behind = new Map(storage);
  here.add(cat);
  there.care.save(there.care.load());
  assert.ok(here.cats().some((c) => c.id === cat.id), 'a cat bought stays, whatever other windows save');

  console.log('Vending machine: PASS');
}

main().catch((e) => {
  console.error(`Vending machine: FAIL: ${e.message}`);
  process.exitCode = 1;
});
