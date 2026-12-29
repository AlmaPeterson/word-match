// The winning song and the firework sounds, all made in code. The tune is our own.
import { getAudio } from './feedback.js';

const BEAT = 60 / 126;
// Each bar: chord notes, then the tune as [note, beats]. Notes are piano key numbers, 0 is a rest.
const C = [48, 64, 67], G = [43, 62, 67], Am = [45, 60, 64], F = [41, 60, 65];
const start = [
  [C, [67, 0.5], [72, 0.5], [76, 1], [72, 0.5], [76, 0.5], [79, 1]],
  [G, [79, 0.5], [74, 0.5], [71, 1], [74, 0.5], [79, 0.5], [74, 1]],
];
const bars = [
  ...start,
  [Am, [72, 0.5], [76, 0.5], [81, 1], [76, 0.5], [72, 0.5], [76, 1]],
  [F, [77, 0.5], [76, 0.5], [74, 0.5], [72, 0.5], [69, 1], [72, 1]],
  ...start,
  [G, [77, 0.5], [81, 0.5], [79, 0.5], [77, 0.5], [76, 0.5], [74, 0.5], [71, 0.5], [74, 0.5]],
  [C, [72, 1], [76, 0.5], [79, 0.5], [84, 2]],
  [F, [81, 1.5], [77, 0.5], [81, 1], [84, 1]],
  [C, [79, 1.5], [76, 0.5], [79, 2]],
  [G, [74, 0.5], [76, 0.5], [77, 0.5], [79, 0.5], [83, 1], [79, 1]],
  [Am, [81, 2], [76, 1], [72, 1]],
  [F, [77, 0.5], [77, 0.5], [81, 0.5], [84, 0.5], [81, 1], [77, 1]],
  [C, [76, 0.5], [76, 0.5], [79, 0.5], [84, 0.5], [79, 1], [76, 1]],
  [G, [74, 0.5], [76, 0.5], [77, 0.5], [79, 0.5], [81, 0.5], [83, 0.5], [86, 1]],
  [G, [79, 3], [0, 1]],
];

let song = null; // { out, timer }
let noise = null;

function note(audio, out, key, from, length, wave, volume) {
  if (!key) return;
  const tone = audio.createOscillator();
  const gain = audio.createGain();
  tone.type = wave;
  tone.frequency.value = 440 * 2 ** ((key - 69) / 12);
  gain.gain.setValueAtTime(0, from);
  gain.gain.linearRampToValueAtTime(volume, from + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, from + length);
  tone.connect(gain).connect(out);
  tone.start(from);
  tone.stop(from + length + 0.02);
}

export function startSong(delay = 0) {
  const audio = getAudio();
  if (!audio || song) return;
  const out = audio.createGain();
  out.gain.value = 0.55;
  out.connect(audio.destination);
  let bar = 0;
  let at = audio.currentTime + 0.1 + delay;
  // Notes are lined up one bar ahead, so the beat stays steady while the screen is busy.
  const fill = () => {
    if (document.hidden || audio.state !== 'running') return;
    if (at < audio.currentTime) at = audio.currentTime + 0.1; // the iPad was asleep
    while (at < audio.currentTime + 1.2) {
      const [chord, ...tune] = bars[bar % bars.length];
      let t = at;
      for (const [key, beats] of tune) { note(audio, out, key, t, beats * BEAT * 0.95, 'triangle', 0.3); t += beats * BEAT; }
      for (const beat of [0, 2]) note(audio, out, chord[0], at + beat * BEAT, BEAT, 'triangle', 0.34);
      for (const beat of [1, 3]) for (const key of chord.slice(1)) note(audio, out, key, at + beat * BEAT, BEAT * 0.4, 'square', 0.035);
      bar += 1;
      at += 4 * BEAT;
    }
  };
  song = { out, audio, timer: setInterval(fill, 200) };
  fill();
}

export function stopSong() {
  if (!song) return;
  const { out, audio, timer } = song;
  song = null;
  clearInterval(timer);
  out.gain.setTargetAtTime(0, audio.currentTime, 0.15);
  setTimeout(() => out.disconnect(), 1000);
}

let lastBoom = 0;
export function boom(size = 1) {
  const audio = getAudio();
  if (!audio || audio.currentTime - lastBoom < 0.09) return; // many at once would only be a roar
  lastBoom = audio.currentTime;
  if (!noise) {
    noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const now = audio.currentTime;
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const gain = audio.createGain();
  source.buffer = noise;
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1400, now);
  filter.frequency.exponentialRampToValueAtTime(120, now + 0.5);
  gain.gain.setValueAtTime(0.32 * size, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
  source.connect(filter).connect(gain).connect(audio.destination);
  source.start(now, Math.random() * 0.2, 0.75);
}

let lastCoin = 0;
export function coin(big = false) {
  const audio = getAudio();
  if (!audio || audio.currentTime - lastCoin < 0.06) return;
  lastCoin = audio.currentTime;
  note(audio, audio.destination, big ? 88 : 83, lastCoin, 0.1, 'triangle', 0.16);
  note(audio, audio.destination, big ? 95 : 88, lastCoin + 0.07, 0.25, 'triangle', 0.16);
}
