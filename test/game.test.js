import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  answer, clash, dealLevel, mostPossible, newGame, packPlace, restore, restoreBest, rules, unpackPlace,
} from '../public/game.js';
import { levels, lookalikes } from '../public/words.js';
import { render, target } from '../scripts/make-precache.js';

test('three right in a row adds a heart and restarts the streak', () => {
  let s = newGame();
  const events = [];
  for (let i = 0; i < 3; i++) { const r = answer(s, true); s = r.state; events.push(r.event); }
  assert.deepEqual(events, ['right', 'right', 'heart']);
  assert.deepEqual(s, { level: 0, health: 6, streak: 0, peak: 6 });
});

test('a wrong answer costs a heart and breaks the streak', () => {
  const r = answer({ level: 2, health: 4, streak: 2, peak: 7 }, false);
  assert.deepEqual(r, { state: { level: 2, health: 3, streak: 0, peak: 7 }, event: 'wrong' });
});

test('a perfect game reaches the most possible hearts', () => {
  let s = newGame();
  for (let i = 0; i < levels.length * rules.roundsPerLevel * rules.pairsPerRound; i++) s = answer(s, true).state;
  assert.equal(s.health, mostPossible(levels.length));
  assert.equal(s.peak, 31);
});

test('winning back lost hearts does not raise the peak', () => {
  const r = answer({ level: 0, health: 6, streak: 2, peak: 9 }, true);
  assert.equal(r.state.health, 7);
  assert.equal(r.state.peak, 9);
});

test('a place in a level survives saving, and bad ones are ignored', () => {
  const { items } = levels[0];
  const rounds = dealLevel(items, lookalikes);
  const done = [rounds[1][0].word];
  assert.deepEqual(unpackPlace(packPlace(rounds, 1, done), items), { rounds, round: 1, done });
  assert.equal(unpackPlace(packPlace(rounds, 0, done), items), null);
  assert.equal(unpackPlace(packPlace(rounds, 0, []), levels[1].items), null);
  for (const bad of [null, '', '{}', '{"rounds":[[],[]],"round":0,"done":[]}']) assert.equal(unpackPlace(bad, items), null);
});

test('a missing or damaged record falls back to the starting hearts', () => {
  for (const bad of [null, '', 'x', '4', '500']) assert.equal(restoreBest(bad, levels.length), rules.startHealth);
  assert.equal(restoreBest('17', levels.length), 17);
});

test('losing the last heart goes back to level 1 with full starting health', () => {
  const r = answer({ level: 5, health: 1, streak: 0, peak: 12 }, false);
  assert.deepEqual(r, { state: newGame(), event: 'gameover' });
});

test('sounds found in both words clash', () => {
  assert.ok(clash({ word: 'duck', sound: 'ck' }, { word: 'clock', sound: 'cl' }));
  assert.ok(!clash({ word: 'duck', sound: 'ck' }, { word: 'ship', sound: 'sh' }));
});

for (const level of levels) {
  test(`level "${level.name}" always deals fair, full rounds`, () => {
    for (let i = 0; i < 300; i++) {
      const rounds = dealLevel(level.items, lookalikes);
      assert.equal(new Set(rounds.flat()).size, rules.pairsPerRound * rules.roundsPerLevel);
      for (const r of rounds) {
        r.forEach((a, x) => r.slice(x + 1).forEach((b) => assert.ok(!clash(a, b, lookalikes))));
      }
    }
  });
  test(`level "${level.name}" has every picture`, () => {
    for (const item of level.items) {
      assert.ok(item.color || existsSync(new URL(`../public/art/${item.art}.svg`, import.meta.url)), item.word);
    }
  });
}

test('damaged or out-of-range saves are ignored', () => {
  for (const bad of [null, '', '{', '[]', '{"level":99,"health":3,"streak":0}', '{"level":0,"health":0,"streak":0}']) {
    assert.equal(restore(bad, levels.length), null);
  }
  assert.deepEqual(restore('{"level":1,"health":8,"streak":2}', levels.length), { level: 1, health: 8, streak: 2, peak: 8 });
  const good = { level: 1, health: 3, streak: 2, peak: 10 };
  assert.deepEqual(restore(JSON.stringify(good), levels.length), good);
});

test('the offline file list is up to date (if not: npm run build)', () => {
  assert.equal(readFileSync(target, 'utf8'), render());
});
