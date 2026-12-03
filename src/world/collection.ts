// Your cats: the collection, kept in storage shared by every VS Code window. It starts as FIRST_CATS.
// Each cat is kept as one record: what it is (its def) and its care, together. So a cat that goes
// takes its care with it, and there is no care without a cat.
import type { CatDef } from './cat';
import type { CareStore, SavedCare } from './care';
import type { Shine } from './shine';

export const BOXES = 15; // the most cats you can have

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

export class Collection {
  /** The cats' care, as the World keeps it: by id, read from and saved into their records. */
  readonly care: CareStore = {
    load: () => Object.fromEntries(this.records().map((r) => [r.id, r.care ?? {}])),
    // Only into cats still here: a cat gone (from another window, say) gets no care back.
    save: (all) => this.store.save(this.records().map((r) => (all[r.id] ? { ...r, care: all[r.id] } : r))),
  };

  constructor(private readonly store: CatStore) {}

  /** Your cats, in the order they came. */
  cats(): CatDef[] {
    return this.records().map(({ care, ...def }) => def);
  }

  /** Packs `id` in its box if it is out, lets it out if it is packed (world.ts does the rest). */
  togglePacked(id: string): void {
    this.store.save(this.records().map((c) => (c.id === id ? { ...c, care: { ...c.care, packed: !c.care?.packed } } : c)));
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
