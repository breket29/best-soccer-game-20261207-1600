// Deterministic seeded RNG (mulberry32) so every ?shot=...&seed=N render
// reproduces the same kickoff layout, the same bounce and the same crowd.
// The game is fully playable unseeded too (seed falls back to Date.now()).
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function parseSeed(search) {
  const params = new URLSearchParams(search);
  const raw = params.get('seed');
  const n = raw === null ? (Date.now() % 2147483647) : parseInt(raw, 10);
  return Number.isFinite(n) ? n : 1;
}

export function parseShot(search) {
  const params = new URLSearchParams(search);
  return params.get('shot') || 'start';
}
