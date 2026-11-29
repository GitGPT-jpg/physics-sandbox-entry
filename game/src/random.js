// Tumbleworks — Gravity Yard: a tiny seeded random generator.
// One job: deterministic numbers, so a screenshot scene replays exactly.

/** mulberry32: small, fast, good enough for scatter and jitter. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return {
    next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    range(min, max) {
      return min + this.next() * (max - min);
    },
    pick(list) {
      return list[Math.floor(this.next() * list.length)];
    },
  };
}

/** The live game's generator; screenshot scenes reseed it first. */
export const rng = makeRng(20261129);
export function reseed(seed) {
  const fresh = makeRng(seed);
  rng.next = fresh.next.bind(fresh);
  rng.range = fresh.range.bind(fresh);
  rng.pick = fresh.pick.bind(fresh);
}
