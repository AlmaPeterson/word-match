// The winning song (a recording made by scripts/make_song.py) and the firework sounds, made in code.
import { getAudio } from './feedback.js';

const SONG_VOLUME = 0.55;
let recording = null; // promise of the decoded song
let song = null; // { out, source } once playing
let wanted = 0; // changes when the song is stopped, so a late download does not start it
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

export function loadSong() {
  const audio = getAudio();
  if (!audio) return Promise.resolve(null);
  recording ??= fetch('audio/finale.mp3')
    .then((response) => { if (!response.ok) throw new Error('no song'); return response.arrayBuffer(); })
    // Older iPads only support the callback form of decodeAudioData.
    .then((data) => new Promise((resolve, reject) => { audio.decodeAudioData(data, resolve, reject); }))
    .catch(() => { recording = null; return null; }); // play on without it, and try again next time
  return recording;
}

// Always from the beginning. The last chord lands just after a minute, with the finale.
export async function startSong({ delay = 0, loop = false } = {}) {
  stopSong();
  const mine = wanted;
  const audio = getAudio();
  const asked = audio?.currentTime;
  const buffer = await loadSong();
  if (!buffer || mine !== wanted) return;
  const source = audio.createBufferSource();
  const out = audio.createGain();
  source.buffer = buffer;
  source.loop = loop;
  out.gain.value = SONG_VOLUME;
  source.connect(out).connect(audio.destination);
  source.start(Math.max(audio.currentTime, asked + delay));
  song = { out, source, audio };
}

export function stopSong() {
  wanted += 1;
  if (!song) return;
  const { out, source, audio } = song;
  song = null;
  out.gain.setTargetAtTime(0, audio.currentTime, 0.12);
  try { source.stop(audio.currentTime + 0.7); } catch { /* already finished */ }
}

// The show waits while the game is off screen, so the song waits too.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (song) (document.hidden ? song.audio.suspend() : song.audio.resume())?.catch(() => {});
  });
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
