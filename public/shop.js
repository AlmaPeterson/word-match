// The firework shop: spend coins on upgrades and new fireworks.
import { paintPreview } from './show.js';
import { buyFirework, buyUpgrade, fireworkAt, reloadAt, shopSize, short, shotsAt, sizeAt, strengthAt, upgradePrice, upgrades, zoneAt } from './sky.js';

const $ = (id) => document.getElementById(id);
const percent = (n) => `${(n * 100).toFixed(1)}`;
const now = {
  strength: (n) => strengthAt(n),
  height: (n) => zoneAt(n).name,
  reload: (n) => `${reloadAt(n).toFixed(2)}s${shotsAt(n) > 1 ? ` x${shotsAt(n)}` : ''}`,
  size: (n) => percent(sizeAt(n)),
};
const coinMark = '<span class="coin" aria-hidden="true"></span>';

function make(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

// change(sky) saves the new state. It is called after every purchase or choice.
export function drawShop(sky, change) {
  $('shop-coins').innerHTML = `${coinMark}${short(sky.coins)}`;
  $('shop-coins').setAttribute('aria-label', `${sky.coins} coins`);
  const act = (next, id) => {
    if (!next) return;
    change(next);
    drawShop(next, change);
    document.getElementById(id)?.focus({ preventScroll: true });
  };
  const button = (id, text, price, enough, run) => {
    const b = make('button', 'buy');
    b.id = id;
    b.innerHTML = price === null ? text : `${text} ${coinMark}${short(price)}`;
    if (price !== null) b.setAttribute('aria-label', `${text} for ${price} coins`);
    b.disabled = !enough;
    b.addEventListener('click', run);
    return b;
  };

  $('upgrades').replaceChildren(...Object.entries(upgrades).map(([key, { name, top }]) => {
    const level = sky.up[key];
    const price = upgradePrice(key, level);
    const card = make('div', 'card');
    const full = level >= (top ?? Infinity);
    card.append(make('h3', '', name), make('p', '', full ? now[key](level) : `${now[key](level)} → ${now[key](level + 1)}`));
    card.append(full ? make('p', 'have', 'Biggest!') : button(`up-${key}`, 'Upgrade', price, sky.coins >= price, () => act(buyUpgrade(sky, key), `up-${key}`)));
    return card;
  }));

  const cards = [];
  for (let i = shopSize(sky) - 1; i >= 0; i--) cards.unshift(card(i));
  if (sky.owned.length > 1) cards.unshift(card('mix'));
  $('fireworks').replaceChildren(...cards);

  function card(i) {
    const mix = i === 'mix';
    const firework = mix ? { name: 'Mix them all', shape: 'rainbow', hue: 0 } : fireworkAt(i);
    const box = make('div', 'card');
    const picture = make('canvas');
    picture.setAttribute('aria-hidden', 'true');
    paintPreview(picture, firework);
    box.append(picture, make('h3', '', firework.name));
    if (!mix) box.append(make('p', '', `Strength +${firework.power}`));
    const id = `fw-${i}`;
    if (sky.using === i) { box.classList.add('using'); box.append(make('p', 'have', '✓ Using')); }
    else if (mix || sky.owned.includes(i)) box.append(button(id, 'Use', null, true, () => act({ ...sky, using: i }, id)));
    else box.append(button(id, 'Buy', firework.price, sky.coins >= firework.price, () => act(buyFirework(sky, i), id)));
    return box;
  }
}
