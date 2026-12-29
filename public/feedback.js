// Sounds and confetti. Both are made in code, so there is nothing to download.
import { flags } from './flags.js';

// Each note: pitch (Hz), start and length (seconds).
const tunes = {
  right: { wave: 'triangle', volume: 0.35, notes: [[659, 0, 0.14], [988, 0.11, 0.3]] },
  // Plays instead of "right" when a heart is earned.
  heart: { wave: 'triangle', volume: 0.3, notes: [[659, 0, 0.14], [784, 0.09, 0.14], [988, 0.18, 0.14], [1319, 0.27, 0.5]] },
  // Low and soft: it should say "try again", not scold.
  wrong: { wave: 'triangle', volume: 0.4, notes: [[294, 0, 0.18], [220, 0.16, 0.32]] },
  // Trumpets for passing a level: a short "ta", then a long "da!" with a higher top note.
  tada: {
    wave: 'sawtooth', volume: 0.09, brass: true,
    notes: [
      [392, 0, 0.16], [523, 0, 0.16], [659, 0, 0.16],
      [392, 0.2, 1.2], [523, 0.2, 1.2], [659, 0.2, 1.2], [784, 0.2, 1.2],
    ],
  },
};

let audio = null;

// iPads only allow sound after a touch, and pause it when the screen locks.
function wakeAudio() {
  if (!flags.sounds) return;
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!audio && Audio) audio = new Audio();
    if (audio && audio.state !== 'running') audio.resume()?.catch(() => {});
  } catch { /* play on without sound */ }
}
for (const type of ['touchend', 'click', 'keydown']) window.addEventListener(type, wakeAudio, true);

// For other sounds made in code. Null when sound is off or not allowed yet.
export function getAudio() {
  wakeAudio();
  return flags.sounds ? audio : null;
}

export function playSound(name) {
  wakeAudio();
  if (!flags.sounds || !audio) return;
  const { wave, volume, notes, brass } = tunes[name];
  for (const [pitch, start, length] of notes) {
    const from = audio.currentTime + start;
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    tone.type = wave;
    tone.frequency.value = pitch;
    gain.gain.setValueAtTime(0, from);
    gain.gain.linearRampToValueAtTime(volume, from + 0.015); // no click at the start
    if (brass) gain.gain.setValueAtTime(volume, from + length * 0.6); // hold the note, then fade
    gain.gain.exponentialRampToValueAtTime(0.001, from + length);
    if (brass) {
      // Opening the filter as the note starts is what makes it sound like a horn.
      const filter = audio.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(600, from);
      filter.frequency.linearRampToValueAtTime(3200, from + 0.07);
      filter.frequency.linearRampToValueAtTime(1800, from + length);
      tone.connect(filter).connect(gain);
    } else {
      tone.connect(gain);
    }
    gain.connect(audio.destination);
    tone.start(from);
    tone.stop(from + length + 0.02);
  }
}

const COLORS = ['#e02424', '#2563eb', '#facc15', '#22a447', '#7e3fbf', '#f97316', '#f9a8d4'];
const SECONDS = 4;
let frame = 0;

export function stopConfetti() {
  cancelAnimationFrame(frame);
  document.getElementById('confetti')?.remove();
}

export function startConfetti() {
  stopConfetti();
  // Respect the iPad's Reduce Motion setting.
  if (!flags.confetti || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const canvas = document.createElement('canvas');
  canvas.id = 'confetti';
  canvas.setAttribute('aria-hidden', 'true');
  const width = canvas.width = innerWidth;
  const height = canvas.height = innerHeight;
  document.body.append(canvas);
  const pen = canvas.getContext('2d');
  const between = (a, b) => a + Math.random() * (b - a);
  const pieces = Array.from({ length: 140 }, (_, i) => ({
    x: between(0, width), y: between(-height * 0.7, -10), size: between(8, 15),
    fall: height * between(0.4, 0.7), sway: between(10, 40), spin: between(2, 7),
    phase: between(0, 6), color: COLORS[i % COLORS.length],
  }));
  let begin = null;
  const draw = (now) => {
    begin ??= now;
    const t = (now - begin) / 1000;
    if (t > SECONDS) return stopConfetti();
    pen.clearRect(0, 0, width, height);
    pen.globalAlpha = Math.min(1, SECONDS - t); // fade out at the end
    for (const p of pieces) {
      pen.save();
      pen.translate(p.x + Math.sin(t * 2 + p.phase) * p.sway, p.y + p.fall * t);
      pen.rotate(p.phase + t * p.spin);
      pen.fillStyle = p.color;
      pen.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      pen.restore();
    }
    frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);
}
