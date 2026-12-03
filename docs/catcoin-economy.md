# Catcoin economy

How you get new cats: raise one, give it up for adoption for catcoins, and buy another from the vending machine.

## Core loop

```text
Raise a cat to level 5
→ sell the cat for catcoins, based on rarity
→ spend 3 catcoins at the Cat Machine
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

## Cat Machine

The Cat Machine is a six-slot vending machine. A stocked slot sells one random cat for **3 catcoins**.

- It begins with **two stocked slots**.
- Every **morning at 6:00**, it refills one empty slot.
- It holds at most **six** stocked cats; refilling pauses while full.
- Buying a cat empties one slot.
- At 15 owned cats, purchases are blocked until a box is free, but stocked slots keep their cats.
- Giving up your last cat always pays for the next one, so you can't get stuck without any. If accessories (or anything else) ever cost catcoins too, this no longer holds: then add that with no cats and fewer than 3 catcoins, the next cat is free.

This caps the long-term supply at one new cat stocked per day, while letting an absent player return to accumulated stock.

## Early pacing estimate

The Cat Machine refills at most one slot a day, capping new-cat availability at **1 cat/day** (7/week), regardless of roster size. More active cats still earn more catcoins than the machine has cats to spend them on, so catcoins pile up; nothing else costs any yet.

These are initial estimates only. Tune the trust pace, rarity payouts, initial stock, and daily refill against a simulation.
