import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import {
  answerCoins, buyFirework, buyUpgrade, chainBonus, coinsFor, earn, finishTurn, fireworkAt, hitsFor, newSky, restoreSky, shopSize, short, sizeAt, strengthAt, things, upgradePrice, upgrades, winTurn, zoneAt,
} from '../public/sky.js';

test('buying takes the coins and never goes below zero', () => {
  assert.equal(buyUpgrade(newSky(), 'height'), null);
  const rich = earn(newSky(), 100);
  const next = buyUpgrade(rich, 'height');
  assert.equal(next.coins, 100 - upgradePrice('height', 0));
  assert.equal(next.up.height, 1);
  assert.equal(rich.up.height, 0); // the old state is not changed
});

test('a new firework is used right away and cannot be bought twice', () => {
  const next = buyFirework(earn(newSky(), 1000), 1);
  assert.equal(next.using, 1);
  assert.deepEqual(next.owned, [0, 1]);
  assert.equal(buyFirework(next, 1), null);
  assert.equal(buyFirework(earn(newSky(), 1e9), shopSize(newSky())), null);
});

test('the sky and the shop never run out', () => {
  const names = new Set(), fireworks = new Set();
  for (let n = 0; n < 80; n++) {
    const zone = zoneAt(n);
    names.add(zone.name);
    for (const kind of zone.has) {
      assert.ok(things[kind].zone <= n, `${kind} in ${zone.name}`);
      assert.ok(hitsFor(kind, n) >= 1 && Number.isFinite(coinsFor(kind, n)));
    }
    fireworks.add(fireworkAt(n).name);
    if (n) assert.ok(fireworkAt(n).price > fireworkAt(n - 1).price);
    for (const key of Object.keys(upgrades)) assert.ok(upgradePrice(key, n + 1) > upgradePrice(key, n));
    assert.ok(strengthAt(n + 1) > strengthAt(n) && sizeAt(n + 1) > sizeAt(n));
  }
  assert.equal(names.size, 80);
  assert.equal(fireworks.size, 80);
});

test('strength keeps up with the sky when both are upgraded', () => {
  for (let n = 0; n < 60; n++) for (const kind of zoneAt(n).has) assert.ok(hitsFor(kind, n) / strengthAt(n) <= 4, `${kind} at ${n}`);
});

test('bursts have a biggest size', () => {
  let sky = earn(newSky(), Number.MAX_SAFE_INTEGER);
  for (let i = 0; i < upgrades.size.top; i++) sky = buyUpgrade(sky, 'size');
  assert.equal(buyUpgrade(sky, 'size'), null);
});

test('winning gives a turn and a gold medal; finishing it pays the coins', () => {
  const won = winTurn(newSky());
  assert.deepEqual([won.golds, won.turns], [1, 1]);
  const after = finishTurn(won, 50);
  assert.deepEqual([after.golds, after.turns, after.coins, after.best], [1, 0, 50, 50]);
});

test('saving keeps everything, and damaged parts fall back', () => {
  const sky = buyFirework(earn(winTurn(newSky()), 500), 2);
  assert.deepEqual(restoreSky(JSON.stringify(sky)), sky);
  for (const bad of [null, '', '{', '5', 'null', '[]']) assert.deepEqual(restoreSky(bad), newSky());
  const mended = restoreSky('{"coins":-5,"golds":3,"up":{"height":"x","size":999,"strength":4},"owned":[2,2,-1,"a"],"using":7}');
  assert.deepEqual(mended, { ...newSky(), golds: 3, up: { strength: 4, height: 0, size: 0, answers: 0 }, owned: [0, 2] });
});

test('coins spent on the old reload upgrade come back once', () => {
  const sky = restoreSky('{"coins":10,"up":{"height":2,"reload":3}}');
  assert.equal(sky.coins, 10 + 20 + 28 + 39);
  assert.deepEqual(sky.up, { strength: 0, height: 2, size: 0, answers: 0 });
  assert.deepEqual(restoreSky(JSON.stringify(sky)), sky);
});

test('longer chains pay more, up to a limit', () => {
  assert.deepEqual([1, 2, 3, 9, 50].map((n) => chainBonus(4, n)), [0, 1, 2, 8, 8]);
});

test('big numbers are short', () => {
  assert.deepEqual([0, 950, 1234, 34000, 5600000].map(short), ['0', '950', '1.2K', '34K', '5.6M']);
});

test('every flying picture exists', () => {
  for (const name of ['kite', 'bird', 'cloud', 'plane', 'helicopter', 'rocket', 'satellite', 'ufo', 'comet']) {
    assert.ok(existsSync(new URL(`../public/art/sky-${name}.svg`, import.meta.url)), name);
  }
});

test('each More coins upgrade adds one coin per right answer', () => {
  assert.deepEqual([0, 1, 2, 10].map(answerCoins), [1, 2, 3, 11]);
  assert.equal(buyUpgrade(earn(newSky(), 25), 'answers').up.answers, 1);
});
