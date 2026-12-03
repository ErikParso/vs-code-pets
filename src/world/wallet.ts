// Your catcoins, kept in storage shared by every VS Code window (docs/catcoin-economy.md).

export const FIRST_COINS = 6; // what a wallet starts with

/** Where the wallet's balance is kept: null if it never was (then it starts as FIRST_COINS). */
export interface WalletStore {
  load(): number | null;
  save(coins: number): void;
}

/** "6 catcoins". */
export function coinsText(coins: number): string {
  return `${coins} catcoin${coins === 1 ? '' : 's'}`;
}

export class Wallet {
  constructor(private readonly store: WalletStore) {}

  /** The catcoins you have; the first time, the first ones. */
  coins(): number {
    const saved = this.store.load();
    if (saved !== null) return saved;
    this.store.save(FIRST_COINS);
    return FIRST_COINS;
  }

  add(coins: number): void {
    this.store.save(this.coins() + coins);
  }
}
