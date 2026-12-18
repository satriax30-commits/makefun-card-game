// Lanternfall Duel — a tiny seeded PRNG so a game is replayable from its seed.
// mulberry32: small, fast, deterministic. No Math.random, no wall clock here.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher–Yates shuffle driven by a seeded random function. Returns a new array. */
export function seededShuffle(items, rand) {
  const deck = items.slice();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  return deck;
}

/** Pick one element of an array with a seeded random function. */
export function seededPick(items, rand) {
  return items[Math.floor(rand() * items.length)];
}
