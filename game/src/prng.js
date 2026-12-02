// prng.js — deterministic randomness for WORDLINK.
// A tiny mulberry32 generator plus the helpers the game needs, so a seed fully
// decides the starter word, the rule-card order and the hint sampling.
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

// Fisher-Yates shuffle that returns a new array, driven by the given rng.
export function shuffle(list, rng) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

// Pick one element of a list with the rng.
export function pickOne(list, rng) {
  return list[Math.floor(rng() * list.length)];
}

// Parse ?seed=N from the page URL; fall back to the clock when absent.
export function seedFromUrl(search) {
  const params = new URLSearchParams(search || "");
  const raw = params.get("seed");
  if (raw !== null && /^-?\d+$/.test(raw)) return Number(raw) >>> 0;
  return (Date.now() % 2147483647) >>> 0;
}
