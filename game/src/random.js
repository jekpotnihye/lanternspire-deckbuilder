// Seeded random numbers for Lanternspire, so a run can be replayed from its seed.
// A tiny mulberry32 generator kept as a plain number on the game state.
export function seedRng(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeRng(seed) {
  return { next: seedRng(seed), seed };
}

export function randInt(rng, min, max) {
  return min + Math.floor(rng.next() * (max - min + 1));
}

export function pick(rng, list) {
  return list[Math.floor(rng.next() * list.length)];
}

export function shuffle(rng, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}
