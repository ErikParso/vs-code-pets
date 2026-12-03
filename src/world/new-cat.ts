// Makes up a new cat: a name none of your cats has, a coat by rarity, some energy, and maybe a shine.
import type { CatDef } from './cat';
import type { Clock } from './clock';
import { rollCoat } from './coats';
import type { Random } from './random';
import { rollShine } from './shine';

const ENERGY = [0.3, 1]; // between Boris's (the laziest) and Erik's (the liveliest)

// prettier-ignore
const NAMES = [
  'Mochi', 'Pixel', 'Biscuit', 'Luna', 'Miso', 'Tofu', 'Nori', 'Pepper', 'Ziggy', 'Olive', 'Pumpkin', 'Socks',
  'Mittens', 'Ginger', 'Noodle', 'Waffle', 'Bean', 'Sushi', 'Kiwi', 'Pickle', 'Cocoa', 'Maple', 'Hazel', 'Juniper',
  'Felix', 'Oscar', 'Milo', 'Leo', 'Simba', 'Tiger', 'Smokey', 'Shadow', 'Ash', 'Dusty', 'Toffee', 'Fudge',
  'Muffin', 'Cookie', 'Peanut', 'Button', 'Bubbles', 'Snowball', 'Pebble', 'Clover', 'Willow', 'Poppy', 'Daisy', 'Ivy',
  'Nala', 'Cleo', 'Bella', 'Lily', 'Zelda', 'Yoshi', 'Sprite', 'Byte', 'Cache', 'Kernel', 'Lambda', 'Vector',
];

/** A new cat to join `cats`. */
export function newCat(cats: readonly CatDef[], random: Random, clock: Clock): CatDef {
  const taken = new Set(cats.map((c) => c.name));
  const free = NAMES.filter((n) => !taken.has(n));
  const name = random.oneOf(free.length ? free : NAMES);
  const id = `${name.toLowerCase()}-${clock.now().toString(36)}`;
  const energy = Math.round(random.between(ENERGY[0], ENERGY[1]) * 100) / 100;
  const coat = rollCoat(random).id;
  const shine = rollShine(random);
  return { id, name, coat, energy, ...(shine ? { shine } : {}) };
}
