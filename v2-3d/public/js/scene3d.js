// Kota Receh 3D — pemandangan Three.js: gerbang, Pak Mayor, kota di balik gerbang,
// dan warga yang sudah diterima berjalan-jalan di dalam kota.

import * as THREE from '/vendor/three.module.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (t) => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};
const easeInOutCubic = (t) => {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const damp = (current, target, lambda, dt) => lerp(current, target, 1 - Math.exp(-lambda * dt));
const angleDelta = (from, to) => ((to - from + Math.PI) % TAU + TAU) % TAU - Math.PI;
const lerpAngle = (from, to, t) => from + angleDelta(from, to) * t;
const dampAngle = (current, target, lambda, dt) => current + angleDelta(current, target) * (1 - Math.exp(-lambda * dt));
const rand = (a, b) => a + Math.random() * (b - a);

function hashString(value) {
  const text = String(value ?? '');
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function safeColor(value, fallback = '#ffd166') {
  return /^#[0-9a-f]{6}$/i.test(String(value || '')) ? value : fallback;
}

function darkenColor(hex, factor = 0.72) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(factor);
  return `#${c.getHexString()}`;
}

function lightenColor(hex, factor = 1.25) {
  const c = new THREE.Color(hex);
  c.r = Math.min(1, c.r * factor);
  c.g = Math.min(1, c.g * factor);
  c.b = Math.min(1, c.b * factor);
  return `#${c.getHexString()}`;
}

// ── Siklus waktu 24 jam (waktu lokal komputer) ──────────────────────────────
// Semua warna langit, kabut, cahaya, bintang, bulan, matahari, lampu kota, dan
// kekuatan lampu gerbang diinterpolasi mulus mengikuti jam lokal.

const NIGHT_KEY = {
  top: '#050818', mid: '#101744', hor: '#3a2a70', low: '#b85f78',
  fog: '#2a2260', fogNear: 34, fogFar: 66,
  cloud: '#7f5aa0', cloudOp: 1,
  star: 1, moon: 1, sun: 0, sunCol: '#ffd08a', sunGlow: '#ffb066',
  hemiSky: '#938dff', hemiGround: '#2a1f52', hemiInt: 1.05,
  keyCol: '#b8c4ff', keyInt: 1.65, warmInt: 0.8,
  lamp: 1, ground: 1, exposure: 1.08,
};

const DAY_KEYS = [
  { ...NIGHT_KEY, h: 0 },
  { ...NIGHT_KEY, h: 4.0 },
  {
    // Fajar / sebelum subuh: langit mulai ungu-oranye, matahari belum terbit.
    h: 4.55,
    top: '#0c1236', mid: '#241f5c', hor: '#7c3e77', low: '#d9726a',
    fog: '#4f3469', fogNear: 34, fogFar: 68,
    cloud: '#9a6294', cloudOp: 1,
    star: 0.6, moon: 0.55, sun: 0.22, sunCol: '#ff6a36', sunGlow: '#ff7240',
    hemiSky: '#b18bd0', hemiGround: '#332455', hemiInt: 1.0,
    keyCol: '#ffc09a', keyInt: 1.3, warmInt: 0.85,
    lamp: 0.95, ground: 1.02, exposure: 1.08,
  },
  {
    // SUBUH (±05:00): horizon oranye, matahari terbit merah-oranye.
    h: 5.0,
    top: '#1c2a67', mid: '#6f417e', hor: '#e2706a', low: '#ffac62',
    fog: '#a8647a', fogNear: 34, fogFar: 70,
    cloud: '#d98a90', cloudOp: 1.05,
    star: 0.22, moon: 0.18, sun: 0.95, sunCol: '#ff7a3d', sunGlow: '#ff7e3f',
    hemiSky: '#ffb58f', hemiGround: '#4a315c', hemiInt: 1.12,
    keyCol: '#ffa36b', keyInt: 1.5, warmInt: 0.95,
    lamp: 0.8, ground: 1.08, exposure: 1.08,
  },
  {
    // Matahari terbit emas.
    h: 5.75,
    top: '#3a5fa7', mid: '#b97089', hor: '#ff9f66', low: '#ffd08a',
    fog: '#d39388', fogNear: 36, fogFar: 76,
    cloud: '#ffc1a6', cloudOp: 1.05,
    star: 0.02, moon: 0, sun: 1, sunCol: '#ff9148', sunGlow: '#ff9a50',
    hemiSky: '#ffd1ae', hemiGround: '#605070', hemiInt: 1.3,
    keyCol: '#ffbf85', keyInt: 1.92, warmInt: 1.0,
    lamp: 0.35, ground: 1.16, exposure: 1.06,
  },
  {
    // Pagi cerah.
    h: 7.5,
    top: '#4a8bd3', mid: '#84bff0', hor: '#d4efff', low: '#f4f7e4',
    fog: '#a6c9e8', fogNear: 42, fogFar: 92,
    cloud: '#ffffff', cloudOp: 0.95,
    star: 0, moon: 0, sun: 1, sunCol: '#ffe2a0', sunGlow: '#ffe6ae',
    hemiSky: '#c4e3ff', hemiGround: '#837160', hemiInt: 1.55,
    keyCol: '#fff0d2', keyInt: 2.35, warmInt: 0.85,
    lamp: 0.08, ground: 1.32, exposure: 1.03,
  },
  {
    // Siang terang.
    h: 12.0,
    top: '#3d80d2', mid: '#73b6ee', hor: '#c7e8ff', low: '#eef9ff',
    fog: '#a7cdf0', fogNear: 46, fogFar: 100,
    cloud: '#ffffff', cloudOp: 0.9,
    star: 0, moon: 0, sun: 1, sunCol: '#fff3c4', sunGlow: '#ffe9a8',
    hemiSky: '#cfeaff', hemiGround: '#917c66', hemiInt: 1.62,
    keyCol: '#fff6df', keyInt: 2.55, warmInt: 0.75,
    lamp: 0, ground: 1.38, exposure: 1.02,
  },
  {
    // Sore.
    h: 15.0,
    top: '#4a84c9', mid: '#93c1e8', hor: '#f2d8b4', low: '#ffe7c0',
    fog: '#c3c3c9', fogNear: 42, fogFar: 92,
    cloud: '#fff2dd', cloudOp: 0.95,
    star: 0, moon: 0, sun: 1, sunCol: '#ffd98c', sunGlow: '#ffd58a',
    hemiSky: '#ffe2c0', hemiGround: '#7a6558', hemiInt: 1.42,
    keyCol: '#ffe2b4', keyInt: 2.15, warmInt: 0.95,
    lamp: 0.08, ground: 1.28, exposure: 1.05,
  },
  {
    // Golden hour.
    h: 16.75,
    top: '#4c5da4', mid: '#c57d84', hor: '#ffb361', low: '#ffd28d',
    fog: '#cf9888', fogNear: 38, fogFar: 82,
    cloud: '#ffc49c', cloudOp: 1.05,
    star: 0.04, moon: 0.08, sun: 1, sunCol: '#ff9f4d', sunGlow: '#ff9a48',
    hemiSky: '#ffc9a0', hemiGround: '#5d4868', hemiInt: 1.22,
    keyCol: '#ffb273', keyInt: 1.78, warmInt: 1.08,
    lamp: 0.35, ground: 1.16, exposure: 1.06,
  },
  {
    // SENJA (±17:45): matahari terbenam oranye kemerahan.
    h: 17.75,
    top: '#2f2a70', mid: '#8a447c', hor: '#f06a48', low: '#ff9e58',
    fog: '#a55878', fogNear: 36, fogFar: 74,
    cloud: '#e9878f', cloudOp: 1.05,
    star: 0.3, moon: 0.3, sun: 1, sunCol: '#ff6435', sunGlow: '#ff6d3d',
    hemiSky: '#ff9f8c', hemiGround: '#47305b', hemiInt: 1.05,
    keyCol: '#ff8c5e', keyInt: 1.38, warmInt: 1.0,
    lamp: 0.75, ground: 1.06, exposure: 1.08,
  },
  {
    // Selepas matahari terbenam.
    h: 18.5,
    top: '#0d1540', mid: '#252361', hor: '#6c3a75', low: '#cc6e6f',
    fog: '#4c3168', fogNear: 34, fogFar: 68,
    cloud: '#92628e', cloudOp: 1,
    star: 0.72, moon: 0.72, sun: 0.25, sunCol: '#ff6b48', sunGlow: '#ff6a4a',
    hemiSky: '#a58bd1', hemiGround: '#312353', hemiInt: 1.02,
    keyCol: '#d0b9ff', keyInt: 1.45, warmInt: 0.9,
    lamp: 0.92, ground: 1.0, exposure: 1.08,
  },
  { ...NIGHT_KEY, h: 19.5 },
  { ...NIGHT_KEY, h: 24 },
];

const DAY_COLOR_FIELDS = ['top', 'mid', 'hor', 'low', 'fog', 'cloud', 'sunCol', 'sunGlow', 'hemiSky', 'hemiGround', 'keyCol'];
const DAY_NUMBER_FIELDS = ['fogNear', 'fogFar', 'cloudOp', 'star', 'moon', 'sun', 'hemiInt', 'keyInt', 'warmInt', 'lamp', 'ground', 'exposure'];

function hexToRgbArray(hex) {
  const n = Number.parseInt(String(hex || '#000000').replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixRgbArrays(a, b, t) {
  return [Math.round(lerp(a[0], b[0], t)), Math.round(lerp(a[1], b[1], t)), Math.round(lerp(a[2], b[2], t))];
}

function cssRgb(rgb, alpha = 1) {
  return alpha >= 1 ? `rgb(${rgb[0]},${rgb[1]},${rgb[2]})` : `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`;
}

function setColorFromRgb(color, rgb) {
  color.setRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, THREE.SRGBColorSpace);
}

function timePhaseLabel(hours) {
  const h = ((hours % 24) + 24) % 24;
  if (h >= 4.5 && h < 6.2) return 'subuh';
  if (h >= 6.2 && h < 11) return 'pagi';
  if (h >= 11 && h < 15) return 'siang';
  if (h >= 15 && h < 17) return 'sore';
  if (h >= 17 && h < 18.9) return 'senja';
  return 'malam';
}

function parseTimeOverride(raw) {
  if (raw === null || raw === undefined || raw === '') return null;
  const text = String(raw).trim().toLowerCase();
  if (text === 'auto' || text === 'live' || text === 'real' || text === 'realtime') return null;
  const match = text.match(/^(\d{1,2})(?::(\d{1,2}))?$/);
  if (match) {
    const h = Number(match[1]);
    const m = Number(match[2] || 0);
    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) return h + m / 60;
    return null;
  }
  const numeric = Number(text);
  if (Number.isFinite(numeric) && numeric >= 0 && numeric <= 24) return ((numeric % 24) + 24) % 24;
  return null;
}

function evaluateDayCycle(hours) {
  const h = ((hours % 24) + 24) % 24;
  let a = DAY_KEYS[0];
  let b = DAY_KEYS[DAY_KEYS.length - 1];
  for (let i = 0; i < DAY_KEYS.length - 1; i += 1) {
    if (h >= DAY_KEYS[i].h && h <= DAY_KEYS[i + 1].h) {
      a = DAY_KEYS[i];
      b = DAY_KEYS[i + 1];
      break;
    }
  }
  const span = b.h - a.h || 1;
  const raw = clamp((h - a.h) / span, 0, 1);
  const u = raw * raw * (3 - 2 * raw);
  const out = { hours: h };
  for (const field of DAY_COLOR_FIELDS) out[field] = mixRgbArrays(hexToRgbArray(a[field]), hexToRgbArray(b[field]), u);
  for (const field of DAY_NUMBER_FIELDS) out[field] = lerp(a[field], b[field], u);
  return out;
}

// ── Canvas & tekstur prosedural ─────────────────────────────────────────────

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function createSkyTexture() {
  const canvas = makeCanvas(8, 512);
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#050818');
  g.addColorStop(0.28, '#111846');
  g.addColorStop(0.5, '#33266c');
  g.addColorStop(0.7, '#7a3c79');
  g.addColorStop(0.86, '#cf6e6a');
  g.addColorStop(1, '#f39c62');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 8, 512);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCobbleTexture() {
  const canvas = makeCanvas(512, 512);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1e1b4d';
  ctx.fillRect(0, 0, 512, 512);
  let seed = 1337;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const rows = 8;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r += 1) {
    const cols = 6;
    const offset = (r % 2) * (512 / cols / 2);
    for (let c = -1; c <= cols; c += 1) {
      const cw = 512 / cols;
      const x = c * cw + offset + 4;
      const y = r * rowH + 4;
      const w = cw - 8;
      const h = rowH - 8;
      const base = 64 + Math.floor(rnd() * 26);
      ctx.fillStyle = `rgb(${base + 4},${base - 4},${base + 40})`;
      roundRectPath(ctx, x, y, w, h, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(12,11,42,0.55)';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 12, y + 8);
      ctx.lineTo(x + w - 16, y + 8);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStoneTexture() {
  const canvas = makeCanvas(512, 512);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#4a4587';
  ctx.fillRect(0, 0, 512, 512);
  const rows = 6;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r += 1) {
    const cols = 3;
    const cw = 512 / cols;
    const offset = (r % 2) * (cw / 2);
    for (let c = -1; c <= cols; c += 1) {
      const x = c * cw + offset + 3;
      const y = r * rowH + 3;
      const w = cw - 6;
      const h = rowH - 6;
      const base = 100 + ((r * 7 + c * 13 + 11) % 5) * 7;
      ctx.fillStyle = `rgb(${base + 8},${base - 2},${base + 54})`;
      roundRectPath(ctx, x, y, w, h, 7);
      ctx.fill();
      ctx.strokeStyle = 'rgba(18,16,50,0.5)';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 10, y + 8);
      ctx.lineTo(x + w - 12, y + 8);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSignTexture() {
  const canvas = makeCanvas(1024, 256);
  const ctx = canvas.getContext('2d');
  const bg = ctx.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0, '#24326b');
  bg.addColorStop(1, '#0f1739');
  roundRectPath(ctx, 6, 6, 1012, 244, 44);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#ffc857';
  ctx.stroke();
  roundRectPath(ctx, 28, 28, 968, 200, 28);
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(255,224,138,0.4)';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '400 112px Bungee, sans-serif';
  ctx.fillStyle = '#ffe08a';
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 7;
  ctx.fillText('KOTA RECEH', 512, 108);
  ctx.shadowOffsetY = 0;
  ctx.shadowBlur = 0;

  ctx.font = '900 30px Nunito, sans-serif';
  ctx.fillStyle = '#ffb59e';
  const sub = 'GERBANG WARGA TERPILIH';
  const spacing = 7;
  const widths = Array.from(sub).map((ch) => ctx.measureText(ch).width + spacing);
  const total = widths.reduce((a, b) => a + b, 0) - spacing;
  let x = 512 - total / 2;
  for (let i = 0; i < sub.length; i += 1) {
    ctx.fillText(sub[i], x + widths[i] / 2, 200);
    x += widths[i];
  }

  // Bintang kecil di kiri-kanan judul
  const drawStar = (cx, cy, r) => {
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const rad = i % 2 === 0 ? r : r * 0.45;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fillStyle = '#ffd166';
    ctx.fill();
  };
  drawStar(86, 108, 22);
  drawStar(938, 108, 22);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createLabelTexture(text, dotColor, { vip = false } = {}) {
  const canvas = makeCanvas(512, 128);
  const ctx = canvas.getContext('2d');
  if (vip) {
    // Bingkai emas ekstra untuk name tag VIP.
    roundRectPath(ctx, 4, 13, 504, 102, 51);
    ctx.fillStyle = 'rgba(255, 200, 87, 0.26)';
    ctx.fill();
  }
  roundRectPath(ctx, 8, 18, 496, 92, 46);
  ctx.fillStyle = 'rgba(9, 14, 40, 0.94)';
  ctx.fill();
  ctx.lineWidth = vip ? 8 : 7;
  ctx.strokeStyle = vip ? '#ffe08a' : '#ffd166';
  ctx.stroke();
  if (vip) {
    ctx.strokeStyle = 'rgba(255, 200, 87, 0.38)';
    ctx.lineWidth = 2.5;
    roundRectPath(ctx, 19, 29, 474, 70, 35);
    ctx.stroke();
  }

  // titik warna avatar
  ctx.beginPath();
  ctx.arc(52, 64, 16, 0, TAU);
  ctx.fillStyle = dotColor;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(8,12,36,0.8)';
  ctx.stroke();

  const label = `${vip ? '★ ' : ''}@${text}`;
  let fontSize = vip ? 50 : 54;
  ctx.font = `900 ${fontSize}px Nunito, sans-serif`;
  while (ctx.measureText(label).width > 390 && fontSize > 26) {
    fontSize -= 4;
    ctx.font = `900 ${fontSize}px Nunito, sans-serif`;
  }
  ctx.fillStyle = vip ? '#ffe08a' : '#fff5df';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 84, 66, 396);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

function createGlowTexture() {
  const canvas = makeCanvas(256, 256);
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,255,255,0.72)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.22)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPuffTexture() {
  const canvas = makeCanvas(256, 256);
  const ctx = canvas.getContext('2d');
  const blob = (x, y, r, a) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,244,230,${a})`);
    g.addColorStop(0.55, `rgba(255,230,210,${a * 0.5})`);
    g.addColorStop(1, 'rgba(255,220,200,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  };
  blob(128, 136, 112, 0.42);
  blob(86, 112, 70, 0.35);
  blob(172, 118, 74, 0.34);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createClockTexture() {
  const canvas = makeCanvas(256, 256);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  ctx.beginPath();
  ctx.arc(128, 128, 112, 0, TAU);
  ctx.fillStyle = '#ffefc4';
  ctx.fill();
  ctx.lineWidth = 16;
  ctx.strokeStyle = '#d89322';
  ctx.stroke();
  ctx.strokeStyle = '#202653';
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * TAU;
    const r1 = i % 3 === 0 ? 78 : 88;
    ctx.lineWidth = i % 3 === 0 ? 8 : 5;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1);
    ctx.lineTo(128 + Math.cos(a) * 98, 128 + Math.sin(a) * 98);
    ctx.stroke();
  }
  ctx.lineCap = 'round';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(128 + Math.cos(-1.05) * 48, 128 + Math.sin(-1.05) * 48);
  ctx.stroke();
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(128 + Math.cos(0.55) * 72, 128 + Math.sin(0.55) * 72);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(128, 128, 11, 0, TAU);
  ctx.fillStyle = '#d89322';
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBalloonTexture() {
  const canvas = makeCanvas(512, 256);
  const ctx = canvas.getContext('2d');
  const colors = ['#ff7d6e', '#ffd166', '#fff1cf', '#5fc9b3', '#6e8fe0', '#ffd166', '#ff7d6e', '#fff1cf'];
  const w = 512 / colors.length;
  colors.forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.fillRect(i * w, 0, w + 1, 256);
  });
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(255,255,255,0.18)');
  g.addColorStop(0.6, 'rgba(10,12,40,0.05)');
  g.addColorStop(1, 'rgba(10,12,40,0.38)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSashTextTexture() {
  const canvas = makeCanvas(256, 96);
  const ctx = canvas.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '400 62px Bungee, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#101736';
  ctx.strokeText('MAYOR', 128, 52);
  ctx.fillStyle = '#ffe08a';
  ctx.fillText('MAYOR', 128, 52);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ── Geometri bintang ────────────────────────────────────────────────────────

function makeStarGeometry(outer = 0.2, inner = 0.09, depth = 0.05) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const rad = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = Math.cos(a) * rad;
    const y = Math.sin(a) * rad;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 4 });
}

// ── Scene utama ─────────────────────────────────────────────────────────────

/** Tema Natal aktif otomatis 1 Desember – 6 Januari (waktu lokal komputer). */
export function isChristmasSeason(date = new Date()) {
  const month = date.getMonth();
  const day = date.getDate();
  return month === 11 || (month === 0 && day <= 6);
}

/**
 * Tentukan tema Natal: query `?theme=christmas` (paksa nyala), `?theme=off` (paksa mati),
 * atau kosong/auto → aktif otomatis saat musim Natal.
 */
export function resolveChristmasTheme(theme, date = new Date()) {
  const raw = String(theme ?? '').trim().toLowerCase();
  if (['christmas', 'xmas', 'natal', 'on', '1', 'true', 'yes'].includes(raw)) return true;
  if (['off', 'none', 'normal', '0', 'false', 'no'].includes(raw)) return false;
  return isChristmasSeason(date);
}

export async function createKotaScene({ canvas, preview = false, timeOverride = null, theme = null } = {}) {
  const christmasOn = resolveChristmasTheme(theme);
  try {
    await Promise.all([
      document.fonts.load('400 64px Bungee'),
      document.fonts.load('900 64px Nunito'),
    ]);
    await document.fonts.ready;
  } catch {
    // lanjut dengan font fallback
  }

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
    stencil: false,
  });
  // Resolusi internal 3D sedikit di bawah 1080p (HUD tetap tajam) + bayangan statis
  // supaya tetap mulus di GPU kelas GT 710 / laptop.
  renderer.setPixelRatio(preview ? 0.72 : 0.85);
  renderer.setSize(1920, 1080, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  // Kalau GPU/WebGL kehilangan konteks (mis. driver reset saat live lama), muat ulang overlay otomatis.
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    console.warn('[scene3d] Konteks WebGL hilang; menunggu dipulihkan…');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    window.location.reload();
  });

  const scene = new THREE.Scene();
  // Langit digambar ulang secara berkala mengikuti jam (gradien + matahari + bulan + bintang).
  const skyCanvas = makeCanvas(8, 512);
  const skyCtx = skyCanvas.getContext('2d');
  const skyTexture = new THREE.CanvasTexture(skyCanvas);
  skyTexture.colorSpace = THREE.SRGBColorSpace;
  scene.background = skyTexture;
  let lastSkyKey = '';
  scene.fog = new THREE.Fog(0x2a2260, 34, 66);

  const clockOverrideHours = parseTimeOverride(timeOverride);
  // Tema Natal tanpa ?time=... selalu memakai suasana malam Natal (20:30): lampu, bintang, & salju paling terasa.
  const christmasNight = christmasOn && clockOverrideHours === null;
  const dayState = {
    hours: clockOverrideHours ?? (christmasNight ? 20.5 : 22),
    mode: clockOverrideHours !== null ? 'override' : christmasNight ? 'christmas' : 'realtime',
    phase: 'malam',
    lamp: 1,
    gateLightInt: 30,
    gateLightColor: new THREE.Color(0xffc575),
    sunVis: 0,
    sunArc: 0,
    star: 1,
  };

  // Kamera: sedikit ke kiri supaya gerbang berada di kanan-tengah, Pak Mayor di kiri.
  const CAM_BASE = new THREE.Vector3(-1.35, 4.6, 15.5);
  const CAM_TARGET = new THREE.Vector3(-1.35, 2.72, -0.5);
  // Pose close-up saat Pak Mayor berbicara: kamera mendekat ke wajahnya.
  const CAM_CLOSE_POS = new THREE.Vector3(-3.55, 4.02, 8.85);
  const CAM_CLOSE_TARGET = new THREE.Vector3(-4.38, 3.78, 2.9);
  const wideCamPos = new THREE.Vector3();
  const wideCamTarget = new THREE.Vector3();
  const closeCamPos = new THREE.Vector3();
  const closeCamTarget = new THREE.Vector3();
  const mixCamPos = new THREE.Vector3();
  const mixCamTarget = new THREE.Vector3();
  // Panggung Pesta Raya + kamera khususnya.
  const STAGE_CENTER = new THREE.Vector3(-1.8, 0, 5.2);
  const STAGE_TOP = 1.15;
  const STAGE_MAYOR_POS = new THREE.Vector3(STAGE_CENTER.x, STAGE_TOP, STAGE_CENTER.z + 0.15);
  const STAGE_CAM_POS = new THREE.Vector3(-1.8, 6.35, 20.2);
  const STAGE_CAM_TARGET = new THREE.Vector3(-1.8, 3.35, 5.2);
  const PARTY_RING = { rx: 2.95, rz: 1.75, zOffset: 0.25, speed: 0.6 };
  const STAGE_FADE_SEC = 1.0;
  const stageCamPos = new THREE.Vector3();
  const stageCamTarget = new THREE.Vector3();
  const camera = new THREE.PerspectiveCamera(35, 16 / 9, 0.2, 140);
  camera.position.copy(CAM_BASE);
  camera.lookAt(CAM_TARGET);

  // ── Tekstur & material cache ──────────────────────────────────────────────

  const cobbleTex = createCobbleTexture();
  const stoneTex = createStoneTexture();
  const signTex = createSignTexture();
  const glowTex = createGlowTexture();
  const puffTex = createPuffTexture();
  const clockTex = createClockTexture();
  const balloonTex = createBalloonTexture();
  const sashTextTex = createSashTextTexture();
  // Material salju bersama untuk tumpukan salju di atap, gerbang, menara, dan topi.
  const snowCapMat = new THREE.MeshStandardMaterial({
    color: 0xf2f7ff,
    roughness: 0.9,
    metalness: 0.0,
    emissive: 0x1b2a4e,
    emissiveIntensity: 0.22,
  });
  let snowBlobCount = 0;

  const matCache = new Map();
  function mat(color, opts = {}) {
    const { roughness = 0.86, metalness = 0, flatShading = false, emissive = null, emissiveIntensity = 1, transparent = false, opacity = 1, side = THREE.FrontSide, map = null } = opts;
    const key = `${color}|${roughness}|${metalness}|${flatShading}|${emissive}|${emissiveIntensity}|${transparent}|${opacity}|${side}|${map ? map.uuid : ''}`;
    if (matCache.has(key)) return matCache.get(key);
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading, transparent, opacity, side, map });
    if (emissive !== null) {
      m.emissive = new THREE.Color(emissive);
      m.emissiveIntensity = emissiveIntensity;
    }
    matCache.set(key, m);
    return m;
  }
  const basicCache = new Map();
  function basic(color, opts = {}) {
    const { transparent = false, opacity = 1, side = THREE.FrontSide, blending = THREE.NormalBlending, fog = true, depthWrite = true } = opts;
    const key = `${color}|${transparent}|${opacity}|${side}|${blending}|${fog}|${depthWrite}`;
    if (basicCache.has(key)) return basicCache.get(key);
    const m = new THREE.MeshBasicMaterial({ color, transparent, opacity, side, blending, fog, depthWrite });
    basicCache.set(key, m);
    return m;
  }
  const geoCache = new Map();
  function boxGeo(w, h, d) {
    const key = `b|${w}|${h}|${d}`;
    if (!geoCache.has(key)) geoCache.set(key, new THREE.BoxGeometry(w, h, d));
    return geoCache.get(key);
  }
  function sphereGeo(r, ws = 20, hs = 14) {
    const key = `s|${r}|${ws}|${hs}`;
    if (!geoCache.has(key)) geoCache.set(key, new THREE.SphereGeometry(r, ws, hs));
    return geoCache.get(key);
  }
  function cylGeo(rt, rb, h, seg = 20, open = false) {
    const key = `c|${rt}|${rb}|${h}|${seg}|${open}`;
    if (!geoCache.has(key)) geoCache.set(key, new THREE.CylinderGeometry(rt, rb, h, seg, 1, open));
    return geoCache.get(key);
  }
  function capsuleGeo(r, len, cap = 5, rad = 10) {
    const key = `k|${r}|${len}|${cap}|${rad}`;
    if (!geoCache.has(key)) geoCache.set(key, new THREE.CapsuleGeometry(r, len, cap, rad));
    return geoCache.get(key);
  }
  function coneGeo(r, h, seg = 16) {
    const key = `co|${r}|${h}|${seg}`;
    if (!geoCache.has(key)) geoCache.set(key, new THREE.ConeGeometry(r, h, seg));
    return geoCache.get(key);
  }
  function planeGeo(w, h) {
    const key = `p|${w}|${h}`;
    if (!geoCache.has(key)) geoCache.set(key, new THREE.PlaneGeometry(w, h));
    return geoCache.get(key);
  }

  function addMesh(parent, geo, material, x = 0, y = 0, z = 0, opts = {}) {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    if (opts.rx) m.rotation.x = opts.rx;
    if (opts.ry) m.rotation.y = opts.ry;
    if (opts.rz) m.rotation.z = opts.rz;
    if (opts.scale) m.scale.set(opts.scale[0], opts.scale[1], opts.scale[2]);
    m.castShadow = opts.cast !== false;
    m.receiveShadow = opts.receive === true;
    parent.add(m);
    return m;
  }

  /** Gumpalan salju lembut (sphere pipih) untuk tumpukan di atap/tepi bangunan. */
  function addSnowBlob(parent, x, y, z, sx = 0.3, sy = 0.12, sz = 0.3, ry = 0) {
    snowBlobCount += 1;
    const blob = addMesh(parent, sphereGeo(1, 10, 6), snowCapMat, x, y, z, { cast: false, scale: [sx, sy, sz] });
    if (ry) blob.rotation.y = ry;
    return blob;
  }

  const starGeo = makeStarGeometry(0.2, 0.09, 0.05);

  // ── Lampu ─────────────────────────────────────────────────────────────────

  const hemiLight = new THREE.HemisphereLight(0x938dff, 0x2a1f52, 1.05);
  scene.add(hemiLight);

  // Arab sinar utama sengaja tetap (bayangan statis); warna & kekuatannya yang mengikuti waktu.
  const moonKey = new THREE.DirectionalLight(0xb8c4ff, 1.65);
  moonKey.position.set(8, 15, 10);
  moonKey.target.position.set(-0.5, 0.5, 0.5);
  moonKey.castShadow = true;
  moonKey.shadow.mapSize.set(1024, 1024);
  moonKey.shadow.camera.left = -11;
  moonKey.shadow.camera.right = 11;
  moonKey.shadow.camera.top = 11;
  moonKey.shadow.camera.bottom = -7;
  moonKey.shadow.camera.near = 1;
  moonKey.shadow.camera.far = 42;
  moonKey.shadow.bias = -0.0006;
  moonKey.shadow.normalBias = 0.035;
  scene.add(moonKey, moonKey.target);

  const warmKey = new THREE.DirectionalLight(0xffb36e, 0.8);
  warmKey.position.set(-7, 6, 9);
  warmKey.target.position.set(0, 2, 0);
  scene.add(warmKey, warmKey.target);

  const GATE_LIGHT_IDLE = 30;
  const gateLight = new THREE.PointLight(0xffc575, GATE_LIGHT_IDLE, 16, 1.8);
  gateLight.position.set(0.25, 3.2, 2.1);
  scene.add(gateLight);

  const townLight = new THREE.PointLight(0xffae5a, 40, 15, 1.8);
  townLight.position.set(0.5, 3.4, -6.2);
  scene.add(townLight);

  // Bayangan kontak palsu (murah) untuk karakter yang bergerak.
  const blobGeo = new THREE.CircleGeometry(1, 28);
  function makeBlobShadow(rx, rz, opacity = 0.32) {
    const m = new THREE.Mesh(blobGeo, new THREE.MeshBasicMaterial({ color: 0x05071b, transparent: true, opacity, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.scale.set(rx, rz, 1);
    m.renderOrder = 1;
    return m;
  }

  // ── Langit: bintang, bulan, bukit, balon udara ───────────────────────────

  // ── Bintang malam dengan kelap-kelip (ShaderMaterial, 1 draw call) ───────
  // Tiap bintang punya fase, kecepatan, ukuran, warna, dan kedalaman kedip sendiri;
  // sebagian bintang istimewa punya kilau 4 sirip (sparkle) yang memancar saat puncak.

  const STAR_COUNT = 620;
  const STAR_SPARKLE_COUNT = 30;
  const STAR_PIXEL_SCALE = 1080 * 0.5 * (preview ? 0.72 : 0.85);
  const starGeoPoints = new THREE.BufferGeometry();
  const starUniforms = {
    uTime: { value: 0 },
    uFade: { value: 1 },
    uScale: { value: STAR_PIXEL_SCALE },
  };
  {
    const pos = new Float32Array(STAR_COUNT * 3);
    const colors = new Float32Array(STAR_COUNT * 3);
    const sizes = new Float32Array(STAR_COUNT);
    const phases = new Float32Array(STAR_COUNT);
    const speeds = new Float32Array(STAR_COUNT);
    const depths = new Float32Array(STAR_COUNT);
    const sparkles = new Float32Array(STAR_COUNT);
    let seed = 20260317;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const palette = [
      [1.0, 0.95, 0.84],
      [1.0, 0.88, 0.7],
      [0.82, 0.9, 1.0],
      [1.0, 0.82, 0.92],
      [0.92, 0.94, 1.0],
      [0.76, 0.86, 1.0],
    ];
    const paletteWeights = [0, 0, 1, 1, 2, 2, 2, 3, 4, 4, 4, 5];
    for (let i = 0; i < STAR_COUNT; i += 1) {
      const isSparkle = i < STAR_SPARKLE_COUNT;
      // Sebaran di pita langit yang terlihat kamera (di atas atap kota, di bawah HUD atas).
      const x = isSparkle ? rnd() * 66 - 33 : rnd() * 92 - 46;
      const y = isSparkle ? 7.2 + rnd() * 8.6 : 6.8 + Math.pow(rnd(), 0.95) * 9.4;
      const z = isSparkle ? -60 - rnd() * 8 : -62 - rnd() * 19;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      const color = palette[paletteWeights[Math.floor(rnd() * paletteWeights.length)]];
      const brightness = isSparkle ? 0.96 + rnd() * 0.04 : 0.76 + rnd() * 0.24;
      colors[i * 3] = color[0] * brightness;
      colors[i * 3 + 1] = color[1] * brightness;
      colors[i * 3 + 2] = color[2] * brightness;
      sizes[i] = isSparkle ? 1.45 + rnd() * 0.85 : 0.42 + Math.pow(rnd(), 1.6) * 0.85;
      phases[i] = rnd() * TAU;
      speeds[i] = isSparkle ? 1.35 + rnd() * 1.65 : 1.0 + rnd() * 2.9;
      depths[i] = isSparkle ? 0.9 : 0.55 + rnd() * 0.4;
      sparkles[i] = isSparkle ? 1 : 0;
    }
    starGeoPoints.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    starGeoPoints.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    starGeoPoints.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    starGeoPoints.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    starGeoPoints.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    starGeoPoints.setAttribute('aDepth', new THREE.BufferAttribute(depths, 1));
    starGeoPoints.setAttribute('aSparkle', new THREE.BufferAttribute(sparkles, 1));
  }
  const starMat = new THREE.ShaderMaterial({
    uniforms: starUniforms,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float uTime;
      uniform float uFade;
      uniform float uScale;
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute float aSpeed;
      attribute float aDepth;
      attribute float aSparkle;
      varying vec3 vColor;
      varying float vTwinkle;
      varying float vSparkle;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float wave = 0.5 + 0.5 * sin(uTime * aSpeed + aPhase);
        float shimmer = 0.5 + 0.5 * sin(uTime * (aSpeed * 2.31 + 0.7) + aPhase * 1.73 + 1.1);
        float twinkle;
        float pulse;
        if (aSparkle > 0.5) {
          float flare = pow(wave, 2.4);
          twinkle = 0.34 + 0.98 * flare + 0.14 * shimmer;
          pulse = 0.68 + 0.78 * flare + 0.08 * shimmer;
        } else {
          float combined = wave * 0.72 + shimmer * 0.28;
          twinkle = mix(1.0, 0.24 + 0.94 * combined, aDepth);
          pulse = 0.88 + 0.3 * wave;
        }
        vColor = aColor;
        vSparkle = aSparkle;
        vTwinkle = twinkle * uFade;
        gl_PointSize = aSize * pulse * uScale / max(1.0, -mvPosition.z) * (0.45 + 0.55 * uFade);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vTwinkle;
      varying float vSparkle;
      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float d2 = dot(p, p);
        if (d2 > 0.25) discard;
        float d = sqrt(d2);
        float halo = pow(1.0 - smoothstep(0.0, 0.5, d), 2.7);
        float core = pow(1.0 - smoothstep(0.0, 0.16, d), 1.5);
        float rays = 0.0;
        if (vSparkle > 0.5) {
          vec2 ap = abs(p);
          float lineH = (1.0 - smoothstep(0.0, 0.058, ap.y)) * (1.0 - smoothstep(0.04, 0.48, ap.x));
          float lineV = (1.0 - smoothstep(0.0, 0.058, ap.x)) * (1.0 - smoothstep(0.04, 0.48, ap.y));
          float lineD = max(
            (1.0 - smoothstep(0.0, 0.04, abs(p.x - p.y))) * (1.0 - smoothstep(0.08, 0.3, max(ap.x, ap.y))),
            (1.0 - smoothstep(0.0, 0.04, abs(p.x + p.y))) * (1.0 - smoothstep(0.08, 0.3, max(ap.x, ap.y)))
          );
          rays = max(lineH, lineV) + lineD * 0.22;
        }
        float alpha = (halo * 0.85 + core * 0.95 + rays * 0.85) * vTwinkle;
        if (alpha < 0.004) discard;
        vec3 color = mix(vColor, vec3(1.0), clamp(core * 0.55 + rays * 0.45, 0.0, 1.0));
        gl_FragColor = vec4(color * (0.92 + 0.35 * core), clamp(alpha, 0.0, 1.0));
      }
    `,
  });
  const stars = new THREE.Points(starGeoPoints, starMat);
  stars.frustumCulled = false;
  stars.renderOrder = -1; // paling belakang; depthTest tetap menutup bintang di balik bangunan
  scene.add(stars);

  // ── Salju turun (tema Natal) — 1 draw call, volume mengikuti kamera ──────
  const SNOW_COUNT = christmasOn ? 3400 : 0;
  const snowUniforms = {
    uTime: { value: 0 },
    uFade: { value: 0 },
    uScale: { value: 1080 * 0.5 * (preview ? 0.72 : 0.85) },
  };
  const snowGroup = new THREE.Group();
  let snowPoints = null;
  if (christmasOn) {
    const snowGeo = new THREE.BufferGeometry();
    const pos = new Float32Array(SNOW_COUNT * 3);
    const speeds = new Float32Array(SNOW_COUNT);
    const phases = new Float32Array(SNOW_COUNT);
    const drifts = new Float32Array(SNOW_COUNT);
    const sizes = new Float32Array(SNOW_COUNT);
    let seed = 1225;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < SNOW_COUNT; i += 1) {
      pos[i * 3] = rnd() * 28 - 14; // x lokal -14..14 (mengikuti kamera)
      pos[i * 3 + 1] = rnd() * 16; // y 0..16, di-wrap di shader
      pos[i * 3 + 2] = -20 + rnd() * 22; // z lokal -20..2 (di depan kamera)
      speeds[i] = 1.35 + rnd() * 1.65;
      phases[i] = rnd() * TAU;
      drifts[i] = 0.22 + rnd() * 0.95;
      sizes[i] = 0.062 + Math.pow(rnd(), 1.7) * 0.105;
    }
    snowGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    snowGeo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    snowGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    snowGeo.setAttribute('aDrift', new THREE.BufferAttribute(drifts, 1));
    snowGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    const snowShader = new THREE.ShaderMaterial({
      uniforms: snowUniforms,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      vertexShader: `
        uniform float uTime;
        uniform float uFade;
        uniform float uScale;
        attribute float aSpeed;
        attribute float aPhase;
        attribute float aDrift;
        attribute float aSize;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          p.y = mod(position.y - uTime * aSpeed, 16.0);
          float wind = uTime * 0.3;
          float x = position.x + sin(uTime * 0.55 + aPhase) * aDrift + (wind - 28.0 * floor(wind / 28.0));
          p.x = mod(x + 14.0, 28.0) - 14.0;
          p.z = position.z + cos(uTime * 0.4 + aPhase * 1.3) * aDrift * 0.55;
          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          float depth = -mvPosition.z;
          float size = aSize * uScale / max(1.0, depth);
          gl_PointSize = clamp(size, 1.25, 26.0);
          float nearFade = smoothstep(0.8, 3.2, depth);
          float farFade = 1.0 - smoothstep(44.0, 68.0, depth);
          vAlpha = uFade * nearFade * farFade;
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying float vAlpha;
        void main() {
          vec2 c = gl_PointCoord - vec2(0.5);
          float d = length(c);
          float a = smoothstep(0.5, 0.1, d) * vAlpha;
          if (a < 0.01) discard;
          gl_FragColor = vec4(0.95, 0.975, 1.0, a * 0.95);
        }
      `,
    });
    snowPoints = new THREE.Points(snowGeo, snowShader);
    snowPoints.frustumCulled = false;
    snowPoints.renderOrder = 6;
    snowGroup.add(snowPoints);
    scene.add(snowGroup);
  }

  // ── Lampu hias Natal kelap-kelip (gerbang, pohon, dsb.) ──────────────────
  // Semua bola lampu dikumpulkan di sini lalu dirender sebagai 1 InstancedMesh + 1 Points glow.
  const FAIRY_PALETTE = [0xff2e3f, 0xffb21f, 0x2ee06a, 0x2e9bff, 0xff4fc4, 0xfff0bf];
  const fairyBulbs = [];
  let fairySeed = 4242;
  function addFairyBulb(x, y, z, colorHex, opts = {}) {
    fairySeed = (fairySeed * 1664525 + 1013904223) >>> 0;
    const rnd = fairySeed / 4294967296;
    fairySeed = (fairySeed * 1664525 + 1013904223) >>> 0;
    const rnd2 = fairySeed / 4294967296;
    const sr = ((colorHex >> 16) & 255) / 255;
    const sg = ((colorHex >> 8) & 255) / 255;
    const sb = (colorHex & 255) / 255;
    fairyBulbs.push({
      x, y, z,
      color: new THREE.Color(colorHex),
      sr, sg, sb,
      size: opts.size ?? 0.065,
      glow: opts.glow ?? 0.5,
      phase: opts.phase ?? rnd * TAU,
      speed: opts.speed ?? 2.1 + rnd2 * 2.6,
    });
  }

  // Bulan (memudar otomatis saat pagi/siang)
  const moonGroup = new THREE.Group();
  moonGroup.position.set(-27.5, 9.6, -48);
  const moonMat = new THREE.MeshBasicMaterial({ color: 0xffe3a3, fog: false, transparent: true, opacity: 1 });
  const moonMesh = new THREE.Mesh(sphereGeo(2.6, 24, 18), moonMat);
  moonGroup.add(moonMesh);
  const moonHalGlowMat = new THREE.SpriteMaterial({ map: glowTex, color: 0xffd48a, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const moonHalGlow = new THREE.Sprite(moonHalGlowMat);
  moonHalGlow.scale.set(15, 15, 1);
  moonHalGlow.position.z = -1;
  moonGroup.add(moonHalGlow);
  scene.add(moonGroup);

  // Matahari: piringan + inti + halo, terbit di kiri-tengah langit lalu terbenam di kiri.
  // Warnanya oranye saat rendah (subuh/senja), menguning terang saat tinggi (siang).
  const sunGroup = new THREE.Group();
  sunGroup.position.set(-28.2, 10, -49.5);
  const sunHaloMat = new THREE.SpriteMaterial({ map: glowTex, color: 0xff9a4d, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const sunHalo = new THREE.Sprite(sunHaloMat);
  sunHalo.scale.set(17, 17, 1);
  sunGroup.add(sunHalo);
  const sunDiscMat = new THREE.MeshBasicMaterial({ color: 0xff7a3d, fog: false, transparent: true, opacity: 0 });
  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(1.95, 40), sunDiscMat);
  sunDisc.position.z = 0.5;
  sunGroup.add(sunDisc);
  const sunCoreMat = new THREE.SpriteMaterial({ map: glowTex, color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const sunCore = new THREE.Sprite(sunCoreMat);
  sunCore.scale.set(6.4, 6.4, 1);
  sunCore.position.z = 0.9;
  sunGroup.add(sunCore);
  scene.add(sunGroup);

  // Awan lembut
  const cloudMat = new THREE.SpriteMaterial({ map: puffyCloudTexture(), color: 0x8d65ad, transparent: true, opacity: 0.36, depthWrite: false, fog: false });
  function puffyCloudTexture() {
    const c = makeCanvas(256, 128);
    const ctx = c.getContext('2d');
    const blob = (x, y, rx, ry) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
      g.addColorStop(0, 'rgba(255,255,255,0.9)');
      g.addColorStop(0.6, 'rgba(255,255,255,0.45)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, ry / rx);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, TAU);
      ctx.fill();
      ctx.restore();
    };
    blob(90, 74, 72, 34);
    blob(140, 60, 60, 38);
    blob(184, 76, 56, 28);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const clouds = [];
  [
    [-16, 8.6, -44, 17, 0.34, 0.72],
    [11, 7.4, -48, 20, 0.3, 0.62],
    [-2, 11.5, -52, 22, 0.24, 0.58],
  ].forEach(([x, y, z, sc, op, speed]) => {
    const m = cloudMat.clone();
    m.opacity = op;
    const s = new THREE.Sprite(m);
    s.position.set(x, y, z);
    s.scale.set(sc, sc * 0.42, 1);
    s.userData.baseX = x;
    s.userData.speed = speed;
    s.userData.baseOp = op;
    scene.add(s);
    clouds.push(s);
  });

  // Bukit jauh
  const hills = new THREE.Group();
  const hillDefs = [
    [-26, -3.6, -45, 27, 7.5, 11, 0x32286d],
    [4, -3.2, -48, 26, 8.2, 11, 0x2b2362],
    [30, -3.4, -42, 22, 7.0, 10, 0x362b72],
    [-9, -3.8, -38, 16, 5.2, 8, 0x2d2666],
  ];
  for (const [x, y, z, sx, sy, sz, color] of hillDefs) {
    const hill = addMesh(hills, sphereGeo(1, 20, 12), mat(color, { roughness: 1 }), x, y, z, { scale: [sx, sy, sz], cast: false });
    hill.receiveShadow = false;
  }
  scene.add(hills);

  // Lampu-lampu kota jauh di lereng bukit
  let hillLightsMat = null;
  {
    const count = 110;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const c1 = new THREE.Color(0xffd37a);
    const c2 = new THREE.Color(0xff9e6b);
    let seed = 99;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < count; i += 1) {
      const z = rand(-36, -26);
      pos[i * 3] = rand(-28, 28);
      pos[i * 3 + 1] = rand(0.4, 4.8) * clamp((z + 42) / 14, 0.3, 1);
      pos[i * 3 + 2] = z;
      const c = c1.clone().lerp(c2, rnd());
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    hillLightsMat = new THREE.PointsMaterial({ size: 0.42, vertexColors: true, transparent: true, opacity: 0.85, sizeAttenuation: true, depthWrite: false });
    const lights = new THREE.Points(geo, hillLightsMat);
    scene.add(lights);
  }

  // Balon udara
  const balloon = new THREE.Group();
  balloon.position.set(-3.5, 7.7, -12.5);
  {
    const env = addMesh(balloon, sphereGeo(0.82, 22, 16), new THREE.MeshStandardMaterial({ map: balloonTex, roughness: 0.8 }), 0, 0, 0, { scale: [1, 1.12, 0.92], cast: false });
    env.receiveShadow = false;
    addMesh(balloon, coneGeo(0.5, 0.45, 12), mat(0x2b356f, { roughness: 0.8 }), 0, -0.92, 0, { cast: false });
    addMesh(balloon, boxGeo(0.32, 0.24, 0.32), mat(0x8a5a3b, { roughness: 0.9 }), 0, -1.36, 0, { cast: false });
    const ropeMat = new THREE.LineBasicMaterial({ color: 0x1a1c3f, transparent: true, opacity: 0.8 });
    for (const [dx, dz] of [[-0.28, -0.2], [0.28, -0.2], [-0.28, 0.2], [0.28, 0.2]]) {
      const points = [new THREE.Vector3(dx, -0.75, dz), new THREE.Vector3(dx * 0.55, -1.25, dz * 0.55)];
      balloon.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), ropeMat));
    }
    const bGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffc16e, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false }));
    bGlow.scale.set(1.7, 1.7, 1);
    bGlow.position.set(0, -0.85, 0.2);
    balloon.add(bGlow);
  }
  scene.add(balloon);

  // Kincir angin di kota kiri
  const windmill = new THREE.Group();
  windmill.position.set(-10.9, 0, -7.4);
  let windmillBlades = null;
  {
    addMesh(windmill, cylGeo(0.62, 1.02, 4.4, 16), mat(0xcfc0a2, { roughness: 0.95 }), 0, 2.2, 0, { cast: false });
    addMesh(windmill, coneGeo(0.8, 1.05, 16), mat(0x7a3659, { roughness: 0.9 }), 0, 4.92, 0, { cast: false });
    if (christmasOn) {
      addMesh(windmill, coneGeo(0.62, 0.76, 16), snowCapMat, 0, 5.09, 0, { cast: false });
      addSnowBlob(windmill, 0, 5.47, 0, 0.2, 0.13, 0.2);
      addSnowBlob(windmill, 0.52, 4.44, 0.38, 0.34, 0.12, 0.3);
      addSnowBlob(windmill, -0.46, 4.43, -0.3, 0.3, 0.11, 0.28);
    }
    addMesh(windmill, boxGeo(0.34, 0.62, 0.1), mat(0x2a2358), 0, 1.35, 0.96, { cast: false, rx: -0.09 });
    addMesh(windmill, boxGeo(0.32, 0.45, 0.1), basic(0xffcf74), 0, 2.8, 0.8, { cast: false, rx: -0.05 });
    windmillBlades = new THREE.Group();
    windmillBlades.position.set(0, 4.86, 1.02);
    for (let i = 0; i < 4; i += 1) {
      const arm = new THREE.Group();
      arm.rotation.z = (i * Math.PI) / 2 + 0.35;
      addMesh(arm, boxGeo(0.13, 2.3, 0.08), mat(0x6b4a35, { roughness: 0.9 }), 0, 1.15, 0, { cast: false });
      addMesh(arm, boxGeo(0.42, 1.55, 0.05), mat(0xfff1d6, { roughness: 0.9 }), 0.27, 1.2, 0.02, { cast: false });
      for (let k = 0; k < 3; k += 1) {
        addMesh(arm, boxGeo(0.46, 0.07, 0.08), mat(0x6b4a35, { roughness: 0.9 }), 0.27, 0.75 + k * 0.48, 0.04, { cast: false });
      }
      windmillBlades.add(arm);
    }
    addMesh(windmillBlades, sphereGeo(0.2, 12, 10), mat(0xffc857, { metalness: 0.4, roughness: 0.4 }), 0, 0, 0.05, { cast: false });
    windmill.add(windmillBlades);
  }
  scene.add(windmill);

  // ── Tanah & jalan ─────────────────────────────────────────────────────────

  const groundGroup = new THREE.Group();
  scene.add(groundGroup);

  const plazaTex = cobbleTex.clone();
  plazaTex.needsUpdate = true;
  plazaTex.repeat.set(9, 7);
  const plazaMat = new THREE.MeshStandardMaterial({ map: plazaTex, color: 0xcfc9ff, roughness: 0.94, metalness: 0.02 });
  const plaza = addMesh(groundGroup, planeGeo(42, 31), plazaMat, 0, 0, 4.5, { rx: -Math.PI / 2, cast: false, receive: true });
  plaza.renderOrder = 0;

  const townTex = cobbleTex.clone();
  townTex.needsUpdate = true;
  townTex.repeat.set(9, 10);
  const townGroundMat = new THREE.MeshStandardMaterial({ map: townTex, color: 0xd7d0ff, roughness: 0.95 });
  const townGround = addMesh(groundGroup, planeGeo(36, 38), townGroundMat, 0, -0.02, -21, { rx: -Math.PI / 2, cast: false, receive: true });

  // Karpet batu menuju gerbang
  const pathTex = cobbleTex.clone();
  pathTex.needsUpdate = true;
  pathTex.repeat.set(1.4, 4);
  const pathMat = new THREE.MeshStandardMaterial({ map: pathTex, color: 0xf1e9ff, roughness: 0.88 });
  addMesh(groundGroup, planeGeo(3.5, 13), pathMat, 0.05, 0.012, 7.8, { rx: -Math.PI / 2, cast: false, receive: true });

  // Plaza kecil di dalam kota
  const innerPlazaTex = cobbleTex.clone();
  innerPlazaTex.needsUpdate = true;
  innerPlazaTex.repeat.set(2.4, 2.4);
  innerPlazaTex.rotation = 0.5;
  const innerPlazaMat = new THREE.MeshStandardMaterial({ map: innerPlazaTex, color: 0xfff0dc, roughness: 0.88 });
  const innerPlaza = addMesh(groundGroup, new THREE.CircleGeometry(3.15, 40), innerPlazaMat, 0.45, 0.014, -6.3, { rx: -Math.PI / 2, cast: false, receive: true });
  innerPlaza.renderOrder = 1;

  // Material lantai yang kecerahannya ikut waktu (lebih terang saat siang).
  const groundColorTargets = [plazaMat, townGroundMat, pathMat, innerPlazaMat].map((material) => ({
    material,
    base: material.color.clone(),
  }));

  // Cahaya hangat yang "tumpah" dari gerbang ke jalan
  const spillMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0xffbd6e, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const spill = addMesh(groundGroup, planeGeo(8.5, 6.5), spillMat, 0.25, 0.035, 2.9, { rx: -Math.PI / 2, cast: false });
  spill.renderOrder = 2;
  const innerSpillMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0xffc97d, transparent: true, opacity: 0.36, blending: THREE.AdditiveBlending, depthWrite: false });
  const innerSpill = addMesh(groundGroup, planeGeo(7.5, 6.5), innerSpillMat, 0.45, 0.03, -5.6, { rx: -Math.PI / 2, cast: false });
  innerSpill.renderOrder = 2;

  // ── Gerbang utama ─────────────────────────────────────────────────────────

  const GATE = {
    halfW: 1.68,
    springY: 2.95,
    topY: 4.63,
    depth: 1.7,
    blockHalf: 2.55,
    blockTop: 5.62,
  };
  const gate = new THREE.Group();
  scene.add(gate);

  const gateStoneMat = mat(0x6c65ad, { roughness: 0.9 });
  const stoneLightMat = mat(0x918ad0, { roughness: 0.86 });
  const stoneDarkMat = mat(0x514b90, { roughness: 0.9 });
  const goldMat = mat(0xffc857, { roughness: 0.38, metalness: 0.55, emissive: 0x5a3400, emissiveIntensity: 0.35 });
  const navyMat = mat(0x131b42, { roughness: 0.7 });
  const roofNavyMat = mat(0x24316c, { roughness: 0.8 });
  const woodDoorMat = mat(0x2b3f7c, { roughness: 0.72, metalness: 0.12 });

  // Blok gerbang dengan lubang lengkung (Extrude)
  {
    const shape = new THREE.Shape();
    shape.moveTo(-GATE.blockHalf, 0);
    shape.lineTo(-GATE.blockHalf, GATE.blockTop);
    shape.lineTo(GATE.blockHalf, GATE.blockTop);
    shape.lineTo(GATE.blockHalf, 0);
    shape.lineTo(GATE.halfW, 0);
    shape.lineTo(GATE.halfW, GATE.springY);
    shape.absarc(0, GATE.springY, GATE.halfW, 0, Math.PI, false);
    shape.lineTo(-GATE.halfW, 0);
    shape.closePath();
    const holePath = new THREE.Path();
    holePath.moveTo(-GATE.halfW, 0);
    holePath.lineTo(-GATE.halfW, GATE.springY);
    holePath.absarc(0, GATE.springY, GATE.halfW, Math.PI, 0, true);
    holePath.lineTo(GATE.halfW, 0);
    holePath.closePath();
    shape.holes.push(holePath);

    const geo = new THREE.ExtrudeGeometry(shape, { depth: GATE.depth, bevelEnabled: false, curveSegments: 44 });
    geo.translate(0, 0, -GATE.depth / 2);
    const gateBlock = addMesh(gate, geo, gateStoneMat, 0, 0, 0, { cast: true, receive: true });
    gateBlock.renderOrder = 0;

    // Lengkungan batu depan (trim)
    const trimShape = new THREE.Shape();
    const oR = 2.04;
    const iR = GATE.halfW;
    trimShape.moveTo(-oR, 0.05);
    trimShape.lineTo(-oR, GATE.springY);
    trimShape.absarc(0, GATE.springY, oR, Math.PI, 0, true);
    trimShape.lineTo(oR, 0.05);
    trimShape.lineTo(iR, 0.05);
    trimShape.lineTo(iR, GATE.springY);
    trimShape.absarc(0, GATE.springY, iR, 0, Math.PI, false);
    trimShape.lineTo(-iR, 0.05);
    trimShape.closePath();
    const trimGeo = new THREE.ExtrudeGeometry(trimShape, { depth: 0.32, bevelEnabled: false, curveSegments: 44 });
    addMesh(gate, trimGeo, stoneLightMat, 0, 0, 0.78, { cast: true });
    // Garis batu pada trim
    for (const angle of [Math.PI * 0.82, Math.PI * 0.68, Math.PI * 0.32, Math.PI * 0.18]) {
      const inner = new THREE.Vector3(Math.cos(angle) * (iR + 0.03), GATE.springY + Math.sin(angle) * (iR + 0.03), 1.11);
      const outer = new THREE.Vector3(Math.cos(angle) * (oR - 0.02), GATE.springY + Math.sin(angle) * (oR - 0.02), 1.11);
      const lineGeo = new THREE.BufferGeometry().setFromPoints([inner, outer]);
      gate.add(new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0x3a3575, transparent: true, opacity: 0.5 })));
    }

    // Aksen emas di tepi lubang lengkung
    const archRing = addMesh(gate, new THREE.TorusGeometry(iR + 0.015, 0.045, 8, 48, Math.PI), goldMat, 0, GATE.springY, 1.12, { cast: false });
    archRing.rotation.z = 0;
    for (const side of [-1, 1]) {
      addMesh(gate, boxGeo(0.09, GATE.springY - 0.08, 0.1), goldMat, side * (iR + 0.015), (GATE.springY + 0.08) / 2, 1.12, { cast: false });
    }

    // Pilaster kiri-kanan
    for (const side of [-1, 1]) {
      addMesh(gate, boxGeo(0.46, 3.9, 0.22), stoneLightMat, side * 2.22, 1.98, 0.93, { cast: true });
      addMesh(gate, boxGeo(0.6, 0.24, 0.34), stoneLightMat, side * 2.22, 4.06, 0.95, { cast: true });
      addMesh(gate, boxGeo(0.58, 0.2, 0.32), stoneDarkMat, side * 2.22, 0.12, 0.95, { cast: true });
      addMesh(gate, boxGeo(0.52, 0.12, 0.28), stoneLightMat, side * 2.22, 3.5, 0.95, { cast: true });
    }

    // Cornice atas
    addMesh(gate, boxGeo(5.38, 0.22, 0.42), stoneLightMat, 0, 5.59, 0.78, { cast: true });
    addMesh(gate, boxGeo(5.1, 0.12, 0.22), stoneDarkMat, 0, 5.45, 0.9, { cast: true });
    addMesh(gate, boxGeo(5.2, 0.16, 0.3), stoneDarkMat, 0, 0.09, 0.94, { cast: true });
    if (christmasOn) {
      // Tumpukan salju di atas cornice gerbang.
      addMesh(gate, boxGeo(5.3, 0.14, 0.46), snowCapMat, 0, 5.77, 0.66, { cast: false });
      for (const x of [-2.35, -1.5, -0.55, 0.35, 1.35, 2.25]) {
        addSnowBlob(gate, x, 5.83, 0.86, 0.34, 0.13, 0.24);
      }
      addSnowBlob(gate, -2.25, 5.82, 0.36, 0.3, 0.12, 0.36);
      addSnowBlob(gate, 2.1, 5.82, 0.34, 0.32, 0.12, 0.34);
    }
  }

  // Papan nama KOTA RECEH
  {
    const signGroup = new THREE.Group();
    // Sedikit lebih maju dari trim lengkungan agar tulisan tidak tertutup batu/glow.
    signGroup.position.set(0, 5.14, 1.24);
    addMesh(signGroup, boxGeo(3.68, 0.94, 0.18), navyMat, 0, 0, 0.02, { cast: true });
    addMesh(signGroup, boxGeo(3.8, 0.09, 0.24), goldMat, 0, 0.505, 0.03, { cast: true });
    addMesh(signGroup, boxGeo(3.8, 0.09, 0.24), goldMat, 0, -0.505, 0.03, { cast: true });
    addMesh(signGroup, boxGeo(0.09, 0.92, 0.24), goldMat, -1.86, 0, 0.03, { cast: true });
    addMesh(signGroup, boxGeo(0.09, 0.92, 0.24), goldMat, 1.86, 0, 0.03, { cast: true });
    const signMesh = addMesh(signGroup, planeGeo(3.6, 0.86), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.55, emissive: 0x2b2f58, emissiveIntensity: 0.25 }), 0, 0, 0.115, { cast: false });
    signMesh.renderOrder = 1;
    if (christmasOn) {
      // Tumpukan salju di atas papan nama KOTA RECEH.
      addMesh(signGroup, boxGeo(3.76, 0.12, 0.26), snowCapMat, 0, 0.56, 0.02, { cast: false });
      addSnowBlob(signGroup, -1.35, 0.65, 0.05, 0.34, 0.13, 0.22);
      addSnowBlob(signGroup, 0.15, 0.67, 0.07, 0.38, 0.14, 0.24);
      addSnowBlob(signGroup, 1.42, 0.64, 0.04, 0.3, 0.12, 0.22);
    }
    gate.add(signGroup);
  }

  // Pintu gerbang (kiri & kanan) — digantung pada engsel agar bisa membuka 3D
  function buildDoorShape(isLeft) {
    const shape = new THREE.Shape();
    if (isLeft) {
      shape.moveTo(0, 0);
      shape.lineTo(0, GATE.springY);
      shape.absarc(GATE.halfW, GATE.springY, GATE.halfW, Math.PI, Math.PI / 2, true);
      shape.lineTo(GATE.halfW, 0);
      shape.closePath();
    } else {
      shape.moveTo(0, 0);
      shape.lineTo(0, GATE.springY);
      shape.absarc(-GATE.halfW, GATE.springY, GATE.halfW, 0, Math.PI / 2, false);
      shape.lineTo(-GATE.halfW, 0);
      shape.closePath();
    }
    return shape;
  }

  const doorPivots = {};
  for (const side of ['left', 'right']) {
    const isLeft = side === 'left';
    const pivot = new THREE.Group();
    pivot.position.set(isLeft ? -GATE.halfW : GATE.halfW, 0, 0.6);
    const shape = buildDoorShape(isLeft);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: false, curveSegments: 36 });
    geo.translate(0, 0, -0.07);
    const door = addMesh(pivot, geo, woodDoorMat, 0, 0, 0.06, { cast: true });
    door.receiveShadow = true;

    const localCenter = isLeft ? GATE.halfW / 2 : -GATE.halfW / 2;
    const front = 0.15;
    // Papan horizontal / pita besi
    for (const y of [0.62, 1.38, 2.72]) {
      addMesh(pivot, boxGeo(GATE.halfW - 0.02, 0.13, 0.08), navyMat, localCenter, y, front, { cast: false });
      for (let i = 0; i < 5; i += 1) {
        const sx = localCenter - GATE.halfW / 2 + 0.2 + (i * (GATE.halfW - 0.4)) / 4;
        addMesh(pivot, sphereGeo(0.045, 8, 6), goldMat, sx, y, front + 0.045, { cast: false });
      }
    }
    // Garis papan vertikal
    for (let i = 1; i < 4; i += 1) {
      const px = localCenter - GATE.halfW / 2 + (i * GATE.halfW) / 4;
      addMesh(pivot, boxGeo(0.035, 2.2, 0.03), mat(0x1a2958, { roughness: 0.8 }), px, 1.35, front - 0.025, { cast: false });
    }
    // Medali bintang
    const disc = addMesh(pivot, cylGeo(0.37, 0.37, 0.06, 28), mat(0x1c2b5f, { roughness: 0.6 }), localCenter, 2.0, front + 0.02, { rx: Math.PI / 2, cast: false });
    disc.rotation.x = Math.PI / 2;
    addMesh(pivot, new THREE.TorusGeometry(0.37, 0.055, 10, 30), goldMat, localCenter, 2.0, front + 0.065, { cast: false });
    const star = addMesh(pivot, makeStarGeometry(0.22, 0.1, 0.04), goldMat, localCenter, 2.0, front + 0.065, { cast: false });
    star.rotation.z = 0;
    // Pegangan cincin
    addMesh(pivot, new THREE.TorusGeometry(0.13, 0.035, 8, 18), goldMat, isLeft ? GATE.halfW - 0.2 : -GATE.halfW + 0.2, 1.78, front + 0.09, { cast: false });
    gate.add(pivot);
    doorPivots[side] = pivot;
  }

  // Menara sudut & tembok samping
  function buildSideWall(side) {
    const group = new THREE.Group();
    const wallTex = stoneTex.clone();
    wallTex.needsUpdate = true;
    wallTex.repeat.set(1.0, 1.6);
    const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, color: 0xc9c4ff, roughness: 0.92 });
    const start = side < 0 ? -2.55 : 2.55;
    const width = 2.55;
    const cx = start + (side < 0 ? -width / 2 : width / 2);
    addMesh(group, boxGeo(width, 3.95, 1.5), wallMat, cx, 1.975, 0, { cast: true, receive: true });
    // Battlements
    const count = 4;
    for (let i = 0; i < count; i += 1) {
      const bx = start + (side < 0 ? -0.32 - i * 0.68 : 0.32 + i * 0.68);
      addMesh(group, boxGeo(0.42, 0.4, 1.5), wallMat, bx, 4.15, 0, { cast: true });
    }
    if (christmasOn) {
      // Salju menumpuk di atas battlement & tembok.
      for (let i = 0; i < count; i += 1) {
        const bx = start + (side < 0 ? -0.32 - i * 0.68 : 0.32 + i * 0.68);
        addMesh(group, boxGeo(0.46, 0.12, 1.54), snowCapMat, bx, 4.41, 0, { cast: false });
        addSnowBlob(group, bx, 4.48, 0.36, 0.29, 0.11, 0.3);
        addSnowBlob(group, bx, 4.47, -0.34, 0.27, 0.1, 0.27);
      }
      addSnowBlob(group, cx, 3.99, 0, 1.15, 0.15, 0.68);
    }
    // Menara sudut
    const tx = side < 0 ? -5.62 : 5.62;
    const towerTex = stoneTex.clone();
    towerTex.needsUpdate = true;
    towerTex.repeat.set(2, 1.2);
    const towerMat = new THREE.MeshStandardMaterial({ map: towerTex, color: 0xd4ceff, roughness: 0.92 });
    addMesh(group, cylGeo(0.86, 0.96, 5.25, 18), towerMat, tx, 2.625, 0.05, { cast: true, receive: true });
    addMesh(group, cylGeo(1.04, 1.04, 0.25, 18), stoneLightMat, tx, 5.28, 0.05, { cast: false });
    addMesh(group, coneGeo(1.12, 1.5, 18), mat(0x6f365c, { roughness: 0.85 }), tx, 6.14, 0.05, { cast: true });
    addMesh(group, sphereGeo(0.09, 8, 6), goldMat, tx, 6.94, 0.05, { cast: false });
    if (christmasOn) {
      // Topi salju tebal di atap menara sudut.
      addMesh(group, cylGeo(1.07, 1.07, 0.14, 18), snowCapMat, tx, 5.46, 0.05, { cast: false });
      addMesh(group, coneGeo(0.83, 1.08, 18), snowCapMat, tx, 6.39, 0.05, { cast: false });
      addSnowBlob(group, tx, 6.97, 0.05, 0.2, 0.14, 0.2);
      addSnowBlob(group, tx + 0.36, 5.5, 0.52, 0.36, 0.12, 0.3);
      addSnowBlob(group, tx - 0.34, 5.49, -0.34, 0.31, 0.11, 0.28);
    }
    // Jendela menara menyala
    addMesh(group, boxGeo(0.3, 0.46, 0.08), basic(0xffce72), tx, 3.55, 0.94, { cast: false });
    return group;
  }
  gate.add(buildSideWall(-1));
  gate.add(buildSideWall(1));

  // Lentera gantung kiri-kanan gerbang
  const lanterns = [];
  function createLantern(side) {
    const root = new THREE.Group();
    const bx = side * 2.24;
    // bracket
    addMesh(gate, boxGeo(0.08, 0.08, 0.7), navyMat, bx, 4.18, 1.08, { cast: false });
    addMesh(gate, sphereGeo(0.08, 8, 6), goldMat, bx, 4.18, 1.44, { cast: false });
    root.position.set(bx, 4.15, 1.42);
    addMesh(root, cylGeo(0.02, 0.02, 0.36, 6), navyMat, 0, -0.2, 0, { cast: false });
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xffd06f, emissive: 0xffb347, emissiveIntensity: 1.7, roughness: 0.45 });
    const capMat = mat(0x1a1f48, { roughness: 0.7 });
    addMesh(root, cylGeo(0.19, 0.14, 0.44, 6), bodyMat, 0, -0.58, 0, { cast: false });
    addMesh(root, coneGeo(0.24, 0.18, 6), capMat, 0, -0.28, 0, { cast: false });
    addMesh(root, boxGeo(0.2, 0.06, 0.2), capMat, 0, -0.82, 0, { cast: false });
    addMesh(root, sphereGeo(0.055, 8, 6), goldMat, 0, -0.88, 0, { cast: false });
    const glowMat = new THREE.SpriteMaterial({ map: glowTex, color: 0xffc46a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
    const glow = new THREE.Sprite(glowMat);
    glow.scale.set(2.4, 2.4, 1);
    glow.position.set(0, -0.58, 0.05);
    root.add(glow);
    gate.add(root);
    const item = { root, bodyMat, glowMat, phase: side * 1.3 };
    lanterns.push(item);
  }
  createLantern(-1);
  createLantern(1);

  // Aura gerbang (sprite additive di dalam bukaan)
  const gateAuraMat = new THREE.SpriteMaterial({ map: glowTex, color: 0xffc777, transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false });
  const gateAura = new THREE.Sprite(gateAuraMat);
  gateAura.position.set(0.25, 2.5, -1.6);
  gateAura.scale.set(7.5, 7.5, 1);
  scene.add(gateAura);

  // ── Kota di balik gerbang ─────────────────────────────────────────────────

  const town = new THREE.Group();
  scene.add(town);

  const WIN_COLORS = [0xffd37a, 0xffc266, 0xffe08a, 0xffb85c];
  const trimDark = mat(0x1b2250, { roughness: 0.8 });
  const awningPalettes = [
    [0xe25d55, 0xfff1d4],
    [0x3f9a9a, 0xfff1d4],
    [0xe0a23f, 0xfff6e0],
    [0x7a63c9, 0xfff1d4],
  ];

  function makeWindow(w, h, lit, glowColor = 0xffd37a) {
    const g = new THREE.Group();
    addMesh(g, boxGeo(w + 0.14, h + 0.14, 0.06), trimDark, 0, 0, 0, { cast: false });
    const paneMat = lit ? basic(glowColor) : mat(0x202a56, { roughness: 0.4 });
    addMesh(g, boxGeo(w, h, 0.07), paneMat, 0, 0, 0.018, { cast: false });
    addMesh(g, boxGeo(0.045, h, 0.08), trimDark, 0, 0, 0.03, { cast: false });
    addMesh(g, boxGeo(w, 0.045, 0.08), trimDark, 0, 0.05, 0.03, { cast: false });
    addMesh(g, boxGeo(w + 0.24, 0.08, 0.16), trimDark, 0, -h / 2 - 0.07, 0.04, { cast: false });
    return g;
  }

  function createHouse({
    x,
    z,
    w,
    d,
    h,
    wall = 0xd9b06c,
    roof = 0x2b356f,
    roofH = 1.25,
    roofType = 'gable',
    floors = 2,
    litChance = 0.82,
    seed = 1,
    awning = true,
    windowsFront = true,
    windowsLeft = true,
    windowsRight = true,
    chimney = true,
    cast = true,
  }) {
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const wallMat = mat(wall, { roughness: 0.9 });
    addMesh(g, boxGeo(w, h, d), wallMat, 0, h / 2, 0, { cast, receive: true });

    // Atap
    if (roofType === 'gable') {
      const shape = new THREE.Shape();
      const rw = w / 2 + 0.18;
      shape.moveTo(-rw, 0);
      shape.lineTo(rw, 0);
      shape.lineTo(0, roofH);
      shape.closePath();
      const roofGeo = new THREE.ExtrudeGeometry(shape, { depth: d + 0.36, bevelEnabled: false });
      roofGeo.translate(0, 0, -(d + 0.36) / 2);
      addMesh(g, roofGeo, mat(roof, { roughness: 0.82 }), 0, h, 0, { cast });
      // Lis atap
      addMesh(g, boxGeo(rw * 2 + 0.04, 0.12, 0.12), mat(lightenColor(`#${new THREE.Color(roof).getHexString()}`, 1.25), { roughness: 0.8 }), 0, h + 0.02, d / 2 + 0.2, { cast: false });
    } else if (roofType === 'pyramid') {
      const roofMesh = addMesh(g, coneGeo(0.72, roofH, 4), mat(roof, { roughness: 0.82 }), 0, h + roofH / 2, 0, { cast });
      roofMesh.rotation.y = Math.PI / 4;
      roofMesh.scale.set((w / 2 + 0.18) / 0.51, 1, (d / 2 + 0.18) / 0.51);
    } else {
      // atap datar dengan parapet
      addMesh(g, boxGeo(w + 0.2, 0.24, d + 0.2), mat(roof, { roughness: 0.85 }), 0, h + 0.1, 0, { cast });
    }

    if (chimney) {
      const cx = x > 0 ? -w * 0.22 : w * 0.22;
      addMesh(g, boxGeo(0.28, 0.95, 0.28), mat(0x7a4e44, { roughness: 0.9 }), cx, h + roofH * 0.45 + 0.3, -d * 0.15, { cast: false });
      addMesh(g, boxGeo(0.38, 0.12, 0.38), mat(0x2a2f62, { roughness: 0.8 }), cx, h + roofH * 0.45 + 0.82, -d * 0.15, { cast: false });
    }

    // Tema Natal: tumpukan salju tebal di atap rumah + bubungan & cerobong.
    if (christmasOn) {
      const rw = w / 2 + 0.18;
      if (roofType === 'gable') {
        // Selimut salju menutupi ±74% atas kedua sisi atap pelana (sisa ujung atap masih terlihat).
        const snowShape = new THREE.Shape();
        const snowBaseY = roofH * 0.26;
        const snowBaseW = rw * 0.77;
        snowShape.moveTo(-snowBaseW, snowBaseY);
        snowShape.lineTo(snowBaseW, snowBaseY);
        snowShape.lineTo(0, roofH + 0.08);
        snowShape.closePath();
        const snowGeo = new THREE.ExtrudeGeometry(snowShape, { depth: d + 0.42, bevelEnabled: false });
        snowGeo.translate(0, 0, -(d + 0.42) / 2);
        addMesh(g, snowGeo, snowCapMat, 0, h, 0, { cast: false });
        // Gulungan salju di bubungan + gumpalan di tepi atap.
        addMesh(g, cylGeo(0.115, 0.115, d + 0.32, 10), snowCapMat, 0, h + roofH + 0.13, 0, { cast: false, rx: Math.PI / 2 });
        addSnowBlob(g, 0, h + roofH + 0.16, -d * 0.26, 0.17, 0.15, 0.3);
        addSnowBlob(g, 0, h + roofH + 0.17, d * 0.27, 0.16, 0.16, 0.28);
        for (const side of [-1, 1]) {
          addSnowBlob(g, side * rw * 0.78, h + 0.16, d / 2 + 0.16, 0.3, 0.12, 0.22);
          addSnowBlob(g, side * rw * 0.82, h + 0.13, -(d / 2 + 0.16), 0.28, 0.11, 0.22);
        }
      } else if (roofType === 'pyramid') {
        const scaleX = rw / 0.51;
        const scaleZ = (d / 2 + 0.18) / 0.51;
        const snowH = roofH * 0.72;
        const snowCone = addMesh(g, coneGeo(0.54, snowH, 4), snowCapMat, 0, h + roofH * 0.64 + 0.03, 0, { cast: false });
        snowCone.rotation.y = Math.PI / 4;
        snowCone.scale.set(scaleX * 1.02, 1, scaleZ * 1.02);
        addSnowBlob(g, 0, h + roofH + 0.08, 0, 0.28, 0.16, 0.28);
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            addSnowBlob(g, sx * (w / 2 - 0.12), h + roofH * 0.22, sz * (d / 2 - 0.12), 0.22, 0.12, 0.22, Math.PI / 4);
          }
        }
      } else {
        addMesh(g, boxGeo(w + 0.14, 0.16, d + 0.14), snowCapMat, 0, h + 0.29, 0, { cast: false });
        addSnowBlob(g, 0, h + 0.36, d / 2 - 0.1, w * 0.32, 0.12, 0.26);
      }
      if (chimney) {
        const cx = x > 0 ? -w * 0.22 : w * 0.22;
        addSnowBlob(g, cx, h + roofH * 0.45 + 0.9, -d * 0.15, 0.28, 0.13, 0.28);
      }
    }

    const floorHeights = [];
    const usableH = h - 0.5;
    for (let f = 0; f < floors; f += 1) floorHeights.push(0.95 + (f * (usableH - 0.9)) / Math.max(1, floors - (floors > 1 ? 1 : 0)) + (floors > 1 ? 0 : 0.2));
    // Koreksi posisi lantai agar rapi
    for (let i = 0; i < floorHeights.length; i += 1) {
      const denom = floors > 1 ? floors - 1 : 1;
      floorHeights[i] = 0.85 + (i * (h - 1.6)) / denom + (floors === 2 ? 0.15 : 0);
    }

    const addFaceWindows = (face, span, baseCount) => {
      const cols = Math.max(1, baseCount);
      for (let f = 0; f < floors; f += 1) {
        for (let c = 0; c < cols; c += 1) {
          if (f === 0 && c === Math.floor(cols / 2)) continue; // tempat pintu di lantai dasar
          const u = cols === 1 ? 0 : -span / 2 + 0.48 + (c * (span - 0.96)) / (cols - 1);
          const lit = rnd() < litChance;
          const win = makeWindow(0.42, 0.56, lit, WIN_COLORS[Math.floor(rnd() * WIN_COLORS.length)]);
          const v = floorHeights[f] + (f === 0 ? 0.28 : 0.05);
          if (face === 'front') {
            win.position.set(u, v, d / 2 + 0.035);
          } else if (face === 'left') {
            win.position.set(-w / 2 - 0.035, v, u);
            win.rotation.y = -Math.PI / 2;
          } else if (face === 'right') {
            win.position.set(w / 2 + 0.035, v, u);
            win.rotation.y = Math.PI / 2;
          }
          g.add(win);
        }
      }
    };

    const colsFront = Math.max(1, Math.floor(w / 0.78));
    const colsSide = Math.max(1, Math.floor(d / 0.82));
    if (windowsFront) addFaceWindows('front', w - 0.2, colsFront);
    if (windowsLeft) addFaceWindows('left', d - 0.2, colsSide);
    if (windowsRight) addFaceWindows('right', d - 0.2, colsSide);

    // Pintu di sisi jalan (menghadap +X untuk rumah kiri, -X untuk rumah kanan)
    const streetSide = x < 0 ? 'right' : 'left';
    const doorX = streetSide === 'right' ? w / 2 + 0.045 : -w / 2 - 0.045;
    const door = addMesh(g, boxGeo(0.08, 0.98, 0.55), mat(0x4a302f, { roughness: 0.8 }), doorX, 0.52, 0, { cast: false });
    door.rotation.y = 0;
    addMesh(g, sphereGeo(0.035, 8, 6), goldMat, doorX + (streetSide === 'right' ? 0.055 : -0.055), 0.52, 0.16, { cast: false });
    // Langkah pintu
    addMesh(g, boxGeo(0.35, 0.12, 0.75), stoneLightMat, doorX + (streetSide === 'right' ? 0.15 : -0.15), 0.06, 0, { cast: false });

    if (awning) {
      const palette = awningPalettes[Math.floor(rnd() * awningPalettes.length)];
      const stripes = 5;
      const awW = Math.min(1.3, d * 0.48);
      for (let i = 0; i < stripes; i += 1) {
        const zz = -awW / 2 + (i + 0.5) * (awW / stripes);
        addMesh(
          g,
          boxGeo(0.68, 0.09, awW / stripes + 0.01),
          mat(palette[i % 2], { roughness: 0.85 }),
          doorX + (streetSide === 'right' ? 0.3 : -0.3),
          1.62,
          zz,
          { cast: false, rz: streetSide === 'right' ? -0.24 : 0.24 },
        );
      }
    }

    return g;
  }

  // Deretan rumah kiri & kanan di sepanjang jalan kota (di balik gerbang)
  const LEFT_FRONT = -1.98;
  const RIGHT_FRONT = 2.98;
  const streetHouses = [
    // sisi kiri (x negatif)
    { x: LEFT_FRONT - 1.1, z: -3.25, w: 2.2, d: 2.4, h: 4.25, wall: 0xd9b06c, roof: 0x27316b, roofType: 'gable', floors: 2, seed: 11 },
    { x: LEFT_FRONT - 1.05, z: -6.05, w: 2.1, d: 2.45, h: 5.05, wall: 0xd77763, roof: 0x6b3454, roofType: 'gable', floors: 2, seed: 23 },
    { x: LEFT_FRONT - 1.15, z: -8.85, w: 2.3, d: 2.45, h: 4.45, wall: 0x5f9d9a, roof: 0x28326b, roofType: 'pyramid', floors: 2, seed: 37 },
    { x: LEFT_FRONT - 1.05, z: -11.65, w: 2.1, d: 2.5, h: 5.25, wall: 0x8c79c7, roof: 0x5d3157, roofType: 'gable', floors: 2, seed: 41 },
    { x: LEFT_FRONT - 1.15, z: -14.5, w: 2.3, d: 2.5, h: 4.7, wall: 0xd99c72, roof: 0x2a336d, roofType: 'gable', floors: 2, seed: 53 },
    // sisi kanan (x positif)
    { x: RIGHT_FRONT + 1.12, z: -3.35, w: 2.24, d: 2.45, h: 4.55, wall: 0x6682c8, roof: 0xa54f42, roofType: 'gable', floors: 2, seed: 71 },
    { x: RIGHT_FRONT + 1.2, z: -8.75, w: 2.4, d: 2.5, h: 4.85, wall: 0xcf8794, roof: 0x603156, roofType: 'gable', floors: 2, seed: 83 },
    { x: RIGHT_FRONT + 1.15, z: -11.5, w: 2.3, d: 2.55, h: 5.45, wall: 0x6da892, roof: 0x27316b, roofType: 'pyramid', floors: 2, seed: 97 },
    { x: RIGHT_FRONT + 1.15, z: -14.35, w: 2.3, d: 2.55, h: 4.75, wall: 0xd6a05e, roof: 0x703454, roofType: 'gable', floors: 2, seed: 101 },
  ];
  for (const def of streetHouses) {
    const house = createHouse({ ...def, windowsLeft: def.x > 0, windowsRight: def.x < 0, windowsFront: true, awning: true });
    town.add(house);
  }

  // Rumah-rumah jauh (menutup ujung jalan saat dilihat lewat lengkungan)
  const farHouses = [
    { x: 3.9, z: -18.6, w: 2.6, d: 2.5, h: 5.25, wall: 0x7c8fd2, roof: 0x6d3458, roofType: 'gable', floors: 2, seed: 201, awning: false },
    { x: -1.0, z: -19.6, w: 2.7, d: 2.6, h: 5.5, wall: 0xd9a85f, roof: 0x28326b, roofType: 'pyramid', floors: 2, seed: 211, awning: false },
    { x: 6.2, z: -16.2, w: 2.4, d: 2.4, h: 5.8, wall: 0xca7b70, roof: 0x2a346e, roofType: 'gable', floors: 2, seed: 223, awning: false },
    { x: -4.4, z: -17.2, w: 2.5, d: 2.4, h: 5.6, wall: 0x679fa0, roof: 0x653254, roofType: 'gable', floors: 2, seed: 227, awning: false },
    { x: 1.8, z: -23.5, w: 3.8, d: 2.6, h: 6.4, wall: 0x8e7bcb, roof: 0x26306a, roofType: 'pyramid', floors: 2, seed: 233, awning: false },
  ];
  for (const def of farHouses) {
    town.add(createHouse({ ...def, windowsFront: true, windowsLeft: true, windowsRight: true, chimney: def.seed % 2 === 0 }));
  }

  // Menara jam — terlihat di atas gerbang dan dari balik lengkungan
  const clockTower = new THREE.Group();
  clockTower.position.set(1.15, 0, -11.6);
  {
    const towerTex = stoneTex.clone();
    towerTex.needsUpdate = true;
    towerTex.repeat.set(0.8, 2.2);
    const towerMat = new THREE.MeshStandardMaterial({ map: towerTex, color: 0xd6ccff, roughness: 0.9 });
    addMesh(clockTower, boxGeo(1.42, 7.75, 1.42), towerMat, 0, 3.875, 0, { cast: true, receive: true });
    addMesh(clockTower, boxGeo(1.62, 0.22, 1.62), stoneLightMat, 0, 7.82, 0, { cast: false });
    addMesh(clockTower, boxGeo(1.28, 0.9, 1.28), mat(0x1c2657, { roughness: 0.8 }), 0, 8.32, 0, { cast: false });
    const spire = addMesh(clockTower, coneGeo(1.06, 2.15, 4), mat(0x6d3458, { roughness: 0.82 }), 0, 9.82, 0, { cast: false });
    spire.rotation.y = Math.PI / 4;
    if (christmasOn) {
      const snowSpire = addMesh(clockTower, coneGeo(0.78, 1.55, 4), snowCapMat, 0, 10.12, 0, { cast: false });
      snowSpire.rotation.y = Math.PI / 4;
      addSnowBlob(clockTower, 0, 8.86, 0, 0.82, 0.16, 0.82);
      addSnowBlob(clockTower, 0.45, 8.92, 0.4, 0.34, 0.12, 0.32);
      addSnowBlob(clockTower, 0, 10.99, 0, 0.23, 0.16, 0.23);
    }
    addMesh(clockTower, sphereGeo(0.1, 8, 6), goldMat, 0, 10.94, 0, { cast: false });
    addMesh(clockTower, boxGeo(0.05, 0.75, 0.05), navyMat, 0, 11.25, 0, { cast: false });
    addMesh(clockTower, boxGeo(0.42, 0.24, 0.04), mat(0xff7d6e, { roughness: 0.8 }), 0.23, 11.45, 0, { cast: false });
    // Jam di empat sisi? cukup depan (+Z) dan kiri (-X) agar terlihat dari kamera
    const clockMat = new THREE.MeshStandardMaterial({ map: clockTex, transparent: true, roughness: 0.6, emissive: 0x4a3510, emissiveIntensity: 0.35 });
    addMesh(clockTower, planeGeo(1.02, 1.02), clockMat, 0, 6.82, 0.725, { cast: false });
    addMesh(clockTower, planeGeo(1.02, 1.02), clockMat, -0.725, 6.82, 0, { cast: false, ry: -Math.PI / 2 });
    // Jendela menyala di badan menara
    for (const y of [2.4, 4.4]) {
      addMesh(clockTower, boxGeo(0.34, 0.58, 0.06), basic(0xffcf72), 0, y, 0.725, { cast: false });
      addMesh(clockTower, boxGeo(0.44, 0.08, 0.08), trimDark, 0, y - 0.33, 0.73, { cast: false });
    }
  }
  town.add(clockTower);

  // Air mancur di plaza dalam kota
  const FOUNTAIN = new THREE.Vector3(0.45, 0, -6.4);
  const fountain = new THREE.Group();
  fountain.position.copy(FOUNTAIN);
  let fountainWater = null;
  let fountainGlowMat = null;
  {
    addMesh(fountain, cylGeo(0.78, 0.86, 0.36, 24), stoneLightMat, 0, 0.18, 0, { cast: true, receive: true });
    addMesh(fountain, cylGeo(0.72, 0.72, 0.07, 24), new THREE.MeshStandardMaterial({ color: 0x58c7df, emissive: 0x1f7f9a, emissiveIntensity: 0.6, roughness: 0.25, metalness: 0.15 }), 0, 0.38, 0, { cast: false });
    addMesh(fountain, cylGeo(0.18, 0.28, 0.9, 14), stoneLightMat, 0, 0.82, 0, { cast: true });
    addMesh(fountain, cylGeo(0.42, 0.2, 0.2, 18), stoneLightMat, 0, 1.32, 0, { cast: true });
    addMesh(fountain, new THREE.SphereGeometry(0.17, 16, 12), basic(0xffd98b), 0, 1.62, 0, { cast: false });
    fountainGlowMat = new THREE.SpriteMaterial({ map: glowTex, color: 0x8fe3ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
    const fg = new THREE.Sprite(fountainGlowMat);
    fg.scale.set(2.2, 2.2, 1);
    fg.position.set(0, 0.5, 0);
    fountain.add(fg);
    fountainWater = [];
    for (let i = 0; i < 7; i += 1) {
      const drop = new THREE.Mesh(sphereGeo(0.045, 8, 6), basic(0xaeeeff));
      drop.userData.phase = i / 7;
      drop.userData.angle = (i / 7) * TAU;
      fountain.add(drop);
      fountainWater.push(drop);
    }
  }
  town.add(fountain);

  // Lampu jalan di dalam kota + string lights melintasi jalan
  const townLamps = [];
  function addTownLamp(x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    addMesh(g, cylGeo(0.055, 0.075, 2.7, 8), navyMat, 0, 1.35, 0, { cast: true });
    addMesh(g, cylGeo(0.14, 0.18, 0.18, 8), navyMat, 0, 0.09, 0, { cast: false });
    addMesh(g, sphereGeo(0.17, 12, 10), new THREE.MeshStandardMaterial({ color: 0xffd88a, emissive: 0xffb347, emissiveIntensity: 1.8, roughness: 0.4 }), 0, 2.84, 0, { cast: false });
    addMesh(g, coneGeo(0.24, 0.18, 8), navyMat, 0, 3.06, 0, { cast: false });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffbf6a, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false }));
    s.scale.set(1.5, 1.5, 1);
    s.position.set(0, 2.85, 0);
    g.add(s);
    town.add(g);
    townLamps.push({ group: g, glow: s });
  }
  addTownLamp(-1.72, -2.3);
  addTownLamp(2.72, -2.6);
  addTownLamp(-1.7, -9.3);
  addTownLamp(2.75, -9.6);

  // Umbul-umbul / bendera segitiga melengkung di atas jalan
  const buntingColors = [0xffcf6b, 0xff897a, 0x8df0c5, 0xfff1cf, 0xb9a4ff];
  function addBunting(z, y0, sag, count) {
    const x0 = -2.15;
    const x1 = 3.15;
    for (let i = 0; i < count; i += 1) {
      const t = (i + 0.5) / count;
      const x = lerp(x0, x1, t);
      const y = y0 - Math.sin(t * Math.PI) * sag;
      const triShape = new THREE.Shape();
      triShape.moveTo(-0.11, 0);
      triShape.lineTo(0.11, 0);
      triShape.lineTo(0, -0.26);
      triShape.closePath();
      const tri = addMesh(town, new THREE.ShapeGeometry(triShape), basic(buntingColors[i % buntingColors.length], { side: THREE.DoubleSide }), x, y, z, { cast: false });
      tri.userData.baseY = y;
      tri.userData.phase = i * 0.8 + z;
      buntingFlags.push(tri);
    }
    const pts = [];
    for (let i = 0; i <= 20; i += 1) {
      const t = i / 20;
      pts.push(new THREE.Vector3(lerp(x0, x1, t), y0 - Math.sin(t * Math.PI) * sag, z));
    }
    town.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x17183c, transparent: true, opacity: 0.7 })));
  }
  const buntingFlags = [];
  addBunting(-2.6, 4.1, 0.5, 16);
  addBunting(-5.3, 4.35, 0.55, 16);
  addBunting(-8.2, 4.15, 0.5, 16);

  // Lampu kelap-kelip di sepanjang jalan kota
  const townTwinkleMat = new THREE.PointsMaterial({ color: 0xffd88a, size: 0.17, transparent: true, opacity: 0.9, sizeAttenuation: true, depthWrite: false });
  {
    const count = 46;
    const pos = new Float32Array(count * 3);
    let seed = 300;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < count; i += 1) {
      const z = -2.2 - rnd() * 13;
      pos[i * 3] = rand(-1.7, 2.7);
      pos[i * 3 + 1] = rand(3.2, 4.9);
      pos[i * 3 + 2] = z;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const twinkles = new THREE.Points(geo, townTwinkleMat);
    town.add(twinkles);
  }

  // Rumah-rumah di sisi kiri luar tembok (terlihat di sekitar Pak Mayor)
  const outerHouses = [
    { x: -8.7, z: -3.6, w: 2.6, d: 2.4, h: 4.2, wall: 0x7f8fd0, roof: 0xa24f42, roofType: 'gable', floors: 2, seed: 401, awning: false },
    { x: -12.2, z: -3.0, w: 2.5, d: 2.4, h: 4.9, wall: 0xd79d62, roof: 0x26306a, roofType: 'pyramid', floors: 2, seed: 409, awning: false },
    { x: -8.2, z: -6.6, w: 2.4, d: 2.4, h: 4.7, wall: 0xc9786e, roof: 0x2b356f, roofType: 'gable', floors: 2, seed: 419, awning: false },
    { x: -15.4, z: -5.2, w: 2.8, d: 2.6, h: 5.3, wall: 0x6fa5a0, roof: 0x633254, roofType: 'gable', floors: 2, seed: 431, awning: false },
    { x: -6.2, z: -8.2, w: 2.4, d: 2.4, h: 4.4, wall: 0x8b79c8, roof: 0x27316b, roofType: 'gable', floors: 2, seed: 433, awning: false },
    { x: -18.2, z: -7.8, w: 3.0, d: 2.6, h: 5.7, wall: 0xd4a45f, roof: 0x6a3455, roofType: 'pyramid', floors: 2, seed: 439, awning: false },
  ];
  for (const def of outerHouses) {
    town.add(createHouse({ ...def, windowsFront: true, windowsLeft: false, windowsRight: false, chimney: def.seed % 2 === 0, cast: false }));
  }
  // Pohon-pohon kecil di sekitar kota luar
  const treeSpots = [[-7.4, -2.0], [-10.2, -4.9], [-13.8, -3.5], [-16.8, -5.8], [-6.9, -9.8]];
  for (const [x, z] of treeSpots) {
    const tg = new THREE.Group();
    tg.position.set(x, 0, z);
    addMesh(tg, cylGeo(0.12, 0.17, 1.1, 8), mat(0x5a3c34, { roughness: 0.9 }), 0, 0.55, 0, { cast: false });
    addMesh(tg, sphereGeo(0.68, 12, 10), mat(0x2f5b68, { roughness: 0.95 }), 0, 1.55, 0, { cast: false, scale: [1, 1.08, 1] });
    addMesh(tg, sphereGeo(0.48, 12, 10), mat(0x3a6e78, { roughness: 0.95 }), 0.46, 1.28, 0.1, { cast: false });
    town.add(tg);
  }

  // ── Properti depan: bollard lights, pot bunga, papan kecil ───────────────

  const foreground = new THREE.Group();
  scene.add(foreground);
  const decorLampGlows = [];
  [
    [-1.55, 4.6],
    [1.7, 4.9],
    [-1.5, 8.0],
    [1.72, 8.3],
    [2.75, 2.2],
  ].forEach(([x, z]) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    addMesh(g, cylGeo(0.1, 0.15, 0.62, 10), navyMat, 0, 0.31, 0, { cast: true });
    addMesh(g, cylGeo(0.16, 0.16, 0.06, 10), goldMat, 0, 0.63, 0, { cast: false });
    addMesh(g, sphereGeo(0.15, 12, 10), new THREE.MeshStandardMaterial({ color: 0xffd37a, emissive: 0xffb347, emissiveIntensity: 1.9, roughness: 0.5 }), 0, 0.8, 0, { cast: false });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffc16b, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    s.scale.set(1.25, 1.25, 1);
    s.position.set(0, 0.82, 0);
    g.add(s);
    if (christmasOn) {
      // Topi salju di lampu bollard + gundukan salju di kakinya.
      addSnowBlob(g, 0, 0.99, 0, 0.23, 0.1, 0.23);
      addSnowBlob(g, 0.04, 0.07, 0.04, 0.44, 0.1, 0.4);
    }
    decorLampGlows.push({ material: s.material, baseOpacity: 0.55 });
    foreground.add(g);
  });

  // Pot bunga di kiri-kanan jalan masuk
  const potGeo = cylGeo(0.28, 0.2, 0.4, 10);
  [
    [-2.55, 6.4, 0xd8645a],
    [-2.55, 7.9, 0xffc857],
    [2.7, 6.6, 0xffc857],
    [2.7, 8.1, 0xd8645a],
  ].forEach(([x, z, flower]) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    addMesh(g, potGeo, mat(0x8b5c42, { roughness: 0.9 }), 0, 0.2, 0, { cast: true });
    addMesh(g, sphereGeo(0.26, 12, 10), mat(0x2f5d60, { roughness: 0.96 }), 0, 0.54, 0, { cast: false, scale: [1, 0.8, 1] });
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * TAU;
      addMesh(g, sphereGeo(0.075, 8, 6), basic(flower), Math.cos(a) * 0.18, 0.72 + (i % 2) * 0.05, Math.sin(a) * 0.18, { cast: false });
    }
    foreground.add(g);
  });

  // ── Static batching: gabungkan mesh statis per material supaya draw call hemat ──
  // (Objek yang dianimasikan ditandai userData.dynamic dan tidak ikut digabung.)

  function mergeStaticMeshes(roots) {
    const buckets = new Map();
    const removals = [];

    const isDynamic = (mesh, root) => {
      let node = mesh;
      while (node && node !== root.parent) {
        if (node.userData?.dynamic) return true;
        node = node.parent;
      }
      return false;
    };

    for (const root of roots) {
      root.updateWorldMatrix(true, true);
      root.traverse((obj) => {
        if (!obj.isMesh || obj.isInstancedMesh || Array.isArray(obj.material)) return;
        if (isDynamic(obj, root)) return;
        const material = obj.material;
        if (material.transparent && material.depthWrite === false) return;
        const key = `${material.uuid}|${obj.castShadow ? 1 : 0}|${obj.receiveShadow ? 1 : 0}`;
        let bucket = buckets.get(key);
        if (!bucket) {
          bucket = { material, castShadow: obj.castShadow, receiveShadow: obj.receiveShadow, geometries: [] };
          buckets.set(key, bucket);
        }
        const source = obj.geometry;
        const geo = source.index ? source.toNonIndexed() : source.clone();
        for (const name of Object.keys(geo.attributes)) {
          if (name !== 'position' && name !== 'normal' && name !== 'uv') geo.deleteAttribute(name);
        }
        if (!geo.attributes.normal) geo.computeVertexNormals();
        if (!geo.attributes.uv) {
          geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
        }
        geo.applyMatrix4(obj.matrixWorld);
        bucket.geometries.push(geo);
        removals.push(obj);
      });
    }

    for (const obj of removals) obj.parent?.remove(obj);

    const mergedGroup = new THREE.Group();
    mergedGroup.name = 'static-batch';
    for (const bucket of buckets.values()) {
      const geos = bucket.geometries;
      let total = 0;
      for (const g of geos) total += g.attributes.position.count;
      const position = new Float32Array(total * 3);
      const normal = new Float32Array(total * 3);
      const uv = new Float32Array(total * 2);
      let offset = 0;
      for (const g of geos) {
        const count = g.attributes.position.count;
        position.set(g.attributes.position.array, offset * 3);
        normal.set(g.attributes.normal.array, offset * 3);
        uv.set(g.attributes.uv.array, offset * 2);
        offset += count;
        g.dispose();
      }
      const merged = new THREE.BufferGeometry();
      merged.setAttribute('position', new THREE.BufferAttribute(position, 3));
      merged.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
      merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, bucket.material);
      mesh.castShadow = bucket.castShadow;
      mesh.receiveShadow = bucket.receiveShadow;
      mesh.matrixAutoUpdate = false;
      mergedGroup.add(mesh);
    }
    scene.add(mergedGroup);
  }

  // ── Dekorasi Natal: pohon Natal, tumpukan kado, & lampu hias gerbang ─────
  const TREE_POS = { x: -7.45, z: 1.0 };
  const GIFTS_POS = { x: -7.86, z: 1.5 };
  const REINDEER_POS = { x: -6.32, z: 2.92, rotY: -0.72 };
  const xmasStatic = new THREE.Group();
  scene.add(xmasStatic);
  const xmasDecorInfo = { treeLights: 0, gateLights: 0, giftCount: 0, treeStar: null, treeStarMat: null, treeStarGlowMat: null };

  function buildGateFairyLights() {
    const r = 1.9;
    const wireMat = mat(0x131a33, { roughness: 0.8 });
    let gateCount = 0;
    // Lengkungan kiri & kanan gerbang (mengikuti trim batu, di depan ring emas).
    for (const side of [-1, 1]) {
      const pts = [];
      for (let i = 0; i < 6; i += 1) {
        const a = THREE.MathUtils.degToRad(16 + i * 8.4);
        pts.push(new THREE.Vector3(side * Math.cos(a) * r, GATE.springY + Math.sin(a) * r, 1.21));
      }
      pts.forEach((p, i) => {
        addFairyBulb(p.x, p.y, p.z, FAIRY_PALETTE[(gateCount + i) % 5], { size: 0.074, glow: 0.62 });
        gateCount += 1;
      });
      const curve = new THREE.CatmullRomCurve3(pts.map((p) => p.clone().setZ(1.175)));
      gate.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.024, 6, false), wireMat));
    }
    // Festoon melengkung di bawah papan nama KOTA RECEH, membentang sepanjang atas pintu masuk.
    const N = 23;
    const fpts = [];
    for (let i = 0; i < N; i += 1) {
      const t = i / (N - 1);
      const x = lerp(-1.86, 1.86, t);
      const y = 4.56 - 0.24 * Math.sin(Math.PI * t);
      fpts.push(new THREE.Vector3(x, y, 1.42));
      addFairyBulb(x, y, 1.42, FAIRY_PALETTE[(i * 2 + 1) % 6], { size: 0.076, glow: 0.64 });
      gateCount += 1;
    }
    const wireCurve = new THREE.CatmullRomCurve3(fpts.map((p) => p.clone().setZ(1.385)));
    gate.add(new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 64, 0.024, 6, false), wireMat));
    return gateCount;
  }

  function buildChristmasTree(parent) {
    const g = new THREE.Group();
    g.position.set(TREE_POS.x, 0, TREE_POS.z);
    g.rotation.y = 0.35;
    parent.add(g);
    // Pot merah berlis emas + batang + salju di dasar.
    addMesh(g, cylGeo(0.34, 0.42, 0.5, 16), mat(0xb32636, { roughness: 0.7 }), 0, 0.25, 0, { cast: true });
    addMesh(g, cylGeo(0.46, 0.42, 0.12, 16), goldMat, 0, 0.5, 0, { cast: false });
    addMesh(g, cylGeo(0.22, 0.28, 0.34, 12), mat(0x5f3a22, { roughness: 0.9 }), 0, 0.7, 0, { cast: false });
    addSnowBlob(g, 0, 0.07, 0.12, 0.78, 0.13, 0.62);
    addSnowBlob(g, -0.5, 0.06, 0.36, 0.34, 0.1, 0.28);
    addSnowBlob(g, 0.48, 0.06, -0.2, 0.32, 0.1, 0.26);
    // 4 lapisan kerucut pinus.
    const tiers = [
      { r: 1.08, h: 1.45, y: 0.72, c: 0x1c7a45 },
      { r: 0.88, h: 1.28, y: 1.52, c: 0x218a4f },
      { r: 0.68, h: 1.12, y: 2.3, c: 0x1b7441 },
      { r: 0.48, h: 1.0, y: 3.04, c: 0x248f54 },
    ];
    const baubleColors = [0xe83a4e, 0xffcb57, 0x55c8ff, 0xf07ad0, 0xfff1dc];
    const baubleMats = baubleColors.map((c) => mat(c, { roughness: 0.24, metalness: 0.35, emissive: c, emissiveIntensity: 0.22 }));
    tiers.forEach((t, ti) => {
      addMesh(g, coneGeo(t.r, t.h, 12), mat(t.c, { roughness: 0.88, flatShading: true }), 0, t.y + t.h / 2, 0, { cast: true });
      // Gumpalan salju di tepi bawah tiap lapisan.
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * TAU + 0.4 + ti * 0.55;
        addSnowBlob(g, Math.cos(a) * t.r * 0.8, t.y + 0.06, Math.sin(a) * t.r * 0.8, t.r * 0.3, 0.085, t.r * 0.22, -a);
      }
      // Bola hias mengkilap (5 per lapisan).
      for (let i = 0; i < 5; i += 1) {
        const a = ti * 0.9 + i * (TAU / 5) + 0.35;
        const f = 0.3 + ((i * 37 + ti * 17) % 40) / 100;
        const rr = t.r * (1 - f) + 0.03;
        const bx = Math.cos(a) * rr;
        const bz = Math.sin(a) * rr;
        const by = t.y + f * t.h;
        addMesh(g, sphereGeo(0.125, 10, 8), baubleMats[(i + ti * 2) % baubleMats.length], bx, by, bz, { cast: false, scale: [1, 1.08, 1] });
        addMesh(g, cylGeo(0.04, 0.05, 0.05, 6), goldMat, bx, by + 0.14, bz, { cast: false });
      }
      // Lampu kelap-kelip spiral (8 per lapisan).
      for (let i = 0; i < 8; i += 1) {
        const a = ti * 1.3 + i * (TAU / 8) + 0.15;
        const f = 0.12 + (i / 8) * 0.72;
        const rr = t.r * (1 - f) + 0.07;
        addFairyBulb(
          TREE_POS.x + Math.cos(a) * rr,
          t.y + f * t.h + 0.04,
          TREE_POS.z + Math.sin(a) * rr,
          FAIRY_PALETTE[(ti * 8 + i) % FAIRY_PALETTE.length],
          { size: 0.064, glow: 0.52, speed: 1.9 + ((i * 13 + ti * 7) % 10) * 0.21 },
        );
        xmasDecorInfo.treeLights += 1;
      }
    });
    // Salju di pucuk pohon.
    addSnowBlob(g, 0, 4.0, 0, 0.3, 0.09, 0.3);
    // Bintang emas berkilau di puncak (berputar & berdenyut pelan).
    const treeStarMat = new THREE.MeshStandardMaterial({ color: 0xffe27a, emissive: 0xffb52a, emissiveIntensity: 1.15, roughness: 0.3, metalness: 0.45 });
    const treeStar = addMesh(g, makeStarGeometry(0.36, 0.15, 0.085), treeStarMat, 0, 4.25, 0.02, { cast: false });
    treeStar.userData.dynamic = true;
    const treeStarGlowMat = new THREE.SpriteMaterial({ map: glowTex, color: 0xffd36b, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false });
    const treeStarGlow = new THREE.Sprite(treeStarGlowMat);
    treeStarGlow.scale.set(1.7, 1.7, 1);
    treeStarGlow.position.set(0, 4.25, 0.07);
    g.add(treeStarGlow);
    xmasDecorInfo.treeStar = treeStar;
    xmasDecorInfo.treeStarMat = treeStarMat;
    xmasDecorInfo.treeStarGlowMat = treeStarGlowMat;
  }

  function buildGiftPile(parent) {
    const g = new THREE.Group();
    g.position.set(GIFTS_POS.x, 0, GIFTS_POS.z);
    g.rotation.y = 0.32;
    g.scale.setScalar(1.25);
    parent.add(g);
    const wraps = {
      red: mat(0xd53245, { roughness: 0.6 }),
      green: mat(0x1f8f52, { roughness: 0.6 }),
      blue: mat(0x2f68d8, { roughness: 0.6 }),
      gold: mat(0xe6b23c, { roughness: 0.48, metalness: 0.22 }),
      pink: mat(0xe86292, { roughness: 0.6 }),
      cream: mat(0xf4ead6, { roughness: 0.72 }),
    };
    const ribbonGold = mat(0xffd66e, { roughness: 0.4, metalness: 0.35, emissive: 0x4a3200, emissiveIntensity: 0.25 });
    const ribbonCream = mat(0xfff4de, { roughness: 0.7 });
    function addGift(x, y, z, w, h, d, ry, wrap, ribbon) {
      const b = new THREE.Group();
      b.position.set(x, y + h / 2, z);
      b.rotation.y = ry;
      addMesh(b, boxGeo(w, h, d), wrap, 0, 0, 0, { cast: true });
      addMesh(b, boxGeo(w + 0.05, h * 0.2, d + 0.05), wrap, 0, h * 0.42, 0, { cast: false });
      addMesh(b, boxGeo(0.1, h + 0.03, d + 0.08), ribbon, 0, 0, 0, { cast: false });
      addMesh(b, boxGeo(w + 0.08, h + 0.03, 0.1), ribbon, 0, 0, 0, { cast: false });
      addMesh(b, boxGeo(w + 0.07, 0.05, 0.13), ribbon, 0, h * 0.53, 0, { cast: false });
      addMesh(b, boxGeo(0.13, 0.05, d + 0.07), ribbon, 0, h * 0.53, 0, { cast: false });
      for (const side of [-1, 1]) {
        addMesh(b, sphereGeo(0.11, 8, 6), ribbon, side * 0.12, h * 0.6, 0, { cast: false, scale: [1.3, 0.55, 0.85], rz: side * 0.45 });
      }
      addMesh(b, sphereGeo(0.065, 6, 4), ribbon, 0, h * 0.6, 0, { cast: false });
      g.add(b);
    }
    addGift(-0.42, 0, 0.05, 0.64, 0.52, 0.6, 0.14, wraps.red, ribbonGold);
    addGift(0.26, 0, 0.1, 0.56, 0.44, 0.54, -0.2, wraps.green, ribbonGold);
    addGift(-0.06, 0, 0.5, 0.46, 0.36, 0.44, 0.32, wraps.pink, ribbonCream);
    addGift(0.78, 0, 0.2, 0.44, 0.32, 0.42, -0.36, wraps.cream, wraps.red);
    addGift(-0.32, 0.52, 0.04, 0.46, 0.36, 0.42, -0.12, wraps.gold, wraps.red);
    addGift(0.26, 0.44, 0.08, 0.4, 0.3, 0.38, 0.25, wraps.blue, ribbonCream);
    addGift(-0.3, 0.88, 0.05, 0.34, 0.27, 0.32, 0.38, wraps.blue, ribbonGold);
    // Salju di sela kado & dasar tumpukan.
    addSnowBlob(g, -0.72, 0.05, 0.42, 0.3, 0.09, 0.24);
    addSnowBlob(g, 0.5, 0.05, 0.48, 0.28, 0.08, 0.22);
    addSnowBlob(g, 0.02, 0.05, 0.68, 0.26, 0.08, 0.2);
    xmasDecorInfo.giftCount = 7;
  }

  if (christmasOn) {
    buildChristmasTree(xmasStatic);
    buildGiftPile(xmasStatic);
    xmasDecorInfo.gateLights = buildGateFairyLights();
  }

  doorPivots.left.userData.dynamic = true;
  doorPivots.right.userData.dynamic = true;
  lanterns.forEach((l) => { l.root.userData.dynamic = true; });
  windmillBlades.userData.dynamic = true;
  buntingFlags.forEach((flag) => { flag.userData.dynamic = true; });
  fountainWater.forEach((drop) => { drop.userData.dynamic = true; });
  spill.userData.dynamic = true;
  innerSpill.userData.dynamic = true;
  mergeStaticMeshes([gate, town, groundGroup, foreground, windmill, xmasStatic]);

  // ── Lampu hias Natal: 1 InstancedMesh bola + 1 Points glow (kelap-kelip) ──
  function createFairySystem() {
    if (!fairyBulbs.length) return null;
    const count = fairyBulbs.length;
    const bulbs = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.065, 6, 4),
      new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
      count,
    );
    bulbs.frustumCulled = false;
    const dummy = new THREE.Object3D();
    const tmpColor = new THREE.Color();
    const glowPos = new Float32Array(count * 3);
    const glowCol = new Float32Array(count * 3);
    const glowPhase = new Float32Array(count);
    const glowSpeed = new Float32Array(count);
    const glowSize = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      const b = fairyBulbs[i];
      dummy.position.set(b.x, b.y, b.z);
      dummy.scale.setScalar(b.size / 0.065);
      dummy.updateMatrix();
      bulbs.setMatrixAt(i, dummy.matrix);
      bulbs.setColorAt(i, b.color);
      glowPos[i * 3] = b.x;
      glowPos[i * 3 + 1] = b.y;
      glowPos[i * 3 + 2] = b.z;
      glowCol[i * 3] = b.sr;
      glowCol[i * 3 + 1] = b.sg;
      glowCol[i * 3 + 2] = b.sb;
      glowPhase[i] = b.phase;
      glowSpeed[i] = b.speed;
      glowSize[i] = b.glow;
    }
    bulbs.instanceMatrix.needsUpdate = true;
    if (bulbs.instanceColor) bulbs.instanceColor.needsUpdate = true;
    scene.add(bulbs);
    const glowGeo = new THREE.BufferGeometry();
    glowGeo.setAttribute('position', new THREE.BufferAttribute(glowPos, 3));
    glowGeo.setAttribute('aColor', new THREE.BufferAttribute(glowCol, 3));
    glowGeo.setAttribute('aPhase', new THREE.BufferAttribute(glowPhase, 1));
    glowGeo.setAttribute('aSpeed', new THREE.BufferAttribute(glowSpeed, 1));
    glowGeo.setAttribute('aSize', new THREE.BufferAttribute(glowSize, 1));
    const glowMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uScale: { value: 1080 * 0.5 * (preview ? 0.72 : 0.85) },
      },
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        uniform float uTime;
        uniform float uScale;
        attribute vec3 aColor;
        attribute float aPhase;
        attribute float aSpeed;
        attribute float aSize;
        varying vec3 vColor;
        varying float vGlow;
        void main() {
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          float tw = 0.5 + 0.5 * sin(uTime * aSpeed + aPhase);
          vGlow = 0.2 + 0.8 * pow(tw, 1.5);
          vColor = aColor;
          float depth = max(0.8, -mvPosition.z);
          gl_PointSize = clamp(aSize * uScale / depth, 4.0, 140.0);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vGlow;
        void main() {
          vec2 c = gl_PointCoord - vec2(0.5);
          float d = length(c);
          float halo = smoothstep(0.5, 0.0, d);
          float core = smoothstep(0.22, 0.0, d);
          float a = (halo * halo * 0.5 + core * 0.55) * vGlow;
          if (a < 0.01) discard;
          gl_FragColor = vec4(vColor * (0.9 + core * 0.3), a);
        }
      `,
    });
    const glows = new THREE.Points(glowGeo, glowMat);
    glows.frustumCulled = false;
    glows.renderOrder = 4;
    scene.add(glows);
    return { bulbs, glows, glowMat, count };
  }

  // ── Rusa Sinterklas (reindeer) di samping Pak Mayor — idle beranimasi ────
  function addReindeerLimb(parent, from, to, rFrom, rTo, material, radial = 8) {
    const dir = new THREE.Vector3().subVectors(to, from);
    const len = dir.length();
    const m = new THREE.Mesh(cylGeo(rTo, rFrom, len, radial), material);
    m.position.copy(from).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    m.castShadow = true;
    parent.add(m);
    return m;
  }

  function buildReindeer() {
    const root = new THREE.Group();
    root.position.set(REINDEER_POS.x, 0, REINDEER_POS.z);
    root.rotation.y = REINDEER_POS.rotY;
    root.scale.setScalar(1.0);
    scene.add(root);

    const fur = mat(0x9a5a33, { roughness: 0.86 });
    const furDark = mat(0x7a4426, { roughness: 0.88 });
    const furLight = mat(0xf0d3a6, { roughness: 0.85 });
    const hoofMat = mat(0x33251e, { roughness: 0.6 });
    const antlerMat = mat(0xe3c08c, { roughness: 0.8 });
    const earInnerMat = mat(0xf3a7a7, { roughness: 0.8 });
    const eyeMat = mat(0x141019, { roughness: 0.25 });
    const collarMat = mat(0xd53245, { roughness: 0.65 });
    const bellMat = mat(0xffd15a, { roughness: 0.32, metalness: 0.6, emissive: 0x5a3600, emissiveIntensity: 0.4 });
    const noseMat = new THREE.MeshStandardMaterial({ color: 0xff3a4b, emissive: 0xff1f36, emissiveIntensity: 1.7, roughness: 0.35 });
    const antlerLightMat = new THREE.MeshBasicMaterial({ color: 0xffe38a, toneMapped: false });

    // Bayangan kontak.
    const shadow = makeBlobShadow(1.2, 0.68, 0.34);
    shadow.position.set(0.04, 0.03, 0);
    root.add(shadow);

    // Badan (ikon grup untuk napas & bob halus).
    const body = new THREE.Group();
    root.add(body);
    const torso = addMesh(body, sphereGeo(1, 18, 12), fur, 0, 1.28, 0, { scale: [0.66, 0.46, 0.44] });
    addMesh(body, sphereGeo(1, 12, 8), furLight, 0.44, 1.22, 0, { scale: [0.26, 0.34, 0.33], cast: false });
    addMesh(body, sphereGeo(1, 10, 6), furDark, -0.18, 1.58, 0, { scale: [0.42, 0.16, 0.28], cast: false });

    // Leher + kepala (satu pivot untuk idle: menoleh, mengangguk, mengendus).
    const neckPivot = new THREE.Group();
    neckPivot.position.set(0.42, 1.5, 0);
    body.add(neckPivot);
    addReindeerLimb(neckPivot, new THREE.Vector3(0, -0.1, 0), new THREE.Vector3(0.3, 0.5, 0), 0.25, 0.2, fur);
    // Kalung merah + lonceng emas.
    addReindeerLimb(neckPivot, new THREE.Vector3(0.05, 0.0, 0), new THREE.Vector3(0.16, 0.21, 0), 0.272, 0.255, collarMat);
    addMesh(neckPivot, sphereGeo(0.105, 10, 8), bellMat, 0.3, -0.02, 0.14, { cast: false });
    addMesh(neckPivot, sphereGeo(0.05, 6, 4), mat(0x3a2a12, { roughness: 0.6 }), 0.34, -0.12, 0.16, { cast: false });

    const head = new THREE.Group();
    head.position.set(0.36, 0.56, 0);
    neckPivot.add(head);
    addMesh(head, sphereGeo(1, 14, 10), fur, 0, 0, 0, { scale: [0.36, 0.32, 0.32] });
    addMesh(head, sphereGeo(1, 10, 6), furDark, 0.02, 0.2, 0, { scale: [0.19, 0.1, 0.22], cast: false });
    addMesh(head, sphereGeo(1, 12, 8), furLight, 0.3, -0.09, 0, { scale: [0.22, 0.17, 0.19], cast: false });
    // Hidung merah menyala (Rudolph) + glow.
    addMesh(head, sphereGeo(0.125, 10, 8), noseMat, 0.5, -0.07, 0, { cast: false });
    const noseGlowMat = new THREE.SpriteMaterial({ map: glowTex, color: 0xff3b4d, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false });
    const noseGlow = new THREE.Sprite(noseGlowMat);
    noseGlow.scale.set(1.05, 1.05, 1);
    noseGlow.position.set(0.54, -0.07, 0.02);
    head.add(noseGlow);
    // Mata + kilau.
    const eyes = new THREE.Group();
    head.add(eyes);
    for (const side of [-1, 1]) {
      addMesh(eyes, sphereGeo(0.062, 10, 8), eyeMat, 0.17, 0.08, side * 0.245, { cast: false });
      addMesh(eyes, sphereGeo(0.022, 6, 4), basic(0xffffff), 0.205, 0.105, side * 0.283, { cast: false });
    }
    // Telinga (bergerak-gerak).
    const ears = [];
    for (const side of [-1, 1]) {
      const ear = new THREE.Group();
      ear.position.set(-0.04, 0.25, side * 0.24);
      ear.rotation.x = side * 0.5;
      ear.rotation.z = -0.25;
      addMesh(ear, sphereGeo(1, 8, 6), fur, 0, 0.12, 0, { cast: false, scale: [0.075, 0.17, 0.1] });
      addMesh(ear, sphereGeo(1, 6, 4), earInnerMat, 0.03, 0.11, 0, { cast: false, scale: [0.04, 0.12, 0.065] });
      head.add(ear);
      ears.push({ group: ear, side, baseX: ear.rotation.x, baseZ: ear.rotation.z });
    }
    // Tanduk bercabang + lampu kecil berkelap-kelip di ujungnya.
    for (const side of [-1, 1]) {
      const s = side;
      const p0 = new THREE.Vector3(0.0, 0.27, s * 0.13);
      const p1 = new THREE.Vector3(-0.02, 0.62, s * 0.31);
      const p2 = new THREE.Vector3(-0.13, 0.92, s * 0.43);
      const p3 = new THREE.Vector3(-0.26, 1.14, s * 0.37);
      const t0 = new THREE.Vector3(0.2, 0.5, s * 0.24);
      const t1 = new THREE.Vector3(0.22, 0.88, s * 0.37);
      const t2 = new THREE.Vector3(0.05, 1.09, s * 0.55);
      addReindeerLimb(head, p0, p1, 0.078, 0.062, antlerMat);
      addReindeerLimb(head, p1, p2, 0.062, 0.048, antlerMat);
      addReindeerLimb(head, p2, p3, 0.048, 0.034, antlerMat);
      addReindeerLimb(head, p0.clone(), t0, 0.052, 0.034, antlerMat);
      addReindeerLimb(head, p1.clone(), t1, 0.056, 0.036, antlerMat);
      addReindeerLimb(head, p2.clone(), t2, 0.048, 0.032, antlerMat);
      addMesh(head, sphereGeo(0.06, 6, 4), antlerLightMat, p3.x, p3.y + 0.03, p3.z, { cast: false });
      addMesh(head, sphereGeo(0.054, 6, 4), antlerLightMat, t1.x, t1.y + 0.025, t1.z, { cast: false });
      addMesh(head, sphereGeo(0.054, 6, 4), antlerLightMat, t2.x, t2.y + 0.025, t2.z, { cast: false });
    }

    // Empat kaki (pivot di pinggul untuk gerakan mencakar).
    const legs = {};
    for (const [name, x, z] of [['fl', 0.4, 0.25], ['fr', 0.4, -0.25], ['bl', -0.42, 0.25], ['br', -0.42, -0.25]]) {
      const leg = new THREE.Group();
      leg.position.set(x, 0.95, z);
      body.add(leg);
      addMesh(leg, capsuleGeo(0.075, 0.55, 3, 6), fur, 0, -0.4, 0, { cast: true });
      addMesh(leg, cylGeo(0.085, 0.1, 0.14, 6), hoofMat, 0, -0.84, 0.02, { cast: false });
      legs[name] = leg;
    }

    // Ekor berjumbai (bergoyang).
    const tail = new THREE.Group();
    tail.position.set(-0.65, 1.44, 0);
    body.add(tail);
    addMesh(tail, sphereGeo(1, 8, 6), furLight, -0.06, 0.04, 0, { cast: false, scale: [0.11, 0.16, 0.1] });
    addMesh(tail, sphereGeo(1, 6, 4), fur, -0.04, 0, 0, { cast: false, scale: [0.1, 0.1, 0.085] });

    return { root, body, torso, neckPivot, head, eyes, ears, tail, legs, noseMat, noseGlow, noseGlowMat, antlerLightMat };
  }

  const fairySystem = christmasOn ? createFairySystem() : null;
  const xmasReindeer = christmasOn ? buildReindeer() : null;

  // ── Pak Mayor 3D ──────────────────────────────────────────────────────────

  const MAYOR_HOME = { x: -4.55, y: 0, z: 2.08, rotY: 0.16, scale: 1.06 };
  const MAYOR_SHADOW_HOME = { x: -4.6, y: 0.03, z: 2.3 };
  const mayorRoot = new THREE.Group();
  mayorRoot.position.set(MAYOR_HOME.x, MAYOR_HOME.y, MAYOR_HOME.z);
  mayorRoot.rotation.y = MAYOR_HOME.rotY;
  mayorRoot.scale.setScalar(MAYOR_HOME.scale);
  scene.add(mayorRoot);

  const mayorShadow = makeBlobShadow(1.5, 1.05, 0.38);
  mayorShadow.position.set(MAYOR_SHADOW_HOME.x, MAYOR_SHADOW_HOME.y, MAYOR_SHADOW_HOME.z);
  scene.add(mayorShadow);

  const mouthGroups = {};
  const mayor = buildMayor(mayorRoot);

  function buildMayor(root) {
    const skin = 0xf6c495;
    const skinShade = 0xe9aa78;
    // Tema Natal: jas Sinterklas merah, celana merah tua, selempang & dasi hijau.
    const uniform = christmasOn ? 0xc92836 : 0x2c4388;
    const uniformDark = christmasOn ? 0x8c1b27 : 0x1e2e62;
    const gold = goldMat;
    const cream = 0xfff5e3;
    const dark = 0x1a1f44;
    const capNavy = 0x1f326d;
    const sashColor = christmasOn ? 0x1c8a4c : 0xe0454f;
    const bowColor = christmasOn ? 0x1c8a4c : 0xe34952;
    const santaRedMat = mat(0xd42a38, { roughness: 0.82 });
    const santaFurMat = new THREE.MeshStandardMaterial({
      color: 0xfbfdff,
      roughness: 0.95,
      metalness: 0,
      emissive: 0x1c2942,
      emissiveIntensity: 0.14,
    });
    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    // Kaki & sepatu
    for (const side of [-1, 1]) {
      addMesh(root, capsuleGeo(0.22, 0.42, 4, 10), mat(uniformDark, { roughness: 0.86 }), side * 0.42, 0.5, 0.02, { cast: true });
      addMesh(root, sphereGeo(0.32, 14, 10), mat(0x1b2854, { roughness: 0.7 }), side * 0.45, 0.15, 0.14, { cast: true, scale: [1.06, 0.55, 1.35] });
      addMesh(root, boxGeo(0.52, 0.07, 0.78, 4), mat(dark, { roughness: 0.8 }), side * 0.45, 0.045, 0.16, { cast: false });
    }

    // Badan (perut bulat)
    const belly = addMesh(bodyGroup, sphereGeo(1, 32, 24), mat(uniform, { roughness: 0.82 }), 0, 1.58, 0, { cast: true, scale: [1.03, 1.27, 0.9] });

    // Kemeja V & dasi kupu-kupu
    const shirtShape = new THREE.Shape();
    shirtShape.moveTo(-0.36, 0.34);
    shirtShape.lineTo(0, -0.34);
    shirtShape.lineTo(0.36, 0.34);
    shirtShape.closePath();
    addMesh(bodyGroup, new THREE.ShapeGeometry(shirtShape), mat(cream, { roughness: 0.85, side: THREE.DoubleSide }), 0, 2.5, 0.72, { cast: false, rx: -0.12 });
    // Dasi kupu-kupu (dua sayap kerucut mengarah ke tengah)
    for (const side of [-1, 1]) {
      const wing = addMesh(bodyGroup, coneGeo(0.17, 0.34, 6), mat(bowColor, { roughness: 0.72 }), side * 0.17, 2.42, 0.84, { cast: false, scale: [1, 1, 0.55] });
      wing.rotation.z = side * Math.PI / 2;
    }
    addMesh(bodyGroup, sphereGeo(0.1, 12, 10), mat(bowColor, { roughness: 0.7 }), 0, 2.42, 0.875, { cast: false, scale: [1, 1, 0.75] });

    // Selempang MAYOR (miring dari bahu kiri ke pinggul kanan)
    const sash = new THREE.Group();
    sash.position.set(0.04, 1.82, 0.86);
    sash.rotation.z = 0.72;
    addMesh(sash, boxGeo(0.36, 2.32, 0.07), mat(sashColor, { roughness: 0.75 }), 0, 0, 0, { cast: false });
    addMesh(sash, boxGeo(0.045, 2.32, 0.085), gold, -0.18, 0, 0.01, { cast: false });
    addMesh(sash, boxGeo(0.045, 2.32, 0.085), gold, 0.18, 0, 0.01, { cast: false });
    const sashLabel = addMesh(sash, planeGeo(0.46, 0.18), new THREE.MeshBasicMaterial({ map: sashTextTex, transparent: true, depthWrite: false }), 0, 0.05, 0.055, { cast: false });
    sashLabel.renderOrder = 2;
    bodyGroup.add(sash);

    // Lencana bintang emas
    addMesh(bodyGroup, cylGeo(0.2, 0.2, 0.07, 20), gold, -0.45, 2.05, 0.81, { cast: false, rx: Math.PI / 2, rz: 0.12 });
    const badgeStar = addMesh(bodyGroup, makeStarGeometry(0.14, 0.062, 0.045), mat(0x1c2b5e, { roughness: 0.5 }), -0.45, 2.05, 0.855, { cast: false });
    badgeStar.rotation.z = 0.12;

    // Sabuk & gesper
    const belt = addMesh(bodyGroup, new THREE.TorusGeometry(0.83, 0.09, 10, 32), mat(0x151b3c, { roughness: 0.75 }), 0, 1.0, 0.04, { cast: false, rx: Math.PI / 2, scale: [1.09, 0.93, 1] });
    belt.scale.set(1.09, 0.93, 1.8);
    addMesh(bodyGroup, boxGeo(0.36, 0.28, 0.12), gold, 0, 0.99, 0.88, { cast: false });
    addMesh(bodyGroup, boxGeo(0.18, 0.13, 0.14), mat(0x1a2552, { roughness: 0.6 }), 0, 0.99, 0.9, { cast: false });

    // Epaulet emas
    for (const side of [-1, 1]) {
      addMesh(bodyGroup, boxGeo(0.48, 0.15, 0.58), gold, side * 0.82, 2.55, 0.02, { cast: false, rz: side * 0.2 });
      addMesh(bodyGroup, boxGeo(0.34, 0.06, 0.4), mat(0xb77a1e, { roughness: 0.5, metalness: 0.4 }), side * 0.84, 2.62, 0.02, { cast: false, rz: side * 0.2 });
    }

    if (christmasOn) {
      // Kerah bulu putih & ujung mantel Sinterklas.
      addMesh(bodyGroup, new THREE.TorusGeometry(0.62, 0.14, 10, 28), santaFurMat, 0, 2.6, 0.08, { cast: false, rx: Math.PI / 2, scale: [1.12, 0.95, 1] });
      addMesh(bodyGroup, new THREE.TorusGeometry(0.56, 0.125, 10, 28), santaFurMat, 0, 0.5, 0.02, { cast: false, rx: Math.PI / 2, scale: [1.08, 1.02, 1] });
      // Kancing emas di sisi kiri dada.
      for (const by of [1.18, 1.5, 1.82]) {
        const dy = (by - 1.58) / 1.27;
        const bz = 0.9 * Math.sqrt(Math.max(0.05, 1 - dy * dy)) + 0.02;
        addMesh(bodyGroup, sphereGeo(0.07, 10, 8), gold, 0.34, by, bz, { cast: false, scale: [1, 1, 0.6] });
      }
    }

    // ── Kepala ──
    const head = new THREE.Group();
    head.position.set(0, 2.78, 0);
    root.add(head);

    // Leher
    addMesh(head, cylGeo(0.32, 0.36, 0.34, 16), mat(skinShade, { roughness: 0.85 }), 0, 0.02, 0, { cast: false });

    const face = addMesh(head, sphereGeo(0.86, 32, 24), mat(skin, { roughness: 0.78 }), 0, 0.72, 0.02, { cast: true, scale: [1, 0.94, 0.94] });
    // Telinga
    for (const side of [-1, 1]) {
      addMesh(head, sphereGeo(0.22, 14, 12), mat(skinShade, { roughness: 0.82 }), side * 0.86, 0.68, 0.02, { cast: false, scale: [0.7, 1, 0.7] });
      addMesh(head, sphereGeo(0.11, 10, 8), mat(0xd99364, { roughness: 0.85 }), side * 0.92, 0.68, 0.06, { cast: false, scale: [0.45, 0.75, 0.45] });
    }
    // Cambang (saat tema Natal: putih & lebih tebal).
    for (const side of [-1, 1]) {
      addMesh(
        head,
        sphereGeo(0.22, 12, 10),
        christmasOn ? santaFurMat : mat(0xc7c5da, { roughness: 0.9 }),
        side * (christmasOn ? 0.76 : 0.8),
        christmasOn ? 0.84 : 0.86,
        0.25,
        { cast: false, scale: christmasOn ? [0.64, 1.28, 0.84] : [0.55, 1.15, 0.75], rz: side * 0.2 },
      );
    }

    // Pipi
    for (const side of [-1, 1]) {
      addMesh(head, sphereGeo(0.2, 14, 10), new THREE.MeshStandardMaterial({ color: 0xf28b7c, transparent: true, opacity: 0.5, roughness: 0.9, depthWrite: false }), side * 0.5, 0.46, 0.67, { cast: false, scale: [1, 0.62, 0.25] });
    }

    // Hidung
    addMesh(head, sphereGeo(0.24, 18, 14), mat(0xefae7c, { roughness: 0.75 }), 0, 0.58, 0.78, { cast: false, scale: [1, 0.9, 1.05] });
    addMesh(head, sphereGeo(0.06, 8, 6), mat(0xffd9b4, { roughness: 0.6 }), -0.07, 0.66, 0.98, { cast: false, scale: [1, 0.6, 0.5] });

    // Kumis: saat tema Natal berubah putih & lebih lebat dengan ujung melengkung ke atas.
    const mustacheMat = christmasOn ? santaFurMat : mat(0x332a45, { roughness: 0.8 });
    if (christmasOn) {
      for (const side of [-1, 1]) {
        addMesh(head, sphereGeo(0.26, 16, 12), mustacheMat, side * 0.27, 0.42, 0.83, { cast: false, scale: [1.3, 0.62, 0.55], rz: side * 0.22 });
        addMesh(head, sphereGeo(0.12, 12, 8), mustacheMat, side * 0.47, 0.47, 0.8, { cast: false, scale: [0.95, 0.55, 0.5], rz: side * 0.2 });
        addMesh(head, sphereGeo(0.17, 14, 10), mustacheMat, side * 0.58, 0.39, 0.75, { cast: false, scale: [1.05, 0.58, 0.52], rz: side * 0.5 });
        addMesh(head, sphereGeo(0.13, 12, 10), mustacheMat, side * 0.79, 0.47, 0.65, { cast: false, scale: [0.72, 0.9, 0.52], rz: side * 0.15 });
      }
      addMesh(head, sphereGeo(0.13, 12, 8), mustacheMat, 0, 0.45, 0.87, { cast: false, scale: [1.1, 0.62, 0.5] });
    } else {
      for (const side of [-1, 1]) {
        addMesh(head, sphereGeo(0.25, 16, 12), mustacheMat, side * 0.27, 0.4, 0.79, { cast: false, scale: [1.18, 0.46, 0.5], rz: side * 0.28 });
        addMesh(head, sphereGeo(0.15, 12, 10), mustacheMat, side * 0.55, 0.37, 0.74, { cast: false, scale: [0.95, 0.42, 0.48], rz: side * 0.55 });
      }
      addMesh(head, sphereGeo(0.13, 10, 8), mustacheMat, 0, 0.43, 0.86, { cast: false, scale: [1.1, 0.55, 0.5] });
    }

    // Jenggot Sinterklas: putih & tebal (hanya saat tema Natal).
    const beardGroup = new THREE.Group();
    beardGroup.visible = christmasOn;
    head.add(beardGroup);
    if (christmasOn) {
      // Massa utama di bawah dagu, menjulur sedikit ke depan mengikuti lekuk dada.
      addMesh(beardGroup, sphereGeo(1, 18, 12), santaFurMat, 0, -0.16, 0.56, { cast: false, scale: [0.5, 0.37, 0.38] });
      addMesh(beardGroup, sphereGeo(1, 16, 12), santaFurMat, 0, -0.42, 0.62, { cast: false, scale: [0.31, 0.29, 0.3] });
      addMesh(beardGroup, sphereGeo(1, 14, 10), santaFurMat, 0, -0.14, 0.72, { cast: false, scale: [0.24, 0.17, 0.2] });
      for (const side of [-1, 1]) {
        // Cambang & pipi berbulu lebat menyambung ke kumis.
        addMesh(beardGroup, sphereGeo(1, 16, 12), santaFurMat, side * 0.46, 0.1, 0.5, { cast: false, scale: [0.27, 0.37, 0.33] });
        addMesh(beardGroup, sphereGeo(1, 16, 12), santaFurMat, side * 0.38, -0.22, 0.56, { cast: false, scale: [0.25, 0.31, 0.31] });
        addMesh(beardGroup, sphereGeo(1, 16, 12), santaFurMat, side * 0.68, 0.3, 0.32, { cast: false, scale: [0.22, 0.32, 0.3] });
        addMesh(beardGroup, sphereGeo(1, 14, 10), santaFurMat, side * 0.58, 0.16, 0.52, { cast: false, scale: [0.22, 0.28, 0.26] });
        addMesh(beardGroup, sphereGeo(1, 12, 8), santaFurMat, side * 0.21, -0.4, 0.62, { cast: false, scale: [0.24, 0.25, 0.26] });
      }
    }

    // Mata
    const eyeOpen = new THREE.Group();
    eyeOpen.position.set(0, 0.86, 0);
    head.add(eyeOpen);
    const pupilMat = mat(0x1a2148, { roughness: 0.35 });
    const eyeWhiteMat = mat(0xfffbf2, { roughness: 0.35 });
    for (const side of [-1, 1]) {
      addMesh(eyeOpen, sphereGeo(0.2, 16, 12), eyeWhiteMat, side * 0.32, 0, 0.72, { cast: false, scale: [1, 1.08, 0.48] });
    }
    const pupils = new THREE.Group();
    eyeOpen.add(pupils);
    for (const side of [-1, 1]) {
      addMesh(pupils, sphereGeo(0.09, 12, 10), pupilMat, side * 0.32, 0, 0.84, { cast: false, scale: [1, 1, 0.5] });
      addMesh(pupils, sphereGeo(0.028, 8, 6), basic(0xffffff), side * 0.32 - 0.028, 0.03, 0.885, { cast: false });
    }
    const eyesHappy = new THREE.Group();
    head.add(eyesHappy);
    for (const side of [-1, 1]) {
      addMesh(eyesHappy, new THREE.TorusGeometry(0.17, 0.045, 8, 20, Math.PI), pupilMat, side * 0.32, 0.84, 0.84, { cast: false, rx: -0.08 });
    }
    eyesHappy.visible = false;

    // Alis
    const browL = new THREE.Group();
    const browR = new THREE.Group();
    browL.position.set(-0.32, 1.1, 0.8);
    browR.position.set(0.32, 1.1, 0.8);
    head.add(browL, browR);
    for (const [grp, side] of [[browL, -1], [browR, 1]]) {
      const bar = addMesh(
        grp,
        capsuleGeo(christmasOn ? 0.07 : 0.056, christmasOn ? 0.3 : 0.26, 4, 8),
        christmasOn ? mat(0xf1f4fd, { roughness: 0.92 }) : mustacheMat,
        0,
        0,
        0,
        { cast: false },
      );
      bar.rotation.z = Math.PI / 2;
      bar.rotation.y = -side * 0.2;
    }

    // Mulut-mulut
    const mouths = new THREE.Group();
    mouthGroups.mouths = mouths;
    head.add(mouths);
    const mouthSmile = addMesh(mouths, new THREE.TorusGeometry(0.13, 0.04, 8, 18, Math.PI), pupilMat, 0, 0.24, 0.84, { cast: false, rz: Math.PI, rx: -0.08 });
    const mouthFlat = addMesh(mouths, capsuleGeo(0.042, 0.18, 4, 8), pupilMat, 0, 0.21, 0.85, { cast: false, rz: Math.PI / 2, rx: -0.08 });
    const mouthFrown = addMesh(mouths, new THREE.TorusGeometry(0.11, 0.042, 8, 18, Math.PI), pupilMat, 0, 0.18, 0.85, { cast: false, rx: -0.08 });
    const mouthOpenHappy = new THREE.Group();
    addMesh(mouthOpenHappy, sphereGeo(0.19, 16, 12), mat(0x6e1d30, { roughness: 0.7 }), 0, 0.17, 0.76, { cast: false, scale: [1.05, 0.82, 0.55] });
    addMesh(mouthOpenHappy, sphereGeo(0.1, 12, 8), mat(0xff8494, { roughness: 0.7 }), 0, 0.12, 0.86, { cast: false, scale: [1.1, 0.5, 0.4] });
    mouths.add(mouthOpenHappy);
    const mouthOpenAngry = new THREE.Group();
    addMesh(mouthOpenAngry, sphereGeo(0.21, 16, 12), mat(0x611a27, { roughness: 0.7 }), 0, 0.15, 0.76, { cast: false, scale: [1, 0.95, 0.55] });
    addMesh(mouthOpenAngry, sphereGeo(0.1, 12, 8), mat(0xff8494, { roughness: 0.7 }), 0, 0.09, 0.86, { cast: false, scale: [1.15, 0.5, 0.4] });
    addMesh(mouthOpenAngry, boxGeo(0.26, 0.055, 0.04), mat(0xfff5e3, { roughness: 0.6 }), 0, 0.27, 0.87, { cast: false });
    mouths.add(mouthOpenAngry);
    // Mulut bicara: grup sendiri supaya tinggi buka-tutupnya bisa dianimasikan per suku kata.
    const mouthTalk = new THREE.Group();
    mouthTalk.position.set(0, 0.19, 0.83);
    addMesh(mouthTalk, sphereGeo(0.17, 16, 12), mat(0x5f1828, { roughness: 0.7 }), 0, 0, 0, { cast: false, scale: [1.12, 0.9, 0.52] });
    addMesh(mouthTalk, sphereGeo(0.09, 12, 8), mat(0xff8795, { roughness: 0.7 }), 0, -0.065, 0.055, { cast: false, scale: [1.05, 0.5, 0.4] });
    addMesh(mouthTalk, boxGeo(0.22, 0.048, 0.035), mat(0xfff5e3, { roughness: 0.6 }), 0, 0.075, 0.075, { cast: false });
    mouths.add(mouthTalk);
    mouthGroups.smile = mouthSmile;
    mouthGroups.flat = mouthFlat;
    mouthGroups.frown = mouthFrown;
    mouthGroups.happy = mouthOpenHappy;
    mouthGroups.angry = mouthOpenAngry;
    mouthGroups.talk = mouthTalk;

    // Topi mayor
    const capGroup = new THREE.Group();
    capGroup.position.set(0, 0, 0);
    capGroup.visible = !christmasOn;
    head.add(capGroup);
    addMesh(capGroup, cylGeo(0.86, 0.9, 0.34, 28), mat(capNavy, { roughness: 0.78 }), 0, 1.35, 0.02, { cast: true });
    addMesh(capGroup, cylGeo(0.895, 0.9, 0.11, 28), gold, 0, 1.22, 0.02, { cast: false });
    addMesh(capGroup, sphereGeo(0.92, 28, 18), mat(capNavy, { roughness: 0.78 }), 0, 1.58, -0.04, { cast: true, scale: [1, 0.58, 1] });
    // Visor
    const visor = addMesh(capGroup, sphereGeo(0.78, 24, 12), mat(0x121a40, { roughness: 0.55 }), 0, 1.27, 0.64, { cast: false, scale: [1, 0.11, 0.62] });
    visor.rotation.x = 0.24;
    // Emblem topi
    addMesh(capGroup, cylGeo(0.21, 0.21, 0.08, 22), gold, 0, 1.6, 0.87, { cast: false, rx: Math.PI / 2 });
    addMesh(capGroup, cylGeo(0.14, 0.14, 0.09, 22), mat(0x1c2b5e, { roughness: 0.5 }), 0, 1.6, 0.885, { cast: false, rx: Math.PI / 2 });
    const capStar = addMesh(capGroup, makeStarGeometry(0.1, 0.045, 0.04), gold, 0, 1.6, 0.915, { cast: false });

    // Topi Sinterklas (menggantikan topi mayor saat tema Natal): brim bulu putih tebal,
    // kerucut merah lentur yang melengkung ke samping, dan pom-pom putih di ujungnya.
    const santaHat = new THREE.Group();
    santaHat.position.set(0, 1.33, 0.02);
    santaHat.visible = christmasOn;
    head.add(santaHat);
    if (christmasOn) {
      // Brim bulu putih tebal (torus pipih) + gulungan bulu bagian dalam.
      const brim = addMesh(santaHat, new THREE.TorusGeometry(0.68, 0.18, 12, 36), santaFurMat, 0, 0, 0, { cast: false, rx: Math.PI / 2 });
      brim.scale.set(1.05, 1.05, 0.95);
      addMesh(santaHat, cylGeo(0.64, 0.69, 0.24, 30), santaFurMat, 0, 0.03, 0, { cast: false });
      // Kerucut merah melengkung: tiap vertex ditekuk makin besar mendekati ujung.
      const crown = new THREE.Group();
      crown.position.set(0, 0.05, 0);
      santaHat.add(crown);
      const coneH = 1.02;
      const bendX = 0.6;
      const bendZ = 0.14;
      const droopY = 0.28;
      const hatGeo = new THREE.ConeGeometry(0.63, coneH, 30, 20, false);
      hatGeo.translate(0, coneH / 2, 0);
      const hp = hatGeo.attributes.position;
      for (let i = 0; i < hp.count; i += 1) {
        const y = hp.getY(i);
        const t = clamp(y / coneH, 0, 1);
        const bend = Math.pow(t, 2.35);
        hp.setX(i, hp.getX(i) + bendX * bend);
        hp.setY(i, y - droopY * Math.pow(t, 3.2));
        hp.setZ(i, hp.getZ(i) + bendZ * bend);
      }
      hatGeo.computeVertexNormals();
      addMesh(crown, hatGeo, santaRedMat, 0, 0, 0, { cast: false });
      // Lipatan bulu tipis di pangkal kerucut agar transisi ke brim mulus.
      addMesh(crown, new THREE.TorusGeometry(0.62, 0.08, 10, 32), santaFurMat, 0, 0.02, 0, { cast: false, rx: Math.PI / 2 });
      // Pom-pom putih di ujung topi yang melengkung.
      addMesh(crown, sphereGeo(0.21, 18, 14), santaFurMat, bendX + 0.03, coneH - droopY - 0.01, bendZ + 0.02, { cast: false });
    }

    // Kacamata hitam keren untuk Pesta Raya (hanya tampil saat naik panggung).
    const sunglasses = new THREE.Group();
    sunglasses.position.set(0, 0.86, 0);
    sunglasses.visible = false;
    head.add(sunglasses);
    const lensMat = new THREE.MeshStandardMaterial({ color: 0x0b0c15, roughness: 0.14, metalness: 0.6, emissive: 0x0a1024, emissiveIntensity: 0.4 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x05060b, roughness: 0.35, metalness: 0.65 });
    for (const side of [-1, 1]) {
      addMesh(sunglasses, sphereGeo(0.24, 18, 12), lensMat, side * 0.33, 0, 0.95, { cast: false, scale: [1.16, 0.76, 0.32] });
      addMesh(sunglasses, boxGeo(0.04, 0.09, 0.07), frameMat, side * 0.655, 0.02, 0.92, { cast: false });
      addMesh(sunglasses, boxGeo(0.04, 0.055, 0.5), frameMat, side * 0.68, 0.045, 0.68, { cast: false });
      addMesh(sunglasses, boxGeo(0.5, 0.035, 0.045), frameMat, side * 0.33, 0.185, 0.97, { cast: false });
      // Kilau kaca.
      addMesh(sunglasses, boxGeo(0.05, 0.21, 0.015), basic(0xbfe9ff, { transparent: true, opacity: 0.5 }), side * 0.33 - 0.07, 0.03, 1.033, { cast: false, rz: -0.55 });
    }
    addMesh(sunglasses, boxGeo(0.19, 0.055, 0.08), frameMat, 0, 0.03, 0.98, { cast: false });

    // Uap marah
    const steam = new THREE.Group();
    root.add(steam);
    const steamPuffs = [];
    for (let i = 0; i < 4; i += 1) {
      const m = new THREE.Mesh(sphereGeo(0.14, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff4e4, transparent: true, opacity: 0, depthWrite: false }));
      steam.add(m);
      steamPuffs.push(m);
    }

    // ── Lengan ──
    const leftArm = new THREE.Group(); // lengan kiri (pemegang stempel), di sisi kiri layar
    leftArm.position.set(-1.0, 2.38, 0.08);
    root.add(leftArm);
    addMesh(leftArm, capsuleGeo(0.3, 0.72, 5, 12), mat(uniform, { roughness: 0.82 }), 0, -0.62, 0, { cast: true });
    addMesh(leftArm, new THREE.TorusGeometry(0.27, 0.05, 8, 20), gold, 0, -1.02, 0, { cast: false, rx: Math.PI / 2 });
    if (christmasOn) {
      addMesh(leftArm, new THREE.TorusGeometry(0.31, 0.09, 8, 20), santaFurMat, 0, -1.02, 0, { cast: false, rx: Math.PI / 2 });
    }
    addMesh(leftArm, sphereGeo(0.3, 18, 14), mat(cream, { roughness: 0.75 }), 0, -1.3, 0.06, { cast: true });
    // Stempel
    const stamp = new THREE.Group();
    stamp.position.set(0, -1.36, 0.2);
    addMesh(stamp, cylGeo(0.075, 0.09, 0.72, 12), mat(0x8a5a3b, { roughness: 0.8 }), 0, -0.34, 0, { cast: false });
    addMesh(stamp, cylGeo(0.15, 0.15, 0.16, 14), gold, 0, -0.02, 0, { cast: false });
    addMesh(stamp, boxGeo(0.64, 0.25, 0.44), mat(0x9b5b36, { roughness: 0.78 }), 0, -0.82, 0, { cast: false });
    addMesh(stamp, boxGeo(0.68, 0.06, 0.47), gold, 0, -0.71, 0, { cast: false });
    addMesh(stamp, boxGeo(0.54, 0.11, 0.38), mat(0xdf4651, { roughness: 0.65 }), 0, -0.99, 0, { cast: false });
    leftArm.add(stamp);

    const rightArm = new THREE.Group(); // lengan kanan (melambai / menunjuk)
    rightArm.position.set(1.0, 2.38, 0.08);
    root.add(rightArm);
    addMesh(rightArm, capsuleGeo(0.3, 0.72, 5, 12), mat(uniform, { roughness: 0.82 }), 0, -0.62, 0, { cast: true });
    addMesh(rightArm, new THREE.TorusGeometry(0.27, 0.05, 8, 20), gold, 0, -1.02, 0, { cast: false, rx: Math.PI / 2 });
    if (christmasOn) {
      addMesh(rightArm, new THREE.TorusGeometry(0.31, 0.09, 8, 20), santaFurMat, 0, -1.02, 0, { cast: false, rx: Math.PI / 2 });
    }
    addMesh(rightArm, sphereGeo(0.3, 18, 14), mat(cream, { roughness: 0.75 }), 0, -1.3, 0.06, { cast: true });

    leftArm.rotation.set(0, 0, -0.26);
    rightArm.rotation.set(0, 0, 0.26);

    return {
      root,
      bodyGroup,
      head,
      face,
      eyeOpen,
      pupils,
      eyesHappy,
      browL,
      browR,
      mouthGroups,
      mouths,
      mouthSmile,
      mouthFlat,
      mouthFrown,
      mouthOpenHappy,
      mouthOpenAngry,
      mouthTalk,
      sunglasses,
      santaHat,
      beardGroup,
      capGroup,
      leftArm,
      rightArm,
      stamp,
      steam,
      steamPuffs,
      belly,
    };
  }

  // Variabel mouthGroups dipakai saat membangun wajah di atas (dideklarasikan di sini agar scope jelas).
  // (Function buildMayor dipanggil setelah konstanta ini ada — lihat deklarasi const di bawah.)
  // Catatan: deklarasi ditempatkan sebelum pemanggilan buildMayor lewat hoisting function.

  // ── Warga kota (chibi 3D) ─────────────────────────────────────────────────

  const SKIN_TONES = [0xffd2a8, 0xf3ba8c, 0xdc9f70, 0xb87a52, 0xffe0bd, 0xe8ad80];
  const CROWN_GEM_MAT = new THREE.MeshBasicMaterial({ color: 0xff5c6c });

  function disposeChibi(chibi) {
    if (!chibi) return;
    for (const item of chibi.disposables || []) {
      try {
        item.dispose?.();
      } catch {
        // abaikan
      }
    }
  }

  function createChibi({ username, color, initial, heightScale = 1, vip = false }) {
    const safe = safeColor(color);
    const c = new THREE.Color(safe);
    const dark = new THREE.Color(safe).multiplyScalar(0.62);
    const light = new THREE.Color(safe).lerp(new THREE.Color(0xffffff), 0.3);
    const seed = hashString(`${username}|${safe}`);
    const skinTone = SKIN_TONES[seed % SKIN_TONES.length];
    const group = new THREE.Group();
    const bodyGroup = new THREE.Group();
    group.add(bodyGroup);
    const disposables = [];

    const legMat = mat(0x1b2650, { roughness: 0.8 });
    const shoeMat = mat(0x121a3a, { roughness: 0.7 });

    // Bayangan kontak
    const shadow = makeBlobShadow(0.52, 0.4, 0.3);
    shadow.position.set(0, 0.03, 0.02);
    group.add(shadow);
    disposables.push(shadow.material);

    // Kaki
    const legL = new THREE.Group();
    const legR = new THREE.Group();
    legL.position.set(-0.15, 0.48, 0);
    legR.position.set(0.15, 0.48, 0);
    bodyGroup.add(legL, legR);
    for (const leg of [legL, legR]) {
      addMesh(leg, capsuleGeo(0.085, 0.2, 4, 8), legMat, 0, -0.24, 0, { cast: true });
      addMesh(leg, sphereGeo(0.115, 10, 8), shoeMat, 0, -0.42, 0.055, { cast: false, scale: [1, 0.62, 1.35] });
    }

    // Badan
    const bodyMeshMat = new THREE.MeshStandardMaterial({ color: safe, roughness: 0.82 });
    disposables.push(bodyMeshMat);
    addMesh(bodyGroup, sphereGeo(0.42, 22, 16), bodyMeshMat, 0, 0.88, 0, { cast: true, scale: [0.96, 1.13, 0.82] });
    // Kerah / resleting
    addMesh(bodyGroup, boxGeo(0.045, 0.5, 0.04), basic(new THREE.Color(safe).multiplyScalar(0.55).getStyle(), { transparent: true, opacity: 0.7 }), 0, 0.9, 0.335, { cast: false });

    // Tangan
    const armL = new THREE.Group();
    const armR = new THREE.Group();
    armL.position.set(-0.42, 1.08, 0);
    armR.position.set(0.42, 1.08, 0);
    bodyGroup.add(armL, armR);
    const sleeveMat = new THREE.MeshStandardMaterial({ color: safe, roughness: 0.82 });
    disposables.push(sleeveMat);
    for (const [arm, side] of [[armL, -1], [armR, 1]]) {
      addMesh(arm, capsuleGeo(0.085, 0.27, 4, 8), sleeveMat, 0, -0.2, 0, { cast: true });
      addMesh(arm, sphereGeo(0.095, 12, 10), mat(skinTone, { roughness: 0.8 }), 0, -0.43, 0.02, { cast: false });
      arm.rotation.z = side * 0.28;
    }

    // Kepala
    const head = new THREE.Group();
    head.position.set(0, 1.66, 0.02);
    bodyGroup.add(head);
    addMesh(head, sphereGeo(0.36, 24, 18), mat(skinTone, { roughness: 0.78 }), 0, 0, 0, { cast: true, scale: [1, 0.96, 0.96] });
    // Topi kupluk warna avatar + pom-pom
    const beanieMat = new THREE.MeshStandardMaterial({ color: safe, roughness: 0.8 });
    const brimMat = new THREE.MeshStandardMaterial({ color: dark.getStyle(), roughness: 0.8 });
    const pomMat = new THREE.MeshStandardMaterial({ color: light.getStyle(), roughness: 0.85 });
    disposables.push(beanieMat, brimMat, pomMat);
    addMesh(head, sphereGeo(0.375, 24, 16), beanieMat, 0, 0.09, -0.02, { cast: true, scale: [1.02, 0.84, 1.02] });
    addMesh(head, new THREE.TorusGeometry(0.36, 0.055, 8, 24), brimMat, 0, 0.14, -0.02, { cast: false, rx: Math.PI / 2 - 0.12 });
    addMesh(head, sphereGeo(0.11, 12, 10), pomMat, 0, 0.43, -0.05, { cast: false });
    // Mata & senyum
    const eyeMat = mat(0x1a1f44, { roughness: 0.4 });
    const cheekMat = new THREE.MeshStandardMaterial({ color: 0xf2948b, transparent: true, opacity: 0.5, depthWrite: false, roughness: 0.9 });
    disposables.push(cheekMat);
    for (const side of [-1, 1]) {
      addMesh(head, sphereGeo(0.045, 10, 8), eyeMat, side * 0.125, 0.0, 0.335, { cast: false, scale: [0.85, 1.1, 0.5] });
      addMesh(head, sphereGeo(0.045, 10, 8), cheekMat, side * 0.21, -0.075, 0.3, { cast: false, scale: [0.95, 0.55, 0.3] });
    }
    const smile = addMesh(head, new THREE.TorusGeometry(0.06, 0.02, 6, 14, Math.PI), eyeMat, 0, -0.09, 0.35, { cast: false, rz: Math.PI });
    smile.rotation.x = -0.08;

    // Mahkota emas VIP — selalu dibuat, hanya ditampilkan untuk chibi VIP (termasuk pengirim gift/pesta).
    const crown = new THREE.Group();
    addMesh(crown, new THREE.TorusGeometry(0.2, 0.045, 8, 20), goldMat, 0, 0.5, -0.04, { cast: false, rx: Math.PI / 2 });
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * TAU;
      addMesh(crown, coneGeo(0.062, 0.16, 6), goldMat, Math.cos(a) * 0.17, 0.6, Math.sin(a) * 0.17 - 0.04, { cast: false });
    }
    addMesh(crown, sphereGeo(0.045, 8, 6), CROWN_GEM_MAT, 0, 0.55, 0.145, { cast: false });
    crown.visible = Boolean(vip);
    head.add(crown);

    // Label nama (tekstur dibuat per warga dan dibuang saat warga keluar, supaya memori tidak bocor)
    const labelTex = createLabelTexture(username, safe, { vip });
    const labelMat = new THREE.SpriteMaterial({ map: labelTex, transparent: true, depthWrite: false });
    disposables.push(labelMat, labelTex);
    const label = new THREE.Sprite(labelMat);
    label.position.set(0, 2.5, 0);
    label.scale.set(1.76, 0.44, 1);
    group.add(label);

    group.scale.setScalar(heightScale);
    return {
      group,
      parts: { bodyGroup, armL, armR, legL, legR, head, label, shadow, crown },
      vip: Boolean(vip),
      seed,
      disposables,
    };
  }

  /** Aktifkan mahkota + name tag VIP pada chibi yang sudah ada (mis. warga kota yang mengirim gift). */
  function makeChibiVip(chibi, { username, color, initial } = {}) {
    if (!chibi?.parts?.crown) return;
    chibi.parts.crown.visible = true;
    if (chibi.vip) return;
    chibi.vip = true;
    if (chibi.parts.label && username) {
      const newTex = createLabelTexture(username, safeColor(color), { vip: true });
      const oldTex = chibi.parts.label.material.map;
      chibi.parts.label.material.map = newTex;
      chibi.parts.label.material.needsUpdate = true;
      const oldIndex = chibi.disposables.indexOf(oldTex);
      if (oldIndex >= 0) chibi.disposables.splice(oldIndex, 1);
      oldTex?.dispose?.();
      chibi.disposables.push(newTex);
    }
  }

  // ── Efek partikel 3D ──────────────────────────────────────────────────────

  const fxGroup = new THREE.Group();
  scene.add(fxGroup);
  const activeFx = [];
  const confettiGeo = new THREE.PlaneGeometry(0.16, 0.27);
  const coinGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.04, 16);
  const CONFETTI_COLORS = [0xffd166, 0xffe9a3, 0x3ddc97, 0x8df0c5, 0xff8f7a, 0xffffff, 0xb197fc];

  function spawnFxMesh(mesh, opts) {
    fxGroup.add(mesh);
    activeFx.push({ mesh, ...opts });
  }

  function spawnConfetti() {
    for (let i = 0; i < 54; i += 1) {
      const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      const material = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(confettiGeo, material);
      mesh.position.set(rand(-1.4, 2.0), rand(4.2, 5.4), rand(0.8, 2.6));
      mesh.rotation.set(rand(0, TAU), rand(0, TAU), rand(0, TAU));
      const scale = rand(0.75, 1.35);
      mesh.scale.set(scale, scale, scale);
      spawnFxMesh(mesh, {
        kind: 'confetti',
        vel: new THREE.Vector3(rand(-3.2, 3.4), rand(1.0, 4.6), rand(0.4, 3.0)),
        spin: new THREE.Vector3(rand(-7, 7), rand(-7, 7), rand(-5, 5)),
        gravity: -5.4,
        drag: 0.5,
        age: 0,
        life: rand(2.1, 2.9),
        material,
        fade: true,
      });
    }
    for (let i = 0; i < 12; i += 1) {
      const material = new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(coinGeo, material);
      mesh.position.set(rand(0.3, 1.4), rand(4.2, 5.0), rand(0.9, 2.2));
      mesh.rotation.set(rand(0, TAU), rand(0, TAU), rand(0, TAU));
      spawnFxMesh(mesh, {
        kind: 'coin',
        vel: new THREE.Vector3(rand(-2.2, 2.2), rand(2.0, 5.2), rand(0.6, 2.6)),
        spin: new THREE.Vector3(rand(-12, 12), rand(-10, 10), rand(-8, 8)),
        gravity: -6.2,
        drag: 0.35,
        age: 0,
        life: rand(1.9, 2.6),
        material,
        fade: true,
      });
    }
  }

  function spawnGlowBurst(origin, colorHex, count, speed, size, life, gravity = -1) {
    for (let i = 0; i < count; i += 1) {
      const material = new THREE.SpriteMaterial({ map: glowTex, color: colorHex, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false });
      const sprite = new THREE.Sprite(material);
      const s = size * rand(0.7, 1.4);
      sprite.scale.set(s, s, 1);
      sprite.position.copy(origin);
      const a = rand(0, TAU);
      const el = rand(-0.2, 1.1);
      spawnFxMesh(sprite, {
        kind: 'glow',
        vel: new THREE.Vector3(Math.cos(a) * Math.cos(el) * speed * rand(0.4, 1), Math.sin(el) * speed * rand(0.6, 1.1), Math.sin(a) * Math.cos(el) * speed * rand(0.4, 1)),
        spin: new THREE.Vector3(0, 0, 0),
        gravity,
        drag: 0.9,
        age: 0,
        life: life * rand(0.7, 1.15),
        material,
        fade: true,
        grow: 0.6,
      });
    }
  }

  function spawnPuffs(origin, count, spreadX = 0.8) {
    for (let i = 0; i < count; i += 1) {
      const material = new THREE.SpriteMaterial({ map: puffTex, transparent: true, opacity: 0.75, depthWrite: false, color: 0xffe7d2 });
      const sprite = new THREE.Sprite(material);
      const s = rand(0.55, 0.95);
      sprite.scale.set(s, s, 1);
      sprite.position.set(origin.x + rand(-spreadX, spreadX), origin.y + rand(0, 0.25), origin.z + rand(-0.2, 0.4));
      spawnFxMesh(sprite, {
        kind: 'puff',
        vel: new THREE.Vector3(rand(-1.2, 1.2), rand(0.3, 0.9), rand(0.1, 0.8)),
        spin: new THREE.Vector3(0, 0, rand(-0.6, 0.6)),
        gravity: 0.3,
        drag: 1.6,
        age: 0,
        life: rand(0.65, 0.95),
        material,
        fade: true,
        grow: 1.15,
      });
    }
  }

  function clearFx() {
    for (const item of activeFx) {
      fxGroup.remove(item.mesh);
      item.material?.dispose?.();
    }
    activeFx.length = 0;
  }

  function updateFx(dt) {
    for (let i = activeFx.length - 1; i >= 0; i -= 1) {
      const item = activeFx[i];
      item.age += dt;
      const t = item.age / item.life;
      if (t >= 1) {
        fxGroup.remove(item.mesh);
        item.material?.dispose?.();
        activeFx.splice(i, 1);
        continue;
      }
      item.vel.y += (item.gravity ?? 0) * dt;
      if (item.drag) item.vel.multiplyScalar(Math.exp(-item.drag * dt));
      item.mesh.position.addScaledVector(item.vel, dt);
      if (item.spin) {
        item.mesh.rotation.x += item.spin.x * dt;
        item.mesh.rotation.y += item.spin.y * dt;
        item.mesh.rotation.z += item.spin.z * dt;
      }
      if (item.grow) {
        const base = item.mesh.userData.baseScale || item.mesh.scale.x;
        if (!item.mesh.userData.baseScale) item.mesh.userData.baseScale = base;
        const s = 1 + item.grow * t;
        item.mesh.scale.set(base * s, base * s, 1);
      }
      if (item.fade && item.material) {
        item.material.opacity = item.kind === 'puff' ? (1 - t) * 0.7 : 1 - smoothstep((t - 0.55) / 0.45);
      }
    }
  }

  // ── Perlengkapan pesta (disco ball + orb warna) — hanya tampil saat pesta ──
  const partyRig = new THREE.Group();
  // Disco ball menggantung di samping kanan panggung Pesta Raya.
  partyRig.position.set(STAGE_CENTER.x + 2.75, 5.55, STAGE_CENTER.z - 1.6);
  partyRig.visible = false;
  scene.add(partyRig);
  const discoBallMat = new THREE.MeshStandardMaterial({
    color: 0xdde7ff,
    metalness: 0.88,
    roughness: 0.22,
    emissive: 0x4a5bd6,
    emissiveIntensity: 0.5,
  });
  const discoBall = new THREE.Mesh(sphereGeo(0.38, 22, 16), discoBallMat);
  partyRig.add(discoBall);
  const discoGlowMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xcdd9ff,
    transparent: true,
    opacity: 0.7,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const discoGlow = new THREE.Sprite(discoGlowMat);
  discoGlow.scale.set(2.4, 2.4, 1);
  partyRig.add(discoGlow);
  const PARTY_ORB_COLORS = [0xff5c8a, 0xffd166, 0x5ce1ff, 0x6bffb1, 0xc39bff, 0xffa64d, 0xffffff, 0xff7ad9];
  const partyOrbs = PARTY_ORB_COLORS.map((hex) => {
    const material = new THREE.SpriteMaterial({
      map: glowTex,
      color: hex,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(0.55, 0.55, 1);
    partyRig.add(sprite);
    return sprite;
  });
  const PARTY_PAPER_COLORS = [0xff5c8a, 0xffd166, 0x5ce1ff, 0x6bffb1, 0xc39bff, 0xffffff, 0xffa64d, 0xff7ad9];

  // ── Panggung Pesta Raya (scene khusus: panggung + backdrop + lampu) ──────

  function createDanceFloorTexture() {
    const canvas = makeCanvas(512, 512);
    const ctx = canvas.getContext('2d');
    const base = ctx.createRadialGradient(256, 256, 8, 256, 256, 256);
    base.addColorStop(0, '#fff2c0');
    base.addColorStop(0.16, '#ff7ac8');
    base.addColorStop(0.42, '#6a3cff');
    base.addColorStop(0.74, '#17205e');
    base.addColorStop(1, '#0a0e34');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);
    ctx.save();
    ctx.translate(256, 256);
    const tileColors = ['#ff4d8d', '#ffb84d', '#ffe45c', '#4ee6a8', '#4db8ff', '#b07cff'];
    for (let ring = 0; ring < 4; ring += 1) {
      const r0 = 42 + ring * 50;
      const r1 = r0 + 46;
      const tiles = 8 + ring * 4;
      for (let k = 0; k < tiles; k += 1) {
        const a0 = (k / tiles) * TAU + ring * 0.19;
        const a1 = ((k + 1) / tiles) * TAU + ring * 0.19;
        ctx.beginPath();
        ctx.arc(0, 0, r1, a0, a1);
        ctx.arc(0, 0, r0, a1, a0, true);
        ctx.closePath();
        ctx.globalAlpha = 0.38 + (ring % 2) * 0.12;
        ctx.fillStyle = tileColors[(k + ring) % tileColors.length];
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(255, 224, 138, 0.85)';
    ctx.lineWidth = 6;
    for (const r of [94, 196, 244]) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(256, 256, 34, 0, TAU);
    ctx.fillStyle = '#1a1350';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#ffe08a';
    ctx.stroke();
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createPartyBackdropTexture() {
    const canvas = makeCanvas(1280, 656);
    const ctx = canvas.getContext('2d');
    const bg = ctx.createLinearGradient(0, 0, 0, 656);
    bg.addColorStop(0, '#0c0835');
    bg.addColorStop(0.48, '#351268');
    bg.addColorStop(0.82, '#7a1c6d');
    bg.addColorStop(1, '#3d125e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1280, 656);

    // Sinar lampu panggung dari tengah belakang Pak Mayor.
    ctx.save();
    ctx.translate(640, 420);
    for (let i = 0; i < 22; i += 1) {
      const a0 = (i / 22) * TAU;
      const a1 = a0 + TAU / 44;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 980, a0, a1);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 208, 102, 0.11)' : 'rgba(255, 107, 200, 0.10)';
      ctx.fill();
    }
    const center = ctx.createRadialGradient(0, 0, 10, 0, 0, 330);
    center.addColorStop(0, 'rgba(255, 244, 200, 0.5)');
    center.addColorStop(0.35, 'rgba(255, 150, 220, 0.25)');
    center.addColorStop(1, 'rgba(80, 30, 160, 0)');
    ctx.fillStyle = center;
    ctx.beginPath();
    ctx.arc(0, 0, 330, 0, TAU);
    ctx.fill();
    ctx.restore();

    // Bintang / bokeh.
    let seed = 9173;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 150; i += 1) {
      const x = rnd() * 1280;
      const y = rnd() * 540;
      const r = 1.2 + rnd() * 4.6;
      const colors = ['255, 224, 138', '255, 150, 220', '130, 220, 255', '255, 255, 255'];
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fillStyle = `rgba(${colors[Math.floor(rnd() * colors.length)]}, ${0.25 + rnd() * 0.55})`;
      ctx.fill();
    }
    for (let i = 0; i < 12; i += 1) {
      const x = rnd() * 1280;
      const y = 40 + rnd() * 520;
      const r = 18 + rnd() * 40;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255, 190, 245, 0.22)');
      g.addColorStop(1, 'rgba(255, 190, 245, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
    }

    // Tirai beludru di kiri & kanan.
    const drawCurtain = (side) => {
      const w = 190;
      const x0 = side < 0 ? 0 : 1280 - w;
      const stripes = ['#3a0f62', '#57177f', '#6d1e8d', '#47126f'];
      for (let i = 0; i < 8; i += 1) {
        const sx = x0 + (i / 8) * w;
        const sw = w / 8 + 1;
        ctx.fillStyle = stripes[i % stripes.length];
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx + sw, 0);
        ctx.lineTo(sx + sw + (side < 0 ? 8 : -8), 560);
        ctx.quadraticCurveTo(sx + sw * 0.5, 610, sx + (side < 0 ? 14 : -14), 552);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255, 208, 102, 0.5)';
      ctx.fillRect(side < 0 ? 0 : 1280 - 20, 0, 20, 656);
    };
    drawCurtain(-1);
    drawCurtain(1);

    // Lantai panggung di dasar backdrop.
    const floorGlow = ctx.createLinearGradient(0, 520, 0, 656);
    floorGlow.addColorStop(0, 'rgba(10, 6, 40, 0)');
    floorGlow.addColorStop(0.45, 'rgba(255, 110, 200, 0.16)');
    floorGlow.addColorStop(1, 'rgba(8, 5, 32, 0.78)');
    ctx.fillStyle = floorGlow;
    ctx.fillRect(0, 500, 1280, 156);

    // Bingkai emas.
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 10;
    ctx.strokeRect(26, 26, 1228, 604);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255, 224, 138, 0.55)';
    ctx.strokeRect(44, 44, 1192, 568);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const stageRoot = new THREE.Group();
  stageRoot.position.copy(STAGE_CENTER);
  stageRoot.visible = false;
  scene.add(stageRoot);
  const stageMaterials = [];
  function stageMat(material, baseOpacity = 1) {
    material.transparent = true;
    material.opacity = 0;
    stageMaterials.push({ m: material, baseOpacity });
    return material;
  }

  const stageBackdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 9.2),
    stageMat(new THREE.MeshBasicMaterial({ map: createPartyBackdropTexture(), side: THREE.DoubleSide, fog: false })),
  );
  stageBackdrop.position.set(0, 4.45, -3.2);
  stageRoot.add(stageBackdrop);

  const stageFloorMat = stageMat(new THREE.MeshBasicMaterial({ map: createDanceFloorTexture(), fog: false }));
  const stageFloor = new THREE.Mesh(new THREE.CircleGeometry(4.02, 56), stageFloorMat);
  stageFloor.rotation.x = -Math.PI / 2;
  stageFloor.position.y = STAGE_TOP + 0.01;
  stageRoot.add(stageFloor);

  const stageBody = new THREE.Mesh(
    new THREE.CylinderGeometry(4.04, 4.22, STAGE_TOP, 56),
    stageMat(new THREE.MeshStandardMaterial({ color: 0x1d1148, roughness: 0.55, metalness: 0.35 })),
  );
  stageBody.position.y = STAGE_TOP / 2;
  stageRoot.add(stageBody);

  const stageRim = new THREE.Mesh(
    new THREE.TorusGeometry(4.06, 0.1, 10, 64),
    stageMat(new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.28, metalness: 0.65, emissive: 0xffa31a, emissiveIntensity: 0.7 })),
  );
  stageRim.rotation.x = Math.PI / 2;
  stageRim.position.y = STAGE_TOP - 0.02;
  stageRoot.add(stageRim);

  const stageNeonMat = stageMat(new THREE.MeshBasicMaterial({ color: 0xff58b8 }));
  const stageNeon = new THREE.Mesh(new THREE.TorusGeometry(4.12, 0.05, 8, 64), stageNeonMat);
  stageNeon.rotation.x = Math.PI / 2;
  stageNeon.position.y = 0.12;
  stageRoot.add(stageNeon);

  // Pengeras suara di kiri-kanan panggung.
  const stageSpeakerMat = stageMat(new THREE.MeshStandardMaterial({ color: 0x10132e, roughness: 0.6, metalness: 0.25 }));
  const stageConeMatA = stageMat(new THREE.MeshBasicMaterial({ color: 0x5ce1ff }));
  const stageConeMatB = stageMat(new THREE.MeshBasicMaterial({ color: 0xff7ad9 }));
  for (const side of [-1, 1]) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.12, 2.7, 1.0), stageSpeakerMat);
    box.position.set(side * 4.55, 1.55, -1.8);
    stageRoot.add(box);
    for (let j = 0; j < 2; j += 1) {
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.33 - j * 0.07, 0.33 - j * 0.07, 0.08, 24), j === 0 ? stageConeMatA : stageConeMatB);
      cone.rotation.x = Math.PI / 2;
      cone.position.set(side * 4.55, 2.02 - j * 0.86, -1.27);
      stageRoot.add(cone);
    }
  }

  // Bohlam warna-warni di atas backdrop.
  const stageBulbMats = [];
  for (let i = 0; i < 7; i += 1) {
    const bulbMat = stageMat(new THREE.MeshBasicMaterial({ color: 0xffd166 }));
    stageBulbMats.push(bulbMat);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), bulbMat);
    bulb.position.set(-4.5 + i * 1.5, 7.9 - Math.abs(i - 3) * 0.16, -2.75);
    stageRoot.add(bulb);
  }

  // Aura lembut di belakang Pak Mayor.
  const stageAuraMat = stageMat(
    new THREE.SpriteMaterial({ map: glowTex, color: 0xff8ad9, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }),
    0.55,
  );
  const stageAura = new THREE.Sprite(stageAuraMat);
  stageAura.position.set(0, 3.8, -2.75);
  stageAura.scale.set(9, 9, 1);
  stageRoot.add(stageAura);

  function stageRingPose(index, total, baseAngle = state.time * PARTY_RING.speed + 0.6) {
    const angle = baseAngle + (index / Math.max(1, total)) * TAU;
    const x = STAGE_CENTER.x + Math.cos(angle) * PARTY_RING.rx;
    const z = STAGE_CENTER.z + PARTY_RING.zOffset + Math.sin(angle) * PARTY_RING.rz;
    const dx = -Math.sin(angle) * PARTY_RING.rx;
    const dz = Math.cos(angle) * PARTY_RING.rz;
    return { angle, x, y: STAGE_TOP, z, yaw: Math.atan2(dx, dz) };
  }

  function spawnPartyBurst(intensity = 1) {
    const count = Math.round(24 * intensity);
    for (let i = 0; i < count; i += 1) {
      const color = PARTY_PAPER_COLORS[i % PARTY_PAPER_COLORS.length];
      const material = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(confettiGeo, material);
      mesh.position.set(STAGE_CENTER.x + rand(-4.4, 4.4), STAGE_TOP + rand(4.8, 7.2), STAGE_CENTER.z + rand(-2.4, 2.6));
      mesh.rotation.set(rand(0, TAU), rand(0, TAU), rand(0, TAU));
      const scale = rand(0.75, 1.4) * (0.82 + intensity * 0.22);
      mesh.scale.set(scale, scale, scale);
      spawnFxMesh(mesh, {
        kind: 'confetti',
        vel: new THREE.Vector3(rand(-2.2, 2.2), rand(-1.0, 1.4), rand(-0.8, 1.6)),
        spin: new THREE.Vector3(rand(-6, 6), rand(-7, 7), rand(-8, 8)),
        gravity: -2.2,
        drag: 0.72,
        age: 0,
        life: rand(2.6, 3.8),
        material,
        fade: true,
      });
    }
  }

  // ── State animasi & interaksi ─────────────────────────────────────────────

  const state = {
    time: 0,
    mayorMood: 'idle',
    mayorMoodSince: 0,
    doorsTarget: 1,
    doorsOpen: 1,
    doorRattle: 0,
    shake: 0,
    talking: false,
    talkTime: 0,
    camMode: 'wide',
    camBlend: 0,
    siren: false,
    sirenT: 0,
    gateFlash: 0,
    party: null,
    partyGuest: null,
    stageParty: { blend: 0, target: 0 },
    partyGiverResidentId: null,
    lastCitizens: [],
    residents: new Map(),
    entrant: null,
    skippedEntrantId: null,
    resetRequested: false,
  };

  const LOOP = { cx: 0.45, cz: -6.4, rx: 1.35, rz: 2.02 };
  const tempV = new THREE.Vector3();

  // ── Warga: sync, tambah, hapus ────────────────────────────────────────────

  function residentParams(username, index = 0, phaseOverride = null) {
    const seed = hashString(username);
    const rx = LOOP.rx + ((seed >> 3) % 100) / 100 * 0.18 - 0.09;
    const rz = LOOP.rz + ((seed >> 9) % 100) / 100 * 0.2 - 0.1;
    const speed = 0.36 + ((seed >> 15) % 100) / 100 * 0.12;
    const phase = phaseOverride !== null ? phaseOverride : (index * 2.399963 + 0.8) % TAU;
    return { rx, rz, speed, phase };
  }

  function addResident(citizen, { phase = null, phaseIndex = 0 } = {}) {
    if (!citizen || !citizen.id) return null;
    const existing = state.residents.get(citizen.id);
    if (existing) return existing;
    // Hapus warga lama dengan username sama (jika id berganti)
    for (const [id, res] of state.residents) {
      if (String(res.username).toLowerCase() === String(citizen.username).toLowerCase()) {
        town.remove(res.chibi.group);
        disposeChibi(res.chibi);
        state.residents.delete(id);
      }
    }
    const chibi = createChibi({
      username: citizen.username || 'warga',
      color: safeColor(citizen.color),
      initial: citizen.initial || '★',
      heightScale: 0.96 + ((hashString(citizen.id || citizen.username) >> 5) % 100) / 1000,
      vip: Boolean(citizen.vip),
    });
    const params = residentParams(citizen.username || citizen.id, phaseIndex, phase);
    const res = {
      id: citizen.id,
      username: citizen.username || 'warga',
      color: safeColor(citizen.color),
      initial: citizen.initial || '★',
      vip: Boolean(citizen.vip),
      chibi,
      ...params,
      t: params.phase,
      bob: Math.random() * TAU,
      fadeIn: phase !== null ? 1 : 0,
    };
    chibi.group.position.set(LOOP.cx + res.rx * Math.cos(res.t), 0, LOOP.cz + res.rz * Math.sin(res.t));
    town.add(chibi.group);
    state.residents.set(citizen.id, res);
    return res;
  }

  function syncCitizens(citizens = [], { skipId = null, reset = false } = {}) {
    const list = Array.isArray(citizens) ? citizens.filter((c) => c && c.id) : [];
    state.lastCitizens = list;
    if (reset) state.resetRequested = true;

    const wanted = new Map(list.map((c) => [c.id, c]));
    // Hapus warga yang tidak ada lagi di state (kecuali yang sedang berjalan masuk)
    for (const [id, res] of [...state.residents]) {
      if (!wanted.has(id)) {
        town.remove(res.chibi.group);
        disposeChibi(res.chibi);
        state.residents.delete(id);
      }
    }
    // Tambah warga baru; warga lama yang baru jadi VIP langsung dapat mahkota.
    list.forEach((citizen, index) => {
      if (skipId && citizen.id === skipId) return;
      const existing = state.residents.get(citizen.id);
      if (!existing) {
        addResident(citizen, { phaseIndex: index });
        return;
      }
      if (citizen.vip && !existing.vip) {
        makeChibiVip(existing.chibi, { username: existing.username, color: existing.color, initial: existing.initial });
        existing.vip = true;
      }
    });
  }

  function promoteEntrant() {
    const e = state.entrant;
    if (!e || !e.pendingResident || e.promoted) return;
    e.promoted = true;
    const citizen = e.pendingResident;
    if (state.resetRequested) return;
    addResident(citizen, { phase: Math.PI / 2 });
    const res = state.residents.get(citizen.id);
    if (res) {
      res.fadeIn = 0;
      res.t = Math.PI / 2;
    }
  }

  function removeEntrant() {
    if (state.entrant?.chibi) {
      if (state.entrant.chibi.group?.parent) state.entrant.chibi.group.parent.remove(state.entrant.chibi.group);
      disposeChibi(state.entrant.chibi);
    }
    state.entrant = null;
  }

  function spawnEntrant(decision) {
    removeEntrant();
    const chibi = createChibi({
      username: decision.username,
      color: safeColor(decision.color),
      initial: decision.initial || '★',
      heightScale: 1.0,
      vip: Boolean(decision.vip),
    });
    chibi.group.position.set(2.7, 0, 5.8);
    chibi.group.rotation.y = Math.PI * 0.72;
    scene.add(chibi.group);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.7, 0, 5.8),
      new THREE.Vector3(1.95, 0, 4.25),
      new THREE.Vector3(0.95, 0, 2.5),
      new THREE.Vector3(0.08, 0, 1.25),
    ]);
    state.entrant = {
      chibi,
      decision,
      state: 'runToGate',
      t: 0,
      dur: 0.7,
      curve,
      curveIn: null,
      rejectCurve: null,
      promoted: false,
      pendingResident: null,
      walkPhase: 0,
      launchVel: new THREE.Vector3(),
      spin: new THREE.Vector3(),
      opacityMaterials: [],
    };
  }

  // ── Pesta: Joget (cukup joget) & Pesta Raya (panggung khusus) ─────────────

  const JOGET_GUEST_POS = { x: 1.15, z: 4.05 };

  function removePartyGuest(immediate = false) {
    const guest = state.partyGuest;
    if (!guest || !immediate) return;
    if (guest.chibi?.group?.parent) guest.chibi.group.parent.remove(guest.chibi.group);
    disposeChibi(guest.chibi);
    state.partyGuest = null;
  }

  function findResidentByUsername(username) {
    const key = String(username ?? '').trim().replace(/^@+/, '').toLowerCase();
    if (!key) return null;
    for (const res of state.residents.values()) {
      if (String(res.username || '').toLowerCase() === key) return res;
    }
    return null;
  }

  /** Pemberi pesta = VIP: kalau sudah jadi warga, mahkotanya diaktifkan; kalau belum, muncul sebagai tamu bermahkota. */
  function setupPartyGiver(party) {
    const resident = findResidentByUsername(party.username);
    if (resident) {
      makeChibiVip(resident.chibi, { username: resident.username, color: resident.color, initial: resident.initial });
      resident.vip = true;
      state.partyGiverResidentId = resident.id;
      return;
    }
    state.partyGiverResidentId = null;
    removePartyGuest(true);
    const chibi = createChibi({
      username: party.username || 'tamu_vip',
      color: safeColor(party.color),
      initial: party.initial || '★',
      heightScale: 1.02,
      vip: true,
    });
    scene.add(chibi.group);
    state.partyGuest = {
      chibi,
      username: party.username || 'tamu_vip',
      color: safeColor(party.color),
      initial: party.initial || '★',
      kind: party.tier === 'pesta' ? 'stage' : 'joget',
      leaving: false,
      leaveT: 0,
    };
  }

  function cleanupPartyNow() {
    state.party = null;
    state.stageParty.target = 0;
    state.stageParty.blend = 0;
    stageRoot.visible = false;
    for (const item of stageMaterials) item.m.opacity = 0;
    partyRig.visible = false;
    if (mayor?.sunglasses) mayor.sunglasses.visible = false;
    state.partyGiverResidentId = null;
    removePartyGuest(true);
    resetPartyLightTints();
    // Kembalikan Pak Mayor ke posisi aslinya (biasanya sudah di-blend oleh updateMayor).
    mayorRoot.position.set(MAYOR_HOME.x, MAYOR_HOME.y, MAYOR_HOME.z);
    mayorRoot.rotation.y = MAYOR_HOME.rotY;
    mayorShadow.position.set(MAYOR_SHADOW_HOME.x, MAYOR_SHADOW_HOME.y, MAYOR_SHADOW_HOME.z);
  }

  /**
   * Mulai pesta.
   * - joget: hanya Pak Mayor + warga (dan tamu VIP) joget di tempat; tanpa panggung, disco ball, lampu pelangi, atau konfeti.
   * - pesta: panggung khusus muncul, Pak Mayor ke tengah panggung pakai kacamata hitam, warga kota joget memutar mengelilinginya.
   */
  function startParty(party) {
    const tier = party?.tier === 'pesta' ? 'pesta' : 'joget';
    const fallbackMs = tier === 'pesta' ? 14000 : 9000;
    const durationMs = Math.min(60000, Math.max(2000, Number(party?.durationMs) || fallbackMs));
    if (state.party) cleanupPartyNow();
    state.party = {
      id: party?.id || null,
      tier,
      elapsed: 0,
      duration: durationMs / 1000,
      ending: false,
      burstTimer: 0.85,
      bursts: 0,
    };
    setupPartyGiver({ ...party, tier });
    if (tier === 'pesta') {
      state.stageParty.target = 1;
      partyRig.scale.setScalar(1.16);
      partyRig.visible = true;
      spawnPartyBurst(1.35);
    } else {
      state.stageParty.target = 0;
      partyRig.visible = false;
      if (state.partyGuest) {
        state.partyGuest.chibi.group.position.set(JOGET_GUEST_POS.x, 0, JOGET_GUEST_POS.z);
        state.partyGuest.chibi.group.rotation.y = -0.12;
        state.partyGuest.chibi.group.scale.setScalar(1.02);
      }
    }
  }

  function stopParty(immediate = false) {
    const p = state.party;
    if (!p) {
      if (immediate) cleanupPartyNow();
      return;
    }
    if (p.tier === 'pesta') {
      if (immediate) {
        cleanupPartyNow();
        return;
      }
      // Keluar halus: panggung memudar/turun, karakter & kamera kembali perlahan.
      if (!p.ending) {
        p.ending = true;
        state.stageParty.target = 0;
        spawnPartyBurst(1.1);
      }
      return;
    }
    // Pesta Joget selesai: semua berhenti joget dan kembali halus (tamu VIP mengecil lalu hilang).
    if (!immediate && state.partyGuest && state.partyGuest.kind === 'joget') {
      state.partyGuest.leaving = true;
      state.partyGuest.leaveT = 0.3;
    }
    const keepLeavingGuest = Boolean(state.partyGuest?.leaving);
    state.party = null;
    state.partyGiverResidentId = null;
    if (immediate) cleanupPartyNow();
    else if (!keepLeavingGuest) removePartyGuest(true);
  }

  function updateParty(dt) {
    const t = state.time;
    const sp = state.stageParty;
    if (sp.blend !== sp.target) {
      const step = dt / STAGE_FADE_SEC;
      sp.blend = sp.target > sp.blend ? Math.min(sp.target, sp.blend + step) : Math.max(sp.target, sp.blend - step);
    }
    const ease = smoothstep(clamp(sp.blend, 0, 1));
    const stageVisible = sp.blend > 0.001;
    if (stageRoot.visible !== stageVisible) stageRoot.visible = stageVisible;
    if (stageVisible) {
      for (const item of stageMaterials) item.m.opacity = item.baseOpacity * ease;
      const hue = (t * 0.2) % 1;
      for (let i = 0; i < stageBulbMats.length; i += 1) {
        stageBulbMats[i].color.setHSL((hue + i / stageBulbMats.length) % 1, 0.9, 0.65);
      }
      stageNeonMat.color.setHSL((hue + 0.08) % 1, 0.95, 0.62);
      stageConeMatA.color.setHSL((hue + 0.42) % 1, 0.85, 0.6);
      stageConeMatB.color.setHSL((hue + 0.72) % 1, 0.85, 0.62);
      stageAuraMat.color.setHSL((hue + 0.28) % 1, 0.85, 0.66);
      stageAuraMat.opacity = (0.42 + 0.14 * Math.sin(t * 4.6)) * ease;
      stageFloorMat.color.setScalar(0.84 + 0.16 * Math.sin(t * 6.1));
    }

    const p = state.party;
    const stagePartyOn = p?.tier === 'pesta' && (sp.target === 1 || sp.blend > 0.001);
    partyRig.visible = stagePartyOn && sp.blend > 0.03;
    if (partyRig.visible) {
      discoBall.rotation.y += dt * 3.1;
      discoBall.rotation.z += dt * 0.9;
      discoGlowMat.opacity = (0.55 + 0.22 * Math.sin(t * 9)) * ease;
      partyOrbs.forEach((orb, i) => {
        const a = t * 2.48 + (i / partyOrbs.length) * TAU;
        const r = 1.15 + Math.sin(t * 2.7 + i * 1.3) * 0.18;
        orb.position.set(Math.cos(a) * r, Math.sin(a * 1.4 + i) * 0.62, Math.sin(a) * r * 0.35 + 0.15);
        const s = 0.46 + 0.22 * Math.sin(t * 6 + i * 1.1);
        orb.scale.set(s, s, 1);
        orb.material.opacity = 0.95 * ease;
      });
    }

    if (p) {
      if (!p.ending) {
        p.elapsed += dt;
        if (p.tier === 'pesta') {
          p.burstTimer -= dt;
          if (p.burstTimer <= 0) {
            p.burstTimer = 1.05;
            p.bursts += 1;
            spawnPartyBurst(0.95);
          }
        }
        if (p.elapsed >= p.duration) {
          if (p.tier === 'pesta') {
            p.ending = true;
            sp.target = 0;
            spawnPartyBurst(1.15);
          } else {
            stopParty(false);
          }
        }
      } else if (p.tier === 'pesta' && sp.blend <= 0.001) {
        cleanupPartyNow();
      }
    }

    // Tamu VIP pengirim pesta (mahkota emas).
    const guest = state.partyGuest;
    if (guest) {
      const g = guest.chibi.group;
      if (guest.leaving) {
        guest.leaveT -= dt;
        const k = clamp(guest.leaveT / 0.3, 0, 1);
        g.scale.setScalar(1.02 * k);
        resetChibiPose(guest.chibi.parts, dt, 12);
        if (guest.leaveT <= 0) removePartyGuest(true);
      } else if (guest.kind === 'joget' && state.party?.tier === 'joget') {
        const beat = t * 7.2 + 0.9;
        g.position.set(JOGET_GUEST_POS.x, Math.abs(Math.sin(beat * 0.5)) * 0.22, JOGET_GUEST_POS.z);
        g.rotation.y = -0.12 + Math.sin(beat * 0.25) * 0.3;
        g.scale.setScalar(1.02);
        danceChibiParts(guest.chibi.parts, beat, dt, 1.0);
      } else if (guest.kind === 'stage' && p?.tier === 'pesta' && sp.blend > 0.001) {
        const total = state.residents.size + 1;
        const pose = stageRingPose(state.residents.size, total);
        const beat = t * 8.6 + 1.4;
        const k = ease;
        g.visible = true;
        g.scale.setScalar(Math.max(0.01, 1.02 * k));
        g.position.set(pose.x, STAGE_TOP * k + Math.abs(Math.sin(beat * 0.5)) * 0.24 * k, pose.z);
        g.rotation.y = pose.yaw + Math.sin(beat * 0.25) * 0.22;
        danceChibiParts(guest.chibi.parts, beat, dt, 1.12);
      }
    }
  }

  // ── Kontrol presentasi (dipanggil overlay.js) ─────────────────────────────

  function resetPerformance() {
    state.siren = false;
    state.shake = 0;
    state.gateFlash = 0;
    state.sirenT = 0;
    state.talking = false;
    state.talkTime = 0;
    state.doorRattle = 0;
    state.camMode = 'wide';
    state.camBlend = 0;
    applySiren(false, 0);
  }

  function beginReview(decision) {
    clearFx();
    resetPerformance();
    // Pintu ditutup dulu selama Pak Mayor menilai & berbicara; baru dibuka saat allow setelah selesai bicara.
    state.doorsTarget = 0;
    state.mayorMood = 'review';
    state.mayorMoodSince = 0;
    syncCitizens(state.lastCitizens);
    spawnEntrant(decision);
  }

  /** Fase bicara: kamera zoom ke wajah Pak Mayor, mulut & kepala beranimasi bicara, pintu tetap tertutup. */
  function beginSpeaking() {
    state.mayorMood = 'speaking';
    state.mayorMoodSince = 0;
    state.talking = true;
    state.talkTime = 0;
    state.camMode = 'closeup';
    state.doorsTarget = 0;
  }

  function reveal(decision, stateSnapshot) {
    const citizens = stateSnapshot?.citizens ?? state.lastCitizens;
    state.lastCitizens = Array.isArray(citizens) ? citizens : state.lastCitizens;
    const kind = decision.decision;
    const skipId = kind === 'allow' ? decision.id : null;
    state.resetRequested = false;
    state.skippedEntrantId = skipId;

    const e = state.entrant;
    const mood = ['happy', 'angry', 'bored'].includes(decision.mood)
      ? decision.mood
      : kind === 'allow' ? 'happy' : kind === 'ban' ? 'angry' : 'bored';
    state.mayorMood = mood;
    state.mayorMoodSince = 0;
    state.talking = false;
    state.camMode = 'wide';

    if (kind === 'allow') {
      state.doorsTarget = 1;
      state.gateFlash = 1;
      spawnConfetti();
      spawnGlowBurst(new THREE.Vector3(0.25, 4.9, 1.6), 0xffd88a, 14, 2.6, 0.55, 1.1, -0.6);
      if (e) {
        e.state = 'walkIn';
        e.t = 0;
        e.dur = 1.9;
        e.curveIn = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.08, 0, 1.25),
          new THREE.Vector3(0.16, 0, -1.7),
          new THREE.Vector3(0.95, 0, -3.35),
          new THREE.Vector3(1.4, 0, -4.2),
          new THREE.Vector3(0.45, 0, -4.4),
        ]);
        e.pendingResident = {
          id: decision.id,
          username: decision.username,
          color: safeColor(decision.color),
          initial: decision.initial || '★',
          vip: Boolean(decision.vip),
        };
      }
      syncCitizens(state.lastCitizens, { skipId });
    } else if (kind === 'reject') {
      state.doorsTarget = 0;
      state.doorRattle = 0.6;
      state.shake = 0.13;
      spawnPuffs(new THREE.Vector3(0.1, 0.15, 1.15), 12, 1.35);
      if (e) {
        e.state = 'turningAway';
        e.t = 0;
        e.dur = 1.45;
        const start = e.chibi.group.position.clone();
        e.rejectCurve = new THREE.CatmullRomCurve3([
          start,
          new THREE.Vector3(0.4, 0, 2.6),
          new THREE.Vector3(1.7, 0, 4.5),
          new THREE.Vector3(2.75, 0, 5.85),
        ]);
        e.walkPhase = 0;
      }
      syncCitizens(state.lastCitizens);
    } else {
      state.doorsTarget = 0;
      state.siren = true;
      state.sirenT = 0;
      state.shake = 0.4;
      if (e) {
        e.state = 'launched';
        e.t = 0;
        e.dur = 1.45;
        e.launchVel.set(1.6, 8.2, 3.4);
        e.spin.set(rand(6, 10), rand(-3, 3), rand(8, 13));
        spawnPuffs(e.chibi.group.position.clone().setY(0.6), 12, 0.7);
        spawnGlowBurst(e.chibi.group.position.clone().setY(0.9), 0xff7a62, 12, 3.4, 0.48, 0.75, -2.5);
        spawnGlowBurst(e.chibi.group.position.clone().setY(0.9), 0xffd166, 10, 2.6, 0.4, 0.7, -1.5);
      }
      syncCitizens(state.lastCitizens);
    }
  }

  function goIdle() {
    // Kalau entrant sudah lolos tapi belum sempat masuk loop, langsung daftarkan sebagai warga.
    const e = state.entrant;
    if (e && e.pendingResident && !e.promoted) {
      promoteEntrant();
    }
    removeEntrant();
    state.doorsTarget = 1;
    state.mayorMood = 'idle';
    state.mayorMoodSince = 0;
    state.talking = false;
    state.talkTime = 0;
    state.doorRattle = 0;
    state.camMode = 'wide';
    state.shake = 0;
    state.siren = false;
    state.sirenT = 0;
    applySiren(false, 0);
    state.skippedEntrantId = null;
    syncCitizens(state.lastCitizens);
  }

  // ── Animasi Pak Mayor ─────────────────────────────────────────────────────

  function sampleKeys(keys, t) {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i += 1) {
      if (t <= keys[i][0]) {
        const [t0, v0] = keys[i - 1];
        const [t1, v1] = keys[i];
        const u = smoothstep((t - t0) / (t1 - t0));
        return lerp(v0, v1, u);
      }
    }
    return keys[keys.length - 1][1];
  }

  const MAYOR_Z = { left: -0.26, right: 0.26 };
  const sirenRed = new THREE.Color(0xff465c);
  const sirenBlue = new THREE.Color(0x4d8cff);
  const warmBulb = new THREE.Color(0xffc46a);
  const lanternBaseEmissive = new THREE.Color(0xffb347);
  const lanternBaseBody = new THREE.Color(0xffd06f);
  const pureWhite = new THREE.Color(0xffffff);
  const partyColor = new THREE.Color();
  const partyColorB = new THREE.Color();
  const TOWN_LAMP_GLOW = 0xffbf6a;
  const DECOR_LAMP_GLOW = 0xffc16b;
  const FOUNTAIN_GLOW = 0x8fe3ff;

  /** Lampu warna-warni berputar selama pesta (lantern, lampu gerbang, lampu kota, air mancur). */
  function applyPartyLights(t) {
    const speed = 0.27;
    lanterns.forEach((l, i) => {
      partyColor.setHSL((t * speed + i * 0.22) % 1, 0.92, 0.62);
      l.glowMat.color.copy(partyColor);
      l.glowMat.opacity = 0.95;
      l.bodyMat.emissive.copy(partyColor);
      l.bodyMat.emissiveIntensity = 2.4;
      l.bodyMat.color.copy(partyColor).lerp(pureWhite, 0.35);
    });
    partyColor.setHSL((t * speed) % 1, 0.95, 0.62);
    gateLight.color.copy(partyColor);
    gateLight.intensity = 40 + Math.sin(t * 8.5) * 8;
    partyColorB.setHSL((t * speed + 0.5) % 1, 0.92, 0.6);
    townLight.color.copy(partyColorB);
    townLight.intensity = 46 + Math.sin(t * 7.4 + 0.8) * 9;
    townLamps.forEach((item, i) => {
      item.glow.material.color.setHSL((t * speed + i * 0.18 + 0.1) % 1, 0.92, 0.64);
      item.glow.material.opacity = 0.76 + 0.15 * Math.sin(t * 7 + i);
    });
    if (fountainGlowMat) {
      fountainGlowMat.color.setHSL((t * speed + 0.33) % 1, 0.92, 0.68);
      fountainGlowMat.opacity = 0.62 + 0.16 * Math.sin(t * 6);
    }
    decorLampGlows.forEach((item, i) => {
      item.material.color.setHSL((t * speed + i * 0.13) % 1, 0.9, 0.66);
    });
  }

  /** Kembalikan warna lampu yang tidak di-reset otomatis oleh updateDayCycle. */
  function resetPartyLightTints() {
    townLamps.forEach((item) => item.glow.material.color.setHex(TOWN_LAMP_GLOW));
    decorLampGlows.forEach((item) => item.material.color.setHex(DECOR_LAMP_GLOW));
    if (fountainGlowMat) fountainGlowMat.color.setHex(FOUNTAIN_GLOW);
  }

  function applyLanternBase() {
    const lamp = dayState.lamp;
    for (const l of lanterns) {
      l.glowMat.color.copy(warmBulb);
      l.glowMat.opacity = (0.12 + 0.68 * lamp) + 0.06 * lamp * Math.sin(state.time * 2 + l.phase);
      l.bodyMat.color.copy(lanternBaseBody).lerp(pureWhite, 0.25);
      l.bodyMat.emissive.copy(lanternBaseEmissive);
      l.bodyMat.emissiveIntensity = 0.32 + 1.38 * lamp + 0.12 * lamp * Math.sin(state.time * 1.7 + l.phase);
    }
  }

  function applySiren(active, t) {
    const isBlue = active && Math.floor(t / 0.16) % 2 === 1;
    const color = active ? (isBlue ? sirenBlue : sirenRed) : warmBulb;
    if (active) {
      for (const l of lanterns) {
        l.glowMat.color.copy(color);
        l.glowMat.opacity = 0.95;
        l.bodyMat.emissive.copy(color);
        l.bodyMat.emissiveIntensity = 2.3;
        l.bodyMat.color.copy(color).lerp(pureWhite, 0.35);
      }
      gateLight.color.copy(color);
      gateLight.intensity = 38;
    } else {
      gateLight.color.copy(dayState.gateLightColor);
      gateLight.intensity = dayState.gateLightInt;
      applyLanternBase();
    }
  }

  // ── Siklus waktu: langit, matahari, bulan, lampu, dan suasana mengikuti jam lokal ──

  function updateDayCycle(time) {
    let hours;
    if (clockOverrideHours !== null) {
      hours = clockOverrideHours;
    } else if (christmasNight) {
      // Khusus tema Natal: tanpa override waktu, suasana selalu malam Natal (20:30).
      hours = 20.5;
    } else {
      const now = new Date();
      hours = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600 + now.getMilliseconds() / 3600000;
    }
    dayState.hours = hours;
    dayState.phase = timePhaseLabel(hours);
    const day = evaluateDayCycle(hours);

    // 1. Gradien langit (canvas 8×512) — digambar ulang hanya saat warna berubah.
    const skyKey = `${day.top.join(',')}|${day.mid.join(',')}|${day.hor.join(',')}|${day.low.join(',')}`;
    if (skyKey !== lastSkyKey) {
      lastSkyKey = skyKey;
      const gradient = skyCtx.createLinearGradient(0, 0, 0, 512);
      gradient.addColorStop(0, cssRgb(day.top));
      gradient.addColorStop(0.4, cssRgb(day.mid));
      gradient.addColorStop(0.7, cssRgb(day.hor));
      gradient.addColorStop(1, cssRgb(day.low));
      skyCtx.fillStyle = gradient;
      skyCtx.fillRect(0, 0, 8, 512);
      skyTexture.needsUpdate = true;
    }

    // 2. Kabut & eksposur.
    setColorFromRgb(scene.fog.color, day.fog);
    scene.fog.near = day.fogNear;
    scene.fog.far = day.fogFar;
    renderer.toneMappingExposure = day.exposure;

    // 3. Cahaya utama (matahari di siang, bulan di malam, oranye di subuh/senja).
    setColorFromRgb(hemiLight.color, day.hemiSky);
    setColorFromRgb(hemiLight.groundColor, day.hemiGround);
    hemiLight.intensity = day.hemiInt;
    setColorFromRgb(moonKey.color, day.keyCol);
    moonKey.intensity = day.keyInt;
    warmKey.intensity = day.warmInt;

    // 4. Lampu buatan: terang saat malam, redup saat siang; tetap menyala saat sirine.
    const lamp = day.lamp;
    dayState.lamp = lamp;
    dayState.gateLightColor.setHex(0xffc575);
    dayState.gateLightInt = 3 + 27 * lamp;
    if (!state.siren) {
      gateLight.color.copy(dayState.gateLightColor);
      gateLight.intensity = dayState.gateLightInt;
      townLight.color.setHex(0xffae5a);
      townLight.intensity = (3 + 37 * lamp) * (0.92 + 0.08 * Math.sin(time * 1.7)) + 2 * lamp * Math.sin(time * 1.1);
      applyLanternBase();
    }
    townLamps.forEach((item, i) => {
      const pulse = 0.86 + 0.14 * Math.sin(time * 1.8 + i * 1.4);
      item.glow.material.opacity = (0.07 + 0.58 * lamp) * pulse;
    });
    decorLampGlows.forEach((item, i) => {
      item.material.opacity = (0.1 + 0.45 * lamp) * (0.9 + 0.1 * Math.sin(time * 2.1 + i));
    });
    if (fountainGlowMat) fountainGlowMat.opacity = 0.16 + 0.39 * lamp;
    if (hillLightsMat) hillLightsMat.opacity = 0.1 + 0.76 * day.star;
    townTwinkleMat.opacity = 0.12 + 0.8 * lamp;

    // 5. Lantai kota lebih terang di siang hari.
    for (const target of groundColorTargets) {
      target.material.color.copy(target.base).multiplyScalar(day.ground);
    }

    // 6. Bintang (kelap-kelip per bintang), bulan, awan.
    dayState.star = day.star;
    starUniforms.uTime.value = time;
    starUniforms.uFade.value = day.star;
    stars.visible = day.star > 0.01;
    moonMat.opacity = day.moon;
    moonHalGlowMat.opacity = 0.55 * day.moon;
    moonGroup.visible = day.moon > 0.01;
    for (const cloud of clouds) {
      cloud.material.opacity = cloud.userData.baseOp * day.cloudOp;
      setColorFromRgb(cloud.material.color, day.cloud);
    }

    // 7. Matahari: terbit ±04:30, memuncak ±11:40, terbenam ±18:45.
    const sunVis = day.sun;
    dayState.sunVis = sunVis;
    sunGroup.visible = sunVis > 0.008;
    if (sunGroup.visible) {
      const p = clamp((hours - 4.5) / (18.8 - 4.5), 0, 1);
      const arc = Math.sin(p * Math.PI);
      dayState.sunArc = arc;
      sunGroup.position.set(lerp(-24.7, -33.9, p), 6.85 + arc * 4.55, -49.5);
      sunGroup.scale.setScalar(1 + (1 - arc) * 0.24);
      setColorFromRgb(sunDiscMat.color, day.sunCol);
      setColorFromRgb(sunHaloMat.color, day.sunGlow);
      sunDiscMat.opacity = sunVis;
      sunHaloMat.opacity = sunVis * (0.5 + (1 - arc) * 0.26);
      sunCoreMat.opacity = sunVis * (0.55 + arc * 0.15);
    } else {
      dayState.sunArc = 0;
    }
  }

  function updateMayor(dt) {
    const m = mayor;
    const mood = state.mayorMood;
    const t = state.time;
    const mt = state.mayorMoodSince;
    if (mood !== 'idle') state.mayorMoodSince += dt;
    if (mood === 'speaking' && state.talking) state.talkTime += dt;

    let headX = 0;
    let headY = 0;
    let headZ = Math.sin(t * 0.85) * 0.018;
    let leftZ = MAYOR_Z.left;
    let leftX = 0;
    let rightZ = MAYOR_Z.right;
    let rightX = 0;
    let eyeScaleY = 1;
    let happyEyes = false;
    let browLY = 0;
    let browRY = 0;
    let browLZ = 0;
    let browRZ = 0;
    let pupilX = 0;
    let pupilY = 0;
    let pupilScale = 1;
    let mouth = 'smile';
    let steamTarget = 0;
    let bodySway = Math.sin(t * 1.1) * 0.012;

    // Pesta Joget: Pak Mayor ikut joget saat tidak sedang menilai/bicara (fase bicara tetap prioritas).
    const party = state.party;
    const partyDancing = Boolean(party) && mood !== 'speaking' && mood !== 'review';
    const partyBeatRate = party?.tier === 'pesta' ? 8.6 : 7.2;
    const stageEase = smoothstep(clamp(state.stageParty.blend, 0, 1));
    const onStage = stageEase > 0.001;

    // Kedip alami saat idle/review
    if (mood === 'idle' || mood === 'review') {
      const cycle = (t + 1.2) % 4.6;
      if (cycle > 4.36) eyeScaleY = 0.12;
    }

    if (mood === 'review') {
      headZ = Math.sin(t * 2.2) * 0.085;
      headY = 0.13;
      browLY = 0.07;
      browLZ = -0.12;
      browRZ = 0.04;
      pupilX = 0.07;
      mouth = 'flat';
      leftZ = -0.42;
      leftX = -0.5;
      rightZ = 0.58;
      rightX = 0.12;
    } else if (mood === 'happy') {
      happyEyes = true;
      mouth = 'happy';
      headZ = Math.sin(mt * 5.2) * 0.05 * Math.exp(-mt * 1.2);
      headX = Math.sin(mt * 8.5) * 0.1 * Math.exp(-mt * 2.2);
      browLY = 0.06;
      browRY = 0.06;
      browLZ = -0.12;
      browRZ = 0.12;
      // Lambaian tangan kanan
      rightZ = 1.95 + Math.sin(t * 9) * 0.2;
      rightX = -0.28;
      // Stempel: angkat lalu hentakkan
      const stampZ = sampleKeys([[0, -0.42], [0.28, -2.05], [0.46, -2.12], [0.66, 0.56], [0.86, 0.38], [1.2, -0.3]], mt);
      const stampX = sampleKeys([[0, -0.5], [0.3, -0.15], [0.56, -0.15], [0.66, -0.95], [0.8, -0.75], [1.2, -0.2]], mt);
      leftZ = stampZ;
      leftX = stampX;
      // Lompatan kecil saat stempel menghantam
      const hop = mt > 0.58 && mt < 0.9 ? Math.sin(((mt - 0.58) / 0.32) * Math.PI) * 0.12 : 0;
      bodySway = Math.sin(t * 4.5) * 0.014 + hop;
    } else if (mood === 'bored') {
      mouth = 'frown';
      eyeScaleY = 0.5 + 0.04 * Math.sin(t * 1.8);
      pupilY = -0.055;
      browLY = -0.02;
      browRY = -0.02;
      browLZ = 0.06;
      browRZ = -0.06;
      headY = Math.sin(mt * 10.5) * 0.26 * Math.exp(-mt * 2.0);
      headZ = -0.075 + Math.sin(t * 1.2) * 0.02;
      leftZ = -0.2;
      leftX = -0.1;
      rightZ = 0.2;
      rightX = -0.08;
    } else if (mood === 'speaking') {
      // Wajah dekat kamera: kepala mengangguk kecil, alis & tangan bergerak, mulut bicara.
      mouth = 'talk';
      headX = Math.sin(t * 4.6) * 0.045 + Math.sin(t * 9.3) * 0.012;
      headY = Math.sin(t * 1.5) * 0.04;
      headZ = Math.sin(t * 2.4) * 0.035;
      browLY = 0.035 + Math.sin(t * 3.1) * 0.03;
      browRY = 0.03 + Math.sin(t * 2.7 + 0.7) * 0.03;
      browLZ = -0.05;
      browRZ = 0.05;
      pupilX = Math.sin(t * 1.8) * 0.022;
      rightZ = 0.58 + Math.sin(t * 3.2) * 0.16;
      rightX = -0.22 + Math.sin(t * 2.4) * 0.08;
      leftZ = -0.38 + Math.sin(t * 2.1) * 0.06;
      leftX = -0.42 + Math.sin(t * 1.9) * 0.06;
      bodySway = Math.sin(t * 3.6) * 0.022;
    } else if (mood === 'angry') {
      mouth = 'angry';
      headZ = Math.sin(t * 24) * 0.045;
      browLY = -0.04;
      browRY = -0.04;
      browLZ = -0.52;
      browRZ = 0.52;
      headX = 0.04;
      rightZ = 1.32 + Math.sin(t * 25) * 0.16;
      rightX = -0.3;
      leftZ = -0.62;
      leftX = -0.28;
      bodySway = Math.abs(Math.sin(t * 20)) * 0.035;
      steamTarget = 1;
    }

    if (partyDancing) {
      // Joget: lompat-lompat kecil, kedua tangan melambai ke atas, kepala & badan bergoyang mengikuti irama.
      const beat = party.elapsed * partyBeatRate + 0.4;
      happyEyes = true;
      mouth = 'happy';
      headX = Math.sin(beat * 0.5) * 0.09;
      headY = Math.sin(beat * 0.25) * 0.2;
      headZ = Math.sin(beat * 0.5) * 0.2;
      browLY = 0.07;
      browRY = 0.07;
      browLZ = -0.14;
      browRZ = 0.14;
      leftZ = -2.02 - Math.sin(beat + 0.6) * 0.44;
      leftX = -0.12;
      rightZ = 2.12 + Math.sin(beat) * 0.44;
      rightX = -0.16;
      bodySway = Math.abs(Math.sin(beat * 0.5)) * (party.tier === 'pesta' ? 0.2 : 0.16);
      steamTarget = 0;
    }

    // Terapkan ke objek dengan redaman halus
    const f = (cur, target, lambda = 12) => damp(cur, target, lambda, dt);
    m.head.rotation.x = f(m.head.rotation.x, headX);
    m.head.rotation.y = f(m.head.rotation.y, headY);
    m.head.rotation.z = f(m.head.rotation.z, headZ);
    m.leftArm.rotation.z = f(m.leftArm.rotation.z, leftZ, partyDancing ? 24 : mood === 'happy' ? 20 : 12);
    m.leftArm.rotation.x = f(m.leftArm.rotation.x, leftX, partyDancing ? 20 : mood === 'happy' ? 20 : 12);
    m.rightArm.rotation.z = f(m.rightArm.rotation.z, rightZ, partyDancing ? 24 : mood === 'happy' || mood === 'angry' ? 22 : 12);
    m.rightArm.rotation.x = f(m.rightArm.rotation.x, rightX, partyDancing ? 20 : 14);

    m.browL.position.y = f(m.browL.position.y, 1.1 + browLY, 16);
    m.browR.position.y = f(m.browR.position.y, 1.1 + browRY, 16);
    m.browL.rotation.z = f(m.browL.rotation.z, browLZ, 16);
    m.browR.rotation.z = f(m.browR.rotation.z, browRZ, 16);

    m.pupils.position.x = f(m.pupils.position.x, pupilX, 14);
    m.pupils.position.y = f(m.pupils.position.y, pupilY, 14);
    const targetPupilScale = f(m.pupils.scale.x, pupilScale, 14);
    m.pupils.scale.setScalar(targetPupilScale);

    m.eyeOpen.visible = !happyEyes;
    m.eyesHappy.visible = happyEyes;
    if (!happyEyes) {
      const y = f(m.eyeOpen.scale.y, eyeScaleY, 26);
      m.eyeOpen.scale.y = y;
    }

    m.mouthSmile.visible = mouth === 'smile';
    m.mouthFlat.visible = mouth === 'flat';
    m.mouthFrown.visible = mouth === 'frown';
    m.mouthOpenHappy.visible = mouth === 'happy';
    m.mouthOpenAngry.visible = mouth === 'angry';
    m.mouthTalk.visible = mouth === 'talk';
    const openScale = f(m.mouthOpenHappy.scale.x, mouth === 'happy' ? 1 : 0.2, 20);
    m.mouthOpenHappy.scale.setScalar(openScale);
    m.mouthOpenAngry.scale.setScalar(f(m.mouthOpenAngry.scale.x, mouth === 'angry' ? 1 : 0.2, 20));
    if (mouth === 'talk') {
      // Buka-tutup mulut beberapa frekuensi supaya terasa seperti suku kata, bukan buka-tutup monoton.
      const talkOpen = clamp(
        0.5 + 0.3 * Math.sin(t * 19.5) + 0.18 * Math.sin(t * 11.3 + 1.4) + 0.1 * Math.sin(t * 31 + 0.6),
        0.16,
        1.06,
      );
      m.mouthTalk.scale.set(1, talkOpen, 1);
      m.mouthTalk.position.z = 0.83 + talkOpen * 0.04;
    }

    // Kacamata hitam muncul saat Pak Mayor naik ke panggung Pesta Raya.
    if (m.sunglasses) {
      const wearing = onStage && party?.tier === 'pesta';
      m.sunglasses.visible = wearing && stageEase > 0.04;
      if (m.sunglasses.visible) {
        m.sunglasses.scale.setScalar(clamp((stageEase - 0.04) / 0.45, 0.01, 1));
      }
    }

    // Uap marah
    let anySteam = false;
    m.steamPuffs.forEach((puff, i) => {
      const phase = ((mt * 0.85 + i * 0.27) % 1);
      const active = steamTarget > 0 && mood === 'angry' && mt > 0.05;
      const op = active ? Math.sin(Math.min(1, phase * 1.25) * Math.PI) * 0.8 : 0;
      puff.material.opacity = f(puff.material.opacity, op, 12);
      if (puff.material.opacity > 0.02) anySteam = true;
      const baseX = 0.62 + i * 0.13 - (i % 2) * 0.05;
      puff.position.set(baseX + Math.sin(phase * 5 + i) * 0.1, 5.0 + phase * 0.95, 0.35);
      const sc = 0.7 + phase * 0.9;
      puff.scale.setScalar(sc);
    });
    m.steam.visible = anySteam;

    // Napas, lompatan, & pindah ke tengah panggung (Pesta Raya) dengan mulus.
    const danceBeat = partyDancing ? party.elapsed * partyBeatRate + 0.4 : 0;
    const stageLift = STAGE_TOP * stageEase;
    mayorRoot.position.x = lerp(MAYOR_HOME.x, STAGE_MAYOR_POS.x, stageEase);
    mayorRoot.position.z = lerp(MAYOR_HOME.z, STAGE_MAYOR_POS.z, stageEase);
    mayorRoot.position.y = stageLift + Math.sin(t * 1.65) * 0.035 + bodySway;
    mayorRoot.scale.setScalar(lerp(MAYOR_HOME.scale, 1.0, stageEase));
    const stageSwayScale = party?.tier === 'pesta' ? 1.35 : 1;
    mayorRoot.rotation.z = f(
      mayorRoot.rotation.z,
      partyDancing ? Math.sin(danceBeat * 0.5) * 0.085 * stageSwayScale : mood === 'angry' ? Math.sin(t * 22) * 0.018 : 0,
      partyDancing ? 18 : 14,
    );
    mayorRoot.rotation.y = f(
      mayorRoot.rotation.y,
      lerp(MAYOR_HOME.rotY, 0, stageEase) +
        (mood === 'review' ? 0.05 : 0) +
        (partyDancing ? Math.sin(danceBeat * 0.5 + 0.8) * (onStage ? 0.42 : 0.34) : 0),
      partyDancing ? 16 : 6,
    );
    mayorShadow.position.x = lerp(MAYOR_SHADOW_HOME.x, STAGE_MAYOR_POS.x, stageEase);
    mayorShadow.position.z = lerp(MAYOR_SHADOW_HOME.z, STAGE_MAYOR_POS.z, stageEase);
    mayorShadow.position.y = MAYOR_SHADOW_HOME.y + (STAGE_TOP - 0.01) * stageEase;
    m.head.position.y = 2.78 + Math.sin(t * 1.65 + 0.4) * 0.015;
  }

  // ── Update warga, entrant, gerbang, efek ───────────────────────────────────

  function animateChibiParts(chibi, walkPhase, amount = 1, bob = 0) {
    const { legL, legR, armL, armR, bodyGroup } = chibi.parts;
    const swing = Math.sin(walkPhase) * 0.72 * amount;
    legL.rotation.x = swing;
    legR.rotation.x = -swing;
    armL.rotation.x = -swing * 0.85;
    armR.rotation.x = swing * 0.85;
    bodyGroup.position.y = Math.abs(Math.sin(walkPhase)) * 0.07 * amount;
    bodyGroup.rotation.z = Math.sin(walkPhase) * 0.035 * amount;
    bodyGroup.position.y += bob;
  }

  function resetChibiPose(parts, dt, lambda = 12) {
    parts.armL.rotation.z = damp(parts.armL.rotation.z, -0.28, lambda, dt);
    parts.armR.rotation.z = damp(parts.armR.rotation.z, 0.28, lambda, dt);
    parts.bodyGroup.rotation.x = damp(parts.bodyGroup.rotation.x, 0, lambda, dt);
    parts.bodyGroup.rotation.y = damp(parts.bodyGroup.rotation.y, 0, lambda, dt);
    parts.head.rotation.x = damp(parts.head.rotation.x, 0, lambda, dt);
    parts.head.rotation.y = damp(parts.head.rotation.y, 0, lambda, dt);
    parts.head.rotation.z = damp(parts.head.rotation.z, 0, lambda, dt);
    parts.legL.rotation.z = damp(parts.legL.rotation.z || 0, 0, lambda, dt);
    parts.legR.rotation.z = damp(parts.legR.rotation.z || 0, 0, lambda, dt);
  }

  /** Pose joget chibi: tangan ke atas melambai, badan bergoyang, kepala mengangguk. */
  function danceChibiParts(parts, beat, dt, energy = 1) {
    const { legL, legR, armL, armR, bodyGroup, head } = parts;
    const raise = 1.45 + 0.62 * energy + Math.sin(beat) * 0.36;
    armL.rotation.z = damp(armL.rotation.z, -(raise + 0.35), 18, dt);
    armR.rotation.z = damp(armR.rotation.z, raise + 0.35, 18, dt);
    armL.rotation.x = damp(armL.rotation.x, 0, 18, dt);
    armR.rotation.x = damp(armR.rotation.x, 0, 18, dt);
    legL.rotation.x = Math.sin(beat) * 0.55 * energy;
    legR.rotation.x = -Math.sin(beat) * 0.55 * energy;
    legL.rotation.z = Math.sin(beat) * 0.06;
    legR.rotation.z = -Math.sin(beat) * 0.06;
    bodyGroup.position.y = 0;
    bodyGroup.rotation.z = Math.sin(beat * 0.5 + 0.5) * 0.17 * energy;
    bodyGroup.rotation.x = 0;
    bodyGroup.rotation.y = Math.sin(beat) * 0.22;
    head.rotation.x = -0.07 + Math.sin(beat * 2) * 0.05;
    head.rotation.y = 0;
    head.rotation.z = Math.sin(beat + 0.7) * 0.15;
  }

  function updateResidents(dt) {
    const stageEase = smoothstep(clamp(state.stageParty.blend, 0, 1));
    const stageOn = state.stageParty.blend > 0.001;
    const party = state.party;
    const jogetMode = Boolean(party) && party.tier === 'joget';
    const partyBeat = state.time * 7.2;
    const baseAngle = state.time * PARTY_RING.speed + 0.6;
    const stageGuest = state.partyGuest && state.partyGuest.kind === 'stage' && !state.partyGuest.leaving ? state.partyGuest : null;
    const ringTotal = state.residents.size + (stageGuest ? 1 : 0);
    let index = 0;
    for (const res of state.residents.values()) {
      const g = res.chibi.group;
      const townX = LOOP.cx + res.rx * Math.cos(res.t);
      const townZ = LOOP.cz + res.rz * Math.sin(res.t);
      const townDx = -res.rx * Math.sin(res.t);
      const townDz = res.rz * Math.cos(res.t);
      const townYaw = Math.atan2(townDx, townDz);
      if (stageOn) {
        // Pesta Raya: warga kota naik ke panggung, joget memutar mengelilingi Pak Mayor.
        const pose = stageRingPose(index, ringTotal, baseAngle);
        const beat = state.time * 8.6 + res.bob * 0.7 + index * 0.42;
        const bounce = Math.abs(Math.sin(beat * 0.5)) * 0.24 * stageEase;
        g.position.set(lerp(townX, pose.x, stageEase), STAGE_TOP * stageEase + bounce, lerp(townZ, pose.z, stageEase));
        g.rotation.y = lerpAngle(townYaw, pose.yaw + Math.sin(beat * 0.25) * 0.3, stageEase);
        danceChibiParts(res.chibi.parts, beat, dt, 1.12);
      } else if (jogetMode) {
        // Pesta Joget: cukup joget di tempat menghadap kamera.
        const beat = partyBeat + res.bob * 0.8;
        g.position.set(townX, Math.abs(Math.sin(beat * 0.5)) * 0.26, townZ);
        g.rotation.y = damp(g.rotation.y, Math.sin(beat * 0.25 + res.bob) * 0.5, 7, dt);
        danceChibiParts(res.chibi.parts, beat, dt, 1.0);
      } else {
        // Aktivitas normal: jalan mengelilingi air mancur; kembali halus setelah pesta.
        res.t += res.speed * dt;
        const x = LOOP.cx + res.rx * Math.cos(res.t);
        const z = LOOP.cz + res.rz * Math.sin(res.t);
        const dx = -res.rx * Math.sin(res.t);
        const dz = res.rz * Math.cos(res.t);
        g.position.x = x;
        g.position.z = z;
        g.position.y = damp(g.position.y, 0, 10, dt);
        g.rotation.y = dampAngle(g.rotation.y, Math.atan2(dx, dz), 8, dt);
        resetChibiPose(res.chibi.parts, dt, 10);
        animateChibiParts(res.chibi, res.t * 5.2 + res.bob, 0.9, 0);
      }
      index += 1;
      const z = g.position.z;
      if (res.fadeIn < 1) {
        res.fadeIn = Math.min(1, res.fadeIn + dt * 3.5);
      }
      // Label menghadap kamera secara otomatis (Sprite), sedikit lebih kecil saat jauh / di panggung.
      const label = res.chibi.parts.label;
      const depth = clamp((z + 10.5) / 7.5, 0, 1);
      const sc = (0.62 + depth * 0.27) * lerp(1, 0.88, stageEase);
      label.scale.set(1.76 * sc, 0.44 * sc, 1);
    }
  }

  function updateEntrant(dt) {
    const e = state.entrant;
    if (!e) return;
    const g = e.chibi.group;
    const parts = e.chibi.parts;

    if (e.state === 'runToGate') {
      e.t += dt;
      const u = clamp(e.t / e.dur, 0, 1);
      const eased = easeInOutCubic(u);
      const p = e.curve.getPointAt(eased);
      const tan = e.curve.getTangentAt(eased);
      g.position.set(p.x, Math.abs(Math.sin(u * Math.PI * 4)) * 0.05, p.z);
      g.rotation.y = Math.atan2(tan.x, tan.z);
      resetChibiPose(parts, dt, 10);
      animateChibiParts(e.chibi, e.t * 15, 1);
      if (u >= 1) {
        e.state = 'atGate';
        e.t = 0;
        g.position.set(0.08, 0, 1.25);
        g.rotation.y = Math.PI + 0.12;
      }
    } else if (e.state === 'atGate') {
      e.t += dt;
      const party = state.party;
      if (party) {
        // Ikut joget di depan gerbang selama pesta.
        const beat = state.time * (party.tier === 'pesta' ? 8.6 : 7.2) + 1.7;
        g.position.y = Math.abs(Math.sin(beat * 0.5)) * 0.26;
        g.rotation.z = 0;
        danceChibiParts(parts, beat, dt, party.tier === 'pesta' ? 1.18 : 0.95);
      } else {
        // menunggu, sedikit bergoyang
        g.position.y = 0;
        resetChibiPose(parts, dt, 10);
        animateChibiParts(e.chibi, 0, 0);
        parts.bodyGroup.position.y = Math.sin(state.time * 3.2) * 0.025;
      }
    } else if (e.state === 'walkIn') {
      e.t += dt;
      const u = clamp(e.t / e.dur, 0, 1);
      const eased = u; // jalan santai, kecepatan konstan
      const p = e.curveIn.getPointAt(eased);
      const tan = e.curveIn.getTangentAt(eased);
      g.position.set(p.x, 0, p.z);
      g.rotation.y = Math.atan2(tan.x, tan.z);
      resetChibiPose(parts, dt, 10);
      animateChibiParts(e.chibi, e.t * 14, 0.95);
      // Mengecil sedikit saat masuk supaya terasa masuk ke kota
      const sc = lerp(1, 0.92, u);
      g.scale.setScalar(sc);
      if (u >= 1) {
        promoteEntrant();
        removeEntrant();
      }
    } else if (e.state === 'turningAway') {
      e.t += dt;
      const u = clamp(e.t / e.dur, 0, 1);
      resetChibiPose(parts, dt, 10);
      if (u < 0.24) {
        // kaget & menunduk
        g.rotation.z = Math.sin(u * 40) * 0.05;
        g.position.y = -Math.sin((u / 0.24) * Math.PI) * 0.04;
        animateChibiParts(e.chibi, 0, 0);
      } else {
        const wu = (u - 0.24) / 0.76;
        const eased = easeInOutCubic(wu);
        const p = e.rejectCurve.getPointAt(eased);
        const tan = e.rejectCurve.getTangentAt(eased);
        g.position.set(p.x, 0, p.z);
        g.rotation.y = Math.atan2(-tan.x, -tan.z) * 0.25 + Math.atan2(tan.x, tan.z) * 0.75;
        g.rotation.z = 0;
        animateChibiParts(e.chibi, e.t * 12, 0.8);
        // menunduk lesu
        parts.head.rotation.x = 0.22;
      }
      // memudar di ujung jalan pulang
      const fade = u > 0.84 ? 1 - (u - 0.84) / 0.16 : 1;
      g.traverse((o) => {
        if (o.isSprite) {
          o.material.opacity = fade;
        }
      });
      if (u >= 1) removeEntrant();
    } else if (e.state === 'launched') {
      e.t += dt;
      parts.shadow.visible = false;
      const u = clamp(e.t / e.dur, 0, 1);
      e.launchVel.y -= 15 * dt;
      g.position.x += e.launchVel.x * dt;
      g.position.y += e.launchVel.y * dt;
      g.position.z += e.launchVel.z * dt;
      g.rotation.x += e.spin.x * dt;
      g.rotation.y += e.spin.y * dt;
      g.rotation.z += e.spin.z * dt;
      const sc = Math.max(0.35, 1 - u * 0.42);
      g.scale.setScalar(sc);
      g.traverse((o) => {
        if (o.isSprite) o.material.opacity = Math.max(0, 1 - u * 1.4);
      });
      if (u >= 1) removeEntrant();
    }
  }

  function updateGate(dt) {
    // Buka/tutup pintu menggunakan pegas kritis sederhana
    const target = state.doorsTarget;
    const speed = target === 0 ? 9.5 : 4.2;
    state.doorsOpen = damp(state.doorsOpen, target, speed, dt);
    if (target === 0 && state.doorsOpen < 0.03) state.doorsOpen = 0;
    const eased = smoothstep(state.doorsOpen);
    // ~77°: pintu terbuka lebar tapi masih terlihat sebagai panel 3D di kiri-kanan lengkungan.
    let doorWiggle = 0;
    if (state.doorRattle > 0) {
      state.doorRattle = Math.max(0, state.doorRattle - dt);
      doorWiggle = Math.sin(state.time * 58) * 0.04 * (state.doorRattle / 0.6);
    }
    const angle = eased * 1.34;
    doorPivots.left.rotation.y = -angle + doorWiggle;
    doorPivots.right.rotation.y = angle - doorWiggle;

    // Ayunan lentera
    lanterns.forEach((l, i) => {
      l.root.rotation.z = Math.sin(state.time * 1.15 + l.phase) * 0.055;
      l.root.rotation.x = Math.sin(state.time * 0.9 + i * 1.7) * 0.03;
    });

    // Aura gerbang (redup di siang hari, hangat penuh di malam hari)
    const openAmt = eased;
    const flash = state.gateFlash;
    const glowK = 0.32 + 0.68 * dayState.lamp;
    const happyExtra = state.mayorMood === 'happy' ? 0.06 + Math.sin(state.time * 5) * 0.03 : 0;
    gateAuraMat.opacity = (0.16 + openAmt * 0.16 + happyExtra) * glowK + flash * 0.25;
    const auraScale = 7.2 + flash * 1.2 + Math.sin(state.time * 1.8) * 0.25;
    gateAura.scale.set(auraScale, auraScale, 1);
    spillMat.opacity = (0.2 + openAmt * 0.3) * (0.28 + 0.72 * dayState.lamp) + flash * 0.3;

    // Kilau stempel di lantai depan saat allow
    if (state.gateFlash > 0) state.gateFlash = Math.max(0, state.gateFlash - dt * 1.5);
  }

  // ── Animasi dekorasi Natal: lampu kelap-kelip, bintang pohon, & rusa idle ──
  let firstFairyTwinkle = 0;
  function updateChristmas() {
    if (!christmasOn) return;
    const t = state.time;
    // Lampu hias: warna bola & glow berdenyut dengan fase masing-masing.
    if (fairySystem) {
      fairySystem.glowMat.uniforms.uTime.value = t;
      const { bulbs, count } = fairySystem;
      const tmp = fairySystem.tmpColor || (fairySystem.tmpColor = new THREE.Color());
      for (let i = 0; i < count; i += 1) {
        const b = fairyBulbs[i];
        const tw = 0.5 + 0.5 * Math.sin(t * b.speed + b.phase);
        const k = 0.25 + 0.75 * Math.pow(tw, 1.6);
        tmp.copy(b.color).multiplyScalar(k);
        bulbs.setColorAt(i, tmp);
        if (i === 0) firstFairyTwinkle = tw;
      }
      if (bulbs.instanceColor) bulbs.instanceColor.needsUpdate = true;
    }
    // Bintang di puncak pohon: berputar pelan & berdenyut.
    if (xmasDecorInfo.treeStar) {
      xmasDecorInfo.treeStar.rotation.y = Math.sin(t * 0.9) * 0.45 + 0.2;
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.2);
      xmasDecorInfo.treeStarMat.emissiveIntensity = 0.95 + pulse * 0.55;
      xmasDecorInfo.treeStarGlowMat.opacity = 0.45 + pulse * 0.3;
    }
    // Rusa Sinterklas: idle (napas, menoleh, mengangguk, mengendus, telinga, ekor, mencakar, kedip, hidung).
    const r = xmasReindeer;
    if (r) {
      r.body.position.y = Math.sin(t * 1.75) * 0.022;
      r.body.rotation.z = Math.sin(t * 0.9) * 0.012;
      const breath = 1 + Math.sin(t * 1.75) * 0.016;
      r.torso.scale.set(0.66 * breath, 0.46 * breath, 0.44 * breath);
      const sniff = Math.pow(Math.max(0, Math.sin(t * 0.52)), 8);
      r.neckPivot.rotation.y = Math.sin(t * 0.6) * 0.34 + Math.sin(t * 0.23 + 1.1) * 0.14;
      r.neckPivot.rotation.z = Math.sin(t * 1.15) * 0.05 - sniff * 0.38;
      r.head.rotation.z = Math.sin(t * 2.1 + 0.6) * 0.04 + sniff * 0.2;
      r.head.rotation.y = Math.sin(t * 0.8 + 1.7) * 0.12;
      const twitchL = Math.pow(Math.max(0, Math.sin(t * 1.35 + 0.4)), 22);
      const twitchR = Math.pow(Math.max(0, Math.sin(t * 1.35 + 2.3)), 22);
      r.ears[0].group.rotation.z = r.ears[0].baseZ - twitchL * 0.55 + Math.sin(t * 5.2) * 0.05;
      r.ears[1].group.rotation.z = r.ears[1].baseZ - twitchR * 0.55 + Math.sin(t * 5.2 + 1.1) * 0.05;
      r.tail.rotation.y = Math.sin(t * 6.4) * 0.3 * (0.55 + 0.45 * Math.sin(t * 1.2));
      r.tail.rotation.z = Math.sin(t * 8.1 + 0.5) * 0.18;
      const paw = Math.pow(Math.max(0, Math.sin(t * 0.7 + 0.8)), 10);
      r.legs.fr.rotation.z = paw * (0.5 + 0.12 * Math.sin(t * 7.5));
      r.legs.fl.rotation.z = -Math.sin(t * 1.2 + 0.3) * 0.02;
      const blink = Math.pow(Math.max(0, Math.sin(t * 2.05 + 0.7)), 30);
      r.eyes.scale.y = 1 - blink * 0.88;
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.1);
      r.noseMat.emissiveIntensity = 1.35 + pulse * 0.9;
      r.noseGlowMat.opacity = 0.42 + pulse * 0.36;
      r.noseGlow.scale.setScalar(0.9 + pulse * 0.35);
      const lightPulse = 0.72 + 0.28 * Math.sin(t * 2.6);
      r.antlerLightMat.color.setRGB(lightPulse, 0.89 * lightPulse, 0.54 * lightPulse);
    }
  }

  // ── Loop render ────────────────────────────────────────────────────────────

  let lastTime = performance.now();
  let running = true;

  function render(now) {
    if (!running) return;
    requestAnimationFrame(render);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    state.time += dt;

    // Suasana mengikuti jam lokal (atau override ?time=HH:MM)
    updateDayCycle(state.time);

    // Siren / lampu pesta (menimpa warna lampu setelah siklus waktu)
    if (state.siren) {
      state.sirenT += dt;
      applySiren(true, state.sirenT);
    } else if (
      state.party?.tier === 'pesta' &&
      (state.stageParty.target === 1 || state.stageParty.blend > 0.02)
    ) {
      applyPartyLights(state.time);
    }
    // Getaran kamera
    if (state.shake > 0) {
      state.shake = Math.max(0, state.shake - dt * 1.35);
    }
    if (state.gateFlash > 0) state.gateFlash = Math.max(0, state.gateFlash - dt * 1.2);

    updateParty(dt);
    updateGate(dt);
    updateMayor(dt);
    updateResidents(dt);
    updateEntrant(dt);
    updateFx(dt);
    updateChristmas();

    // Kincir angin & balon & awan & lampu kota
    if (windmillBlades) windmillBlades.rotation.z -= dt * 0.55;
    balloon.position.y = 7.7 + Math.sin(state.time * 0.7) * 0.22;
    balloon.position.x = -3.5 + Math.sin(state.time * 0.22) * 0.55;
    balloon.rotation.y = 0.3 + Math.sin(state.time * 0.35) * 0.18;
    for (const c of clouds) {
      c.position.x = c.userData.baseX + Math.sin(state.time * 0.045 * c.userData.speed + c.userData.baseX) * 2.2;
    }
    moonGroup.position.y = 9.6 + Math.sin(state.time * 0.25) * 0.18;
    // Air mancur
    if (fountainWater) {
      for (const drop of fountainWater) {
        const phase = (state.time * 0.5 + drop.userData.phase) % 1;
        const a = drop.userData.angle + phase * 0.25;
        const r = 0.15 + phase * 0.55;
        drop.position.set(Math.cos(a) * r * 0.55, 1.3 + Math.sin(phase * Math.PI) * 0.45 - phase * 0.7, Math.sin(a) * r * 0.55);
      }
    }
    // Umbul-umbul bergoyang
    for (const flag of buntingFlags) {
      flag.position.y = flag.userData.baseY + Math.sin(state.time * 2.2 + flag.userData.phase) * 0.025;
      flag.rotation.y = Math.sin(state.time * 1.6 + flag.userData.phase) * 0.25;
    }

    // Kamera: wide shot ↔ close-up wajah Pak Mayor saat berbicara + getaran
    state.camBlend = damp(state.camBlend, state.camMode === 'closeup' ? 1 : 0, state.camMode === 'closeup' ? 3.2 : 4.2, dt);
    const camB = smoothstep(clamp(state.camBlend, 0, 1));
    const intro = clamp(state.time / 2.8, 0, 1);
    const wideZ = CAM_BASE.z + (preview ? 0 : (1 - easeOutCubic(intro)) * 0.9);
    const swayX = Math.sin(state.time * 0.22) * 0.16 * (1 - camB * 0.8);
    const swayY = Math.sin(state.time * 0.33) * 0.06 * (1 - camB * 0.8);
    const partyBounce = state.party
      ? Math.sin(state.time * (state.party.tier === 'pesta' ? 8.6 : 7.2)) * 0.024 * (1 - camB)
      : 0;
    wideCamPos.set(CAM_BASE.x + swayX, CAM_BASE.y + swayY + partyBounce, wideZ);
    wideCamTarget.set(CAM_TARGET.x + swayX * 0.18, CAM_TARGET.y, CAM_TARGET.z);

    closeCamPos.set(
      CAM_CLOSE_POS.x + Math.sin(state.time * 0.55) * 0.04,
      CAM_CLOSE_POS.y + Math.sin(state.time * 0.8) * 0.028,
      // Dorongan pelan mendekat selama Pak Mayor bicara.
      CAM_CLOSE_POS.z - Math.min(0.42, state.talkTime * 0.055),
    );
    closeCamTarget.copy(CAM_CLOSE_TARGET);
    mixCamPos.lerpVectors(wideCamPos, closeCamPos, camB);
    mixCamTarget.lerpVectors(wideCamTarget, closeCamTarget, camB);

    // Kamera khusus Pesta Raya: pindah mulus ke panggung lalu kembali ke gerbang.
    const stageE = smoothstep(clamp(state.stageParty.blend, 0, 1));
    if (stageE > 0.0001) {
      const pestaBeat = state.time * 8.6;
      stageCamPos.set(
        STAGE_CAM_POS.x + Math.sin(state.time * 0.5) * 0.05,
        STAGE_CAM_POS.y + Math.sin(state.time * 0.8) * 0.04 + Math.sin(pestaBeat) * 0.035,
        STAGE_CAM_POS.z,
      );
      stageCamTarget.set(STAGE_CAM_TARGET.x, STAGE_CAM_TARGET.y + Math.sin(state.time * 1.3) * 0.03, STAGE_CAM_TARGET.z);
      mixCamPos.lerp(stageCamPos, stageE);
      mixCamTarget.lerp(stageCamTarget, stageE);
    }

    const shakeAmt = state.shake;
    const sx = (Math.random() - 0.5) * shakeAmt * 0.9;
    const sy = (Math.random() - 0.5) * shakeAmt * 0.65;
    camera.position.set(mixCamPos.x + sx, mixCamPos.y + sy, mixCamPos.z);
    camera.lookAt(mixCamTarget.x + sx * 0.5, mixCamTarget.y + sy * 0.5, mixCamTarget.z);

    // Salju turun mengikuti kamera (selalu memenuhi layar di wide, close-up, maupun panggung).
    if (snowPoints) {
      snowUniforms.uTime.value = state.time;
      snowUniforms.uFade.value = damp(snowUniforms.uFade.value, 1, 1.35, dt);
      snowGroup.position.set(camera.position.x, 0, camera.position.z);
    }

    renderer.render(scene, camera);
  }

  // Siapkan wajah Pak Mayor: beberapa kelompok mulut.
  // (Objek dibuat di buildMayor; referensi ini memastikan tidak ada TDZ.)
  // Catatan: `mouthGroups` dideklarasikan sebelum buildMayor() dipanggil di bawah.
  void mayor;
  requestAnimationFrame(render);

  return {
    beginReview,
    beginSpeaking,
    reveal,
    goIdle,
    startParty,
    stopParty,
    isPartyStageActive() {
      return state.stageParty.target === 1 || state.stageParty.blend > 0.001;
    },
    isPartyActive() {
      return Boolean(state.party);
    },
    syncCitizens,
    setCitizens(citizens, opts = {}) {
      syncCitizens(citizens, opts);
    },
    debug() {
      return {
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        time: {
          hours: Number(dayState.hours.toFixed(3)),
          clock: `${String(Math.floor(dayState.hours)).padStart(2, '0')}:${String(Math.floor((dayState.hours % 1) * 60)).padStart(2, '0')}`,
          mode: dayState.mode,
          phase: dayState.phase,
          sunVisible: dayState.sunVis > 0.008,
          sunArc: Number(dayState.sunArc.toFixed(3)),
          lamp: Number(dayState.lamp.toFixed(3)),
        },
        doorsOpen: state.doorsOpen,
        mayorMood: state.mayorMood,
        talking: state.talking,
        camMode: state.camMode,
        camBlend: Number(state.camBlend.toFixed(3)),
        mayorPosY: Number(mayorRoot.position.y.toFixed(3)),
        mayorX: Number(mayorRoot.position.x.toFixed(3)),
        mayorZ: Number(mayorRoot.position.z.toFixed(3)),
        mayorRightArmZ: Number(mayor.rightArm.rotation.z.toFixed(2)),
        sunglasses: Boolean(mayor.sunglasses.visible),
        theme: {
          christmas: christmasOn,
          night: christmasNight,
          snowflakes: SNOW_COUNT,
          snowBlobs: snowBlobCount,
          snowVisible: Boolean(snowPoints),
          snowFade: Number(snowUniforms.uFade.value.toFixed(3)),
          mayorOutfit: christmasOn ? 'santa' : 'mayor',
          santaHat: Boolean(mayor.santaHat?.visible),
          hatStyle: christmasOn ? 'bent-fur-trim' : 'cap',
          capVisible: Boolean(mayor.capGroup?.visible),
          mustache: christmasOn ? 'white-bushy' : 'dark',
          beardVisible: Boolean(mayor.beardGroup?.visible),
          reindeer: xmasReindeer
            ? {
                idle: true,
                x: REINDEER_POS.x,
                z: REINDEER_POS.z,
                headYaw: Number(xmasReindeer.neckPivot.rotation.y.toFixed(3)),
                headNod: Number(xmasReindeer.neckPivot.rotation.z.toFixed(3)),
                earZ: Number(xmasReindeer.ears[0].group.rotation.z.toFixed(3)),
                tailYaw: Number(xmasReindeer.tail.rotation.y.toFixed(3)),
                paw: Number(xmasReindeer.legs.fr.rotation.z.toFixed(3)),
                noseGlow: Number(xmasReindeer.noseMat.emissiveIntensity.toFixed(2)),
              }
            : null,
          tree: xmasDecorInfo.treeStar
            ? {
                x: TREE_POS.x,
                z: TREE_POS.z,
                lights: xmasDecorInfo.treeLights,
                gifts: xmasDecorInfo.giftCount,
                starSpin: Number(xmasDecorInfo.treeStar.rotation.y.toFixed(3)),
              }
            : null,
          gateLights: xmasDecorInfo.gateLights,
          fairyLights: fairySystem ? fairySystem.count : 0,
          twinkle: fairySystem ? Number(firstFairyTwinkle.toFixed(3)) : 0,
          fairyTime: fairySystem ? Number(fairySystem.glowMat.uniforms.uTime.value.toFixed(2)) : 0,
        },
        stageParty: {
          blend: Number(state.stageParty.blend.toFixed(3)),
          target: state.stageParty.target,
          visible: stageRoot.visible,
        },
        partyGuest: state.partyGuest
          ? {
              username: state.partyGuest.username,
              kind: state.partyGuest.kind,
              leaving: Boolean(state.partyGuest.leaving),
              crown: Boolean(state.partyGuest.chibi.parts.crown.visible),
              vip: Boolean(state.partyGuest.chibi.vip),
              x: Number(state.partyGuest.chibi.group.position.x.toFixed(3)),
              y: Number(state.partyGuest.chibi.group.position.y.toFixed(3)),
              z: Number(state.partyGuest.chibi.group.position.z.toFixed(3)),
              scale: Number(state.partyGuest.chibi.group.scale.x.toFixed(3)),
            }
          : null,
        stars: {
          count: STAR_COUNT,
          sparkles: STAR_SPARKLE_COUNT,
          visible: stars.visible,
          fade: Number(dayState.star.toFixed(3)),
          time: Number(starUniforms.uTime.value.toFixed(2)),
        },
        party: state.party
          ? {
              id: state.party.id,
              tier: state.party.tier,
              elapsed: Number(state.party.elapsed.toFixed(2)),
              duration: state.party.duration,
              bursts: state.party.bursts,
              ending: Boolean(state.party.ending),
            }
          : null,
        entrant: state.entrant
          ? {
              username: state.entrant.decision?.username,
              state: state.entrant.state,
              promoted: state.entrant.promoted,
              x: state.entrant.chibi.group.position.x,
              y: state.entrant.chibi.group.position.y,
              z: state.entrant.chibi.group.position.z,
            }
          : null,
        residents: [...state.residents.values()].map((res) => ({
          id: res.id,
          username: res.username,
          vip: Boolean(res.vip),
          crown: Boolean(res.chibi.parts.crown.visible),
          x: Number(res.chibi.group.position.x.toFixed(3)),
          y: Number(res.chibi.group.position.y.toFixed(3)),
          z: Number(res.chibi.group.position.z.toFixed(3)),
          t: Number(res.t.toFixed(3)),
          armZ: Number(res.chibi.parts.armL.rotation.z.toFixed(2)),
        })),
      };
    },
    dispose() {
      running = false;
      renderer.dispose();
    },
  };
}
