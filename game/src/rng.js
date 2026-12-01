// A tiny seeded random number generator (mulberry32) so screenshot scenes and
// replays are deterministic when a seed is given, while normal play uses a
// seed drawn from the clock.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Roll one day's weather: mostly sun, sometimes cloud, sometimes rain. */
export function rollWeather(rng) {
  const roll = rng();
  if (roll < 0.18) return 'rain';
  if (roll < 0.32) return 'cloud';
  return 'sun';
}
