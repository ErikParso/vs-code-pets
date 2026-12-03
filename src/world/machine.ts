// The vending machine of the cat distribution system: six slots, each with a cat in it or empty.
// Every morning one empty slot gets a cat, VS Code open or not. Which cat it is, is made up only when
// it is bought. Kept in storage shared by every VS Code window.
import type { CatDef } from './cat';
import type { Clock } from './clock';
import { BOXES, type Collection } from './collection';
import { newCat } from './new-cat';
import type { Random } from './random';
import type { Wallet } from './wallet';

export const PRICE = 3; // catcoins
const RESTOCK_HOUR = 6; // in the morning, local time
const FIRST_SLOTS = [true, true, false, false, false, false];

export interface SavedMachine {
  slots: boolean[]; // whether each has a cat in it
  stockedAt: number; // ms, like Date.now: every morning up to then has been
}

/** Where the machine is kept: null if it never was (then it starts as FIRST_SLOTS). */
export interface MachineStore {
  load(): SavedMachine | null;
  save(machine: SavedMachine): void;
}

export class Machine {
  constructor(
    private readonly store: MachineStore,
    private readonly wallet: Wallet,
    private readonly collection: Collection,
    private readonly random: Random,
    private readonly clock: Clock
  ) {}

  /** Whether each slot has a cat in it, with those of the mornings since it was last looked at. */
  slots(): readonly boolean[] {
    const now = this.clock.now();
    const saved = this.store.load();
    const slots = saved ? [...saved.slots] : [...FIRST_SLOTS];
    const due = saved ? morningsBetween(saved.stockedAt, now, slots.length) : 0;
    if (saved && !due && saved.stockedAt <= now) return slots; // (later than now: the clock was set back, so count from now)
    for (let n = 0; n < due && slots.includes(false); n++) slots[slots.indexOf(false)] = true;
    this.store.save({ slots, stockedAt: now });
    return slots;
  }

  /** Why a cat can't be bought now, as the player is told; null if it can. */
  whyNot(): string | null {
    if (!this.slots().includes(true)) return `Sold out: a new cat comes at ${RESTOCK_HOUR}:00`;
    if (this.collection.cats().length >= BOXES) return 'Your boxes are full';
    if (this.wallet.coins() < PRICE) return `A cat costs ${PRICE} catcoins`;
    return null;
  }

  /** Buys the cat in one of the slots: made up now, and yours at once. Null if it can't be (whyNot). */
  buy(): { slot: number; cat: CatDef } | null {
    if (this.whyNot()) return null;
    const slots = this.slots();
    const slot = this.random.oneOf(slots.flatMap((full, i) => (full ? [i] : [])));
    const cat = newCat(this.collection.cats(), this.random, this.clock);
    this.collection.add(cat);
    if (!this.collection.cats().some((c) => c.id === cat.id)) return null; // not saved (the storage is full): not paid for
    this.store.save({ slots: slots.map((full, i) => full && i !== slot), stockedAt: this.clock.now() });
    this.wallet.add(-PRICE);
    return { slot, cat };
  }
}

// How many times it turned RESTOCK_HOUR after `from`, up to `to` (ms); `max` at most.
function morningsBetween(from: number, to: number, max: number): number {
  const morning = new Date(from);
  morning.setHours(RESTOCK_HOUR, 0, 0, 0);
  if (morning.getTime() <= from) morning.setDate(morning.getDate() + 1);
  let count = 0;
  for (; morning.getTime() <= to && count < max; morning.setDate(morning.getDate() + 1)) count++;
  return count;
}
