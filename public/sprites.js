// Pictures for the firework game. Each is painted once, then reused every frame.
const SIZE = 200;
const files = ['kite', 'bird', 'cloud', 'plane', 'helicopter', 'rocket', 'satellite', 'ufo', 'comet'];
const images = new Map();
const painted = new Map();

export function loadSprites() {
  for (const name of files) {
    if (images.has(name)) continue;
    const image = new Image();
    images.set(name, image);
    image.onerror = () => images.delete(name); // try again next time
    image.src = `art/sky-${name}.svg`;
  }
}

function canvas() {
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  const pen = c.getContext('2d');
  pen.translate(SIZE / 2, SIZE / 2);
  return [c, pen];
}
const disc = (pen, x, y, r, color) => { pen.fillStyle = color; pen.beginPath(); pen.arc(x, y, r, 0, 7); pen.fill(); };

// A pale edge makes the dark outlines show up against the night.
function withEdge(image) {
  const [shape, a] = canvas();
  a.drawImage(image, -84, -84, 168, 168);
  a.globalCompositeOperation = 'source-in';
  a.fillStyle = '#eaf4ff';
  a.fillRect(-SIZE, -SIZE, SIZE * 2, SIZE * 2);
  const [out, pen] = canvas();
  for (let i = 0; i < 12; i++) pen.drawImage(shape, -100 + Math.cos(i * Math.PI / 6) * 4, -100 + Math.sin(i * Math.PI / 6) * 4);
  pen.drawImage(image, -84, -84, 168, 168);
  return out;
}

function balloon(pen, hue) {
  pen.strokeStyle = '#eaf4ff';
  pen.lineWidth = 3;
  pen.beginPath(); pen.moveTo(0, 42); pen.quadraticCurveTo(14, 66, 0, 94); pen.stroke();
  pen.fillStyle = `hsl(${hue} 85% 58%)`;
  pen.beginPath(); pen.ellipse(0, -22, 50, 62, 0, 0, 7); pen.fill(); pen.stroke();
  pen.beginPath(); pen.moveTo(-9, 48); pen.lineTo(9, 48); pen.lineTo(0, 36); pen.fill();
  pen.fillStyle = 'rgba(255,255,255,.55)';
  pen.beginPath(); pen.ellipse(-18, -46, 9, 17, 0.5, 0, 7); pen.fill();
}

function star(pen, color) {
  pen.fillStyle = color; pen.strokeStyle = '#fff'; pen.lineWidth = 5; pen.lineJoin = 'round';
  pen.beginPath();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 36 : 82, a = i * Math.PI / 5 - Math.PI / 2; pen.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  pen.closePath(); pen.fill(); pen.stroke();
}

function moon(pen) {
  disc(pen, 0, 0, 92, 'rgba(255,250,220,.18)');
  disc(pen, 0, 0, 82, '#f3efda');
  for (const [x, y, r] of [[-30, -28, 17], [28, -42, 10], [36, 14, 20], [-18, 34, 13], [-50, 12, 8], [8, -6, 7], [14, 54, 9]]) disc(pen, x, y, r, '#d6cfb2');
}

const known = [ // Mars, Jupiter, Saturn, Neptune, Venus, Uranus
  { color: '#d2633a', dark: '#a9472a', craters: true }, { color: '#e2b98a', dark: '#b57a4a', bands: true },
  { color: '#ecd08f', dark: '#cda75c', bands: true, ring: '#f4e3b5' }, { color: '#4a74e8', dark: '#3457bd', bands: true },
  { color: '#f0c46a', dark: '#d99f43' }, { color: '#9be3e6', dark: '#6fc0c6', ring: '#d5f5f6' },
];
function planet(pen, n) {
  const hue = (n * 73) % 360;
  const look = known[n] || { color: `hsl(${hue} 70% 60%)`, dark: `hsl(${(hue + 25) % 360} 60% 42%)`, bands: n % 2 === 0, craters: n % 2 === 1, ring: n % 3 === 0 && `hsl(${(hue + 180) % 360} 80% 80%)` };
  const r = look.ring ? 58 : 78;
  const ring = (from, to) => { pen.strokeStyle = look.ring; pen.lineWidth = 9; pen.beginPath(); pen.ellipse(0, 0, 92, 26, -0.3, from, to); pen.stroke(); };
  if (look.ring) ring(Math.PI, Math.PI * 2);
  pen.save();
  pen.beginPath(); pen.arc(0, 0, r, 0, 7); pen.clip();
  pen.fillStyle = look.color; pen.fillRect(-100, -100, 200, 200);
  if (look.bands) for (const [y, h] of [[-0.6, 0.18], [-0.15, 0.28], [0.4, 0.16]]) { pen.fillStyle = look.dark; pen.fillRect(-100, y * r, 200, h * r); }
  if (look.craters) for (const [x, y, s] of [[-0.4, -0.3, 0.2], [0.35, -0.1, 0.14], [0, 0.45, 0.24], [0.5, 0.5, 0.1]]) disc(pen, x * r, y * r, s * r, look.dark);
  disc(pen, -r * 0.35, -r * 0.4, r * 0.5, 'rgba(255,255,255,.14)');
  pen.restore();
  if (look.ring) ring(0, Math.PI);
}

function galaxy(pen, n) {
  const hue = (n * 47 + 260) % 360;
  for (let i = 0; i < 260; i++) {
    const t = i / 260, a = t * 9 + (i % 2) * Math.PI, r = t * 90;
    disc(pen, Math.cos(a) * r, Math.sin(a) * r * 0.55, 5.5 - t * 4, `hsla(${hue + t * 70} 90% ${88 - t * 28}% / ${0.9 - t * 0.5})`);
  }
  disc(pen, 0, 0, 13, '#fff');
}

// Returns a canvas, or null while a picture is still loading.
export function sprite(kind, look = 0) {
  const key = `${kind}${look}`;
  if (painted.has(key)) return painted.get(key);
  let out;
  if (files.includes(kind)) {
    const image = images.get(kind);
    if (!image?.complete || !image.naturalWidth) return null;
    out = withEdge(image);
  } else {
    const [c, pen] = canvas();
    if (kind === 'balloon') balloon(pen, look * 60);
    if (kind === 'star') star(pen, '#bfe3ff');
    if (kind === 'double') star(pen, '#ffd027');
    if (kind === 'moon') moon(pen);
    if (kind === 'planet') planet(pen, look);
    if (kind === 'galaxy') galaxy(pen, look);
    out = c;
  }
  painted.set(key, out);
  return out;
}
