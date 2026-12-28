import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { answer, clash, dealLevel, newGame, restore, rules } from '../public/game.js';
import { levels, lookalikes } from '../public/words.js';
import { render, target } from '../scripts/make-precache.js';

test('three right in a row adds a heart and restarts the streak', () => {
  let s = newGame();
  const events = [];
  for (let i = 0; i < 3; i++) { const r = answer(s, true); s = r.state; events.push(r.event); }
  assert.deepEqual(events, ['right', 'right', 'heart']);
  assert.deepEqual(s, { level: 0, health: rules.startHealth + 1, streak: 0 });
});

test('a wrong answer costs a heart and breaks the streak', () => {
  const r = answer({ level: 2, health: 4, streak: 2 }, false);
  assert.deepEqual(r, { state: { level: 2, health: 3, streak: 0 }, event: 'wrong' });
});

test('health never goes over the maximum', () => {
  const r = answer({ level: 0, health: rules.maxHealth, streak: 2 }, true);
  assert.equal(r.state.health, rules.maxHealth);
  assert.equal(r.event, 'right');
});

test('losing the last heart goes back to level 1 with full starting health', () => {
  const r = answer({ level: 5, health: 1, streak: 0 }, false);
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
  const good = { level: 1, health: 3, streak: 2 };
  assert.deepEqual(restore(JSON.stringify(good), levels.length), good);
});

test('the offline file list is up to date (if not: npm run build)', () => {
  assert.equal(readFileSync(target, 'utf8'), render());
});
