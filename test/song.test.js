import test from 'node:test';
import assert from 'node:assert/strict';

test('every tune in the song fills exactly four beats', async () => {
  globalThis.window = { addEventListener() {} }; // feedback.js listens for the first touch
  const { songBars } = await import('../public/song.js');
  for (const [i, bar] of songBars.entries()) {
    for (const tune of [bar.tune, bar.hymn].filter(Boolean)) {
      assert.ok(Math.abs(tune.reduce((sum, [, beats]) => sum + beats, 0) - 4) < 1e-9, `bar ${i + 1}`);
    }
  }
});
