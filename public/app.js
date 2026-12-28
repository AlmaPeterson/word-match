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
let drag = null; // { choice, id, x, y, moved, target }
let ignoreClicksUntil = 0;
const choices = new WeakMap(); // tile -> choice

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
  endDrag();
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
  endDrag();
  selected = null;
  pairs = [];
  $('title').textContent = `Level ${state.level + 1}: ${levels[state.level].name}`;
  say(levels[state.level].items[0].sound ? 'Tap or drag a sound to its picture' : 'Tap or drag a word to its picture');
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
    const choice = { side, item, tile };
    choices.set(tile, choice);
    tile.addEventListener('click', () => {
      if (!drag && performance.now() > ignoreClicksUntil) tap(choice);
    });
    if (flags.dragToConnect) tile.addEventListener('pointerdown', (event) => startDrag(event, choice));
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

// ---- dragging ----
// Fingers wobble, so a small movement still counts as a tap.
const DRAG_DISTANCE = 10;

function startDrag(event, choice) {
  if (drag || event.button !== 0 || choice.tile.classList.contains('done')) return;
  drag = { choice, id: event.pointerId, x: event.clientX, y: event.clientY, moved: false, target: null };
}

function moveDrag(event) {
  if (!drag || event.pointerId !== drag.id) return;
  if (!drag.moved) {
    if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < DRAG_DISTANCE) return;
    drag.moved = true;
    drag.choice.tile.classList.add('selected');
  }
  const over = choiceAt(event.clientX, event.clientY);
  const target = over && over.side !== drag.choice.side && !over.tile.classList.contains('done') ? over : null;
  if (target !== drag.target) {
    drag.target?.tile.classList.remove('target');
    target?.tile.classList.add('target');
    drag.target = target;
  }
  drawLines(event);
}

function dropDrag(event) {
  if (!drag || event.pointerId !== drag.id) return;
  if (!drag.moved) return endDrag(); // the click that follows handles it
  moveDrag(event);
  const { choice, target } = drag;
  const over = choiceAt(event.clientX, event.clientY);
  endDrag();
  ignoreClicksUntil = performance.now() + 80;
  if (over === choice) return tap(choice); // slid around inside one tile
  select(null);
  if (target) connect(choice, target);
}

function endDrag() {
  if (!drag) return;
  const { choice, target } = drag;
  drag = null;
  if (selected?.tile !== choice.tile) choice.tile.classList.remove('selected');
  target?.tile.classList.remove('target');
  drawLines();
}

function choiceAt(x, y) {
  return choices.get(document.elementFromPoint(x, y)?.closest('.tile')) || null;
}

// ---- drawing ----
function say(text) { $('message').textContent = text; }

function drawHealth(health = state.health) {
  const heart = (full) => `<svg viewBox="0 0 24 24" class="${full ? 'full' : ''}"><path d="M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 13z"/></svg>`;
  $('health').innerHTML = Array.from({ length: rules.maxHealth }, (_, i) => heart(i < health)).join('');
  $('health').setAttribute('aria-label', `${health} of ${rules.maxHealth} hearts`);
}

function drawLines(finger) {
  const box = $('board').getBoundingClientRect();
  const lines = pairs.map(([word, picture]) => {
    const w = word.getBoundingClientRect();
    const p = picture.getBoundingClientRect();
    return `<line x1="${w.right - box.left}" y1="${w.top + w.height / 2 - box.top}" x2="${p.left - box.left}" y2="${p.top + p.height / 2 - box.top}"/>`;
  });
  if (finger && drag) {
    const t = drag.choice.tile.getBoundingClientRect();
    const x = drag.choice.side === 'words' ? t.right : t.left;
    lines.push(`<line class="dragging" x1="${x - box.left}" y1="${t.top + t.height / 2 - box.top}" x2="${finger.clientX - box.left}" y2="${finger.clientY - box.top}"/>`);
  }
  $('lines').innerHTML = lines.join('');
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
window.addEventListener('resize', () => drawLines());
window.addEventListener('pointermove', moveDrag);
window.addEventListener('pointerup', dropDrag);
window.addEventListener('pointercancel', (event) => { if (drag?.id === event.pointerId) endDrag(); });
showHome();

if ('serviceWorker' in navigator) {
  $('offline').textContent = 'Getting ready for offline play…';
  navigator.serviceWorker.register('sw.js')
    .then(() => navigator.serviceWorker.ready)
    .then(() => { $('offline').textContent = '✓ Ready to play without internet'; })
    .catch(() => { $('offline').textContent = 'Not saved for offline yet. Connect to Wi-Fi and open again.'; });
}
