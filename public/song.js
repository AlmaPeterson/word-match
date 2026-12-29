// The winning song and the firework sounds, all made in code.
// The song is our own short version of the end of Tchaikovsky's 1812 Overture (1880, public domain).
import { getAudio } from './feedback.js';

export const SONG_VOLUME = 0.5;
const BEAT = 60 / 88;
// Notes are piano key numbers, 0 is a rest. Each tune is a list of [note, beats].
const Eb = [51, 55, 58], Fm = [53, 56, 60], Ab = [56, 60, 63], Bb = [58, 62, 65], Cm = [60, 63, 67];
const run = (...keys) => keys.map((key) => [key, 0.25]);
const gallop = (key) => [[0, 0.25], [key, 0.125], [key, 0.125]];
// The famous theme: da-da-da-da-da-da DUM DUM DUM
const call = [...gallop(70), ...run(75, 77, 79, 77, 75, 77), [79, 0.5], [75, 0.5], [75, 1]];
const answer = [...gallop(72), ...run(77, 79, 77, 72, 68, 72, 77, 72, 68, 72), [77, 1]];
const reply = [...gallop(70), ...run(75, 77, 75, 70, 67, 70, 75, 70, 67, 70), [75, 1]];
const climb = [...run(72, 74, 75, 77, 75, 74, 72, 75), ...run(74, 75, 77, 79, 80, 79, 77, 74)];
// booms: beats where a cannon fires. hymn: the slow tune in the low brass. bells: rung with the hymn.
const intro = [{ chords: [Bb], tune: [...run(58, 60, 62, 63, 65, 67, 68, 70), ...run(72, 74, 75, 77, 79, 80), [82, 0.5]], roll: true }];
const theme = [
  { chords: [Eb], tune: call, crash: true }, { chords: [Eb], tune: call }, { chords: [Fm], tune: answer }, { chords: [Eb], tune: reply, booms: [3] },
];
const finale = [
  { chords: [Eb], tune: call, hymn: [[58, 2], [60, 1], [60, 1]], booms: [0, 2], crash: true },
  { chords: [Eb], tune: call, hymn: [[58, 1.5], [55, 0.5], [51, 2]], booms: [0, 2] },
  { chords: [Fm, Bb], tune: answer, hymn: [[65, 2], [62, 1], [60, 1]], booms: [0, 3], crash: true },
  { chords: [Eb, Cm], tune: reply, hymn: [[58, 2], [60, 2]], booms: [2] },
  { chords: [Ab, Bb], tune: climb, hymn: [[56, 2], [58, 1], [58, 1]], booms: [0, 2], crash: true },
  { chords: [Eb], tune: [[75, 1], [75, 0.5], [79, 0.5], [87, 2]], hymn: [[55, 4]], booms: [0, 1, 2, 3], crash: true },
];
const loop = [...theme, ...theme, ...finale];
export const songBars = [...intro, ...loop];

let song = null; // { out, audio, timer }
let noise = null;

function hiss(audio) {
  if (noise?.sampleRate === audio.sampleRate) return noise;
  noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return noise;
}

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

// Holds its strength, and opens up brightly as it starts, like a horn.
function trumpet(audio, out, key, from, length, volume) {
  if (!key) return;
  const tone = audio.createOscillator();
  const filter = audio.createBiquadFilter();
  const gain = audio.createGain();
  tone.type = 'sawtooth';
  tone.frequency.value = 440 * 2 ** ((key - 69) / 12);
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(700, from);
  filter.frequency.linearRampToValueAtTime(3600, from + 0.05);
  filter.frequency.linearRampToValueAtTime(2200, from + length);
  gain.gain.setValueAtTime(0, from);
  gain.gain.linearRampToValueAtTime(volume, from + 0.02);
  gain.gain.setValueAtTime(volume, from + length * 0.7);
  gain.gain.linearRampToValueAtTime(0, from + length);
  tone.connect(filter).connect(gain).connect(out);
  tone.start(from);
  tone.stop(from + length + 0.02);
}

function hit(audio, out, from, length, volume, type, pitch) {
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const gain = audio.createGain();
  source.buffer = hiss(audio);
  filter.type = type;
  filter.frequency.value = pitch;
  gain.gain.setValueAtTime(volume, from);
  gain.gain.exponentialRampToValueAtTime(0.001, from + length);
  source.connect(filter).connect(gain).connect(out);
  source.start(from, Math.random() * 0.1, length);
}
function drum(audio, out, from) {
  const tone = audio.createOscillator();
  const gain = audio.createGain();
  tone.frequency.setValueAtTime(150, from);
  tone.frequency.exponentialRampToValueAtTime(50, from + 0.12);
  gain.gain.setValueAtTime(0.55, from);
  gain.gain.exponentialRampToValueAtTime(0.001, from + 0.22);
  tone.connect(gain).connect(out);
  tone.start(from);
  tone.stop(from + 0.24);
}

function bell(audio, out, key, from) {
  note(audio, out, key, from, 1.6, 'sine', 0.075);
  note(audio, out, key + 19, from, 0.7, 'sine', 0.025); // the ring above the note
}
function cannon(audio, out, from) {
  const tone = audio.createOscillator();
  const gain = audio.createGain();
  tone.frequency.setValueAtTime(130, from);
  tone.frequency.exponentialRampToValueAtTime(38, from + 0.35);
  gain.gain.setValueAtTime(0.6, from);
  gain.gain.exponentialRampToValueAtTime(0.001, from + 0.7);
  tone.connect(gain).connect(out);
  tone.start(from);
  tone.stop(from + 0.72);
  hit(audio, out, from, 0.85, 0.75, 'lowpass', 520); // small speakers need this part to hear it
  hit(audio, out, from, 0.09, 0.3, 'bandpass', 1500);
}

// The rushing scale plays once, then the theme and the finale repeat.
export function playBar(audio, out, n, at) {
  const { chords, tune, hymn, booms = [], crash, roll } = n < intro.length ? intro[n] : loop[(n - intro.length) % loop.length];
  const chordAt = (beat) => chords[Math.floor(beat / (4 / chords.length))];
  let beat = 0;
  for (const [key, beats] of tune) {
    if (key) {
      const from = at + beat * BEAT;
      const length = beats * BEAT * (beats >= 0.5 ? 0.8 : 0.9);
      const loud = beats >= 0.5 ? 1.25 : 1; // DUM DUM DUM
      trumpet(audio, out, key, from, length, 0.1 * loud);
      // A second trumpet on the nearest chord note below, and the same tune lower down.
      const chord = chordAt(beat);
      let low = key - 3;
      while (!chord.some((c) => (low - c) % 12 === 0)) low -= 1;
      trumpet(audio, out, low, from, length, 0.055 * loud);
      if (beats >= 0.25) trumpet(audio, out, key - 12, from, length, 0.045 * loud);
    }
    beat += beats;
  }
  if (hymn) {
    let t = 0;
    for (const [key, beats] of hymn) {
      trumpet(audio, out, key, at + t * BEAT, beats * BEAT * 0.97, 0.13);
      trumpet(audio, out, key - 12, at + t * BEAT, beats * BEAT * 0.97, 0.12);
      t += beats;
    }
    // Bells tumbling down the scale
    [87, 86, 84, 82, 80, 79, 77, 75].forEach((key, i) => bell(audio, out, key, at + i * BEAT / 2));
  }
  for (let i = 0; i < 8; i++) {
    const [root, , fifth] = chordAt(i / 2);
    note(audio, out, (i % 2 ? fifth : root) - (root > 55 ? 24 : 12), at + i * BEAT / 2, BEAT * 0.42, 'triangle', 0.26);
  }
  const snare = (when, volume) => hit(audio, out, at + when * BEAT, 0.11, volume, 'highpass', 1400);
  if (roll) for (let i = 0; i < 32; i++) snare(i / 8, 0.03 + i * 0.006);
  else {
    for (let i = 0; i < 4; i++) { drum(audio, out, at + i * BEAT); snare(i + 0.5, 0.17); snare(i + 0.75, 0.08); }
  }
  for (const when of booms) cannon(audio, out, at + when * BEAT);
  if (crash) hit(audio, out, at, 1.7, 0.2, 'highpass', 4500); // cymbals
  return at + 4 * BEAT;
}

export function startSong(delay = 0) {
  const audio = getAudio();
  if (!audio || song) return;
  const out = audio.createGain();
  out.gain.value = SONG_VOLUME;
  out.connect(audio.destination);
  let bar = 0;
  let at = audio.currentTime + 0.1 + delay;
  // Notes are lined up about a bar ahead, so the beat stays steady while the screen is busy.
  const fill = () => {
    if (document.hidden || audio.state !== 'running') return;
    if (at < audio.currentTime) at = audio.currentTime + 0.1; // the iPad was asleep
    while (at < audio.currentTime + 1.2) {
      at = playBar(audio, out, bar, at);
      bar += 1;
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
  const now = audio.currentTime;
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const gain = audio.createGain();
  source.buffer = hiss(audio);
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1400, now);
  filter.frequency.exponentialRampToValueAtTime(120, now + 0.5);
  gain.gain.setValueAtTime(0.24 * size, now);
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
