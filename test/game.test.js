import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  answer, clash, dealLevel, findLevel, medalFor, newGame, nextLevel, nextRound, packPlace, restore, restoreBest, rules, unpackPlace,
} from '../public/game.js';
import { levels, lookalikes } from '../public/words.js';
import { render, target } from '../scripts/make-precache.js';

test('all five right in a round adds a heart and restarts the count', () => {
  let s = newGame();
  const events = [];
  for (let i = 0; i < 5; i++) { const r = answer(s, true); s = r.state; events.push(r.event); }
  assert.deepEqual(events, ['right', 'right', 'right', 'right', 'heart']);
  assert.deepEqual(s, { level: 0, lap: 0, health: rules.startHealth + 1, streak: 0, missed: false, peak: rules.startHealth + 1 });
});

test('a wrong answer costs a heart and breaks the streak', () => {
  const r = answer({ level: 2, health: 4, streak: 2, peak: 7 }, false);
  assert.deepEqual(r, { state: { level: 2, health: 3, streak: 0, missed: true, peak: 7 }, event: 'wrong' });
});

test('a perfect game earns a heart every round', () => {
  let s = newGame();
  for (let i = 0; i < levels.length * rules.roundsPerLevel * rules.pairsPerRound; i++) s = answer(s, true).state;
  assert.equal(s.health, rules.startHealth + levels.length * rules.roundsPerLevel);
  assert.equal(s.peak, s.health);
});

test('winning back lost hearts does not raise the peak', () => {
  const r = answer({ level: 0, health: 6, streak: 4, peak: 9 }, true);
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
  for (const bad of [null, '', 'x', '0', '4.5', '99999']) assert.equal(restoreBest(bad), rules.startHealth);
  assert.equal(restoreBest('17'), 17);
});

test('one mistake in a round means no heart, even across rounds', () => {
  // The mistake can come at any point, including before the first match.
  let s;
  for (let before = 0; before < 5; before++) {
    s = { ...newGame(), health: 3 };
    for (let i = 0; i < 5; i++) {
      if (i === before) s = answer(s, false).state;
      const r = answer(s, true);
      assert.equal(r.event, 'right');
      s = r.state;
    }
  }
  s = nextRound(s);
  assert.equal(answer(s, true).event, 'right');
  assert.equal(rules.streakForHeart, rules.pairsPerRound);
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
  for (const bad of [null, '', '{', '[]', '{"level":-1,"health":3,"streak":0}', '{"level":0,"health":0,"streak":0}']) {
    assert.equal(restore(bad, levels.length), null);
  }
  assert.deepEqual(restore('{"level":1,"health":8,"streak":2}', levels.length), { level: 1, lap: 0, health: 8, streak: 2, missed: false, peak: 8 });
  const good = { level: 1, lap: 2, health: 3, streak: 2, missed: true, peak: 10 };
  assert.deepEqual(restore(JSON.stringify(good), levels.length), good);
});

test('the offline file list is up to date (if not: npm run build)', () => {
  assert.equal(readFileSync(target, 'utf8'), render());
});

test('finishing the last level starts a new game and counts the win', () => {
  const n = levels.length;
  const s = nextLevel({ level: n - 1, lap: 0, health: 14, streak: 0, missed: true, peak: 16 }, n);
  assert.deepEqual(s, { ...newGame(), lap: 1 });
  assert.equal(nextLevel({ ...s, health: 3 }, n).health, 3);
});

test('a saved game finds its level again after levels are added', () => {
  const body = levels.findIndex((l) => l.name === 'My body');
  const place = packPlace(dealLevel(levels[body].items, lookalikes), 0, []);
  assert.equal(findLevel(place, levels, 4), body);
  assert.equal(findLevel(place, levels, body), body);
  assert.equal(findLevel('damaged', levels, 4), 4);
});

test('no two items in a level look the same on either side', () => {
  for (const { name, items } of levels) {
    assert.equal(new Set(items.map((i) => i.word)).size, items.length, name);
    assert.equal(new Set(items.map((i) => i.art || i.color)).size, items.length, name);
  }
});

test('all four seasons are in every Seasons game', () => {
  const { items } = levels.find((l) => l.name === 'Seasons');
  for (let i = 0; i < 300; i++) {
    const words = dealLevel(items, lookalikes).flat().map((x) => x.word);
    for (const season of ['spring', 'summer', 'fall', 'winter']) assert.ok(words.includes(season));
  }
});

test('medals come after levels 5, 11 and 16', () => {
  assert.equal(levels.length, 16);
  const won = Array.from({ length: 16 }, (_, i) => [i + 1, medalFor(i + 1, 16)]).filter(([, m]) => m);
  assert.deepEqual(won, [[5, 'bronze'], [11, 'silver'], [16, 'gold']]);
  for (const medal of ['bronze', 'silver', 'gold']) {
    assert.ok(existsSync(new URL(`../public/art/medal-${medal}.svg`, import.meta.url)));
    assert.equal(levels.filter((_, i) => medalFor(i + 1, levels.length) === medal).length, 1);
  }
});

test('a game saved on a removed level moves to the last level and keeps its hearts', () => {
  const s = restore('{"level":20,"lap":1,"health":12,"streak":0,"peak":15}', levels.length);
  assert.equal(s.level, levels.length - 1);
  assert.equal(s.health, 12);
});

test('children see whole words, not letters or shortened words', () => {
  for (const { name, items } of levels) {
    for (const item of items) {
      assert.ok(!item.label, `${name}: ${item.word}`);
      assert.ok(name === 'Counting' || item.word.length > 1, name);
      assert.ok(!['burger', 'plane'].includes(item.word), item.word);
    }
  }
});

test('after a level is removed, a saved game is found by its words', () => {
  const food = levels.findIndex((l) => l.name === 'Food');
  const place = packPlace(dealLevel(levels[food].items, lookalikes), 0, []);
  assert.equal(findLevel(place, levels, food + 1), food);
});
