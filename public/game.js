// Game rules only: no screen code here, so everything can be tested.
export const rules = {
  startHealth: 1,
  // Same as pairsPerRound, so a heart means a whole round with no mistakes.
  streakForHeart: 5,
  pairsPerRound: 5,
  roundsPerLevel: 2,
};

// streak: right answers in a row. missed: a mistake was made this round.
// peak: the most hearts reached so far in this game. lap: times all levels were finished.
export const newGame = () => ({
  level: 0, lap: 0, health: rules.startHealth, streak: 0, missed: false, peak: rules.startHealth,
});

// Saved numbers above this are treated as damaged.
const SANE_MAX = 9999;

// After the last level the game goes on with the first one again: the hearts stay,
// the level number keeps counting up, and lap (times finished) goes up by one.
export function nextLevel(state, levelCount) {
  const last = state.level + 1 >= levelCount;
  return {
    ...nextRound(state),
    level: last ? 0 : state.level + 1,
    lap: state.lap + (last ? 1 : 0),
  };
}
// A medal for each third of the levels. finished counts levels done in this lap.
export function medalFor(finished, levelCount) {
  if (finished === levelCount) return 'gold';
  if (finished === Math.round(levelCount / 3)) return 'bronze';
  if (finished === Math.round((levelCount * 2) / 3)) return 'silver';
  return null;
}
export const levelNumber = (state, levelCount) => state.lap * levelCount + state.level + 1;

// The count toward a heart starts fresh each round.
export const nextRound = (state) => ({ ...state, streak: 0, missed: false });

// Returns the next state and what happened, so the screen can give feedback.
export function answer(state, correct) {
  if (!correct) {
    const health = state.health - 1;
    if (health <= 0) return { state: newGame(), event: 'gameover' };
    return { state: { ...state, health, streak: 0, missed: true }, event: 'wrong' };
  }
  const streak = state.streak + 1;
  if (state.missed || streak < rules.streakForHeart) return { state: { ...state, streak }, event: 'right' };
  const health = state.health + 1;
  return {
    state: { ...state, health, streak: 0, peak: Math.max(state.peak, health) },
    event: 'heart',
  };
}

// True if two items in one round could have more than one fair answer.
export function clash(a, b, lookalikes = []) {
  if (a.word === b.word) return true;
  if (a.sound && b.sound && (a.word.includes(b.sound) || b.word.includes(a.sound))) return true;
  return lookalikes.some((g) => g.includes(a.word) && g.includes(b.word));
}

export function shuffle(list, random = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function dealLevel(items, lookalikes = [], random = Math.random) {
  for (let attempt = 0; attempt < 500; attempt++) {
    const rounds = Array.from({ length: rules.roundsPerLevel }, () => []);
    const mixed = shuffle(items, random);
    // Items that must appear are placed first.
    for (const item of [...mixed.filter((i) => i.always), ...mixed.filter((i) => !i.always)]) {
      const open = rounds.find(
        (r) => r.length < rules.pairsPerRound && !r.some((x) => clash(x, item, lookalikes)),
      );
      if (open) open.push(item);
    }
    if (rounds.every((r) => r.length === rules.pairsPerRound)) return rounds;
  }
  throw new Error('This level does not have enough different items');
}

// Saved data may be missing, damaged, or from an older version.
export function restore(text, levelCount) {
  try {
    const s = JSON.parse(text);
    const whole = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
    if (
      s && whole(s.level, 0, SANE_MAX) && whole(s.health, 1, SANE_MAX) &&
      whole(s.streak, 0, rules.streakForHeart)
    ) {
      const peak = whole(s.peak, s.health, SANE_MAX) ? s.peak : Math.max(s.health, rules.startHealth);
      const lap = whole(s.lap, 0, SANE_MAX) ? s.lap : 0;
      // Levels may have been removed since this was saved.
      return { level: Math.min(s.level, levelCount - 1), lap, health: s.health, streak: s.streak, missed: s.missed === true, peak };
    }
  } catch { /* fall through */ }
  return null;
}

// The exact place in a level, so leaving and coming back cannot earn hearts twice.
// done holds the words already matched in the current round.
export const packPlace = (rounds, round, done) => JSON.stringify({
  rounds: rounds.map((r) => r.map((item) => item.word)), round, done,
});

export function unpackPlace(text, items) {
  try {
    const { rounds, round, done } = JSON.parse(text);
    const found = rounds.map((r) => r.map((word) => items.find((item) => item.word === word)));
    const words = rounds.flat();
    if (
      found.length === rules.roundsPerLevel && found.every((r) => r.length === rules.pairsPerRound) &&
      found.flat().every(Boolean) && new Set(words).size === words.length &&
      Number.isInteger(round) && round >= 0 && round < found.length &&
      Array.isArray(done) && done.every((word) => rounds[round].includes(word))
    ) return { rounds: found, round, done: [...new Set(done)] };
  } catch { /* fall through */ }
  return null;
}

// Levels may be added or moved by an update. Finds the level the saved words belong to.
export function findLevel(placeText, levels, level) {
  const fits = (l) => unpackPlace(placeText, l.items) !== null;
  if (fits(levels[level])) return level;
  const found = levels.findIndex(fits);
  return found === -1 ? level : found;
}

export function restoreBest(text) {
  const n = Number(text);
  return Number.isInteger(n) && n >= rules.startHealth && n <= SANE_MAX ? n : rules.startHealth;
}
