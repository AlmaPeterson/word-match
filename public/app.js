import { flags } from './flags.js';
import { levels, lookalikes } from './words.js';
import { answer, dealLevel, newGame, restore, rules, shuffle } from './game.js';

const $ = (id) => document.getElementById(id);
const SAVE_KEY = 'word-match-v1';

let state = newGame();
let rounds = [];
let round = 0;
let selected = null; // { side, item, tile }
let pairs = []; // connected tiles in this round
let timer = null;

// ---- saving ----
function save() {
  if (!flags.saveProgress) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch { /* play on without saving */ }
}
function load() {
  if (!flags.saveProgress) return null;
  try { return restore(localStorage.getItem(SAVE_KEY), levels.length); } catch { return null; }
}

// ---- screens ----
function showHome() {
  clearTimeout(timer);
  const saved = load();
  const started = saved && (saved.level > 0 || saved.health !== rules.startHealth || saved.streak > 0);
  $('continue').hidden = !started;
  $('continue').textContent = started ? `Keep going: Level ${saved.level + 1}` : '';
  $('new').textContent = started ? 'Start over' : 'Play';
  $('home').hidden = false;
  $('play').hidden = true;
}

function startLevel() {
  rounds = dealLevel(levels[state.level].items, lookalikes);
  round = 0;
  $('home').hidden = true;
  $('play').hidden = false;
  save();
  drawHealth();
  startRound();
}

function startRound() {
  selected = null;
  pairs = [];
  $('title').textContent = `Level ${state.level + 1}: ${levels[state.level].name}`;
  say(levels[state.level].items[0].sound ? 'Tap a sound, then its picture' : 'Tap a word, then its picture');
  fill('words', rounds[round], (tile, item) => { tile.textContent = item.sound || item.word; });
  fill('pictures', rounds[round], (tile, item) => {
    tile.setAttribute('aria-label', `Picture: ${item.word}`);
    let pic;
    if (item.color) {
      pic = document.createElement('span');
      pic.className = 'swatch';
      pic.style.background = item.color;
    } else {
      pic = document.createElement('img');
      pic.src = `art/${item.art}.svg`;
      pic.alt = '';
      pic.draggable = false;
    }
    tile.append(pic);
  });
  drawLines();
}

function fill(side, items, decorate) {
  $(side).replaceChildren(...shuffle(items).map((item) => {
    const tile = document.createElement('button');
    tile.className = 'tile';
    tile.setAttribute('aria-pressed', 'false');
    decorate(tile, item);
    tile.addEventListener('click', () => tap({ side, item, tile }));
    return tile;
  }));
}

// ---- playing ----
function select(choice) {
  if (selected) {
    selected.tile.classList.remove('selected');
    selected.tile.setAttribute('aria-pressed', 'false');
  }
  selected = choice;
  if (choice) {
    choice.tile.classList.add('selected');
    choice.tile.setAttribute('aria-pressed', 'true');
  }
}

function tap(choice) {
  if (!$('overlay').hidden || choice.tile.classList.contains('done')) return;
  if (!selected || selected.side !== choice.side) {
    if (!selected) return select(choice);
    const first = selected;
    select(null);
    return connect(first, choice);
  }
  select(selected.tile === choice.tile ? null : choice);
}

function connect(a, b) {
  const correct = a.item === b.item;
  const result = answer(state, correct);
  state = result.state;
  save();

  if (result.event === 'gameover') {
    drawHealth(0);
    return showOverlay('Out of hearts', 'Good try! Every try helps you learn. Let’s go again from Level 1.', 'Try again', startLevel);
  }
  drawHealth();
  if (!correct) {
    say('Not quite. Try again!');
    for (const { tile } of [a, b]) {
      tile.classList.add('wrong');
      setTimeout(() => tile.classList.remove('wrong'), 700);
    }
    return;
  }
  for (const { tile } of [a, b]) {
    tile.classList.remove('wrong');
    tile.classList.add('done');
    tile.setAttribute('aria-disabled', 'true');
  }
  pairs.push(a.side === 'words' ? [a.tile, b.tile] : [b.tile, a.tile]);
  drawLines();
  say(result.event === 'heart' ? `Yes, ${a.item.word}! You earned a heart!` : `Yes, ${a.item.word}!`);
  if (pairs.length === rules.pairsPerRound) timer = setTimeout(finishRound, 1200);
}

function finishRound() {
  round += 1;
  if (round < rounds.length) return startRound();
  const finished = state.level + 1;
  if (finished < levels.length) {
    state = { ...state, level: finished };
    save();
    return showOverlay(`Level ${finished} done!`, `Next: ${levels[finished].name}`, 'Next level', startLevel);
  }
  state = newGame();
  save();
  showOverlay('You did it!', 'You finished every level!', 'Play again', startLevel);
}

// ---- drawing ----
function say(text) { $('message').textContent = text; }

function drawHealth(health = state.health) {
  const heart = (full) => `<svg viewBox="0 0 24 24" class="${full ? 'full' : ''}"><path d="M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 13z"/></svg>`;
  $('health').innerHTML = Array.from({ length: rules.maxHealth }, (_, i) => heart(i < health)).join('');
  $('health').setAttribute('aria-label', `${health} of ${rules.maxHealth} hearts`);
}

function drawLines() {
  const box = $('board').getBoundingClientRect();
  $('lines').innerHTML = pairs.map(([word, picture]) => {
    const w = word.getBoundingClientRect();
    const p = picture.getBoundingClientRect();
    return `<line x1="${w.right - box.left}" y1="${w.top + w.height / 2 - box.top}" x2="${p.left - box.left}" y2="${p.top + p.height / 2 - box.top}"/>`;
  }).join('');
}

function showOverlay(title, text, button, next) {
  $('overlay-title').textContent = title;
  $('overlay-text').textContent = text;
  $('overlay-button').textContent = button;
  $('overlay-button').onclick = () => { $('overlay').hidden = true; $('play').inert = false; next(); };
  $('play').inert = true;
  $('overlay').hidden = false;
  $('overlay-button').focus();
}

// ---- start ----
$('new').addEventListener('click', () => { state = newGame(); startLevel(); });
$('continue').addEventListener('click', () => { state = load() || newGame(); startLevel(); });
$('quit').addEventListener('click', showHome);
window.addEventListener('resize', drawLines);
showHome();

if ('serviceWorker' in navigator) {
  $('offline').textContent = 'Getting ready for offline play…';
  navigator.serviceWorker.register('sw.js')
    .then(() => navigator.serviceWorker.ready)
    .then(() => { $('offline').textContent = '✓ Ready to play without internet'; })
    .catch(() => { $('offline').textContent = 'Not saved for offline yet. Connect to Wi-Fi and open again.'; });
}
