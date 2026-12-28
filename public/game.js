// Game rules only: no screen code here, so everything can be tested.
export const rules = {
  startHealth: 5,
  maxHealth: 8,
  streakForHeart: 3,
  pairsPerRound: 5,
  roundsPerLevel: 2,
};

export const newGame = () => ({ level: 0, health: rules.startHealth, streak: 0 });

// Returns the next state and what happened, so the screen can give feedback.
export function answer(state, correct) {
  if (!correct) {
    const health = state.health - 1;
    if (health <= 0) return { state: newGame(), event: 'gameover' };
    return { state: { ...state, health, streak: 0 }, event: 'wrong' };
  }
  const streak = state.streak + 1;
  if (streak < rules.streakForHeart) return { state: { ...state, streak }, event: 'right' };
  const health = Math.min(rules.maxHealth, state.health + 1);
  return {
    state: { ...state, health, streak: 0 },
    event: health > state.health ? 'heart' : 'right',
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
    for (const item of shuffle(items, random)) {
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
      s && whole(s.level, 0, levelCount - 1) && whole(s.health, 1, rules.maxHealth) &&
      whole(s.streak, 0, rules.streakForHeart - 1)
    ) return { level: s.level, health: s.health, streak: s.streak };
  } catch { /* fall through */ }
  return null;
}
