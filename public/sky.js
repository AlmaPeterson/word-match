// Rules for the firework game: the sky, prices, coins and saving. No screen code here.
export const skyRules = {
  seconds: 60, climbSeconds: 30, coinPerAnswer: 1, doubleSeconds: 5,
  // How hard it is to hit things:
  flight: 0.5, // seconds a firework takes to arrive, so you must aim ahead
  pace: 1.6, // how fast everything moves
  rush: 0.5, // how much faster by the end of the minute
  climb: 0.06, // how much faster in each higher zone, up to 10 zones
};

// coins and hits are for the first zone a thing appears in. size is a share of the screen.
// leaves: flies away when hit instead of popping, so nothing alive or with people in it is hurt.
export const things = {
  balloon: { zone: 0, coins: 1, hits: 1, size: 0.13, speed: 0.1 },
  kite: { zone: 0, coins: 2, hits: 1, size: 0.14, speed: 0.16 },
  bird: { zone: 1, coins: 2, hits: 1, size: 0.11, speed: 0.24, leaves: true },
  cloud: { zone: 2, coins: 3, hits: 2, size: 0.2, speed: 0.1 },
  plane: { zone: 2, coins: 4, hits: 2, size: 0.15, speed: 0.3, leaves: true },
  helicopter: { zone: 3, coins: 4, hits: 2, size: 0.15, speed: 0.16, leaves: true },
  rocket: { zone: 4, coins: 5, hits: 3, size: 0.15, speed: 0.34, leaves: true },
  satellite: { zone: 4, coins: 4, hits: 2, size: 0.13, speed: 0.13 },
  ufo: { zone: 5, coins: 10, hits: 4, size: 0.16, speed: 0.28, leaves: true },
  moon: { zone: 5, coins: 12, hits: 7, size: 0.34, speed: 0.1, leaves: true },
  planet: { zone: 6, coins: 10, hits: 6, size: 0.25, speed: 0.13, leaves: true },
  comet: { zone: 6, coins: 7, hits: 2, size: 0.14, speed: 0.42 },
  star: { zone: 4, coins: 4, hits: 1, size: 0.1, speed: 0.12 },
  galaxy: { zone: 8, coins: 16, hits: 8, size: 0.3, speed: 0.1 },
};

const zones = [
  { name: 'Over the town', has: ['balloon', 'balloon', 'kite'] },
  { name: 'Up with the birds', has: ['bird', 'bird', 'kite', 'balloon'] },
  { name: 'In the clouds', has: ['cloud', 'cloud', 'plane', 'bird'] },
  { name: 'Where planes fly', has: ['plane', 'helicopter', 'cloud'] },
  { name: 'The edge of space', has: ['rocket', 'satellite', 'star'] },
  { name: 'The Moon', has: ['moon', 'rocket', 'ufo', 'star', 'star'] },
  { name: 'The planets', has: ['planet', 'planet', 'comet', 'satellite', 'ufo'] },
  { name: 'The stars', has: ['star', 'star', 'comet', 'planet', 'ufo'] },
];
const deepSpace = ['galaxy', 'planet', 'planet', 'star', 'comet', 'ufo', 'rocket'];
// The sky has no top: after the stars, every zone is a new galaxy.
export const zoneAt = (n) => zones[n] || { name: `Galaxy ${n - zones.length + 1}`, has: deepSpace };

export const coinsFor = (kind, zone) => Math.round(things[kind].coins * 1.3 ** Math.max(0, zone - things[kind].zone));
export const hitsFor = (kind, zone) => Math.ceil(things[kind].hits * 1.2 ** Math.max(0, zone - things[kind].zone));

const SIZE_TOP = 25; // bursts would fill the screen after this
export const upgrades = {
  strength: { name: 'Strength', price: 15, grows: 1.35 },
  height: { name: 'Height', price: 30, grows: 1.5 },
  reload: { name: 'Faster reload', price: 20, grows: 1.4 },
  size: { name: 'Bigger bursts', price: 20, grows: 1.45, top: SIZE_TOP },
};
export const upgradePrice = (key, level) => Math.round(upgrades[key].price * upgrades[key].grows ** level);

export const strengthAt = (level) => Math.round(level + 1.2 ** level);
export const reloadAt = (level) => 0.12 + 0.73 * 0.88 ** level; // seconds
export const shotsAt = (level) => 1 + Math.floor(level / 10); // every tenth reload adds a firework
export const sizeAt = (level) => 0.075 + 0.125 * (1 - 0.92 ** level); // share of the screen

const base = ['Classic', 'Ring', 'Star', 'Heart', 'Crackle', 'Willow', 'Rainbow', 'Spiral', 'Saturn', 'Giant'];
const extra = ['Cosmic', 'Golden', 'Electric', 'Magic', 'Frozen', 'Lava', 'Jungle', 'Royal'];
// Fireworks never run out either: after the first ten, each is a new color and mix of two shapes.
export function fireworkAt(i) {
  const shape = base[i < base.length ? i : (i * 7) % base.length].toLowerCase();
  const more = i < base.length ? {} : { inner: base[(i * 3 + 1) % base.length].toLowerCase() };
  const name = i < base.length ? base[i] : `${extra[i % extra.length]} ${base[(i * 7) % base.length]} ${i - base.length + 1}`;
  return { name, shape, hue: (i * 67 + 45) % 360, power: i, price: i ? Math.round(25 * 1.5 ** i) : 0, ...more };
}
// The shop shows what you have and the next three.
export const shopSize = (sky) => Math.max(...sky.owned) + 4;

export const newSky = () => ({
  coins: 0, golds: 0, turns: 0, best: 0,
  up: { strength: 0, height: 0, reload: 0, size: 0 },
  owned: [0], using: 0, // a firework number, or 'mix'
});

export function buyUpgrade(sky, key) {
  const level = sky.up[key];
  const price = upgradePrice(key, level);
  if (sky.coins < price || level >= (upgrades[key].top ?? Infinity)) return null;
  return { ...sky, coins: sky.coins - price, up: { ...sky.up, [key]: level + 1 } };
}
export function buyFirework(sky, i) {
  const { price } = fireworkAt(i);
  if (sky.owned.includes(i) || i >= shopSize(sky) || sky.coins < price) return null;
  return { ...sky, coins: sky.coins - price, owned: [...sky.owned, i], using: i };
}
export const earn = (sky, coins) => ({ ...sky, coins: Math.min(Number.MAX_SAFE_INTEGER, sky.coins + coins) });
export const winTurn = (sky) => ({ ...sky, golds: sky.golds + 1, turns: sky.turns + 1 });
// Coins are only paid at the end of a turn, together with using it up.
export const finishTurn = (sky, coins) => ({ ...earn(sky, coins), turns: Math.max(0, sky.turns - 1), best: Math.max(sky.best, coins) });

// Saved data may be missing, damaged, or from an older version. Keep whatever is good.
export function restoreSky(text) {
  const sky = newSky();
  let s;
  try { s = JSON.parse(text); } catch { return sky; }
  if (!s || typeof s !== 'object') return sky;
  const whole = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
  for (const key of ['coins', 'golds', 'turns', 'best']) if (whole(s[key], Number.MAX_SAFE_INTEGER)) sky[key] = s[key];
  for (const key of Object.keys(sky.up)) if (whole(s.up?.[key], upgrades[key].top ?? 80)) sky.up[key] = s.up[key];
  if (Array.isArray(s.owned)) sky.owned = [...new Set([0, ...s.owned.filter((i) => whole(i, 80))])];
  if (s.using === 'mix' || sky.owned.includes(s.using)) sky.using = s.using;
  return sky;
}

// 950, 1.2K, 34K, 5.6M
export function short(n) {
  const names = ['', 'K', 'M', 'B', 'T', 'Q'];
  let k = 0;
  while (n >= 1000 && k < names.length - 1) { n /= 1000; k += 1; }
  return `${k && n < 10 ? Math.floor(n * 10) / 10 : Math.floor(n)}${names[k]}`;
}
