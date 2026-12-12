// Seeded deterministic randomness (mulberry32) so a run and every screenshot
// scene are reproducible from their seed alone.
export function createRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  function nextFloat() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function nextInt(bound) {
    return Math.floor(nextFloat() * bound);
  }
  function pick(list) {
    return list[nextInt(list.length)];
  }
  function shuffle(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = nextInt(i + 1);
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }
  function chance(probability) {
    return nextFloat() < probability;
  }
  function range(min, max) {
    return min + nextInt(max - min + 1);
  }
  return { nextFloat, nextInt, pick, shuffle, chance, range };
}
