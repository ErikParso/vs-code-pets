// What is kept between sessions: the cats (collection.ts), the coats ever seen (seen.ts), the wallet
// (wallet.ts) and the vending machine (machine.ts), each as JSON under its own key of VS Code's
// localStorage, which all its windows share.
import type { CatRecord, CatStore } from '../world/collection';
import type { SeenCoat, SeenStore } from '../world/seen';
import type { MachineStore, SavedMachine } from '../world/machine';
import { isShine } from '../world/shine';
import type { WalletStore } from '../world/wallet';

const CATS_KEY = 'pixelCat.cats'; // [{id, name, coat, energy, shine?, care: {fedAt, trust, playedAt, packed}}]
const SEEN_KEY = 'pixelCat.seen'; // [{coatId, shine?: 'silver' | 'rainbow'}, ...]
const COINS_KEY = 'pixelCat.coins'; // a number
const MACHINE_KEY = 'pixelCat.machine'; // {slots: [true, ...], stockedAt}

/** The part of the Web Storage API the stores need. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

// JSON under `key` of `storage()` (looked up on every use); `empty` if there is none, or no storage.
function jsonKey<T>(storage: () => KeyValueStorage, key: string, empty: T): { load(): T; save(value: T): void } {
  return {
    load() {
      try {
        const text = storage().getItem(key);
        return text ? (JSON.parse(text) as T) : empty;
      } catch (e) {
        return empty;
      }
    },
    save(value: T) {
      try {
        // Only a change is written: every window saves the cats all the time, and one whose copy is a moment
        // behind would undo what another window just did (a cat bought there would be gone).
        const text = JSON.stringify(value);
        if (text !== storage().getItem(key)) storage().setItem(key, text);
      } catch (e) {
        // No storage: it just starts afresh next time.
      }
    },
  };
}

/** A CatStore on top of `storage()`. */
export function storageCatStore(storage: () => KeyValueStorage): CatStore {
  return jsonKey<CatRecord[] | null>(storage, CATS_KEY, null);
}

const local = () => localStorage;
const seen = jsonKey<unknown>(local, SEEN_KEY, []);

export const localCatStore = storageCatStore(local);
export const localWalletStore: WalletStore = jsonKey<number | null>(local, COINS_KEY, null);
export const localMachineStore: MachineStore = jsonKey<SavedMachine | null>(local, MACHINE_KEY, null);
/** Anything there that is not a coat seen is dropped (the plain coat ids saved before shines came in too). */
export const localSeenStore: SeenStore = {
  load: () => {
    const all = seen.load();
    if (!Array.isArray(all)) return [];
    return all.flatMap((s): SeenCoat[] =>
      s && typeof s === 'object' && typeof s.coatId === 'string' ? [{ coatId: s.coatId, ...(isShine(s.shine) ? { shine: s.shine } : {}) }] : []
    );
  },
  save: seen.save,
};
