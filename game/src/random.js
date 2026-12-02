// TIDEWAY GP — a small seeded random number generator (mulberry32): the same seed gives
// the same race, which is what makes the screenshot scenes repeatable. It is a 32-bit
// generator, good enough for grid shuffles and spray — never for anything that must not
// repeat.
// ROLE: random — deterministic dice for the race.
export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
