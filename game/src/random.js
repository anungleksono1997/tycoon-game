// A small seeded random number generator (mulberry32): the same seed gives the same
// street, which is what makes the screenshot scenes repeatable and the Daily Seed
// the same for every player.
export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [min, max] from the seeded stream. */
export function randInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

/** One element of `list`, in seed order. */
export function randPick(random, list) {
  return list[Math.floor(random() * list.length)];
}

/** A date seed: the same calendar day gives the same street for everyone. */
export function dailySeed(year, month, day) {
  return ((year * 372 + month * 31 + day) * 2654435761) >>> 0;
}
