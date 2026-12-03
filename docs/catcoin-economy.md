# Catcoin economy

The planned way to get new cats (it replaces cats bringing friends, which are gone). Cats and accessories come from separate vending machines.

## Core loop

```text
Raise a cat to level 5
→ sell the cat for catcoins, based on rarity
→ spend 3 catcoins at the Cat or Accessory Machine
```

- A cat may be sold only at level 5.
- Selling removes the cat and frees its box.
- A discovered coat remains in the collection after its cat is sold.
- Players start with **6 catcoins**, allowing two initial purchases without selling a starter cat.
- Each machine purchase costs **3 catcoins**.

## Sale rewards

| Rarity | Catcoins |
| --- | ---: |
| Common | 3 |
| Uncommon | 4 |
| Rare | 6 |
| Epic | 8 |
| Legendary | 12 |

A common cat always funds one machine pull. A rarer cat funds more pulls.

## Vending machines

### Cat Machine

The Cat Machine is a six-slot vending machine. A stocked slot sells one random cat for **3 catcoins**.

- It begins with **two stocked slots**.
- Every **morning at 6:00**, it refills one empty slot.
- It holds at most **six** stocked cats; refilling pauses while full.
- Buying a cat empties one slot.
- At 15 owned cats, purchases are blocked until a box is free, but stocked slots keep their cats.
- Not built yet, needed once accessories also cost catcoins: at zero owned cats, the next stocked cat is free. Until then giving up the last cat always pays for the next one.

This caps the long-term supply at one new cat stocked per day, while letting an absent player return to accumulated stock.

### Accessory Machine

- Always available.
- Costs **3 catcoins**.
- Gives one random accessory.

## Accessories

- The machine can roll cosmetic accessories and accessories with a bonus effect.
- An accessory enters inventory until applied to a cat.
- Applying an accessory is permanent and consumes it; it cannot be retrieved.
- An accessorized cat takes its accessory with it when sold, providing a natural inventory sink.
- Start with one accessory slot per cat; any bonus-stacking rules must be explicit before implementation.

## Early pacing estimate

The Cat Machine refills at most one slot a day, capping new-cat availability at **1 cat/day** (7/week), regardless of roster size. More active cats still produce more sale coins and therefore more accessory purchases or saved catcoins.

These are initial estimates only. Tune the trust pace, rarity payouts, initial stock, and daily refill against a simulation.
