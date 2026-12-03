// Your cats: the collection, kept in storage shared by every VS Code window. It starts as FIRST_CATS.
// Each cat is kept as one record: what it is (its def) and its care, together. So a cat that goes
// takes its care with it, and there is no care without a cat.
import type { CatDef } from './cat';
import { halfHearts, HEARTS, type CareStore, type SavedCare } from './care';
import { coatOf, type Rarity } from './coats';
import type { Shine } from './shine';

export const BOXES = 15; // the most cats you can have

// The catcoins for giving a cat up for adoption, by its coat's rarity.
const REWARD: Record<Rarity, number> = { common: 3, uncommon: 4, rare: 6, epic: 8, legendary: 12 };

/** The cats a collection starts with. */
export const FIRST_CATS: readonly CatDef[] = [
  { id: 'jexit', name: 'Jexit', coat: 'red-tabby-and-white', energy: 0.7 },
  { id: 'erik', name: 'Erik', coat: 'tuxedo', energy: 1 },
  { id: 'boris', name: 'Boris', coat: 'brown-tabby-and-white', energy: 0.3 },
];

/** A cat as it is kept: its def and, once it has been out, its care. */
export interface CatRecord extends CatDef {
  care?: Partial<SavedCare>;
}

/** Where the collection is kept: null if it never was (then it starts as the first cats). */
export interface CatStore {
  load(): CatRecord[] | null;
  save(cats: CatRecord[]): void;
}

/** The catcoins for giving `cat` up for adoption; null while it can't be: it needs all its hearts. */
export function adoptionReward(cat: CatRecord): number | null {
  return halfHearts(cat.care?.trust ?? 0) === 2 * HEARTS ? REWARD[coatOf(cat.coat).rarity] : null;
}

export class Collection {
  /** The cats' care, as the World keeps it: by id, read from and saved into their records. */
  readonly care: CareStore = {
    load: () => Object.fromEntries(this.records().flatMap((r) => (r.care ? [[r.id, r.care]] : []))),
    // Only into cats still here: a cat gone (from another window, say) gets no care back.
    save: (all) => this.store.save(this.records().map((r) => (all[r.id] ? { ...r, care: all[r.id] } : r))),
  };

  constructor(private readonly store: CatStore) {}

  /** Your cats, in the order they came. */
  cats(): CatDef[] {
    return this.records().map(({ care, ...def }) => def);
  }

  /** `cat` joins your cats. */
  add(cat: CatDef): void {
    this.store.save([...this.records(), cat]);
  }

  /** Packs `id` in its box if it is out, lets it out if it is packed (world.ts does the rest). */
  togglePacked(id: string): void {
    this.store.save(this.records().map((c) => (c.id === id ? { ...c, care: { ...c.care, packed: !c.care?.packed } } : c)));
  }

  /**
   * Gives `id` up for adoption: it leaves for good, its care with it. Returns the catcoins for it; 0 if it
   * is gone already (from another window, say) or can't be adopted: checked against what is saved.
   */
  adopt(id: string): number {
    const records = this.records();
    const cat = records.find((c) => c.id === id);
    const reward = cat && adoptionReward(cat);
    if (!reward) return 0;
    this.store.save(records.filter((c) => c !== cat));
    return reward;
  }

  /** Your cats as they are kept, each with its care; the first time, the first cats. */
  records(): CatRecord[] {
    const saved = this.store.load();
    if (saved) return saved;
    const first = FIRST_CATS.map((c) => ({ ...c }));
    this.store.save(first);
    return first;
  }

  /** Debug: gives `id` a shine, or takes it away (undefined). */
  setShine(id: string, shine: Shine | undefined): void {
    this.store.save(
      this.records().map((c) => {
        if (c.id !== id) return c;
        const { shine: _old, ...rest } = c;
        return shine ? { ...rest, shine } : rest;
      })
    );
  }
}
