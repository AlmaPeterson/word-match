import { flags } from './flags.js';
import { playSound, startConfetti, stopConfetti } from './feedback.js';
import { startOffline } from './offline.js';
import { drawShop } from './shop.js';
import { playShow, prepareShow } from './show.js';
import { answerCoins, earn, finishTurn, restoreSky, short, winTurn } from './sky.js';
import { coin, loadSong, startSong, stopSong } from './song.js';
import { levels, lookalikes } from './words.js';
import {
  answer, dealLevel, findLevel, medalFor, newGame, nextLevel, nextRound, packPlace, restore, restoreBest, rules, shuffle, unpackPlace,
} from './game.js';

const $ = (id) => document.getElementById(id);
// Adding ?test to the address shows test buttons. Nothing is read or saved, so real progress is safe.
const testing = new URLSearchParams(location.search).has('test');
if (testing) flags.saveProgress = false;
const SAVE_KEY = 'word-match-v1';
const PLACE_KEY = 'word-match-place';
const BEST_KEY = 'word-match-best-2';
const SKY_KEY = 'word-match-sky'; // coins, upgrades and gold medals, kept when a game ends
const OLD_BEST_KEY = 'word-match-best'; // records from when games started with 5 hearts
const SCORING = 2; // go up by one, with a new BEST_KEY, whenever old hearts stop being comparable

let state = newGame();
let rounds = [];
let round = 0;
let selected = null; // { side, item, tile }
let pairs = []; // connected tiles in this round
let done = []; // words matched in this round
let best = rules.startHealth; // most hearts ever reached on this iPad
let beatBest = false; // did this game set the record?
let counts = true; // false for a game saved under older scoring: it plays on, but sets no record
let sky = restoreSky(null);
let timer = null;
let drag = null; // { choice, id, x, y, moved, target }
let ignoreClicksUntil = 0;
const choices = new WeakMap(); // tile -> choice

// ---- saving ----
function save() {
  if (!flags.saveProgress) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...state, beatBest, scoring: counts ? SCORING : 1 }));
    localStorage.setItem(PLACE_KEY, packPlace(rounds, round, done));
  } catch { /* play on without saving */ }
}
function load() {
  if (!flags.saveProgress) return null;
  try {
    const saved = restore(localStorage.getItem(SAVE_KEY), levels.length);
    if (saved) saved.level = findLevel(localStorage.getItem(PLACE_KEY), levels, saved.level);
    return saved;
  } catch { return null; }
}

// Without saving, the game in memory simply goes on.
function loadGame() {
  if (!flags.saveProgress) return;
  state = load() || newGame();
  beatBest = loadBeatBest();
  counts = loadCounts();
}
function loadPlace() {
  if (!flags.saveProgress) return null;
  try { return unpackPlace(localStorage.getItem(PLACE_KEY), levels[state.level].items); } catch { return null; }
}
function loadBeatBest() {
  try { return JSON.parse(localStorage.getItem(SAVE_KEY)).beatBest === true; } catch { return false; }
}
function loadCounts() {
  try { return JSON.parse(localStorage.getItem(SAVE_KEY)).scoring === SCORING; } catch { return true; }
}
function loadBest() {
  if (testing) return;
  try { localStorage.removeItem(OLD_BEST_KEY); best = restoreBest(localStorage.getItem(BEST_KEY)); } catch { /* keep the one in memory */ }
}
function loadSky() {
  if (!flags.saveProgress) return;
  try { sky = restoreSky(localStorage.getItem(SKY_KEY)); } catch { /* keep the one in memory */ }
}
function saveSky(next) {
  sky = next;
  if (!flags.saveProgress) return;
  try { localStorage.setItem(SKY_KEY, JSON.stringify(sky)); } catch { /* play on without saving */ }
}
function checkBest() {
  if (!counts || state.peak <= best) return false;
  const first = !beatBest;
  best = state.peak;
  beatBest = true;
  if (!testing) try { localStorage.setItem(BEST_KEY, String(best)); } catch { /* play on without saving */ }
  return first;
}
function heartReport(peak) {
  if (!flags.heartRecord || !counts) return '';
  return beatBest ? `New record: ${peak} hearts!` : `Your most hearts: ${peak}. Record: ${best}.`;
}

// ---- screens ----
function showHome() {
  clearTimeout(timer);
  endDrag();
  const saved = load();
  const started = saved && (saved.level > 0 || saved.lap > 0 || saved.health !== rules.startHealth || saved.streak > 0 || saved.peak > rules.startHealth || hasMatches());
  $('continue').hidden = !started;
  $('continue').textContent = started ? `Keep going: Level ${saved.level + 1}` : '';
  $('new').textContent = started ? 'Start over' : 'Play';
  const records = [];
  if (flags.heartRecord && best > rules.startHealth) records.push(`Most hearts: ${best}`);
  if (flags.fireworkGame && sky.golds) records.push(`Gold medals: ${sky.golds}`);
  $('record').hidden = !records.length;
  $('record').textContent = records.join(' · ');
  $('to-shop').hidden = !flags.fireworkGame || !(sky.coins || sky.golds);
  $('to-shop').textContent = sky.turns ? 'Your fireworks are ready!' : `Firework shop: ${short(sky.coins)} ${sky.coins === 1 ? 'coin' : 'coins'}`;
  $('to-shop').classList.toggle('ready', sky.turns > 0);
  show('home');
}

function show(name) {
  for (const id of ['home', 'play', 'shop', 'show']) $(id).hidden = id !== name;
}

function hasMatches() {
  try {
    const place = JSON.parse(localStorage.getItem(PLACE_KEY));
    return place.round > 0 || place.done.length > 0;
  } catch { return false; }
}

function startLevel(place = null) {
  rounds = place ? place.rounds : dealLevel(levels[state.level].items, lookalikes);
  round = place ? place.round : 0;
  done = place ? place.done : [];
  show('play');
  save();
  drawHealth();
  drawCoins();
  startRound();
}

// Medals won in this game: gold for each time through, then bronze and silver on the way to the next.
function medalsWon() {
  if (!flags.medals) return '';
  let won = state.lap ? `🥇${state.lap > 1 ? state.lap : ''}` : '';
  for (let n = 1; n <= state.level; n++) {
    const medal = medalFor(n, levels.length);
    if (medal) won += { bronze: '🥉', silver: '🥈' }[medal];
  }
  return won && `${won} `;
}

function startRound() {
  endDrag();
  selected = null;
  pairs = [];
  $('title').textContent = `${medalsWon()}Level ${state.level + 1}: ${levels[state.level].name}`;
  say(levels[state.level].hint || 'Tap or drag a word to its picture');
  fill('words', rounds[round], (tile, item) => { tile.textContent = item.label || item.word; });
  // Five colors spread around the wheel, dealt at random, so a shape's color is never a clue.
  const turn = Math.random() * 360;
  const hues = shuffle([0, 72, 144, 216, 288]).map((h) => Math.round(h + turn) % 360);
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
      if (levels[state.level].mixColors) pic.style.filter = `hue-rotate(${hues.pop()}deg)`;
    }
    tile.append(pic);
  });
  for (const word of done) {
    const find = (side) => [...$(side).children].find((tile) => choices.get(tile).item.word === word);
    finishPair(find('words'), find('pictures'));
  }
  drawLines();
  if (done.length === rules.pairsPerRound) timer = setTimeout(finishRound, 600);
}

function finishPair(word, picture) {
  for (const tile of [word, picture]) {
    tile.classList.remove('wrong');
    tile.classList.add('done');
    tile.setAttribute('aria-disabled', 'true');
  }
  pairs.push([word, picture]);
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
  const { peak } = state;
  const result = answer(state, correct);
  state = result.state;
  if (correct) {
    done.push(a.item.word);
    if (flags.fireworkGame) saveSky(earn(sky, answerCoins(sky.up.answers)));
  }
  const newRecord = checkBest();
  playSound(result.event === 'heart' ? 'heart' : correct ? 'right' : 'wrong');

  if (result.event === 'gameover') {
    drawHealth(0);
    const report = heartReport(peak);
    beatBest = false;
    counts = true;
    rounds = dealLevel(levels[0].items, lookalikes);
    round = 0;
    done = [];
    save();
    return showOverlay('Out of hearts', `${report} Every try helps you learn. Let’s go again from Level 1.`, 'Try again', () => startLevel(loadPlace()));
  }
  save();
  drawHealth();
  if (!correct) {
    say('Not quite. Try again!');
    for (const { tile } of [a, b]) {
      tile.classList.add('wrong');
      setTimeout(() => tile.classList.remove('wrong'), 700);
    }
    return;
  }
  if (a.side === 'words') finishPair(a.tile, b.tile);
  else finishPair(b.tile, a.tile);
  const yes = a.item.yes || `Yes, ${a.item.word}!`;
  if (newRecord && flags.heartRecord) say(`${yes} New record: ${best} hearts!`);
  else say(result.event === 'heart' ? `${yes} All ${rules.pairsPerRound} right! You earned a heart!` : yes);
  drawLines(); // after the message, because a long one can move the board
  flyCoin(a.side === 'pictures' ? a.tile : b.tile);
  if (pairs.length === rules.pairsPerRound) timer = setTimeout(finishRound, 1200);
}

function finishRound() {
  if (round + 1 < rounds.length) {
    round += 1;
    state = nextRound(state);
    done = [];
    save();
    return startRound();
  }
  startConfetti();
  playSound('tada');
  const finished = state.level + 1;
  const wonAll = state.level + 1 === levels.length;
  const medal = flags.medals && medalFor(state.level + 1, levels.length);
  const picture = medal ? `medal-${medal}` : '';
  const { health, peak } = state;
  const report = wonAll ? heartReport(peak) : '';
  state = nextLevel(state, levels.length);
  if (wonAll) { beatBest = false; counts = true; }
  rounds = dealLevel(levels[state.level].items, lookalikes);
  round = 0;
  done = [];
  save();
  const play = () => startLevel(loadPlace());
  if (wonAll) {
    const hearts = `${health} ${health === 1 ? 'heart' : 'hearts'}`;
    const text = `You finished all ${levels.length} levels with ${hearts}! ${report}`;
    const title = medal ? 'You won the gold medal!' : 'You did it!';
    if (!flags.fireworkGame) return showOverlay(title, text, 'Play again', play, picture);
    saveSky(winTurn(sky));
    prepareShow();
    startSong({ delay: 1.6, loop: true }); // after the trumpets
    return showOverlay(title, `${text} Now you get to shoot fireworks!`, 'Go to the fireworks', () => openShop(), picture);
  }
  const next = `Next: ${levels[state.level].name}.${flags.fireworkGame ? ` You have ${short(sky.coins)} coins now!` : ''}`;
  if (medal) return showOverlay(`You won the ${medal} medal!`, `Level ${finished} done! ${next}`, 'Next level', play, picture);
  showOverlay(`Level ${finished} done!`, next, 'Next level', play);
}

// ---- fireworks ----
function openShop(result = '') {
  prepareShow();
  loadSong();
  show('shop');
  $('shop-result').textContent = result || (sky.turns ? 'Buy something, then start the fireworks!' : `Every right answer gives you ${sky.up.answers ? `${short(answerCoins(sky.up.answers))} coins` : 'a coin'}. Finish all ${levels.length} levels to shoot fireworks!`);
  $('shop-play').hidden = !sky.turns;
  if (result) loadGame(); // the app may have been closed since the win
  $('shop-home').textContent = !result ? 'Home' : state.level ? `Keep going: Level ${state.level + 1}` : 'Play again from Level 1';
  $('shop-home').onclick = () => {
    stopSong();
    if (result) startLevel(loadPlace());
    else showHome();
  };
  drawShop(sky, bought);
  $('shop-list').scrollTop = 0;
}

// message: what the child just got, in plain words.
function bought(next, message) {
  saveSky(next);
  if (!message) return;
  coin(true);
  $('shop-result').textContent = message;
}

function startShow() {
  show('show');
  stopSong();
  playShow(sky, ({ coins, hits }) => {
    const record = coins > sky.best && sky.best > 0;
    saveSky(finishTurn(sky, coins));
    openShop(`You blew up ${hits} ${hits === 1 ? 'thing' : 'things'} and got ${short(coins)} coins!${record ? ' Your best yet!' : ''} Now pick something to buy.`);
  }, () => startSong());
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
  const heart = `<svg viewBox="0 0 24 24"><path d="M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 13z"/></svg>`;
  // Past 40, the hearts would be too small to see. The number still counts them all.
  const shown = Math.min(health, 40);
  $('health').style.setProperty('--per-row', Math.max(11, Math.ceil(shown / 2)));
  $('health').innerHTML = heart.repeat(shown);
  $('health').setAttribute('aria-label', `${health} ${health === 1 ? 'heart' : 'hearts'}`);
  $('count').textContent = health;
}

function drawCoins() {
  $('coins').hidden = !flags.fireworkGame;
  $('coin-count').textContent = short(sky.coins);
  $('coins').setAttribute('aria-label', `${sky.coins} ${sky.coins === 1 ? 'coin' : 'coins'}`);
}

// A coin flies from the picture to the counter, which goes up when it lands.
function flyCoin(tile) {
  if (!flags.fireworkGame) return;
  if (!tile.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return drawCoins();
  const from = tile.getBoundingClientRect();
  const to = $('coins').getBoundingClientRect();
  const coin = document.createElement('div');
  coin.className = 'flying-coin';
  coin.setAttribute('aria-hidden', 'true');
  coin.innerHTML = `+${short(answerCoins(sky.up.answers))}<span class="coin"></span>`;
  coin.style.left = `${from.left + from.width / 2}px`;
  coin.style.top = `${from.top + from.height / 2}px`;
  document.body.append(coin);
  const x = to.left + to.width / 2 - from.left - from.width / 2;
  const y = to.top + to.height / 2 - from.top - from.height / 2;
  const flight = coin.animate([
    { transform: 'translate(-50%, -50%) scale(.6)' },
    { transform: 'translate(-50%, -50%) scale(1.5)', offset: 0.35 },
    { transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(.7)` },
  ], { duration: 850, easing: 'ease-in-out' });
  flight.onfinish = () => {
    coin.remove();
    drawCoins();
    $('coins').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }], 250);
  };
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

function showOverlay(title, text, button, next, picture = '') {
  $('overlay-picture').hidden = !picture;
  if (picture) $('overlay-picture').src = `art/${picture}.svg`;
  $('overlay-title').textContent = title;
  $('overlay-text').textContent = text;
  $('overlay-button').textContent = button;
  $('overlay-button').onclick = () => {
    stopConfetti();
    $('overlay').hidden = true;
    $('play').inert = false;
    next();
  };
  $('play').inert = true;
  $('overlay').hidden = false;
  $('overlay-button').focus();
}

// ---- start ----
$('new').addEventListener('click', () => { state = newGame(); beatBest = false; counts = true; startLevel(); });
$('continue').addEventListener('click', () => { loadGame(); startLevel(loadPlace()); });
$('quit').addEventListener('click', showHome);
$('to-shop').addEventListener('click', () => openShop());
$('shop-play').addEventListener('click', startShow);
window.addEventListener('resize', () => drawLines());
window.addEventListener('pointermove', moveDrag);
window.addEventListener('pointerup', dropDrag);
window.addEventListener('pointercancel', (event) => { if (drag?.id === event.pointerId) endDrag(); });
loadBest();
loadSky();
showHome();
if (testing) {
  $('test').hidden = false;
  $('test-skip').addEventListener('click', () => {
    if ($('play').hidden || !$('overlay').hidden) return;
    clearTimeout(timer);
    endDrag();
    round = rounds.length - 1;
    finishRound();
  });
  $('test-fireworks').addEventListener('click', () => {
    if (!$('overlay').hidden || !$('show').hidden) return;
    clearTimeout(timer);
    sky.turns = 1;
    openShop();
  });
  $('test-coins').addEventListener('click', () => {
    saveSky(earn(sky, 1000));
    if (!$('shop').hidden) drawShop(sky, bought);
    if (!$('home').hidden) showHome();
  });
}

startOffline($('offline'), $('update'));
