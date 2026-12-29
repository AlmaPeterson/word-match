// The firework game itself: one minute of tapping the sky. Rules and prices are in sky.js.
import { boom, coin } from './song.js';
import { loadSprites, sprite } from './sprites.js';
import { chainBonus, coinsFor, fireworkAt, hitsFor, short, sizeAt, skyRules, strengthAt, things, zoneAt } from './sky.js';

const $ = (id) => document.getElementById(id);
const between = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const facesLeft = ['bird', 'comet'];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const FUSE = 0.14; // seconds for an explosion to spread to what it touches
const FINALE = 3.5;

// Where each spark of a firework goes: [x, y] with 1 as the edge of the burst, and a hue.
const patterns = {
  classic: (hue) => scatter(46, hue),
  ring: (hue) => circle(38, 1, hue),
  star: (hue) => Array.from({ length: 50 }, (_, i) => {
    const corner = Math.floor(i / 5), along = (i % 5) / 5;
    const at = (n) => { const r = n % 2 ? 0.42 : 1, a = n * Math.PI / 5 - Math.PI / 2; return [Math.cos(a) * r, Math.sin(a) * r]; };
    const [a, b] = [at(corner), at(corner + 1)];
    return { x: a[0] + (b[0] - a[0]) * along, y: a[1] + (b[1] - a[1]) * along, hue };
  }),
  heart: (hue) => Array.from({ length: 44 }, (_, i) => {
    const t = i / 44 * Math.PI * 2;
    return { x: 16 * Math.sin(t) ** 3 / 17, y: -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17, hue };
  }),
  crackle: (hue) => scatter(54, hue).map((s) => ({ ...s, flicker: true })),
  willow: () => scatter(50, 44).map((s) => ({ ...s, heavy: true })),
  rainbow: () => [0, 60, 120, 200, 280].flatMap((hue, i) => circle(12 + i * 3, 1 - i * 0.17, hue)),
  spiral: (hue) => Array.from({ length: 54 }, (_, i) => { const a = i * 0.36, r = (i + 4) / 58; return { x: Math.cos(a) * r, y: Math.sin(a) * r, hue: hue + i * 2 }; }),
  saturn: (hue) => [...scatter(28, hue, 0.55), ...circle(34, 1, hue + 150).map((s) => ({ ...s, x: s.x * 0.95 - s.y * 0.12, y: s.y * 0.3 - s.x * 0.3 }))],
  giant: (hue) => [...scatter(50, hue), ...circle(30, 1, hue + 40), ...circle(18, 0.55, hue + 180)],
};
function scatter(n, hue, reach = 1) {
  return Array.from({ length: n }, () => { const a = between(0, Math.PI * 2), r = reach * Math.sqrt(Math.random()); return { x: Math.cos(a) * r, y: Math.sin(a) * r, hue: hue + between(-14, 14) }; });
}
function circle(n, r, hue) {
  return Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return { x: Math.cos(a) * r, y: Math.sin(a) * r, hue }; });
}
export function sparksFor(firework) {
  const outer = patterns[firework.shape](firework.hue);
  if (!firework.inner) return outer;
  return [...outer, ...patterns[firework.inner](firework.hue + 140).map((s) => ({ ...s, x: s.x * 0.5, y: s.y * 0.5 }))];
}

// A small still picture of a firework, for the shop.
export function paintPreview(canvas, firework) {
  const size = canvas.width = canvas.height = 120;
  const pen = canvas.getContext('2d');
  pen.fillStyle = '#0d1b45';
  pen.fillRect(0, 0, size, size);
  pen.lineCap = 'round';
  pen.lineWidth = 3.5;
  for (const s of sparksFor(firework)) {
    pen.strokeStyle = `hsl(${s.hue} 95% 68%)`;
    pen.beginPath();
    pen.moveTo(60 + s.x * 40, 60 + s.y * 40);
    pen.lineTo(60 + s.x * 48, 60 + s.y * 48);
    pen.stroke();
  }
}

// Sky colors for each zone: top, then bottom.
const colors = [
  [[12, 26, 78], [74, 74, 146]], [[14, 34, 96], [52, 92, 164]], [[16, 32, 92], [66, 88, 158]], [[12, 24, 76], [42, 60, 130]],
  [[6, 12, 44], [24, 42, 104]], [[5, 8, 30], [22, 28, 74]], [[6, 5, 28], [38, 18, 72]], [[4, 5, 24], [12, 34, 74]],
];
function skyColor(zone) {
  if (colors[zone]) return colors[zone];
  const turn = zone * 2.1; // every galaxy has its own glow
  return [[6, 4, 26], [45 + 35 * Math.sin(turn), 26 + 18 * Math.sin(turn + 2), 72 + 28 * Math.sin(turn + 4)]];
}

export const prepareShow = loadSprites;

// Plays one turn. The minute and onBegin wait for the first tap. Calls onDone with the coins earned and how many things blew up.
export function playShow(sky, onDone, onBegin = () => {}) {
  loadSprites();
  const canvas = $('sky');
  const pen = canvas.getContext('2d');
  const strength = strengthAt(sky.up.strength);
  let width, height, unit, scale;
  let flying = [], blasts = [], taps = [], rings = [], sparks = [], glows = [], words = [];
  let clock = 0, last = null, frame = 0, begun = false, nextThing = 0.01, nextDouble = 9, doubleUntil = 0;
  let finaleShot = 0, zone = -1;
  let coins = 0, hits = 0, most = calm.matches ? 160 : 600, slow = 0, sharpest = 1.5;
  const stars = Array.from({ length: 90 }, () => [Math.random(), Math.random(), between(0.6, 2.2)]);
  const town = Array.from({ length: 16 }, (_, i) => [i / 16, between(0.05, 0.15), Math.random()]);

  function resize() {
    const box = canvas.getBoundingClientRect();
    width = box.width;
    height = box.height;
    scale = Math.min(devicePixelRatio || 1, sharpest); // sharper than this makes older iPads stutter
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    unit = Math.min(width, height * 1.3);
  }

  const altitude = () => sky.up.height * Math.min(1, clock / skyRules.climbSeconds);

  // Everything flies in its own way, even in a group: how fast and how far it sways.
  const ownMoves = () => ({ beat: between(0.7, 1.4), sway: between(0.6, 1.3) });

  function addThing() {
    const kind = pick(zoneAt(zone).has);
    const { size, speed } = things[kind];
    const dir = kind === 'comet' ? -1 : Math.random() < 0.5 ? 1 : -1;
    const big = size * unit;
    // Only one very large thing at a time leaves room for the rest.
    if (size > 0.22 && flying.some((f) => f.size > 0.22 * unit)) return;
    const look = kind === 'planet' ? (zone < 8 ? Math.floor(Math.random() * 6) : zone * 3 + Math.floor(Math.random() * 4)) : kind === 'galaxy' ? zone : kind === 'balloon' ? Math.floor(Math.random() * 6) : 0;
    const rises = kind === 'balloon';
    const y = rises ? height + big * 0.4 : between(0.16, 0.66) * height;
    const thing = {
      kind, look, dir, zone, size: big, y, y0: y, x: rises ? between(0.1, 0.9) * width : dir > 0 ? -big / 2 : width + big / 2,
      vx: rises ? 0 : dir * speed * unit * between(0.8, 1.25), vy: rises ? -height * 0.12 : kind === 'comet' ? height * 0.13 : kind === 'rocket' ? -height * 0.05 : 0,
      phase: between(0, 6), hp: hitsFor(kind, zone), full: hitsFor(kind, zone), coins: coinsFor(kind, zone), age: 0, gone: 0,
    };
    flying.push({ ...thing, ...ownMoves() });
    if (size > 0.16 || Math.random() > skyRules.groups) return;
    // Two or three more follow behind, spread out a little.
    const more = Math.random() < 0.5 ? 2 : 3;
    for (let i = 1; i <= more; i++) {
      const back = big * 1.05 * i, side = big * 0.35 * (i % 2 ? 1 : -1);
      const y1 = rises ? y + back : y + side;
      const balloonLook = kind === 'balloon' ? (look + i) % 6 : look;
      flying.push({ ...thing, ...ownMoves(), phase: thing.phase + between(-1.5, 1.5), vx: thing.vx * between(0.8, 1.15), vy: thing.vy * between(0.8, 1.15), look: balloonLook, x: rises ? thing.x + side : thing.x - dir * back, y: y1, y0: y1 });
    }
  }
  function addDouble() {
    flying.push({ kind: 'double', look: 0, dir: 1, size: unit * 0.12, x: between(0.2, 0.8) * width, y: -30, y0: 0, vx: unit * between(-0.06, 0.06), vy: height * 0.17, phase: 0, hp: 1, full: 1, coins: 0, age: 0, gone: 0 });
  }

  const nextFirework = () => fireworkAt(sky.using === 'mix' ? pick(sky.owned) : sky.using);

  // The look and sound of an explosion.
  function burst(x, y, reach, firework) {
    const list = sparksFor(firework);
    const keep = Math.max(0.25, Math.min(1, (most - sparks.length) / list.length));
    for (const s of list) {
      if (sparks.length >= most || Math.random() > keep) continue;
      sparks.push({ x, y, vx: s.x * reach * 2.6, vy: s.y * reach * 2.6, hue: s.hue, age: 0, life: s.heavy ? 1.5 : between(0.75, 1.1), heavy: s.heavy, flicker: s.flicker });
    }
    if (!calm.matches && slow < 48 && glows.length < 4) glows.push({ x, y, reach, hue: firework.hue, age: 0 });
    boom(0.7 + Math.min(0.3, sky.up.strength * 0.03));
  }

  // A finger touches the sky: the closest thing under it is poked.
  function poke(x, y) {
    const [f] = flying.filter((f) => !f.gone && Math.hypot(f.x - x, f.y - y) < f.size * 0.42 + 18)
      .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
    rings.push({ x, y, reach: 26, age: 0 });
    if (f) hurt(f, nextFirework(), { links: 0, won: 0, word: null });
  }

  // chain: everything set off by the same tap.
  function hurt(f, firework, chain) {
    f.hp -= strength + firework.power;
    f.shake = 0.25;
    if (f.hp > 0) return;
    f.gone = 0.001;
    const reach = sizeAt(sky.up.size) * unit * (firework.shape === 'giant' ? 1.2 : 1) + f.size * 0.25;
    burst(f.x, f.y, reach, firework);
    rings.push({ x: f.x, y: f.y, reach, age: 0 });
    blasts.push({ x: f.x, y: f.y, reach, wait: FUSE, chain });
    if (f.kind === 'double') {
      doubleUntil = clock + skyRules.doubleSeconds;
      words.push({ text: 'Double coins!', x: f.x, y: f.y, age: 0, big: true });
      coin(true);
      return;
    }
    chain.links += 1;
    hits += 1;
    const worth = f.coins * (clock < doubleUntil ? 2 : 1);
    const won = worth + chainBonus(worth, chain.links);
    chain.won += won;
    coins += won;
    $('sky-coins').textContent = short(coins);
    coin(chain.links > 1);
    if (chain.links === 1) { words.push(chain.word = { text: `+${short(won)}`, x: f.x, y: f.y, age: 0 }); return; }
    // One message for the whole chain, which grows as it spreads.
    words = words.filter((w) => w !== chain.word);
    words.push(chain.word = { text: `${chain.links} in a chain! +${short(chain.won)}`, x: f.x, y: f.y, age: 0, big: true });
  }

  // Things speed up as the minute goes on, and most change speed as they fly.
  const pace = (f) => skyRules.pace * (1 + skyRules.rush * Math.min(1, clock / skyRules.seconds))
    * (1 + skyRules.climb * Math.min(10, f.zone || 0))
    * (f.size > 0.22 * unit || f.kind === 'double' ? 0.8 : 1 + 0.4 * Math.sin(f.age * 2.3 + f.phase));
  const onScreen = () => flying.find((f) => !f.gone && f.x > 0 && f.x < width && f.y > 0 && f.y < height);
  function update(dt) {
    if (begun) clock += dt;
    else lesson += dt;
    const left = skyRules.seconds - clock;
    const here = Math.floor(altitude() + 0.0001);
    if (here !== zone) { zone = here; $('sky-zone').textContent = zoneAt(zone).name; }
    $('sky-time').textContent = left > 0 ? Math.ceil(left) : 'Finale!';
    if (left > 0) {
      if (begun) nextThing -= dt;
      if (!begun && taps.length) { begun = true; taps = []; onBegin(); }
      if (nextThing <= 0 && flying.length < 16) { addThing(); nextThing = clock < 1 ? 0.2 : between(0.285, 0.525); }
      if (clock > nextDouble) { addDouble(); nextDouble = clock + between(11, 16); }
      for (const { x, y } of taps) poke(x, y);
    } else {
      // The finale goes off by itself and blows up whatever is left.
      finaleShot -= dt;
      if (finaleShot <= 0 && left > -FINALE + 1) {
        const target = onScreen();
        if (target) poke(target.x, target.y);
        burst(between(0.1, 0.9) * width, between(0.12, 0.6) * height, unit * 0.2, nextFirework());
        finaleShot = 0.2;
      }
      if (left < -FINALE) return finish();
    }
    taps = [];
    // Explosions set off everything they touch, which explode in turn.
    const due = blasts.filter((b) => (b.wait -= dt) <= 0);
    blasts = blasts.filter((b) => b.wait > 0);
    for (const b of due) {
      for (const f of flying) if (!f.gone && Math.hypot(f.x - b.x, f.y - b.y) < b.reach + f.size * 0.35) hurt(f, nextFirework(), b.chain);
    }
    for (const r of rings) r.age += dt;
    rings = rings.filter((r) => r.age < 0.3);
    for (const f of flying) {
      f.age += dt;
      f.shake = Math.max(0, (f.shake || 0) - dt);
      if (f.gone) f.gone += dt;
      const hurry = f.gone && things[f.kind]?.leaves ? 1 + f.gone * 9 : 1;
      f.x += f.vx * dt * hurry * pace(f);
      f.y += f.vy * dt * pace(f);
      if (f.gone && things[f.kind]?.leaves) f.y -= height * 0.5 * f.gone * dt;
      else if (f.kind === 'kite') f.y = f.y0 + Math.sin(f.age * 2.6 * f.beat + f.phase) * height * 0.13 * f.sway;
      else if (f.kind === 'ufo') f.y = f.y0 + Math.sin(f.age * 5 * f.beat + f.phase) * height * 0.09 * f.sway;
      else if (f.kind === 'bird') f.y = f.y0 + Math.sin(f.age * 4 * f.beat + f.phase) * height * 0.06 * f.sway;
      else if (f.kind === 'balloon') f.x += Math.sin(f.age * 1.5 * f.beat + f.phase) * unit * 0.12 * f.sway * dt;
      else if (f.beat && f.size < 0.22 * unit) f.y += Math.sin(f.age * 2 * f.beat + f.phase) * height * 0.07 * f.sway * dt;
    }
    // Only what has passed the far side is dropped; the rest of a group may still be on its way in.
    flying = flying.filter((f) => f.gone < 0.9 && (f.vx >= 0 || f.x > -f.size) && (f.vx <= 0 || f.x < width + f.size)
      && (f.vy >= 0 || f.y > -f.size) && (f.vy <= 0 || f.y < height + f.size));
    for (const s of sparks) {
      s.age += dt;
      const drag = Math.exp(-2.6 * dt);
      s.vx *= drag;
      s.vy = s.vy * drag + (s.heavy ? 150 : 55) * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }
    sparks = sparks.filter((s) => s.age < s.life);
    for (const g of glows) g.age += dt;
    glows = glows.filter((g) => g.age < 0.3);
    for (const w of words) w.age += dt;
    words = words.filter((w) => w.age < (w.big ? 1.4 : 0.9));
    return true;
  }

  // Before the first tap: a moving picture of how to play.
  let lesson = 0;
  function drawLesson() {
    const say = (text, y, size, color = '#fff') => {
      pen.font = `bold ${size}px "Chalkboard SE", "Comic Neue", sans-serif`;
      pen.fillStyle = color;
      pen.fillText(text, width / 2, y);
    };
    const put = (kind, x, y, size) => { const image = sprite(kind); if (image) pen.drawImage(image, x - size / 2, y - size / 2, size, size); };
    const big = Math.min(44, width / 17, height / 9);
    const size = Math.min(110, height * 0.17, width * 0.2);
    const y = height * 0.46, tap = 1, gap = 0.4;
    const t = lesson % 4.2; // a finger taps the kite, and the explosion spreads along the row
    pen.textAlign = 'center';
    say('Tap things to blow them up!', height * 0.22, big, '#ffd027');
    ['kite', 'balloon', 'balloon'].forEach((kind, i) => {
      const x = width / 2 + (i - 1) * size * 1.25;
      const age = t - tap - i * gap;
      if (age < 0) put(kind, x, y + Math.sin(lesson * 2 + i) * 4, size);
      else if (age < 1) {
        pen.globalAlpha = 1 - age;
        pen.strokeStyle = ['#ffd027', '#7df09a', '#ff9ad5'][i];
        pen.lineWidth = 5;
        for (let k = 0; k < 18; k++) {
          const a = k * Math.PI / 9, r = size * (0.25 + Math.min(age * 1.6, 0.75));
          pen.beginPath(); pen.moveTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7); pen.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); pen.stroke();
        }
        pen.globalAlpha = 1;
      }
    });
    if (t < tap + 0.3) {
      pen.fillStyle = '#fff';
      pen.font = `${size * 0.6}px sans-serif`;
      pen.fillText('👆', width / 2 - size * 1.25, y + size * (t < tap - 0.15 ? 0.85 : 0.6));
    }
    if (t > tap + gap * 2 + 0.3) say('3 in a chain!', y + big / 3, big);
    const small = Math.min(26, width / 22, height / 19);
    const line = height * 0.7;
    say('Catch the gold star for double coins', line, small);
    put('double', width / 2 - pen.measureText('Catch the gold star for double coins').width / 2 - small * 0.8, line - small * 0.35, small * 1.5);
    say('Big things need more taps', line + small * 1.5, small);
    pen.font = `bold ${big * 0.8}px "Chalkboard SE", "Comic Neue", sans-serif`;
    const half = pen.measureText('Tap to start').width / 2 + big * 0.6;
    pen.fillStyle = '#17603a';
    pen.fillRect(width / 2 - half, height * 0.92 - big * 0.9, half * 2, big * 1.3);
    say('Tap to start', height * 0.92, big * 0.8);
  }

  function draw() {
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    const a = altitude();
    const mix = a % 1;
    const [low, high] = [skyColor(Math.floor(a)), skyColor(Math.floor(a) + 1)];
    const shade = (i) => `rgb(${low[i].map((v, k) => Math.round(v + (high[i][k] - v) * mix)).join()})`;
    const back = pen.createLinearGradient(0, 0, 0, height);
    back.addColorStop(0, shade(0));
    back.addColorStop(1, shade(1));
    pen.fillStyle = back;
    pen.fillRect(0, 0, width, height);
    pen.fillStyle = '#fff';
    pen.globalAlpha = Math.min(0.9, 0.35 + a * 0.1);
    for (const [x, y, r] of stars) pen.fillRect(x * width, ((y + a * 0.35 * r / 2) % 1) * height, r, r);
    pen.globalAlpha = 1;
    // The town drops away as the sky climbs.
    const drop = a * height * 0.5;
    if (drop < height * 0.2) {
      for (const [x, h, w] of town) {
        const top = height * (1 - h) + drop;
        pen.fillStyle = '#0a1130';
        pen.fillRect(x * width - 1, top, width / 16 + 2, height);
        pen.fillStyle = '#ffd97a';
        for (let k = 0; k < 3; k++) if ((w * 10 + k) % 3 > 1) pen.fillRect(x * width + width / 64 * (k + 0.4), top + 10 + k * 9, 5, 6);
      }
    }
    for (const f of flying) {
      const image = sprite(f.kind, f.look);
      const leaves = things[f.kind]?.leaves;
      pen.save();
      pen.globalAlpha = f.gone ? Math.max(0, 1 - f.gone / (leaves ? 0.9 : 0.35)) : 1;
      pen.translate(f.x + (f.shake ? Math.sin(f.shake * 90) * 5 : 0), f.y);
      if (f.kind === 'double') pen.rotate(Math.sin(f.age * 3) * 0.3);
      if (files(f.kind) && (f.dir < 0) !== facesLeft.includes(f.kind)) pen.scale(-1, 1);
      const size = f.size * (f.gone && !leaves ? 1 + f.gone * 1.5 : 1);
      if (image) pen.drawImage(image, -size / 2, -size / 2, size, size);
      else { pen.fillStyle = '#dfe9ff'; pen.beginPath(); pen.arc(0, 0, size / 3, 0, 7); pen.fill(); }
      pen.restore();
      if (f.hp < f.full && f.hp > 0) {
        const w = f.size * 0.6;
        pen.fillStyle = 'rgba(0,0,0,.6)';
        pen.fillRect(f.x - w / 2 - 2, f.y + f.size * 0.5, w + 4, 10);
        pen.fillStyle = '#ffd027';
        pen.fillRect(f.x - w / 2, f.y + f.size * 0.5 + 2, w * f.hp / f.full, 6);
      }
    }
    pen.lineCap = 'round';
    pen.lineWidth = 3;
    // How far each explosion reaches
    for (const r of rings) {
      pen.globalAlpha = 1 - r.age / 0.3;
      pen.strokeStyle = '#fff';
      pen.beginPath(); pen.arc(r.x, r.y, r.reach * Math.min(1, 0.4 + r.age / FUSE * 0.6), 0, 7); pen.stroke();
    }
    pen.globalAlpha = 1;
    for (const g of glows) {
      const r = g.reach * (0.35 + g.age * 2);
      const light = pen.createRadialGradient(g.x, g.y, 0, g.x, g.y, r);
      light.addColorStop(0, `hsla(${g.hue} 100% 88% / ${0.75 * (1 - g.age / 0.3)})`);
      light.addColorStop(1, `hsla(${g.hue} 100% 60% / 0)`);
      pen.fillStyle = light;
      pen.fillRect(g.x - r, g.y - r, r * 2, r * 2);
    }
    pen.lineWidth = 4;
    pen.lineCap = 'butt'; // quicker to draw than round
    for (const s of sparks) {
      if (s.flicker && Math.random() < 0.35) continue;
      pen.globalAlpha = Math.min(1, (1 - s.age / s.life) * 1.6);
      pen.strokeStyle = `hsl(${s.hue} 95% ${s.age < 0.15 ? 90 : 68}%)`;
      pen.beginPath(); pen.moveTo(s.x - s.vx * 0.11, s.y - s.vy * 0.11); pen.lineTo(s.x, s.y); pen.stroke();
    }
    pen.textAlign = 'center';
    pen.lineJoin = 'round';
    for (const w of words) {
      pen.globalAlpha = Math.min(1, (w.big ? 1.4 : 0.9) - w.age);
      pen.font = `bold ${w.big ? 30 : 26}px "Chalkboard SE", "Comic Neue", sans-serif`;
      const half = pen.measureText(w.text).width / 2 + 8;
      const x = Math.max(half, Math.min(width - half, w.x)), y = Math.max(90, w.y - w.age * 45);
      pen.strokeStyle = '#0a1130'; pen.lineWidth = 6; pen.strokeText(w.text, x, y);
      pen.fillStyle = w.big ? '#ffd027' : '#fff'; pen.fillText(w.text, x, y);
    }
    pen.globalAlpha = 1;
    if (!begun) return drawLesson();
    pen.fillStyle = '#ffd027';
    if (clock < doubleUntil) { pen.font = 'bold 24px "Chalkboard SE", sans-serif'; pen.fillText(`Double coins! ${Math.ceil(doubleUntil - clock)}`, width / 2, height - 24); }
  }

  function step(now) {
    // Time only passes while the game is on screen, so nobody loses their minute.
    const real = last === null ? 0 : (now - last) / 1000;
    last = now;
    // Too much for this iPad: fewer sparks, then no glow and a slightly softer picture.
    if (real > 0.028 && real < 0.2) {
      slow += 1;
      if (slow % 12 === 0) most = Math.max(120, most * 0.75);
      if (slow === 48) { sharpest = 1; resize(); }
    }
    if (update(Math.min(0.05, real)) === undefined) return;
    draw();
    frame = requestAnimationFrame(step);
  }

  const place = (event) => { const box = canvas.getBoundingClientRect(); return { x: event.clientX - box.left, y: event.clientY - box.top }; };
  const listeners = {
    pointerdown: (event) => { taps.push(place(event)); }, // every finger counts
    keydown: (event) => {
      if (event.key !== ' ' && event.key !== 'Enter') return;
      event.preventDefault();
      if (event.repeat) return;
      const target = onScreen();
      taps.push(target ? { x: target.x, y: target.y } : { x: width / 2, y: height * 0.4 });
    },
  };
  for (const [type, run] of Object.entries(listeners)) canvas.addEventListener(type, run);
  window.addEventListener('resize', resize);

  function finish() {
    cancelAnimationFrame(frame);
    window.removeEventListener('resize', resize);
    for (const [type, run] of Object.entries(listeners)) canvas.removeEventListener(type, run);
    onDone({ coins, hits });
  }

  $('sky-coins').textContent = '0';
  resize();
  canvas.focus();
  frame = requestAnimationFrame(step);
}
const files = (kind) => ['kite', 'bird', 'plane', 'helicopter', 'rocket', 'satellite', 'comet'].includes(kind);
