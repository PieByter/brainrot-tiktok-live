// Hogwarts 3D — pemandangan Three.js malam hari:
// istana bergaya Hogwarts, fasad 6 portal tim berwarna, panggung Sortir, Kepala Hogwarts berjubah & topi sihir putih,
// ghoul-ghoul melayang seperti hantu (tanpa sapu), hewan-hewan sihir (burung hantu, kucing, kodok, rusa patronus),
// Sorting Hat, penyihir per tim, Pesta Sihir, dan panggung Royal Ball.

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
const pick = (list) => list[Math.floor(Math.random() * list.length)];

function hashString(value) {
  const text = String(value ?? '');
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function safeColor(value, fallback = '#f5c76b') {
  return /^#[0-9a-f]{6}$/i.test(String(value || '')) ? value : fallback;
}

function hexToRgbString(hex) {
  const color = new THREE.Color(hex);
  return `${Math.round(color.r * 255)}, ${Math.round(color.g * 255)}, ${Math.round(color.b * 255)}`;
}

function pickTextColor(hex) {
  const color = new THREE.Color(hex);
  const lum = 0.299 * color.r + 0.587 * color.g + 0.114 * color.b;
  return lum > 0.56 ? '#171a35' : '#ffffff';
}

// Data visual tim (cermin dari src/teams.js; dipakai untuk jubah, label, portal, dan konfeti).
const TEAM_SCENE = {
  gryffindor: {
    id: 'gryffindor', label: 'Gryffindor', color: '#b8202e', accent: '#ffc857', kind: 'standard', emblem: '🦁',
    portal: '#ff3b4a', portalDeep: '#5e0a14', portalAccent: '#ffc857',
  },
  hufflepuff: {
    id: 'hufflepuff', label: 'Hufflepuff', color: '#d9a514', accent: '#ffe27a', kind: 'standard', emblem: '🦡',
    portal: '#ffd23f', portalDeep: '#7a5a00', portalAccent: '#fff0a8',
  },
  slytherin: {
    id: 'slytherin', label: 'Slytherin', color: '#1b8a4b', accent: '#d5dee8', kind: 'standard', emblem: '🐍',
    portal: '#2fe08a', portalDeep: '#0c4a2a', portalAccent: '#d5dee8',
  },
  ravenclaw: {
    id: 'ravenclaw', label: 'Ravenclaw', color: '#2f62b5', accent: '#e2a64b', kind: 'standard', emblem: '🦅',
    portal: '#4f8fff', portalDeep: '#102b63', portalAccent: '#e2a64b',
  },
  royal: {
    id: 'royal', label: 'Royal Champion', color: '#6d3bd4', accent: '#ffd15c', kind: 'special', emblem: '👑',
    portal: '#a56bff', portalDeep: '#3f1b8a', portalAccent: '#ffd15c',
  },
  death: {
    id: 'death', label: 'Death Eaters', color: '#3d1a63', accent: '#83ff6b', kind: 'special', emblem: '💀',
    portal: '#74ff62', portalDeep: '#26103f', portalAccent: '#c39bff',
  },
  neutral: { id: 'neutral', label: 'Belum Disortir', color: '#4a5578', accent: '#cbd5f5', portal: '#f2ecdc', portalDeep: '#181a30', portalAccent: '#ffd27a', kind: 'neutral', emblem: '🎩' },
};
const TEAM_IDS = ['gryffindor', 'hufflepuff', 'slytherin', 'ravenclaw', 'royal', 'death'];

function hexToRgba(hex, alpha = 1) {
  const raw = String(hex || '').replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(raw)) return `rgba(255,255,255,${alpha})`;
  return `rgba(${parseInt(raw.slice(0, 2), 16)}, ${parseInt(raw.slice(2, 4), 16)}, ${parseInt(raw.slice(4, 6), 16)}, ${alpha})`;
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

function fitText(ctx, text, maxWidth, baseSize, fontTemplate) {
  let size = baseSize;
  do {
    ctx.font = fontTemplate.replace('{size}', String(size));
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  } while (size > 14);
  return size;
}

// Langit gradien yang bisa diblender antara tema malam (bintang & bulan) dan tema pagi (matahari terbit).
const SKY_STOPS_NIGHT = [
  [0.0, '#02040f'], [0.22, '#060b26'], [0.46, '#0c1740'], [0.64, '#172558'],
  [0.78, '#2a3170'], [0.9, '#3a3570'], [1.0, '#191a44'],
];
const SKY_STOPS_DAY = [
  [0.0, '#2c66bb'], [0.22, '#4a8fdc'], [0.46, '#7fbcf0'], [0.64, '#bfe0f7'],
  [0.76, '#ffe3b6'], [0.86, '#ffc48a'], [0.94, '#eeaa86'], [1.0, '#7c86b4'],
];
function createSkyTexture() {
  const c = makeCanvas(16, 512);
  const ctx = c.getContext('2d');
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const night = SKY_STOPS_NIGHT.map(([p, h]) => [p, new THREE.Color(h)]);
  const day = SKY_STOPS_DAY.map(([p, h]) => [p, new THREE.Color(h)]);
  const tmp = new THREE.Color();
  let lastMix = -1;
  function draw(mix) {
    const m = clamp(mix, 0, 1);
    if (Math.abs(m - lastMix) < 0.004) return;
    lastMix = m;
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    for (let i = 0; i < night.length; i += 1) {
      tmp.copy(night[i][1]).lerp(day[i][1], m);
      g.addColorStop(night[i][0], `#${tmp.getHexString()}`);
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 16, 512);
    t.needsUpdate = true;
  }
  draw(0);
  return { texture: t, draw };
}

function createCobbleTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1a2140';
  ctx.fillRect(0, 0, 256, 256);
  let seed = 1337;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const tones = ['#2a345e', '#242d52', '#313c6b', '#272f57', '#394572'];
  const rows = 6;
  const cell = 256 / rows;
  for (let r = 0; r < rows; r += 1) {
    for (let col = -1; col < rows + 1; col += 1) {
      const offset = r % 2 === 0 ? 0 : cell / 2;
      const x = col * cell + offset + rnd() * 2;
      const y = r * cell + rnd() * 2;
      const w = cell - 5 - rnd() * 3;
      const h = cell - 5 - rnd() * 3;
      ctx.fillStyle = tones[Math.floor(rnd() * tones.length)];
      roundRectPath(ctx, x, y, w, h, 7);
      ctx.fill();
      ctx.strokeStyle = 'rgba(8, 12, 32, 0.6)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = 'rgba(180, 200, 255, 0.08)';
      roundRectPath(ctx, x + 3, y + 3, w - 6, h * 0.34, 5);
      ctx.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  return t;
}

function createGlowTexture() {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.24, 'rgba(255,255,255,0.78)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.26)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function createStarTexture() {
  const c = makeCanvas(96, 96);
  const ctx = c.getContext('2d');
  ctx.translate(48, 48);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 46);
  glow.addColorStop(0, 'rgba(255,255,255,0.9)');
  glow.addColorStop(0.42, 'rgba(255,255,255,0.3)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 === 0 ? 30 : 12.5;
    const angle = -Math.PI / 2 + (i / 10) * TAU;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function createPuffTexture() {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  const blob = (x, y, r, a) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,255,255,${a})`);
    g.addColorStop(0.6, `rgba(255,255,255,${a * 0.45})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  };
  blob(64, 68, 54, 0.7);
  blob(42, 58, 34, 0.55);
  blob(86, 54, 32, 0.55);
  blob(62, 42, 30, 0.42);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function createSignTexture() {
  const c = makeCanvas(1024, 256);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#141c48');
  g.addColorStop(1, '#080d28');
  ctx.fillStyle = g;
  roundRectPath(ctx, 4, 4, 1016, 248, 40);
  ctx.fill();
  ctx.strokeStyle = '#f5c76b';
  ctx.lineWidth = 10;
  roundRectPath(ctx, 14, 14, 996, 228, 32);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 224, 150, 0.34)';
  ctx.lineWidth = 3;
  roundRectPath(ctx, 30, 30, 964, 196, 22);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe6ae';
  ctx.shadowColor = 'rgba(245, 199, 107, 0.55)';
  ctx.shadowBlur = 22;
  ctx.font = '900 112px "Cinzel Decorative", "Cinzel", Georgia, serif';
  ctx.fillText('HOGWARTS', 512, 104);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#e8c37e';
  ctx.font = '700 26px "Cinzel", Georgia, serif';
  ctx.fillText('S E K O L A H   S I H I R   &   K E S I H I R A N', 512, 188);
  // Bintang kecil di kiri-kanan judul.
  for (const x of [78, 946]) {
    ctx.save();
    ctx.translate(x, 104);
    ctx.fillStyle = '#ffd98e';
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? 22 : 9;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function createBannerTexture(teamId) {
  const team = TEAM_SCENE[teamId] || TEAM_SCENE.gryffindor;
  const c = makeCanvas(192, 384);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 384);
  g.addColorStop(0, team.color);
  g.addColorStop(1, '#0b0f28');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(8, 6);
  ctx.lineTo(184, 6);
  ctx.lineTo(184, 300);
  ctx.lineTo(96, 372);
  ctx.lineTo(8, 300);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = team.accent;
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.fillStyle = team.accent;
  ctx.globalAlpha = 0.9;
  ctx.fillRect(24, 22, 144, 14);
  ctx.globalAlpha = 1;
  const isRoyal = teamId === 'royal';
  const isDeath = teamId === 'death';
  ctx.fillStyle = team.accent;
  ctx.strokeStyle = team.accent;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (isRoyal) {
    // Mahkota.
    ctx.beginPath();
    ctx.moveTo(44, 186);
    ctx.lineTo(38, 118);
    ctx.lineTo(72, 146);
    ctx.lineTo(96, 98);
    ctx.lineTo(120, 146);
    ctx.lineTo(154, 118);
    ctx.lineTo(148, 186);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2a1766';
    ctx.fillRect(48, 164, 96, 16);
  } else if (isDeath) {
    // Tengkorak Death Eaters.
    ctx.fillStyle = team.accent;
    ctx.beginPath();
    ctx.arc(96, 142, 48, 0, TAU);
    ctx.fill();
    ctx.fillRect(68, 166, 56, 38);
    ctx.fillStyle = '#24103a';
    ctx.beginPath();
    ctx.arc(78, 140, 13, 0, TAU);
    ctx.arc(114, 140, 13, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(96, 152);
    ctx.lineTo(87, 168);
    ctx.lineTo(105, 168);
    ctx.closePath();
    ctx.fill();
    for (const tx of [76, 88, 100, 112]) ctx.fillRect(tx, 186, 5, 16);
  } else {
    // Bintang besar + garis diagonal.
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? 50 : 20;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      ctx.lineTo(96 + Math.cos(a) * r, 150 + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(40, 236, 112, 8);
    ctx.fillRect(52, 252, 88, 6);
  }
  ctx.fillStyle = 'rgba(255, 240, 210, 0.9)';
  ctx.font = '700 22px "Cinzel", Georgia, serif';
  const lines = team.label.toUpperCase().split(' ');
  lines.forEach((line, i) => ctx.fillText(line, 96, 246 + i * 25 - (lines.length > 1 ? 10 : 0)));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function drawCrown(ctx, cx, cy, w, h, color = '#ffd15c') {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-w / 2, h / 2);
  ctx.lineTo(-w / 2 - 2, -h / 2);
  ctx.lineTo(-w / 5, -h / 8);
  ctx.lineTo(0, -h / 2 - 3);
  ctx.lineTo(w / 5, -h / 8);
  ctx.lineTo(w / 2 + 2, -h / 2);
  ctx.lineTo(w / 2, h / 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(40, 20, 90, 0.55)';
  ctx.fillRect(-w / 2 + 3, h / 2 - 5, w - 6, 4);
  ctx.restore();
}

function drawSkullIcon(ctx, cx, cy, r, color = '#8dff77', holeColor = '#24103a') {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.12, r, 0, TAU);
  ctx.fill();
  ctx.fillRect(cx - r * 0.58, cy + r * 0.3, r * 1.16, r * 0.82);
  ctx.fillStyle = holeColor;
  ctx.beginPath();
  ctx.arc(cx - r * 0.38, cy - r * 0.14, r * 0.27, 0, TAU);
  ctx.arc(cx + r * 0.38, cy - r * 0.14, r * 0.27, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx, cy + r * 0.06);
  ctx.lineTo(cx - r * 0.18, cy + r * 0.36);
  ctx.lineTo(cx + r * 0.18, cy + r * 0.36);
  ctx.closePath();
  ctx.fill();
  for (const tx of [-0.4, -0.14, 0.14, 0.4]) ctx.fillRect(cx + tx * r - r * 0.06, cy + r * 0.64, r * 0.12, r * 0.42);
  ctx.restore();
}

/** Ikon vektor tim untuk papan nama portal (bintang / mahkota / tengkorak). */
function drawPortalTeamIcon(ctx, teamId, cx, cy, r) {
  const team = TEAM_SCENE[teamId] || TEAM_SCENE.gryffindor;
  ctx.save();
  ctx.fillStyle = team.portalDeep;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fill();
  ctx.lineWidth = Math.max(3, r * 0.12);
  ctx.strokeStyle = team.portal;
  ctx.stroke();
  if (teamId === 'royal') {
    drawCrown(ctx, cx, cy + r * 0.05, r * 1.15, r * 0.82, team.portalAccent);
  } else if (teamId === 'death') {
    drawSkullIcon(ctx, cx, cy, r * 0.62, team.portal, team.portalDeep);
  } else {
    const outer = r * 0.58;
    ctx.fillStyle = team.portalAccent;
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const rr = i % 2 === 0 ? outer : outer * 0.44;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** Papan nama portal (teks besar + ikon) — dipakai untuk palet netral & tiap tim. */
function createPortalLabelTexture(teamId) {
  const isNeutral = teamId === 'neutral';
  const team = TEAM_SCENE[teamId] || TEAM_SCENE.neutral;
  const title = isNeutral ? 'PORTAL HOGWARTS' : team.label.toUpperCase();
  const c = makeCanvas(600, 128);
  const ctx = c.getContext('2d');
  const bg = ctx.createLinearGradient(0, 0, 600, 0);
  bg.addColorStop(0, teamId === 'death' ? '#1b0c2f' : isNeutral ? '#171a30' : '#0d1336');
  bg.addColorStop(0.5, teamId === 'death' ? '#24103f' : isNeutral ? '#1e2444' : '#101a45');
  bg.addColorStop(1, teamId === 'death' ? '#120a22' : isNeutral ? '#101326' : '#090e2b');
  ctx.fillStyle = bg;
  roundRectPath(ctx, 5, 6, 590, 116, 26);
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = team.portal;
  roundRectPath(ctx, 5, 6, 590, 116, 26);
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = hexToRgba(team.portalAccent, 0.72);
  roundRectPath(ctx, 15, 17, 570, 94, 17);
  ctx.stroke();
  drawPortalTeamIcon(ctx, teamId, 58, 64, 32);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = teamId === 'royal' ? '#ffe6ae' : teamId === 'death' ? '#d9ffd0' : isNeutral ? '#fff1cf' : '#fff7e8';
  ctx.shadowColor = hexToRgba(team.portal, 0.85);
  ctx.shadowBlur = 14;
  fitText(ctx, title, 476, 66, '800 {size}px "Cinzel", Georgia, serif');
  ctx.fillText(title, 104, 67);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Tekstur pusaran energi portal 512×512 (transparan di tepi, untuk additive blending). */
function createPortalTexture(teamId) {
  const team = TEAM_SCENE[teamId] || TEAM_SCENE.gryffindor;
  const size = 512;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;
  // Inti pusaran.
  const core = ctx.createRadialGradient(cx, cy, 2, cx, cy, 244);
  if (teamId === 'death') {
    core.addColorStop(0, 'rgba(230,255,220,0.98)');
    core.addColorStop(0.16, hexToRgba(team.portal, 0.95));
    core.addColorStop(0.45, hexToRgba(team.portal, 0.62));
    core.addColorStop(0.72, 'rgba(38, 16, 63, 0.82)');
    core.addColorStop(0.92, 'rgba(20, 8, 36, 0.42)');
    core.addColorStop(1, 'rgba(10, 4, 20, 0)');
  } else {
    core.addColorStop(0, 'rgba(255,255,255,0.98)');
    core.addColorStop(0.14, hexToRgba(team.portalAccent, 0.95));
    core.addColorStop(0.42, hexToRgba(team.portal, 0.9));
    core.addColorStop(0.74, hexToRgba(team.portalDeep, 0.74));
    core.addColorStop(0.94, hexToRgba(team.portalDeep, 0.22));
    core.addColorStop(1, hexToRgba(team.portalDeep, 0));
  }
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, size, size);
  // Lengan spiral.
  ctx.globalCompositeOperation = 'lighter';
  const arms = 5;
  for (let arm = 0; arm < arms; arm += 1) {
    const baseAngle = (arm / arms) * TAU + 0.25;
    for (let step = 0; step < 32; step += 1) {
      const t = step / 31;
      const radius = 12 + t * 212;
      const angle = baseAngle + t * 3.6;
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      const dot = 4 + (1 - t) * 13;
      const color = teamId === 'death'
        ? (step % 4 === 0 ? team.portalAccent : step % 3 === 0 ? '#eaffdf' : team.portal)
        : (step % 4 === 0 ? team.portalAccent : step % 3 === 0 ? '#ffffff' : team.portal);
      ctx.fillStyle = hexToRgba(color, (1 - t * 0.72) * 0.5);
      ctx.beginPath();
      ctx.arc(x, y, dot, 0, TAU);
      ctx.fill();
    }
  }
  // Cincin & percikan.
  for (const [radius, width, alpha] of [[208, 10, 0.42], [150, 5, 0.3]]) {
    ctx.strokeStyle = hexToRgba(team.portalAccent, alpha);
    ctx.lineWidth = width;
    ctx.setLineDash([18, 22]);
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0.2, TAU);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  for (let i = 0; i < 34; i += 1) {
    const a = i * 2.399963;
    const r = 36 + ((i * 53) % 170);
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.8)' : hexToRgba(team.portalAccent, 0.74);
    ctx.beginPath();
    ctx.arc(x, y, i % 5 === 0 ? 3.4 : 1.9, 0, TAU);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  // Masker lingkaran lembut.
  ctx.globalCompositeOperation = 'destination-in';
  const mask = ctx.createRadialGradient(cx, cy, 10, cx, cy, 252);
  mask.addColorStop(0, 'rgba(0,0,0,1)');
  mask.addColorStop(0.82, 'rgba(0,0,0,1)');
  mask.addColorStop(0.96, 'rgba(0,0,0,0.45)');
  mask.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function createLabelTexture({ username, initial, teamId, vip = false }) {
  const team = TEAM_SCENE[teamId] || TEAM_SCENE.neutral;
  const isRoyal = teamId === 'royal' || vip;
  const isDeath = teamId === 'death';
  const c = makeCanvas(560, 144);
  const ctx = c.getContext('2d');
  const bg = ctx.createLinearGradient(0, 0, 560, 0);
  if (isRoyal) {
    bg.addColorStop(0, 'rgba(37, 20, 86, 0.95)');
    bg.addColorStop(1, 'rgba(16, 12, 48, 0.93)');
  } else if (isDeath) {
    bg.addColorStop(0, 'rgba(24, 12, 46, 0.95)');
    bg.addColorStop(1, 'rgba(9, 9, 28, 0.93)');
  } else {
    bg.addColorStop(0, 'rgba(12, 18, 46, 0.94)');
    bg.addColorStop(1, 'rgba(6, 10, 28, 0.92)');
  }
  ctx.fillStyle = bg;
  roundRectPath(ctx, 6, 8, 548, 126, 34);
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = isRoyal ? '#ffd15c' : isDeath ? '#83ff6b' : team.accent;
  roundRectPath(ctx, 6, 8, 548, 126, 34);
  ctx.stroke();
  if (isRoyal) {
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(255, 224, 138, 0.45)';
    roundRectPath(ctx, 17, 19, 526, 104, 25);
    ctx.stroke();
  }
  // Avatar bulat dengan warna tim.
  ctx.fillStyle = team.color;
  ctx.beginPath();
  ctx.arc(66, 71, 42, 0, TAU);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = isRoyal ? '#ffe9a3' : isDeath ? '#83ff6b' : team.accent;
  ctx.stroke();
  ctx.fillStyle = pickTextColor(team.color);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 44px Nunito, "Segoe UI", sans-serif';
  ctx.fillText(String(initial || '★').slice(0, 1).toUpperCase(), 66, 74);
  // Nama.
  const nameText = `@${username || 'penonton'}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = isRoyal ? '#fff2c8' : isDeath ? '#eaffdf' : '#fff6e4';
  fitText(ctx, nameText, 400, 44, '900 {size}px Nunito, "Segoe UI", sans-serif');
  ctx.fillText(nameText, 124, 56);
  // Baris kedua: nama tim.
  const subText = (team.label || 'Hogwarts').toUpperCase();
  ctx.fillStyle = isRoyal ? '#ffd15c' : isDeath ? '#8dff77' : team.accent;
  fitText(ctx, subText, 380, 25, '800 {size}px "Cinzel", Georgia, serif');
  ctx.fillText(subText, 125, 100);
  if (isRoyal) drawCrown(ctx, 508, 56, 44, 34, '#ffd15c');
  if (isDeath) drawSkullIcon(ctx, 508, 56, 20, '#8dff77', '#24103a');
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function makeStarGeometry(outer = 0.2, inner = 0.09, depth = 0.05) {
  const shape = new THREE.Shape();
  const points = 5;
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
}

function createStageFloorTexture() {
  const c = makeCanvas(768, 768);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(384, 384, 20, 384, 384, 380);
  g.addColorStop(0, '#5a2fb5');
  g.addColorStop(0.34, '#341a78');
  g.addColorStop(0.7, '#1c1046');
  g.addColorStop(1, '#120b32');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 768, 768);
  // Cincin emas & ungu.
  for (let i = 0; i < 5; i += 1) {
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 213, 110, 0.85)' : 'rgba(190, 140, 255, 0.55)';
    ctx.lineWidth = i === 0 ? 16 : 6;
    ctx.beginPath();
    ctx.arc(384, 384, 348 - i * 48, 0, TAU);
    ctx.stroke();
  }
  // Bintang-bintang di lantai dansa.
  for (let i = 0; i < 26; i += 1) {
    const a = (i / 26) * TAU + 0.2;
    const r = 100 + (i % 4) * 52;
    drawStarOnCanvas(ctx, 384 + Math.cos(a) * r, 384 + Math.sin(a) * r, i % 3 === 0 ? 15 : 9, i % 2 === 0 ? 'rgba(255, 226, 150, 0.85)' : 'rgba(220, 190, 255, 0.6)');
  }
  // Simbol sihir di tengah.
  ctx.strokeStyle = 'rgba(255, 224, 150, 0.75)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(384, 384, 64, 0, TAU);
  ctx.stroke();
  drawStarOnCanvas(ctx, 384, 384, 46, 'rgba(255, 224, 150, 0.85)');
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function drawStarOnCanvas(ctx, cx, cy, outer, color, inner = outer * 0.44) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function createStageBackdropTexture() {
  const c = makeCanvas(1400, 800);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 800);
  g.addColorStop(0, '#0b0728');
  g.addColorStop(0.45, '#2a136a');
  g.addColorStop(0.8, '#5b2aa8');
  g.addColorStop(1, '#1a0d44');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1400, 800);
  // Sinar sorot emas dari tengah atas.
  ctx.save();
  ctx.translate(700, 80);
  for (let i = 0; i < 18; i += 1) {
    const a = (i / 18) * TAU;
    ctx.rotate(TAU / 18);
    const grad = ctx.createLinearGradient(0, 0, 0, 720);
    grad.addColorStop(0, i % 2 === 0 ? 'rgba(255, 213, 110, 0.24)' : 'rgba(174, 120, 255, 0.2)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-56, 720);
    ctx.lineTo(56, 720);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Lengkungan emas art-deco.
  ctx.strokeStyle = 'rgba(255, 213, 110, 0.74)';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(700, 660, 480, Math.PI * 1.06, Math.PI * 1.94);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(255, 230, 170, 0.45)';
  ctx.beginPath();
  ctx.arc(700, 660, 516, Math.PI * 1.06, Math.PI * 1.94);
  ctx.stroke();
  // Bintang-bintang.
  for (let i = 0; i < 46; i += 1) {
    const x = (i * 197) % 1400;
    const y = 30 + ((i * 83) % 420);
    drawStarOnCanvas(ctx, x, y, i % 6 === 0 ? 13 : 6, i % 3 === 0 ? 'rgba(255,228,160,0.9)' : 'rgba(215,195,255,0.7)');
  }
  // Siluet kastil.
  ctx.fillStyle = 'rgba(10, 7, 30, 0.72)';
  ctx.fillRect(0, 720, 1400, 80);
  ctx.beginPath();
  ctx.moveTo(80, 720);
  ctx.lineTo(80, 620);
  ctx.lineTo(130, 620);
  ctx.lineTo(130, 560);
  ctx.lineTo(160, 500);
  ctx.lineTo(190, 560);
  ctx.lineTo(190, 640);
  ctx.lineTo(260, 640);
  ctx.lineTo(260, 600);
  ctx.lineTo(310, 540);
  ctx.lineTo(360, 600);
  ctx.lineTo(360, 670);
  ctx.lineTo(440, 670);
  ctx.lineTo(440, 720);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(940, 720);
  ctx.lineTo(940, 660);
  ctx.lineTo(1020, 660);
  ctx.lineTo(1020, 580);
  ctx.lineTo(1070, 510);
  ctx.lineTo(1120, 580);
  ctx.lineTo(1120, 630);
  ctx.lineTo(1210, 630);
  ctx.lineTo(1210, 560);
  ctx.lineTo(1250, 490);
  ctx.lineTo(1290, 560);
  ctx.lineTo(1290, 650);
  ctx.lineTo(1330, 650);
  ctx.lineTo(1330, 720);
  ctx.closePath();
  ctx.fill();
  // Teks utama.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(255, 190, 80, 0.65)';
  ctx.shadowBlur = 26;
  ctx.fillStyle = '#ffe6ae';
  ctx.font = '900 112px "Cinzel Decorative", "Cinzel", Georgia, serif';
  ctx.fillText('ROYAL BALL', 700, 280);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#e4bd7a';
  ctx.font = '700 34px "Cinzel", Georgia, serif';
  ctx.fillText('H O G W A R T S   •   P E S T A   R A Y A', 700, 372);
  drawCrown(ctx, 700, 140, 140, 92, '#ffd15c');
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ── Scene utama ─────────────────────────────────────────────────────────────

export async function createHogwartsScene({ canvas, preview = false, layout = 'landscape', hudLayout = 'top' } = {}) {
  const PORTRAIT = layout === 'portrait';
  // Portrait HUD-atas (default): 3D memakai lebar penuh & subjek di tengah.
  // Portrait HUD-kanan (?hud=right): komposisi digeser ke kolom kiri (mode lama).
  const PORTRAIT_TOP = PORTRAIT && hudLayout !== 'right';
  try {
    await Promise.allSettled([
      document.fonts.load('900 64px "Cinzel Decorative"'),
      document.fonts.load('800 64px "Cinzel"'),
      document.fonts.load('900 64px Nunito'),
      document.fonts.load('400 64px Bungee'),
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
    // Supaya drawImage(canvas) untuk kanvas komposisi klip selalu membaca frame terbaru (bukan buffer kosong/stale).
    preserveDrawingBuffer: true,
  });
  // Resolusi internal 3D sedikit di bawah 1080p (HUD tetap tajam) + bayangan statis.
  renderer.setPixelRatio(preview ? 0.72 : 0.82);
  renderer.setSize(PORTRAIT ? 1080 : 1920, PORTRAIT ? 1920 : 1080, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    console.warn('[scene3d] Konteks WebGL hilang; menunggu dipulihkan…');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    window.location.reload();
  });

  const scene = new THREE.Scene();
  const sky = createSkyTexture();
  scene.background = sky.texture;
  scene.fog = new THREE.Fog(0x0a1030, 36, 96);

  // ── Konstanta tata letak dunia ─────────────────────────────────────────────
  // SATU portal utama di tengah fasad (di belakang panggung Sortir). Warnanya berubah
  // mengikuti tim yang dipilih/diputuskan; saat idle memakai palet netral "Portal Hogwarts".
  const PORTAL_HOME = { x: 0.5, baseY: 0.1, zFront: 0.18 };
  const PORTAL_GEOM = { openR: 1.65, archR: 2.25, springY: 2.85, colX: 2.3, zFront: 0.18 };
  const PORTAL_LABEL = { width: 2.56, height: 0.546, y: 5.42, z: 0.62 };
  const FACADE = { cx: 0.5, z: -0.5, archR: 4.55, archCy: 1.45, topY: 6.0, width: 9.1 };
  const DAIS = { x: 0.5, z: 2.35, topY: 0.24, radius: 0.95 };
  const LOOP = { cx: 0.5, cz: 2.35, rx: 2.65, rz: 0.96 };
  const SORT_SPOT = new THREE.Vector3(DAIS.x, DAIS.topY, DAIS.z + 0.06);
  const SORT_HAT_POS = new THREE.Vector3(DAIS.x, 3.5, DAIS.z + 0.02);
  const STAGE = { x: 1.05, z: 5.35, top: 0.95, rx: 3.0, rz: 1.8, speed: 0.62 };
  const HEADMASTER_HOME = { x: -4.58, y: 0, z: 3.7, rotY: 0.17, scale: 1.02 };
  // Portrait HUD-atas (default): 3D tampil lebar penuh di tengah (tanpa geser).
  // Portrait HUD-kanan (?hud=right): kamera lebih jauh lalu komposisi digeser ke kolom kiri (mode lama).
  const CAM_FOV = PORTRAIT ? 42 : 35;
  const CAM_ASPECT = PORTRAIT ? 1080 / 1920 : 16 / 9;
  const PORTRAIT_SHIFT = 0.36;
  const CAM_BASE = PORTRAIT_TOP
    ? new THREE.Vector3(-1.25, 6.7, 27.4)
    : PORTRAIT
      ? new THREE.Vector3(-1.75, 5.0, 34.5)
      : new THREE.Vector3(-1.05, 4.72, 16.9);
  const CAM_TARGET = PORTRAIT_TOP
    ? new THREE.Vector3(-1.25, 5.0, 0.4)
    : PORTRAIT
      ? new THREE.Vector3(-1.75, 3.05, 0.3)
      : new THREE.Vector3(-0.55, 3.05, 0.1);
  const CAM_CLOSE_POS = PORTRAIT_TOP
    ? new THREE.Vector3(-1.0, 5.65, 13.8)
    : PORTRAIT
      ? new THREE.Vector3(-0.92, 5.22, 13.8)
      : new THREE.Vector3(-2.05, 4.78, 10.35);
  const CAM_CLOSE_TARGET = PORTRAIT_TOP ? new THREE.Vector3(-4.52, 4.4, 3.72) : new THREE.Vector3(-4.52, 3.95, 3.72);
  const STAGE_CAM_POS = PORTRAIT
    ? new THREE.Vector3(STAGE.x, 6.2, PORTRAIT_TOP ? 25.5 : 27.0)
    : new THREE.Vector3(STAGE.x, 6.35, 20.35);
  const STAGE_CAM_TARGET = new THREE.Vector3(STAGE.x, 3.75, 5.2);
  const STAGE_FADE_SEC = 1.05;
  const STAGE_MAYOR = new THREE.Vector3(STAGE.x, STAGE.top, STAGE.z - 0.15);

  const camera = new THREE.PerspectiveCamera(CAM_FOV, CAM_ASPECT, 0.2, 180);
  camera.position.copy(CAM_BASE);
  camera.lookAt(CAM_TARGET);
  const wideCamPos = new THREE.Vector3();
  const wideCamTarget = new THREE.Vector3();
  const closeCamPos = new THREE.Vector3();
  const closeCamTarget = new THREE.Vector3();
  const stageCamPos = new THREE.Vector3();
  const stageCamTarget = new THREE.Vector3();
  const mixCamPos = new THREE.Vector3();
  const mixCamTarget = new THREE.Vector3();

  // ── Tekstur & material cache ──────────────────────────────────────────────
  const cobbleTex = createCobbleTexture();
  const glowTex = createGlowTexture();
  const starTex = createStarTexture();
  const puffTex = createPuffTexture();
  const signTex = createSignTexture();
  const floorTex = createStageFloorTexture();
  const backdropTex = createStageBackdropTexture();

  const matCache = new Map();
  function mat(color, opts = {}) {
    const {
      roughness = 0.86,
      metalness = 0,
      flatShading = false,
      emissive = null,
      emissiveIntensity = 1,
      transparent = false,
      opacity = 1,
      side = THREE.FrontSide,
      map = null,
    } = opts;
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
    const {
      transparent = false,
      opacity = 1,
      side = THREE.FrontSide,
      blending = THREE.NormalBlending,
      fog = true,
      depthWrite = true,
    } = opts;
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
  function sphereGeo(r, ws = 18, hs = 12) {
    const key = `s|${r}|${ws}|${hs}`;
    if (!geoCache.has(key)) geoCache.set(key, new THREE.SphereGeometry(r, ws, hs));
    return geoCache.get(key);
  }
  function cylGeo(rt, rb, h, seg = 18, open = false) {
    const key = `c|${rt}|${rb}|${h}|${seg}|${open}`;
    if (!geoCache.has(key)) geoCache.set(key, new THREE.CylinderGeometry(rt, rb, h, seg, 1, open));
    return geoCache.get(key);
  }
  function capsuleGeo(r, len, cap = 5, rad = 9) {
    const key = `k|${r}|${len}|${cap}|${rad}`;
    if (!geoCache.has(key)) geoCache.set(key, new THREE.CapsuleGeometry(r, len, cap, rad));
    return geoCache.get(key);
  }
  function coneGeo(r, h, seg = 14) {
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
    if (opts.renderOrder !== undefined) m.renderOrder = opts.renderOrder;
    parent.add(m);
    return m;
  }

  function makeGlowSprite(color, scale = 1.5, opacity = 0.8, blending = THREE.AdditiveBlending) {
    const m = new THREE.SpriteMaterial({
      map: glowTex,
      color,
      transparent: true,
      opacity,
      blending,
      depthWrite: false,
      fog: false,
    });
    const s = new THREE.Sprite(m);
    s.scale.set(scale, scale, 1);
    return s;
  }

  function makeBlobShadow(rx, rz, opacity = 0.34) {
    const m = new THREE.Mesh(
      new THREE.CircleGeometry(1, 24),
      new THREE.MeshBasicMaterial({ color: 0x030512, transparent: true, opacity, depthWrite: false }),
    );
    m.rotation.x = -Math.PI / 2;
    m.scale.set(rx, rz, 1);
    m.renderOrder = 1;
    return m;
  }

  /**
   * Gabungkan mesh statis di dalam satu grup (relatif terhadap grup itu) per material.
   * Dipakai untuk ghoul, burung hantu, kucing, kodok, patronus, dan Sorting Hat supaya draw call hemat.
   * Anak yang ditandai userData.dynamic (mis. sayap/kepala yang beranimasi) tidak ikut digabung.
   */
  function mergeObjectByMaterial(root, { includeTransparent = false, disposables = null } = {}) {
    const buckets = new Map();
    const removals = [];
    root.updateWorldMatrix(true, true);
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
    root.traverse((obj) => {
      if (!obj.isMesh || obj.isInstancedMesh || Array.isArray(obj.material)) return;
      let node = obj;
      let dynamic = false;
      while (node && node !== root) {
        if (node.userData?.dynamic) {
          dynamic = true;
          break;
        }
        node = node.parent;
      }
      if (dynamic) return;
      const material = obj.material;
      if (!includeTransparent && material.transparent && material.depthWrite === false) return;
      const key = `${material.uuid}|${obj.castShadow ? 1 : 0}|${obj.receiveShadow ? 1 : 0}|${obj.renderOrder || 0}`;
      let bucket = buckets.get(key);
      if (!bucket) {
        bucket = { material, castShadow: obj.castShadow, receiveShadow: obj.receiveShadow, renderOrder: obj.renderOrder || 0, geometries: [] };
        buckets.set(key, bucket);
      }
      const source = obj.geometry;
      const geo = source.index ? source.toNonIndexed() : source.clone();
      for (const name of Object.keys(geo.attributes)) {
        if (name !== 'position' && name !== 'normal' && name !== 'uv') geo.deleteAttribute(name);
      }
      if (!geo.attributes.normal) geo.computeVertexNormals();
      if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
      const local = new THREE.Matrix4().multiplyMatrices(inv, obj.matrixWorld);
      geo.applyMatrix4(local);
      bucket.geometries.push(geo);
      removals.push(obj);
    });
    for (const obj of removals) obj.parent?.remove(obj);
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
      mesh.renderOrder = bucket.renderOrder;
      root.add(mesh);
      if (disposables) disposables.push(merged);
    }
  }

  // Material umum.
  const ironMat = mat(0x1d2544, { roughness: 0.45, metalness: 0.55 });
  const goldMat = mat(0xf0c56a, { roughness: 0.34, metalness: 0.55, emissive: 0x4a3208, emissiveIntensity: 0.35 });
  const goldBright = mat(0xffd98a, { roughness: 0.3, metalness: 0.4, emissive: 0x7a5410, emissiveIntensity: 0.55 });
  const stoneMat = mat(0x56618f, { roughness: 0.93, emissive: 0x0a1030, emissiveIntensity: 0.32 });
  const stoneDark = mat(0x3a4470, { roughness: 0.95, emissive: 0x080c26, emissiveIntensity: 0.3 });
  const stoneLight = mat(0x7682b0, { roughness: 0.9, emissive: 0x0d1438, emissiveIntensity: 0.3 });
  const roofSlate = mat(0x2b3168, { roughness: 0.86, emissive: 0x090d2a, emissiveIntensity: 0.35 });
  const roofPurple = mat(0x382d70, { roughness: 0.86, emissive: 0x0b0a2a, emissiveIntensity: 0.35 });
  const windowWarm = basic(0xffd27a);
  const windowAmber = basic(0xffad5c);
  const windowGold = basic(0xffe3a0);
  const windowCool = basic(0x9fd0ff);
  const woodMat = mat(0x5a3c28, { roughness: 0.82 });
  const darkWood = mat(0x3a271a, { roughness: 0.85 });
  const grassDark = mat(0x0f1d31, { roughness: 0.98 });
  const starGeo = makeStarGeometry(0.14, 0.062, 0.045);

  // ── Lampu ─────────────────────────────────────────────────────────────────
  const hemiLight = new THREE.HemisphereLight(0x8f9cf0, 0x17132e, 1.02);
  scene.add(hemiLight);

  const moonKey = new THREE.DirectionalLight(0xb9c8ff, 1.95);
  moonKey.position.set(8, 16, 12);
  moonKey.target.position.set(0.4, 0.8, -2);
  moonKey.castShadow = true;
  moonKey.shadow.mapSize.set(1024, 1024);
  moonKey.shadow.camera.left = -15;
  moonKey.shadow.camera.right = 15;
  moonKey.shadow.camera.top = 14;
  moonKey.shadow.camera.bottom = -10;
  moonKey.shadow.camera.near = 1;
  moonKey.shadow.camera.far = 48;
  moonKey.shadow.bias = -0.0006;
  moonKey.shadow.normalBias = 0.04;
  scene.add(moonKey, moonKey.target);

  const warmFill = new THREE.DirectionalLight(0xffb878, 0.58);
  warmFill.position.set(-7, 6, 11);
  warmFill.target.position.set(0.5, 2.4, 1.5);
  scene.add(warmFill, warmFill.target);

  const GATE_LIGHT_IDLE = 38;
  const gateLight = new THREE.PointLight(0xffc070, GATE_LIGHT_IDLE, 18, 1.8);
  gateLight.position.set(0.3, 4.1, 2.7);
  scene.add(gateLight);

  const courtLight = new THREE.PointLight(0x8fb4ff, 32, 20, 1.8);
  courtLight.position.set(DAIS.x, 4.6, 2.3);
  scene.add(courtLight);

  // ── Langit: bintang kelap-kelip (shader), bulan, awan ─────────────────────
  const STAR_COUNT = 700;
  const STAR_SPARKLE_COUNT = 36;
  const STAR_PIXEL_SCALE = 1080 * 0.5 * (preview ? 0.72 : 0.82);
  const starGeoPoints = new THREE.BufferGeometry();
  const starUniforms = { uTime: { value: 0 }, uFade: { value: 1 }, uScale: { value: STAR_PIXEL_SCALE } };
  {
    const pos = new Float32Array(STAR_COUNT * 3);
    const colors = new Float32Array(STAR_COUNT * 3);
    const sizes = new Float32Array(STAR_COUNT);
    const phases = new Float32Array(STAR_COUNT);
    const speeds = new Float32Array(STAR_COUNT);
    const depths = new Float32Array(STAR_COUNT);
    const sparkles = new Float32Array(STAR_COUNT);
    let seed = 20261117;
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
      [0.78, 0.86, 1.0],
      [0.86, 0.82, 1.0],
    ];
    for (let i = 0; i < STAR_COUNT; i += 1) {
      const isSparkle = i < STAR_SPARKLE_COUNT;
      const x = isSparkle ? rnd() * 66 - 33 : rnd() * 96 - 48;
      const y = isSparkle ? 7.5 + rnd() * 17 : 5.2 + Math.pow(rnd(), 0.9) * 22.5;
      const z = isSparkle ? -72 - rnd() * 8 : -74 - rnd() * 20;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      const color = palette[Math.floor(rnd() * palette.length)];
      const brightness = isSparkle ? 0.97 + rnd() * 0.03 : 0.74 + rnd() * 0.26;
      colors[i * 3] = color[0] * brightness;
      colors[i * 3 + 1] = color[1] * brightness;
      colors[i * 3 + 2] = color[2] * brightness;
      sizes[i] = isSparkle ? 1.55 + rnd() * 0.95 : 0.44 + Math.pow(rnd(), 1.6) * 0.92;
      phases[i] = rnd() * TAU;
      speeds[i] = isSparkle ? 1.35 + rnd() * 1.6 : 1.0 + rnd() * 2.8;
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
        gl_PointSize = aSize * pulse * uScale / max(1.0, -mvPosition.z) * (0.45 + 0.55 * uFade) * 1.55;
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
          rays = max(lineH, lineV);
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
  stars.renderOrder = -2;
  scene.add(stars);

  // Bulan besar dengan halo.
  const moonGroup = new THREE.Group();
  moonGroup.position.set(-32.0, 10.9, -56);
  const moonMat = new THREE.MeshBasicMaterial({ color: 0xfff0c6, fog: false });
  const moonMesh = new THREE.Mesh(sphereGeo(3.15, 28, 20), moonMat);
  moonMesh.castShadow = false;
  moonMesh.receiveShadow = false;
  moonGroup.add(moonMesh);
  const craterMat = new THREE.MeshBasicMaterial({ color: 0xe6d3a5, fog: false, transparent: true, opacity: 0.42 });
  for (const [x, y, r] of [[-1.15, 0.9, 0.72], [0.95, 0.5, 0.52], [0.25, -1.25, 0.6], [-0.55, -0.45, 0.32]]) {
    const z = Math.sqrt(Math.max(0.1, 3.15 * 3.15 - x * x - y * y)) + 0.03;
    const crater = new THREE.Mesh(sphereGeo(r, 14, 10), craterMat);
    crater.position.set(x, y, z);
    crater.scale.set(1, 1, 0.12);
    crater.material.fog = false;
    moonGroup.add(crater);
  }
  const moonHalo1 = makeGlowSprite(0xffe1a6, 17, 0.32);
  moonHalo1.position.z = -1.5;
  const moonHalo2 = makeGlowSprite(0xa9b8ff, 30, 0.12);
  moonHalo2.position.z = -2;
  moonGroup.add(moonHalo1, moonHalo2);
  scene.add(moonGroup);

  // Matahari pagi dengan halo hangat + mahkota sinar berputar (tampil saat tema pagi, menggantikan bulan).
  const sunGroup = new THREE.Group();
  sunGroup.position.set(-32.0, 11.7, -56);
  const sunMesh = new THREE.Mesh(sphereGeo(3.0, 28, 20), new THREE.MeshBasicMaterial({ color: 0xffd35c, fog: false }));
  sunMesh.castShadow = false;
  sunMesh.receiveShadow = false;
  sunGroup.add(sunMesh);
  const sunHalo1 = makeGlowSprite(0xffdf7a, 24, 0.68);
  sunHalo1.position.z = -1.2;
  const sunHalo2 = makeGlowSprite(0xffa94d, 46, 0.32);
  sunHalo2.position.z = -2;
  // 12 sirip sinar matahari (berselang panjang-pendek) berputar pelan agar jelas sebagai matahari, bukan bulan.
  const sunRays = new THREE.Group();
  const sunRayMat = new THREE.MeshBasicMaterial({
    color: 0xffd978,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * TAU;
    const longRay = i % 2 === 0;
    const dist = 5.4 + (longRay ? 0.6 : 0);
    const ray = new THREE.Mesh(coneGeo(longRay ? 0.46 : 0.3, longRay ? 5.0 : 3.4, 6), sunRayMat);
    ray.position.set(Math.cos(a) * dist, Math.sin(a) * dist, 0.25);
    ray.rotation.z = a - Math.PI / 2;
    sunRays.add(ray);
  }
  sunGroup.add(sunHalo1, sunHalo2, sunRays);
  sunGroup.visible = false;
  scene.add(sunGroup);

  // Awan tipis (warna & opasitas mengikuti tema malam/pagi).
  const cloudTex = (() => {
    const c = makeCanvas(256, 128);
    const ctx = c.getContext('2d');
    const blob = (x, y, rx, ry) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
      g.addColorStop(0, 'rgba(255,255,255,0.88)');
      g.addColorStop(0.6, 'rgba(255,255,255,0.4)');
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
    blob(90, 74, 74, 32);
    blob(140, 58, 62, 38);
    blob(188, 76, 58, 28);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const clouds = [];
  for (const [x, y, z, sc, op, speed, col, dayCol, dayOp] of [
    [7, 11.4, -46, 20, 0.22, 0.6, 0x7b86d9, 0xfff1dd, 0.5],
    [16, 9.8, -50, 22, 0.24, 0.45, 0x6f7bd0, 0xffe6cf, 0.52],
    [1, 15.6, -55, 24, 0.18, 0.5, 0x8f8ade, 0xfff8ee, 0.46],
    [25, 13.4, -44, 18, 0.17, 0.7, 0x7d7ad2, 0xffdfca, 0.44],
  ]) {
    const m = new THREE.SpriteMaterial({ map: cloudTex, color: col, transparent: true, opacity: op, depthWrite: false, fog: false });
    const s = new THREE.Sprite(m);
    s.position.set(x, y, z);
    s.scale.set(sc, sc * 0.42, 1);
    s.userData = { baseX: x, speed, baseOp: op, nightCol: new THREE.Color(col), dayCol: new THREE.Color(dayCol), dayOp };
    scene.add(s);
    clouds.push(s);
  }

  // Palet tema malam ↔ pagi (dipadukan halus oleh waktu).
  const THEME = {
    fogNight: new THREE.Color(0x0a1030),
    fogDay: new THREE.Color(0xcfdcf0),
    hemiSkyNight: new THREE.Color(0x8f9cf0),
    hemiSkyDay: new THREE.Color(0xdcebff),
    hemiGroundNight: new THREE.Color(0x17132e),
    hemiGroundDay: new THREE.Color(0x8f96aa),
    keyNight: new THREE.Color(0xb9c8ff),
    keyDay: new THREE.Color(0xfff0d2),
  };

  // ── Bukit jauh & hutan terlarang ──────────────────────────────────────────
  const hillsRoot = new THREE.Group();
  for (const [x, y, z, sx, sy, sz, color] of [
    [-26, -3.5, -52, 30, 8.5, 12, 0x1b2452],
    [4, -3.2, -56, 30, 9.2, 12, 0x17204b],
    [31, -3.6, -50, 27, 8.2, 11, 0x1d2757],
    [-10, -3.9, -44, 18, 5.6, 9, 0x1a2250],
    [17, -4.0, -45, 16, 5.0, 8, 0x1b2454],
  ]) {
    const hill = addMesh(hillsRoot, sphereGeo(1, 20, 12), mat(color, { roughness: 1, emissive: 0x050818, emissiveIntensity: 0.4 }), x, y, z, {
      scale: [sx, sy, sz],
      cast: false,
    });
    hill.receiveShadow = false;
  }
  scene.add(hillsRoot);

  const forestRoot = new THREE.Group();
  const treeTrunkMat = mat(0x191a30, { roughness: 0.95 });
  function addPine(x, z, h = 4, tint = 0x0a162e) {
    addMesh(forestRoot, cylGeo(0.14, 0.22, h * 0.32, 6), treeTrunkMat, x, h * 0.16, z, { cast: false });
    addMesh(forestRoot, coneGeo(h * 0.3, h * 0.55, 7), mat(tint, { roughness: 0.98, emissive: 0x040a1c, emissiveIntensity: 0.4 }), x, h * 0.46, z, { cast: false });
    addMesh(forestRoot, coneGeo(h * 0.24, h * 0.44, 7), mat(tint, { roughness: 0.98, emissive: 0x040a1c, emissiveIntensity: 0.4 }), x, h * 0.7, z, { cast: false });
    addMesh(forestRoot, coneGeo(h * 0.17, h * 0.36, 7), mat(tint, { roughness: 0.98, emissive: 0x040a1c, emissiveIntensity: 0.4 }), x, h * 0.93, z, { cast: false });
  }
  const forestSpots = [
    [-9.5, -8, 4.2, 0x0b1932], [-11.2, -6.6, 5.2, 0x0a1730], [-10.2, -10.8, 5.6, 0x0c1a34],
    [-12.8, -10, 6.2, 0x0a162e], [-9.2, -13.6, 5.0, 0x0c1b36], [-13.8, -14.2, 6.4, 0x0a1731],
    [-15.6, -8.2, 5.4, 0x0b1830], [-11.5, -4.2, 3.8, 0x0c1b35], [-8.4, -16.2, 4.6, 0x0a162e],
    [10.2, -8.4, 4.6, 0x0b1932], [12.2, -6.8, 5.3, 0x0a1730], [11.4, -11.4, 5.8, 0x0c1a34],
    [13.7, -10.2, 6.1, 0x0a162e], [10.0, -14.2, 4.8, 0x0c1b36], [15.0, -13.6, 6.2, 0x0a1731],
    [16.2, -8.0, 5.0, 0x0b1830], [-17.5, -16, 6.6, 0x0a162e], [18.5, -16, 6.4, 0x0a162e],
  ];
  for (const [x, z, h, tint] of forestSpots) addPine(x, z, h, tint);
  scene.add(forestRoot);

  // ── Kastil Hogwarts ───────────────────────────────────────────────────────
  const castleRoot = new THREE.Group();
  const castleTrim = mat(0x6c78a6, { roughness: 0.9, emissive: 0x0c1234, emissiveIntensity: 0.3 });

  function addTower({ x, z, r, h, roofH, roof = roofSlate, body = stoneMat, windowMat: wm = windowWarm, rows = null, angles = [-0.42, 0, 0.42], flags = false }) {
    addMesh(castleRoot, cylGeo(r * 0.95, r, h, 14), body, x, h / 2, z, { cast: true });
    addMesh(castleRoot, cylGeo(r * 1.1, r * 1.14, 0.55, 14), castleTrim, x, 0.28, z, { cast: false });
    addMesh(castleRoot, cylGeo(r * 1.07, r * 1.07, 0.24, 14), castleTrim, x, h * 0.72, z, { cast: false });
    addMesh(castleRoot, cylGeo(r * 1.22, r * 1.2, 0.3, 14), castleTrim, x, h + 0.02, z, { cast: false });
    addMesh(castleRoot, coneGeo(r * 1.34, roofH, 14), roof, x, h + 0.16 + roofH / 2, z, { cast: false });
    addMesh(castleRoot, sphereGeo(0.16, 8, 6), goldMat, x, h + roofH + 0.24, z, { cast: false });
    if (flags) {
      addMesh(castleRoot, cylGeo(0.04, 0.04, 1.4, 6), ironMat, x, h + roofH + 0.85, z, { cast: false });
      addMesh(castleRoot, new THREE.PlaneGeometry(0.8, 0.42), new THREE.MeshBasicMaterial({ color: 0x7a3fd0, side: THREE.DoubleSide }), x + 0.42, h + roofH + 1.25, z, { cast: false });
    }
    const floors = rows ?? Math.max(1, Math.floor((h - 1.6) / 2.4));
    for (let row = 0; row < floors; row += 1) {
      const wy = 1.9 + row * 2.35;
      if (wy > h - 0.8) break;
      for (const a of angles) {
        const wx = x + Math.sin(a) * r * 0.955;
        const wz = z + Math.cos(a) * r * 0.955;
        addMesh(castleRoot, boxGeo(0.26, 0.56, 0.12), wm, wx, wy, wz, { cast: false, ry: a });
        addMesh(castleRoot, boxGeo(0.07, 0.62, 0.13), stoneDark, wx, wy, wz, { cast: false, ry: a });
        addMesh(castleRoot, boxGeo(0.32, 0.07, 0.13), stoneDark, wx, wy, wz, { cast: false, ry: a });
      }
    }
  }

  function addGableRoof(cx, cz, baseY, width, depth, height, roofM = roofSlate, gableM = stoneMat) {
    const slopeLen = Math.sqrt((width / 2) ** 2 + height ** 2);
    const angle = Math.atan2(height, width / 2);
    addMesh(castleRoot, new THREE.BoxGeometry(slopeLen + 0.3, 0.26, depth + 0.5), roofM, cx - width / 4, baseY + height / 2, cz, {
      cast: false,
      rz: angle,
    });
    addMesh(castleRoot, new THREE.BoxGeometry(slopeLen + 0.3, 0.26, depth + 0.5), roofM, cx + width / 4, baseY + height / 2, cz, {
      cast: false,
      rz: -angle,
    });
    const shape = new THREE.Shape();
    shape.moveTo(-width / 2, 0);
    shape.lineTo(width / 2, 0);
    shape.lineTo(0, height);
    shape.closePath();
    const gGeo = new THREE.ShapeGeometry(shape);
    // Normal ShapeGeometry menghadap +Z; sisi belakang pakai rotasi Y π.
    addMesh(castleRoot, gGeo, gableM, cx, baseY, cz + depth / 2 + 0.02, { cast: false });
    addMesh(castleRoot, gGeo, gableM, cx, baseY, cz - depth / 2 - 0.02, { cast: false, ry: Math.PI });
  }

  // Teras & tangga kastil.
  addMesh(castleRoot, boxGeo(23, 1.15, 11.5), stoneDark, 1.2, 0.575, -20.6, { cast: false, receive: true });
  addMesh(castleRoot, boxGeo(23.4, 0.24, 11.9), castleTrim, 1.2, 1.15, -20.6, { cast: false });
  for (let i = 0; i < 4; i += 1) {
    addMesh(castleRoot, boxGeo(5.4 - i * 0.35, 0.3, 1.0), i % 2 === 0 ? stoneMat : castleTrim, 1.25, 0.15 + i * 0.3, -13.9 - i * 0.9, {
      cast: false,
      receive: true,
    });
  }

  // Great Hall.
  const HALL = { cx: 1.25, cz: -18.7, w: 8.6, h: 5.2, d: 4.8 };
  addMesh(castleRoot, boxGeo(HALL.w, HALL.h, HALL.d), stoneMat, HALL.cx, 1.0 + HALL.h / 2, HALL.cz, { cast: true });
  addMesh(castleRoot, boxGeo(HALL.w + 0.5, 0.5, HALL.d + 0.4), castleTrim, HALL.cx, 1.25, HALL.cz, { cast: false });
  addGableRoof(HALL.cx, HALL.cz, 1.0 + HALL.h, HALL.w + 0.8, HALL.d + 0.7, 3.5, roofSlate, stoneMat);
  // Jendela besar Great Hall.
  const frontZ = HALL.cz + HALL.d / 2 + 0.08;
  for (const wx of [HALL.cx - 2.85, HALL.cx - 0.95, HALL.cx + 0.95, HALL.cx + 2.85]) {
    addMesh(castleRoot, boxGeo(0.74, 2.15, 0.14), windowWarm, wx, 4.0, frontZ, { cast: false });
    addMesh(castleRoot, coneGeo(0.42, 0.62, 4), windowWarm, wx, 5.38, frontZ, { cast: false, ry: Math.PI / 4 });
    addMesh(castleRoot, boxGeo(0.08, 2.5, 0.16), stoneDark, wx, 4.32, frontZ + 0.03, { cast: false });
    addMesh(castleRoot, boxGeo(0.8, 0.08, 0.16), stoneDark, wx, 4.32, frontZ + 0.03, { cast: false });
    addMesh(castleRoot, boxGeo(0.18, 3.1, 0.4), castleTrim, wx - 0.55, 3.75, frontZ - 0.06, { cast: false });
    addMesh(castleRoot, boxGeo(0.18, 3.1, 0.4), castleTrim, wx + 0.55, 3.75, frontZ - 0.06, { cast: false });
  }
  // Pintu utama Great Hall.
  addMesh(castleRoot, boxGeo(1.65, 2.55, 0.2), windowAmber, HALL.cx, 2.3, frontZ + 0.02, { cast: false });
  addMesh(castleRoot, coneGeo(0.88, 1.15, 4), windowAmber, HALL.cx, 4.12, frontZ + 0.02, { cast: false, ry: Math.PI / 4 });
  addMesh(castleRoot, boxGeo(2.15, 3.0, 0.5), castleTrim, HALL.cx, 2.42, frontZ - 0.15, { cast: false });
  addMesh(castleRoot, boxGeo(0.16, 2.7, 0.24), darkWood, HALL.cx, 2.32, frontZ + 0.12, { cast: false });
  addMesh(castleRoot, boxGeo(1.7, 0.16, 0.24), darkWood, HALL.cx, 2.95, frontZ + 0.12, { cast: false });
  // Mawar jendela bundar di atas pintu (di segitiga atap).
  addMesh(castleRoot, cylGeo(0.58, 0.58, 0.14, 18), windowGold, HALL.cx, 9.0, HALL.cz + HALL.d / 2 + 0.42, {
    cast: false,
    rx: Math.PI / 2,
  });
  addMesh(castleRoot, new THREE.TorusGeometry(0.6, 0.08, 8, 20), castleTrim, HALL.cx, 9.0, HALL.cz + HALL.d / 2 + 0.46, { cast: false });

  // Menara-menara kastil.
  addTower({ x: 1.0, z: -22.2, r: 1.55, h: 8.2, roofH: 2.7, roof: roofPurple, windowMat: windowGold, angles: [-0.36, 0, 0.36] });
  // (Menara kiri depan sengaja tidak dipasang supaya bulan & ghoul melayang terlihat jelas di celah langit.)
  addTower({ x: 6.9, z: -17.2, r: 1.4, h: 7.6, roofH: 2.8, roof: roofPurple, windowMat: windowAmber });
  addTower({ x: -7.8, z: -21.6, r: 1.32, h: 6.8, roofH: 2.5, roof: roofSlate, body: stoneDark, windowMat: windowAmber, angles: [0, 0.45] });
  addTower({ x: 10.1, z: -21.6, r: 1.36, h: 7.2, roofH: 2.6, roof: roofSlate, body: stoneDark, windowMat: windowWarm, angles: [-0.45, 0] });
  addTower({ x: -2.35, z: -16.0, r: 0.72, h: 6.5, roofH: 2.0, roof: roofPurple, windowMat: windowWarm, angles: [0], rows: 2 });
  addTower({ x: 4.85, z: -16.0, r: 0.72, h: 6.8, roofH: 2.1, roof: roofPurple, windowMat: windowGold, angles: [0], rows: 2 });
  addTower({ x: -0.85, z: -20.6, r: 0.56, h: 8.6, roofH: 1.6, roof: roofSlate, windowMat: windowCool, angles: [0], rows: 3 });
  // Menara kecil di sisi teras.
  addTower({ x: 7.7, z: -13.8, r: 0.8, h: 4.6, roofH: 1.9, roof: roofPurple, windowMat: windowWarm, angles: [-0.2], rows: 1 });
  addTower({ x: -5.0, z: -13.8, r: 0.8, h: 4.8, roofH: 2.0, roof: roofPurple, windowMat: windowAmber, angles: [0.2], rows: 1 });

  // Sayap kastil kiri-kanan (supaya siluet istana lebih megah).
  addMesh(castleRoot, boxGeo(3.6, 4.2, 4.0), stoneDark, -8.2, 3.2, -16.4, { cast: false });
  addGableRoof(-8.2, -16.4, 5.3, 4.1, 4.4, 1.9, roofSlate, stoneDark);
  addMesh(castleRoot, boxGeo(3.6, 4.4, 4.0), stoneDark, 10.4, 3.3, -16.4, { cast: false });
  addGableRoof(10.4, -16.4, 5.5, 4.1, 4.4, 2.0, roofSlate, stoneDark);

  scene.add(castleRoot);

  // ── Fasad istana: gerbang pelengkung setengah lingkaran + SATU portal utama ──
  // Lengkungan batu dengan lis emas & batu mahkota membingkai portal besar di tengah;
  // papan nama HOGWARTS duduk di puncak lengkungan, tepat di atas papan nama portal.
  const gateRoot = new THREE.Group();   // dinamis: pusaran, cincin, glow portal
  const gateStatic = new THREE.Group(); // statis: fasad, bingkai batu, papan nama
  scene.add(gateRoot, gateStatic);

  // 1) Dinding pelengkung setengah lingkaran + lis emas + batu mahkota.
  {
    const R = FACADE.archR;
    const wallShape = new THREE.Shape();
    wallShape.moveTo(-R, 0);
    wallShape.lineTo(R, 0);
    wallShape.lineTo(R, FACADE.archCy);
    wallShape.absarc(0, FACADE.archCy, R, 0, Math.PI, false);
    wallShape.lineTo(-R, 0);
    const wallGeo = new THREE.ShapeGeometry(wallShape, 40);
    const wallMat = mat(0x232b58, { roughness: 0.92, emissive: 0x090f2e, emissiveIntensity: 0.45 });
    const wallFrontZ = FACADE.z + 0.45;
    addMesh(gateStatic, wallGeo, wallMat, FACADE.cx, 0, wallFrontZ, { cast: false, receive: true });
    // Lis batu & emas mengikuti lengkungan setengah lingkaran.
    addMesh(gateStatic, new THREE.TorusGeometry(R - 0.26, 0.22, 10, 64, Math.PI), castleTrim, FACADE.cx, FACADE.archCy, wallFrontZ + 0.06, { cast: false });
    addMesh(gateStatic, new THREE.TorusGeometry(R + 0.02, 0.12, 10, 64, Math.PI), goldMat, FACADE.cx, FACADE.archCy, wallFrontZ + 0.1, { cast: false });
    // Batu-batu mahkota (voussoir) di sepanjang lengkungan luar.
    for (let deg = 6; deg <= 174; deg += 12) {
      const a = (deg * Math.PI) / 180;
      addMesh(gateStatic, boxGeo(0.46, 0.3, 0.54), stoneDark, FACADE.cx + Math.cos(a) * (R + 0.14), FACADE.archCy + Math.sin(a) * (R + 0.14), wallFrontZ + 0.04, { cast: false, rz: a + Math.PI / 2 });
    }
    // Plinth fasad & batu kunci di puncak lengkungan.
    addMesh(gateStatic, boxGeo(R * 2 + 0.7, 0.34, 0.82), stoneDark, FACADE.cx, 0.17, wallFrontZ + 0.02, { cast: false, receive: true });
    addMesh(gateStatic, boxGeo(1.1, 0.2, 0.7), castleTrim, FACADE.cx, FACADE.archCy + R + 0.3, wallFrontZ + 0.14, { cast: false });
  }
  // Menara sudut mengapit fasad pelengkung.
  for (const [tx, th, roofC] of [[-4.9, 7.05, roofPurple], [5.9, 7.2, roofSlate]]) {
    addMesh(gateStatic, cylGeo(0.86, 1.02, th, 14), stoneDark, tx, th / 2, FACADE.z - 0.2, { cast: false });
    addMesh(gateStatic, new THREE.TorusGeometry(0.92, 0.12, 8, 20), castleTrim, tx, th - 0.25, FACADE.z - 0.2, { cast: false, rx: Math.PI / 2 });
    addMesh(gateStatic, coneGeo(1.2, 2.05, 14), roofC, tx, th + 1.02, FACADE.z - 0.2, { cast: false });
    addMesh(gateStatic, sphereGeo(0.14, 8, 6), goldMat, tx, th + 2.12, FACADE.z - 0.2, { cast: false });
  }

  // 2) Papan nama HOGWARTS di puncak lengkungan.
  const signY = 6.5;
  const signZ = 0.38;
  addMesh(gateStatic, boxGeo(3.32, 0.9, 0.22), mat(0x0c1234, { roughness: 0.7, emissive: 0x060a20, emissiveIntensity: 0.42 }), FACADE.cx, signY, signZ, { cast: false });
  addMesh(gateStatic, boxGeo(3.46, 0.1, 0.28), goldMat, FACADE.cx, signY + 0.47, signZ + 0.02, { cast: false });
  addMesh(gateStatic, boxGeo(3.46, 0.1, 0.28), goldMat, FACADE.cx, signY - 0.47, signZ + 0.02, { cast: false });
  const signMesh = new THREE.Mesh(planeGeo(3.2, 0.8), new THREE.MeshBasicMaterial({ map: signTex, transparent: true, depthWrite: false }));
  signMesh.position.set(FACADE.cx, signY, signZ + 0.14);
  signMesh.userData.dynamic = true;
  gateStatic.add(signMesh);

  // 3) SATU portal utama di tengah fasad — warnanya berubah sesuai tim yang dipilih.
  const PORTAL_THEME_IDS = ['neutral', ...TEAM_IDS];
  const portalSwirlTextures = {};
  const portalLabelTextures = {};
  for (const id of PORTAL_THEME_IDS) {
    portalSwirlTextures[id] = createPortalTexture(id);
    portalLabelTextures[id] = createPortalLabelTexture(id);
  }
  const portalPalette = (teamId) => {
    const t = TEAM_SCENE[teamId] || TEAM_SCENE.neutral;
    return { portal: new THREE.Color(t.portal), deep: new THREE.Color(t.portalDeep), accent: new THREE.Color(t.portalAccent) };
  };
  const portalColors = portalPalette('neutral');
  // Material khusus portal (tidak di-cache) supaya warnanya bisa di-blend mulus antar tim.
  const portalTrimMat = new THREE.MeshStandardMaterial({ color: 0x8f7dff, roughness: 0.38, metalness: 0.3, emissive: 0x8f7dff, emissiveIntensity: 0.85 });
  const portalAccentMat = new THREE.MeshStandardMaterial({ color: 0xffe2a1, roughness: 0.3, metalness: 0.35, emissive: 0xffe2a1, emissiveIntensity: 0.8 });
  const portalStoneFrameMat = mat(0x5a6596, { roughness: 0.86, emissive: 0x0a1134, emissiveIntensity: 0.34 });
  const PX = PORTAL_HOME.x;
  const PY = PORTAL_HOME.baseY;
  const PZ = PORTAL_HOME.zFront;
  const P_CY = PY + PORTAL_GEOM.springY; // pusat pusaran & lengkungan (world y)
  const P_R = PORTAL_GEOM.openR;
  const P_AR = PORTAL_GEOM.archR;
  // Bingkai batu raksasa: plinth, pilar, kapital, pita warna tim, lengkungan batu + lis warna.
  for (const side of [-1, 1]) {
    const colX = PX + side * PORTAL_GEOM.colX;
    addMesh(gateStatic, boxGeo(1.15, 0.34, 1.05), stoneDark, colX, PY + 0.17, PZ - 0.02, { cast: false, receive: true });
    addMesh(gateStatic, boxGeo(0.66, PORTAL_GEOM.springY - 0.5, 0.62), portalStoneFrameMat, colX, PY + 0.34 + (PORTAL_GEOM.springY - 0.5) / 2, PZ - 0.04, { cast: true });
    addMesh(gateStatic, boxGeo(0.86, 0.3, 0.82), castleTrim, colX, PY + 0.34, PZ - 0.02, { cast: false });
    addMesh(gateStatic, boxGeo(0.94, 0.34, 0.9), castleTrim, colX, PY + PORTAL_GEOM.springY + 0.02, PZ, { cast: false });
    addMesh(gateStatic, boxGeo(0.16, PORTAL_GEOM.springY - 0.75, 0.1), portalTrimMat, colX, PY + 0.42 + (PORTAL_GEOM.springY - 0.75) / 2, PZ + 0.31, { cast: false });
    addMesh(gateStatic, boxGeo(0.34, 0.16, 0.7), portalAccentMat, colX, PY + PORTAL_GEOM.springY - 0.62, PZ + 0.06, { cast: false });
    addMesh(gateStatic, sphereGeo(0.16, 12, 10), portalAccentMat, colX, P_CY - 0.02, PZ + 0.47, { cast: false, scale: [1, 1, 0.6] });
  }
  addMesh(gateStatic, new THREE.TorusGeometry(P_AR, 0.42, 12, 40, Math.PI), portalStoneFrameMat, PX, P_CY, PZ - 0.04, { cast: false });
  addMesh(gateStatic, new THREE.TorusGeometry(P_AR - 0.13, 0.14, 10, 40, Math.PI), portalTrimMat, PX, P_CY, PZ + 0.3, { cast: false });
  addMesh(gateStatic, boxGeo(0.9, 0.72, 0.66), castleTrim, PX, P_CY + P_AR + 0.06, PZ + 0.02, { cast: false });
  // Papan nama tim di puncak lengkungan (teks & warnanya berganti mengikuti tim).
  const portalLabelMesh = new THREE.Mesh(
    planeGeo(PORTAL_LABEL.width, PORTAL_LABEL.height),
    new THREE.MeshBasicMaterial({ map: portalLabelTextures.neutral, transparent: true, depthWrite: false }),
  );
  portalLabelMesh.position.set(PX, PORTAL_LABEL.y, PORTAL_LABEL.z);
  portalLabelMesh.renderOrder = 8;
  gateStatic.add(portalLabelMesh);
  addMesh(gateStatic, sphereGeo(0.11, 12, 10), portalAccentMat, PX, PORTAL_LABEL.y + PORTAL_LABEL.height / 2 + 0.18, PZ + 0.34, { cast: false });

  // Bagian dinamis: pusaran, cincin, glow, orb, & aksen emas (Piala Asrama opsional).
  const portalGroup = new THREE.Group();
  portalGroup.position.set(PX, PY, PZ);
  gateRoot.add(portalGroup);
  const portalBackingMat = new THREE.MeshBasicMaterial({ color: portalColors.deep, transparent: true, opacity: 0.93, depthWrite: false, fog: false });
  const portalBacking = new THREE.Mesh(new THREE.CircleGeometry(P_R + 0.06, 48), portalBackingMat);
  portalBacking.position.set(0, PORTAL_GEOM.springY, 0.42);
  portalBacking.renderOrder = 1;
  portalGroup.add(portalBacking);
  const portalSwirlMat = new THREE.MeshBasicMaterial({ map: portalSwirlTextures.neutral, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const portalSwirl = new THREE.Mesh(new THREE.CircleGeometry(P_R, 56), portalSwirlMat);
  portalSwirl.position.set(0, PORTAL_GEOM.springY, 0.5);
  portalSwirl.renderOrder = 2;
  portalGroup.add(portalSwirl);
  const portalRingMatA = new THREE.MeshBasicMaterial({ color: portalColors.portal, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const portalRingMatB = new THREE.MeshBasicMaterial({ color: portalColors.accent, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const portalRingA = new THREE.Mesh(new THREE.TorusGeometry(P_R + 0.03, 0.085, 10, 48), portalRingMatA);
  portalRingA.position.set(0, PORTAL_GEOM.springY, 0.6);
  portalRingA.renderOrder = 3;
  const portalRingB = new THREE.Mesh(new THREE.TorusGeometry(P_R - 0.24, 0.04, 8, 40), portalRingMatB);
  portalRingB.position.set(0, PORTAL_GEOM.springY, 0.66);
  portalRingB.renderOrder = 3;
  portalGroup.add(portalRingA, portalRingB);
  const portalGlowBackMat = new THREE.SpriteMaterial({ map: glowTex, color: portalColors.portal, transparent: true, opacity: 0.36, blending: THREE.AdditiveBlending, depthWrite: false });
  const portalGlowBack = new THREE.Sprite(portalGlowBackMat);
  portalGlowBack.scale.set(7.4, 7.4, 1);
  portalGlowBack.position.set(0, PORTAL_GEOM.springY, 0.3);
  portalGlowBack.renderOrder = 4;
  const portalGlowFrontMat = new THREE.SpriteMaterial({ map: glowTex, color: portalColors.accent, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false });
  const portalGlowFront = new THREE.Sprite(portalGlowFrontMat);
  portalGlowFront.scale.set(4.4, 4.4, 1);
  portalGlowFront.position.set(0, PORTAL_GEOM.springY, 0.74);
  portalGlowFront.renderOrder = 5;
  portalGroup.add(portalGlowBack, portalGlowFront);
  const portalOrbiters = [];
  for (let i = 0; i < 3; i += 1) {
    const om = new THREE.SpriteMaterial({ map: glowTex, color: i % 2 === 0 ? portalColors.accent : portalColors.portal, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    const os = new THREE.Sprite(om);
    os.scale.set(0.55, 0.55, 1);
    os.renderOrder = 5;
    portalGroup.add(os);
    portalOrbiters.push(os);
  }
  // Aksen emas Piala Asrama (opsional): cincin emas di lengkungan luar portal.
  const portalChampMat = new THREE.MeshBasicMaterial({ color: 0xffd35a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const portalChampGroup = new THREE.Group();
  portalChampGroup.visible = false;
  const portalChampRing = new THREE.Mesh(new THREE.TorusGeometry(P_AR + 0.42, 0.12, 10, 44, Math.PI), portalChampMat);
  portalChampRing.position.set(0, PORTAL_GEOM.springY, 0.22);
  portalChampRing.renderOrder = 6;
  const portalChampGlowMat = new THREE.SpriteMaterial({ map: glowTex, color: 0xffd15c, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const portalChampGlow = new THREE.Sprite(portalChampGlowMat);
  portalChampGlow.scale.set(8.4, 8.4, 1);
  portalChampGlow.position.set(0, PORTAL_GEOM.springY, 0.18);
  portalChampGlow.renderOrder = 4;
  portalChampGroup.add(portalChampRing, portalChampGlow);
  portalGroup.add(portalChampGroup);

  const portal = {
    id: 'portal',
    group: portalGroup,
    backing: portalBacking,
    backingMat: portalBackingMat,
    swirl: portalSwirl,
    swirlMat: portalSwirlMat,
    ringA: portalRingA,
    ringB: portalRingB,
    ringMatA: portalRingMatA,
    ringMatB: portalRingMatB,
    glowBack: portalGlowBack,
    glowBackMat: portalGlowBackMat,
    glowFront: portalGlowFront,
    glowFrontMat: portalGlowFrontMat,
    orbiters: portalOrbiters,
    labelMesh: portalLabelMesh,
    trimMat: portalTrimMat,
    accentMat: portalAccentMat,
    phase: 0.7,
    spinDir: 1,
    intensity: 0,
    center: new THREE.Vector3(PX, P_CY, PZ + 0.55),
    champion: { group: portalChampGroup, ringMat: portalChampMat, glow: portalChampGlow, glowMat: portalChampGlowMat, crown: { visible: false } },
  };
  // Alias kompatibilitas untuk kode debug Piala Asrama yang masih memakai peta per tim.
  const portals = Object.fromEntries(TEAM_IDS.map((id) => [id, portal]));

  // 4) Halaman depan & Sorting Dais (pusat lintasan para penyihir).
  const groundRoot = new THREE.Group();
  const groundPlane = addMesh(groundRoot, planeGeo(160, 110), mat(0x0f1a31, { roughness: 1 }), 0, -0.04, -16, { rx: -Math.PI / 2, cast: false, receive: true });
  groundPlane.receiveShadow = true;

  const plazaTex = cobbleTex.clone();
  plazaTex.needsUpdate = true;
  plazaTex.repeat.set(4.2, 3.0);
  const plazaMat = new THREE.MeshStandardMaterial({ map: plazaTex, roughness: 0.9, color: 0xb0beff, emissive: 0x0b1538, emissiveIntensity: 0.46 });
  addMesh(groundRoot, planeGeo(13.2, 8.2), plazaMat, 0.35, 0.012, 2.9, { rx: -Math.PI / 2, cast: false, receive: true });
  const pathTex = cobbleTex.clone();
  pathTex.needsUpdate = true;
  pathTex.repeat.set(2.4, 4);
  const pathMat = new THREE.MeshStandardMaterial({ map: pathTex, roughness: 0.9, color: 0xaebcff, emissive: 0x0a1230, emissiveIntensity: 0.4 });
  addMesh(groundRoot, planeGeo(6.0, 9.0), pathMat, 0.4, 0.011, 7.4, { rx: -Math.PI / 2, cast: false, receive: true });
  scene.add(groundRoot);

  // Sorting Dais bercahaya (pengunjung menunggu & Sorting Hat melayang di atasnya).
  const daisRoot = new THREE.Group();
  addMesh(daisRoot, cylGeo(1.16, 1.26, 0.1, 30), stoneDark, DAIS.x, 0.05, DAIS.z, { cast: false, receive: true });
  addMesh(daisRoot, cylGeo(1.0, 1.08, 0.08, 30), castleTrim, DAIS.x, 0.14, DAIS.z, { cast: false });
  addMesh(daisRoot, cylGeo(0.92, 0.95, 0.06, 30), stoneLight, DAIS.x, 0.2, DAIS.z, { cast: false });
  addMesh(daisRoot, new THREE.TorusGeometry(1.03, 0.06, 8, 30), goldMat, DAIS.x, 0.11, DAIS.z, { cast: false, rx: Math.PI / 2 });
  scene.add(daisRoot);
  const daisRuneMat = new THREE.MeshBasicMaterial({ color: 0x8fe8ff, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const daisRuneOuter = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.035, 8, 34), daisRuneMat);
  daisRuneOuter.rotation.x = Math.PI / 2;
  daisRuneOuter.position.set(DAIS.x, DAIS.topY + 0.012, DAIS.z);
  const daisRuneInner = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.024, 8, 26), daisRuneMat);
  daisRuneInner.rotation.x = Math.PI / 2;
  daisRuneInner.position.set(DAIS.x, DAIS.topY + 0.012, DAIS.z);
  const daisGlowMat = new THREE.SpriteMaterial({ map: glowTex, color: 0x8fe8ff, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false });
  const daisGlow = new THREE.Sprite(daisGlowMat);
  daisGlow.scale.set(2.8, 2.8, 1);
  daisGlow.position.set(DAIS.x, 0.55, DAIS.z);
  daisGlow.renderOrder = 4;
  scene.add(daisRuneOuter, daisRuneInner, daisGlow);

  // 5) Properti depan: brazier hangat di kiri-kanan halaman.
  const frontProps = new THREE.Group();
  for (const [bx, bz] of [[-0.85, 3.3], [1.85, 3.3]]) {
    addMesh(frontProps, cylGeo(0.24, 0.34, 0.16, 10), castleTrim, bx, 0.08, bz, { cast: false });
    addMesh(frontProps, cylGeo(0.05, 0.07, 1.05, 8), ironMat, bx, 0.64, bz, { cast: false });
    addMesh(frontProps, cylGeo(0.24, 0.15, 0.22, 10), ironMat, bx, 1.2, bz, { cast: false });
    addMesh(frontProps, sphereGeo(0.14, 10, 8), basic(0xffb85c), bx, 1.29, bz, { cast: false, scale: [1, 0.6, 1] });
    const g = makeGlowSprite(0xffa64d, 1.7, 0.7);
    g.position.set(bx, 1.36, bz);
    frontProps.add(g);
  }
  scene.add(frontProps);

  // Lilin melayang di halaman & depan kastil.
  const floatingCandles = [];
  const candleRoot = new THREE.Group();
  const candleWax = basic(0xfff1cf);
  const candleFlameMat = new THREE.MeshBasicMaterial({ color: 0xffc66b, fog: false });
  for (const [cx, cy, cz, s] of [
    [-9.9, 5.5, -2.2, 0.95], [-8.6, 6.3, -3.0, 1.0], [-10.9, 6.7, -3.4, 0.95],
    [-7.6, 5.1, -1.8, 0.85], [-6.4, 6.9, -3.6, 0.9], [-5.2, 5.9, -2.2, 0.85],
    [-11.6, 5.1, -1.6, 0.85], [-9.2, 7.3, -4.2, 0.85], [-4.2, 7.2, -3.4, 0.8],
    [-1.2, 6.95, -3.2, 0.8], [2.4, 7.1, -3.5, 0.85], [-7.9, 7.4, -4.6, 0.8],
  ]) {
    const g = new THREE.Group();
    addMesh(g, cylGeo(0.055 * s, 0.07 * s, 0.3 * s, 8), candleWax, 0, 0, 0, { cast: false });
    addMesh(g, sphereGeo(0.06 * s, 8, 6), candleFlameMat, 0, 0.21 * s, 0, { cast: false, scale: [0.8, 1.55, 0.8] });
    const glow = makeGlowSprite(0xffc16a, 0.9 * s, 0.65);
    glow.position.y = 0.2 * s;
    g.add(glow);
    g.position.set(cx, cy, cz);
    g.userData = { baseY: cy, phase: rand(0, TAU), speed: rand(0.5, 1.0), glow };
    candleRoot.add(g);
    floatingCandles.push(g);
  }
  scene.add(candleRoot);

  // ── Ghoul-ghoul melayang seperti hantu di langit malam ─────────────────────
  // Bukan manusia & tidak menaiki sapu: ghoul melayang seperti hantu tembus pandang
  // berwarna pucat kehijauan, ekor kabut bergoyang, mata & mulut menyala, aura lembut.
  const ghouls = [];
  let ghoulsEnabled = true;
  const ghoulEyeMat = new THREE.MeshBasicMaterial({ color: 0xd6ff8a, fog: false });
  const ghostBodyMat = new THREE.MeshStandardMaterial({
    color: 0xbff0dc,
    roughness: 0.55,
    metalness: 0,
    emissive: 0x4fbf96,
    emissiveIntensity: 1.0,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const ghostShadeMat = new THREE.MeshStandardMaterial({
    color: 0x6fb8a4,
    roughness: 0.7,
    metalness: 0,
    emissive: 0x24705c,
    emissiveIntensity: 0.65,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });
  const ghostDarkMat = new THREE.MeshBasicMaterial({ color: 0x0f2523, transparent: true, opacity: 0.92, depthWrite: false });
  const ghostWispMat = new THREE.MeshBasicMaterial({
    color: 0xa8ffe0,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    side: THREE.DoubleSide,
  });

  function createGhoul(scale = 1) {
    const g = new THREE.Group();
    const addGhost = (parent, geo, material, x, y, z, opts = {}) =>
      addMesh(parent, geo, material, x, y, z, { ...opts, cast: false, renderOrder: opts.renderOrder ?? 2 });

    // Tubuh bagian atas: kepala, leher, dan "ekor api" di puncak kepala.
    addGhost(g, sphereGeo(0.33, 20, 14), ghostBodyMat, 0, 0.02, 0, { scale: [0.98, 1.16, 0.84] });
    addGhost(g, sphereGeo(0.24, 16, 12), ghostBodyMat, 0, 0.32, 0.04, { scale: [0.96, 0.7, 0.88] });
    addGhost(g, sphereGeo(0.275, 22, 16), ghostBodyMat, 0, 0.56, 0.07, { scale: [0.97, 1.03, 0.94] });
    addGhost(g, sphereGeo(0.19, 14, 10), ghostBodyMat, 0, 0.46, 0.16, { scale: [0.9, 0.66, 0.8] });
    addGhost(g, coneGeo(0.12, 0.28, 12), ghostBodyMat, 0.01, 0.83, -0.04, { rx: -0.36, rz: 0.08 });
    addGhost(g, sphereGeo(0.24, 14, 10), ghostShadeMat, 0, -0.02, 0.08, { scale: [0.8, 1.1, 0.7], renderOrder: 1 });
    // Wajah hantu: rongga mata gelap dengan bola mata menyala, mulut "O" berongga.
    for (const side of [-1, 1]) {
      addGhost(g, sphereGeo(0.078, 12, 10), ghostDarkMat, side * 0.105, 0.6, 0.29, { scale: [1, 1.22, 0.5], renderOrder: 3 });
      addGhost(g, sphereGeo(0.052, 12, 10), ghoulEyeMat, side * 0.105, 0.6, 0.325, { scale: [1, 1.15, 0.5], renderOrder: 4 });
    }
    addGhost(g, sphereGeo(0.088, 14, 12), ghostDarkMat, 0, 0.42, 0.325, { scale: [0.82, 1.05, 0.42], renderOrder: 3 });
    addGhost(g, sphereGeo(0.04, 10, 8), ghostWispMat, 0, 0.42, 0.345, { scale: [0.8, 1.15, 0.4], renderOrder: 4 });

    // Lengan melayang: terangkat ke depan, bergoyang lembut saat melayang.
    const arms = [];
    for (const side of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(side * 0.27, 0.26, 0.02);
      arm.userData.dynamic = true;
      arm.userData.side = side;
      addGhost(arm, capsuleGeo(0.08, 0.34, 4, 10), ghostBodyMat, 0, -0.17, 0);
      addGhost(arm, sphereGeo(0.09, 12, 10), ghostBodyMat, 0, -0.4, 0.015, { scale: [1, 0.85, 1.2] });
      addGhost(arm, sphereGeo(0.048, 8, 6), ghostBodyMat, side * 0.05, -0.49, 0.03, { scale: [0.8, 1.1, 1.2] });
      addGhost(arm, sphereGeo(0.04, 8, 6), ghostBodyMat, -side * 0.045, -0.48, 0.045, { scale: [0.8, 1.05, 1.15] });
      addGhost(arm, capsuleGeo(0.028, 0.28, 4, 8), ghostWispMat, 0, -0.5, 0.02, { renderOrder: 3 });
      g.add(arm);
      arms.push(arm);
    }

    // Ekor kabut yang bergoyang (bukan kaki, tanpa sapu).
    const tail = new THREE.Group();
    tail.position.set(0, -0.22, -0.02);
    tail.userData.dynamic = true;
    // Pangkal ekor membulat, lalu kerucut ekor hantu mulus yang melengkung ke belakang.
    addGhost(tail, sphereGeo(0.29, 16, 12), ghostBodyMat, 0, -0.08, 0, { scale: [0.95, 0.9, 0.82] });
    addGhost(tail, coneGeo(0.32, 0.85, 18), ghostBodyMat, 0, -0.5, -0.1, { rx: Math.PI + 0.22, scale: [0.94, 1, 0.82] });
    addGhost(tail, sphereGeo(0.085, 10, 8), ghostBodyMat, 0.05, -0.99, -0.28, { scale: [0.8, 1.25, 0.85] });
    addGhost(tail, sphereGeo(0.045, 8, 6), ghostBodyMat, 0.11, -1.1, -0.4);
    addGhost(tail, coneGeo(0.2, 0.66, 14), ghostShadeMat, 0, -0.46, -0.07, { rx: Math.PI + 0.2, renderOrder: 1 });
    addGhost(tail, sphereGeo(0.34, 14, 10), ghostWispMat, 0, -0.56, -0.18, { scale: [0.84, 1.55, 0.8], renderOrder: 1 });
    g.add(tail);

    // Pijar hantu: aura tubuh, mata, dan ujung ekor kabut.
    const aura = makeGlowSprite(0x8fffd6, 2.15, 0.16);
    aura.position.set(0, 0.18, -0.06);
    const eyeGlow = makeGlowSprite(0xd6ff9a, 0.6, 0.5);
    eyeGlow.position.set(0, 0.6, 0.34);
    const tailGlow = makeGlowSprite(0x9dffd0, 1.0, 0.3);
    tailGlow.position.set(0.1, -1.22, -0.48);
    g.add(aura, eyeGlow, tailGlow);

    g.scale.setScalar(scale);
    mergeObjectByMaterial(g, { includeTransparent: true });
    for (const arm of arms) mergeObjectByMaterial(arm, { includeTransparent: true });
    mergeObjectByMaterial(tail, { includeTransparent: true });
    g.userData.ghost = { arms, tail, aura, eyeGlow, tailGlow };
    return g;
  }

  // Jalur ghoul disesuaikan dengan celah langit kiri (sekitar bulan) & pita di atas fasad 6 portal.
  const GHOUL_PATHS = [
    // 1) Mengelilingi bulan di langit kiri (sesekali melintas di depan bulan).
    { cx: -9.0, cz: -5.0, rx: 1.8, rz: 1.0, y: 7.2, speed: 0.34, phase: 0.4, scale: 1.08 },
    // 2) Tinggi di kiri-atas, dekat bintang.
    { cx: -8.8, cz: -6.5, rx: 2.0, rz: 1.2, y: 7.9, speed: -0.26, phase: 1.1, scale: 0.95 },
    // 3) Melintas di langit kiri-tengah, di atas patronus & di kiri topi Kepala Hogwarts.
    { cx: -6.6, cz: -4.4, rx: 2.2, rz: 1.0, y: 5.7, speed: 0.36, phase: 0.9, scale: 1.05 },
    // 4) Melintas di celah langit antara topi Kepala Hogwarts & papan nama HOGWARTS.
    { cx: -3.0, cz: -3.2, rx: 2.4, rz: 1.2, y: 7.1, speed: 0.3, phase: 4.0, scale: 0.98 },
    // 5) Lebih jauh di atas atap kiri.
    { cx: -4.2, cz: -7.2, rx: 3.0, rz: 1.6, y: 6.7, speed: -0.3, phase: 5.0, scale: 0.95 },
    // 6) Melintas di pita langit sempit di atas fasad portal.
    { cx: 0.6, cz: -3.6, rx: 4.6, rz: 1.5, y: 7.5, speed: 0.24, phase: 3.2, scale: 0.9 },
    // 7) Mengambang di langit kiri bawah, di antara bulan & puncak topi Kepala Hogwarts.
    { cx: -8.2, cz: -4.2, rx: 1.4, rz: 0.9, y: 5.9, speed: -0.4, phase: 2.6, scale: 1.0 },
  ];
  for (const path of GHOUL_PATHS) {
    const group = createGhoul(path.scale);
    scene.add(group);
    ghouls.push({ group, path, baseScale: path.scale });
  }

  // ── Penyihir menaiki sapu terbang (hanya tampil saat tema pagi) ──────────
  // Menggantikan ghoul di langit pagi: 4 penyihir Hogwarts (warna 4 tim) terbang
  // melengkung di langit kiri-atas dengan sapu, jubah & syal berkibar, topi runcing.
  const broomRiders = [];
  let broomRidersEnabled = true;
  function createBroomRider({ mix, trim, hair }) {
    const g = new THREE.Group();
    const robeMat = mat(mix, { roughness: 0.8 });
    const trimMat = mat(trim, { roughness: 0.62 });
    const skinMat = mat(0xf6c9a0, { roughness: 0.82 });
    const hairMat = mat(hair, { roughness: 0.86 });
    const woodMat = mat(0x7a4a26, { roughness: 0.82 });
    const strawMat = mat(0xd8b36a, { roughness: 0.86 });
    const bootMat = mat(0x232744, { roughness: 0.8 });

    // Gagang sapu + ikatan jerami di belakang (model menghadap +X).
    addMesh(g, cylGeo(0.048, 0.056, 2.2, 8), woodMat, -0.25, 0.3, 0, { cast: false, rz: Math.PI / 2 });
    addMesh(g, cylGeo(0.062, 0.062, 0.16, 8), trimMat, -0.82, 0.3, 0, { cast: false, rz: Math.PI / 2 });
    addMesh(g, coneGeo(0.21, 0.78, 10), strawMat, -1.55, 0.3, 0, { cast: false, rz: -Math.PI / 2, scale: [1, 1, 1.25] });

    // Badan membungkuk ke depan di atas sapu + jubah belakang berkibar.
    addMesh(g, capsuleGeo(0.2, 0.36, 4, 10), robeMat, 0.04, 0.72, 0, { cast: false, rz: -0.55 });
    addMesh(g, boxGeo(0.42, 0.3, 0.06), robeMat, -0.2, 0.77, 0, { cast: false, rz: 0.55 });
    addMesh(g, boxGeo(0.3, 0.07, 0.07), trimMat, -0.42, 0.86, 0, { cast: false, rz: 0.25 });

    // Kaki menggantung di kedua sisi sapu + sepatu; tangan menjangkau gagang.
    for (const side of [-1, 1]) {
      addMesh(g, capsuleGeo(0.07, 0.26, 4, 8), robeMat, 0.0, 0.36, side * 0.2, { cast: false, rz: 0.3 });
      addMesh(g, sphereGeo(0.085, 8, 6), bootMat, 0.15, 0.17, side * 0.23, { cast: false, scale: [1.35, 0.8, 1] });
      addMesh(g, capsuleGeo(0.058, 0.32, 4, 8), robeMat, 0.36, 0.6, side * 0.17, { cast: false, rz: -1.9, ry: side * 0.28 });
      addMesh(g, sphereGeo(0.07, 8, 6), skinMat, 0.53, 0.34, side * 0.13, { cast: false });
    }

    // Kepala, rambut, syal berkibar, & topi sihir runcing warna tim.
    addMesh(g, sphereGeo(0.21, 14, 12), skinMat, 0.27, 1.1, 0, { cast: false, scale: [1, 0.96, 0.94] });
    addMesh(g, sphereGeo(0.215, 12, 10), hairMat, 0.2, 1.15, 0, { cast: false, scale: [0.95, 0.86, 0.98] });
    addMesh(g, boxGeo(0.34, 0.1, 0.28), trimMat, 0.15, 1.0, 0, { cast: false, rz: 0.12 });
    addMesh(g, boxGeo(0.44, 0.09, 0.18), trimMat, -0.28, 1.03, 0.02, { cast: false, rz: 0.16 });
    addMesh(g, boxGeo(0.34, 0.08, 0.13), trimMat, -0.62, 1.12, 0.02, { cast: false, rz: -0.14 });
    addMesh(g, cylGeo(0.26, 0.27, 0.06, 14), trimMat, 0.25, 1.29, 0, { cast: false, rz: 0.16 });
    addMesh(g, coneGeo(0.2, 0.55, 12), robeMat, 0.17, 1.58, 0, { cast: false, rz: 0.42 });
    mergeObjectByMaterial(g, { includeTransparent: false });
    return g;
  }
  const BROOM_PATHS = [
    { team: 'gryffindor', mix: 0xb8202e, trim: 0xffc857, hair: 0x5a3218, cx: -10.3, cz: -8.0, rx: 1.1, rz: 0.85, y: 6.0, speed: 0.46, phase: 0.3, scale: 0.62 },
    { team: 'slytherin', mix: 0x1b8a4b, trim: 0xd5dee8, hair: 0x2b1c12, cx: -9.9, cz: -7.6, rx: 1.0, rz: 0.8, y: 6.45, speed: -0.4, phase: 2.4, scale: 0.54 },
    { team: 'ravenclaw', mix: 0x2f62b5, trim: 0xe2a64b, hair: 0x3b2a1c, cx: -4.85, cz: -8.0, rx: 1.0, rz: 0.8, y: 6.25, speed: 0.44, phase: 4.3, scale: 0.58 },
    { team: 'hufflepuff', mix: 0xd9a514, trim: 0x2b2620, hair: 0x6b3f1f, cx: -3.45, cz: -7.8, rx: 1.05, rz: 0.85, y: 6.0, speed: -0.38, phase: 1.25, scale: 0.55 },
  ];
  for (const path of BROOM_PATHS) {
    const group = createBroomRider(path);
    group.visible = false;
    scene.add(group);
    broomRiders.push({ group, path, baseScale: path.scale });
  }

  // ── Kayu bertengger bentuk T di kiri Kepala Hogwarts + 1 burung hantu ───────
  // Burung hantu itu nocturnal: malam (18.00–06.00) melek & menoleh dari tenggerannya;
  // siang (06.00–18.00) ia tidur dengan animasi Zzzz melayang. Waktu mengikuti jam lokal
  // dan bisa dipaksa lewat URL ?time=siang / ?time=malam.
  const owlClock = { override: readOwlTimeOverride(), mode: 'night', blend: 0, nextCheck: 0, hour: new Date().getHours() };
  function readOwlTimeOverride() {
    try {
      const q = new URLSearchParams(window.location.search);
      const raw = String(q.get('time') || q.get('waktu') || '').trim().toLowerCase();
      if (['day', 'siang', 'pagi'].includes(raw)) return 'day';
      if (['night', 'malam'].includes(raw)) return 'night';
    } catch {
      // abaikan URL yang tidak bisa dibaca
    }
    return null;
  }
  function resolveOwlMode() {
    if (owlClock.override) return owlClock.override;
    const hour = new Date().getHours();
    owlClock.hour = hour;
    return hour >= 6 && hour < 18 ? 'day' : 'night';
  }
  owlClock.mode = resolveOwlMode();
  owlClock.blend = owlClock.mode === 'day' ? 1 : 0;
  /**
   * Ubah tema langsung dari control room (broadcast WebSocket): 'day'/'pagi'/'siang' → pagi,
   * 'night'/'malam' → malam, selain itu (null/'auto') → ikuti jam komputer lagi.
   */
  function applyThemeOverride(mode) {
    const raw = String(mode ?? '').trim().toLowerCase();
    const next = ['day', 'pagi', 'siang', 'terang', 'light'].includes(raw)
      ? 'day'
      : ['night', 'malam', 'gelap', 'dark'].includes(raw)
        ? 'night'
        : null;
    owlClock.override = next;
    owlClock.nextCheck = 0;
    owlClock.mode = resolveOwlMode();
    return owlClock.override;
  }
  const owlDebug = { visible: true };

  // Kayu berbentuk T: tiang vertikal + palang horizontal + penyangga diagonal + ikatan tali.
  const T_PERCH = { x: -7.45, z: 3.0, topY: 2.98, width: 1.3 };
  const perchRoot = new THREE.Group();
  const perchWood = mat(0x6b4526, { roughness: 0.82, emissive: 0x1a0f06, emissiveIntensity: 0.32 });
  const perchWoodDark = mat(0x4b2f1a, { roughness: 0.88, emissive: 0x120a04, emissiveIntensity: 0.3 });
  const perchRope = mat(0xc9a35e, { roughness: 0.7, emissive: 0x3a2a0e, emissiveIntensity: 0.35 });
  // Alas batu + pangkal kayu di kaki tiang.
  addMesh(perchRoot, cylGeo(0.34, 0.46, 0.16, 12), stoneDark, T_PERCH.x, 0.04, T_PERCH.z, { cast: false, receive: true });
  addMesh(perchRoot, cylGeo(0.14, 0.2, 0.34, 10), perchWoodDark, T_PERCH.x, 0.26, T_PERCH.z, { cast: false });
  // Tiang vertikal.
  addMesh(perchRoot, cylGeo(0.085, 0.13, T_PERCH.topY - 0.1, 12), perchWood, T_PERCH.x, (T_PERCH.topY - 0.1) / 2 + 0.02, T_PERCH.z, { cast: true });
  // Palang horizontal (membentuk huruf T).
  addMesh(perchRoot, cylGeo(0.078, 0.078, T_PERCH.width, 12), perchWood, T_PERCH.x, T_PERCH.topY, T_PERCH.z, { cast: true, rz: Math.PI / 2 });
  // Ikatan tali di sambungan T + ujung palang yang dibulatkan.
  addMesh(perchRoot, cylGeo(0.125, 0.14, 0.18, 12), perchRope, T_PERCH.x, T_PERCH.topY - 0.14, T_PERCH.z, { cast: false });
  for (const side of [-1, 1]) {
    addMesh(perchRoot, sphereGeo(0.105, 12, 10), perchWoodDark, T_PERCH.x + side * (T_PERCH.width / 2 + 0.03), T_PERCH.topY, T_PERCH.z, { cast: false });
    addMesh(perchRoot, cylGeo(0.036, 0.042, 0.5, 8), perchWoodDark, T_PERCH.x + side * 0.2, T_PERCH.topY - 0.17, T_PERCH.z, { cast: false, rz: side * 0.9 });
  }
  scene.add(perchRoot);

  const owls = [];
  const OWL_ZZZ_COUNT = 5;
  function createZzzTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 128, 128);
    ctx.font = '900 92px "Arial Black", Impact, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 16;
    ctx.strokeStyle = 'rgba(10, 16, 44, 0.95)';
    ctx.strokeText('Z', 64, 68);
    const grad = ctx.createLinearGradient(0, 16, 0, 112);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.55, '#ffedb0');
    grad.addColorStop(1, '#ffc44f');
    ctx.fillStyle = grad;
    ctx.fillText('Z', 64, 68);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }
  const zzzTex = createZzzTexture();

  function createOwl(scale = 1, color = 0xf0ead8) {
    const g = new THREE.Group();
    const featherMat = mat(color, { roughness: 0.9, emissive: 0x1a2140, emissiveIntensity: 0.22 });
    const bellyMat = mat(0xfff7e6, { roughness: 0.92, emissive: 0x1b2140, emissiveIntensity: 0.2 });
    const darkFeather = mat(0x4b4356, { roughness: 0.9 });
    const talonMat = mat(0xb98a4a, { roughness: 0.8, emissive: 0x2a1c08, emissiveIntensity: 0.25 });
    const lidMat = mat(0x2c2420, { roughness: 0.8 });
    addMesh(g, sphereGeo(0.24, 16, 12), featherMat, 0, 0, 0, { cast: false, scale: [0.88, 0.92, 1.22] });
    addMesh(g, sphereGeo(0.18, 12, 10), bellyMat, 0, -0.05, 0.11, { cast: false, scale: [0.82, 0.92, 0.95] });
    // Cakar kecil untuk bertengger.
    for (const side of [-1, 1]) {
      addMesh(g, sphereGeo(0.05, 8, 6), talonMat, side * 0.085, -0.225, 0.08, { cast: false, scale: [1, 0.62, 1.45] });
    }
    const head = new THREE.Group();
    head.position.set(0, 0.17, 0.24);
    g.add(head);
    addMesh(head, sphereGeo(0.18, 16, 12), featherMat, 0, 0, 0, { cast: false, scale: [1.05, 0.95, 0.95] });
    for (const side of [-1, 1]) {
      addMesh(head, coneGeo(0.06, 0.16, 5), featherMat, side * 0.11, 0.17, -0.02, { cast: false, rz: -side * 0.25 });
    }
    addMesh(head, coneGeo(0.045, 0.12, 5), goldMat, 0, -0.035, 0.2, { cast: false, rx: Math.PI / 2 });
    // Mata melek (malam): lingkaran kuning hangat + pupil gelap.
    const eyesOpen = new THREE.Group();
    eyesOpen.userData.dynamic = true;
    head.add(eyesOpen);
    for (const side of [-1, 1]) {
      addMesh(eyesOpen, sphereGeo(0.065, 10, 8), basic(0xffd15c), side * 0.075, 0.03, 0.145, { cast: false, scale: [1, 1, 0.45] });
      addMesh(eyesOpen, sphereGeo(0.035, 8, 6), basic(0x19172c), side * 0.075, 0.03, 0.18, { cast: false });
    }
    // Mata terpejam (siang / saat berkedip): lengkung gelap seperti bulan sabit tidur.
    const eyesClosed = new THREE.Group();
    eyesClosed.userData.dynamic = true;
    head.add(eyesClosed);
    for (const side of [-1, 1]) {
      addMesh(eyesClosed, new THREE.TorusGeometry(0.058, 0.017, 6, 10, Math.PI), lidMat, side * 0.075, 0.05, 0.182, { cast: false, rz: Math.PI });
    }
    // Sayap.
    const wingL = new THREE.Group();
    const wingR = new THREE.Group();
    wingL.position.set(-0.2, 0.06, 0.02);
    wingR.position.set(0.2, 0.06, 0.02);
    g.add(wingL, wingR);
    for (const [wing, side] of [[wingL, -1], [wingR, 1]]) {
      addMesh(wing, new THREE.BoxGeometry(0.62, 0.07, 0.34), featherMat, side * 0.32, 0, 0, { cast: false });
      addMesh(wing, new THREE.BoxGeometry(0.34, 0.065, 0.25), darkFeather, side * 0.68, -0.005, -0.03, { cast: false });
    }
    // Ekor kipas.
    addMesh(g, new THREE.BoxGeometry(0.26, 0.06, 0.32), featherMat, 0, -0.04, -0.38, { cast: false });
    g.scale.setScalar(scale);
    wingL.userData.dynamic = true;
    wingR.userData.dynamic = true;
    head.userData.dynamic = true;
    mergeObjectByMaterial(g);
    mergeObjectByMaterial(head);
    mergeObjectByMaterial(eyesOpen);
    mergeObjectByMaterial(eyesClosed);
    return { group: g, wingL, wingR, head, eyesOpen, eyesClosed };
  }

  // Satu burung hantu bertengger di palang kanan kayu T (sisi yang dekat Kepala Hogwarts).
  const OWL_HOME = { x: T_PERCH.x + 0.32, z: T_PERCH.z + 0.02, yaw: 0.34, scale: 1.12 };
  const owlHomeY = T_PERCH.topY + 0.08 + 0.25 * OWL_HOME.scale;
  const owl = createOwl(OWL_HOME.scale, 0xe6d5b2);
  owl.group.position.set(OWL_HOME.x, owlHomeY, OWL_HOME.z);
  owl.group.rotation.y = OWL_HOME.yaw;
  scene.add(owl.group);
  // Satu set huruf "Z" melayang (tampil hanya saat tidur).
  const owlZzz = [];
  for (let k = 0; k < OWL_ZZZ_COUNT; k += 1) {
    const zm = new THREE.SpriteMaterial({ map: zzzTex, transparent: true, opacity: 0, depthWrite: false, depthTest: false, fog: false });
    const zs = new THREE.Sprite(zm);
    zs.visible = false;
    zs.renderOrder = 30;
    scene.add(zs);
    owlZzz.push(zs);
  }
  owls.push({
    ...owl,
    scale: OWL_HOME.scale,
    perch: { x: OWL_HOME.x, y: owlHomeY, z: OWL_HOME.z, yaw: OWL_HOME.yaw },
    zzz: owlZzz,
    phase: 0.7,
  });

  // ── Kucing & kodok Hogwarts ────────────────────────────────────────────────
  function createCat(color = 0x1b1d2e, eyeColor = 0xd6ff7a) {
    const g = new THREE.Group();
    const fur = mat(color, { roughness: 0.92, emissive: 0x0d1024, emissiveIntensity: 0.24 });
    const furDark = mat(new THREE.Color(color).multiplyScalar(0.62).getHex(), { roughness: 0.94 });
    addMesh(g, sphereGeo(0.25, 16, 12), fur, 0, 0.36, 0, { cast: false, scale: [0.82, 0.82, 1.42] });
    addMesh(g, sphereGeo(0.18, 14, 10), fur, 0, 0.45, 0.27, { cast: false, scale: [0.9, 0.92, 0.85] });
    const head = new THREE.Group();
    head.position.set(0, 0.62, 0.39);
    g.add(head);
    addMesh(head, sphereGeo(0.2, 18, 12), fur, 0, 0, 0, { cast: false, scale: [1.04, 0.94, 0.95] });
    for (const side of [-1, 1]) {
      addMesh(head, coneGeo(0.085, 0.18, 5), fur, side * 0.115, 0.18, -0.01, { cast: false, rz: -side * 0.18 });
      addMesh(head, coneGeo(0.048, 0.1, 5), mat(0xf0a7ad, { roughness: 0.8 }), side * 0.115, 0.16, 0.02, { cast: false, rz: -side * 0.18 });
      addMesh(head, sphereGeo(0.048, 10, 8), new THREE.MeshBasicMaterial({ color: eyeColor, fog: false }), side * 0.085, 0.025, 0.17, { cast: false, scale: [1, 0.72, 0.5] });
      addMesh(head, sphereGeo(0.022, 8, 6), basic(0x101322), side * 0.085, 0.025, 0.195, { cast: false, scale: [0.6, 1, 0.5] });
    }
    addMesh(head, coneGeo(0.04, 0.06, 5), mat(0xe79aa5, { roughness: 0.8 }), 0, -0.035, 0.2, { cast: false, rx: Math.PI / 2 });
    // Kaki.
    for (const [lx, lz] of [[-0.13, 0.22], [0.13, 0.22], [-0.14, -0.26], [0.14, -0.26]]) {
      addMesh(g, capsuleGeo(0.065, 0.16, 4, 8), furDark, lx, 0.14, lz, { cast: false });
      addMesh(g, sphereGeo(0.07, 8, 6), furDark, lx, 0.055, lz + 0.04, { cast: false, scale: [1, 0.7, 1.25] });
    }
    const tail = new THREE.Group();
    tail.position.set(0, 0.42, -0.32);
    g.add(tail);
    const seg1 = addMesh(tail, capsuleGeo(0.045, 0.28, 4, 8), fur, 0, 0.1, -0.13, { cast: false, rx: -0.95 });
    const tail2 = new THREE.Group();
    tail2.position.set(0, 0.34, -0.26);
    tail.add(tail2);
    addMesh(tail2, capsuleGeo(0.04, 0.26, 4, 8), furDark, 0, 0.12, -0.04, { cast: false, rx: -0.25 });
    head.userData.dynamic = true;
    tail.userData.dynamic = true;
    mergeObjectByMaterial(g);
    mergeObjectByMaterial(head);
    g.userData = { head, tail, tail2 };
    return g;
  }
  // Kucing hitam di atas rim lengkungan fasad (kiri atas, dekat celah langit).
  const wallCat = createCat(0x181a2c, 0xe6ff7a);
  wallCat.position.set(-2.74, 5.04, FACADE.z + 0.46);
  wallCat.rotation.y = 0.85;
  wallCat.scale.setScalar(0.82);
  scene.add(wallCat);

  // Kucing oranye berjalan santai di depan portal baris bawah.
  const courtCat = createCat(0xd88a3a, 0xbfe9ff);
  courtCat.position.set(1.65, 0.03, 1.15);
  courtCat.scale.setScalar(0.84);
  scene.add(courtCat);

  const toads = [];
  function createToad(color = 0x4d7a42) {
    const g = new THREE.Group();
    const skin = mat(color, { roughness: 0.85, emissive: 0x0e2415, emissiveIntensity: 0.3 });
    const belly = mat(0xc9c078, { roughness: 0.9 });
    addMesh(g, sphereGeo(0.17, 14, 10), skin, 0, 0.14, 0, { cast: false, scale: [1.05, 0.72, 1.18] });
    addMesh(g, sphereGeo(0.12, 10, 8), belly, 0, 0.1, 0.08, { cast: false, scale: [0.88, 0.58, 0.8] });
    for (const side of [-1, 1]) {
      addMesh(g, sphereGeo(0.065, 10, 8), skin, side * 0.095, 0.235, 0.07, { cast: false });
      addMesh(g, sphereGeo(0.032, 8, 6), basic(0xffe07a), side * 0.095, 0.245, 0.125, { cast: false });
      addMesh(g, sphereGeo(0.016, 6, 6), basic(0x15152a), side * 0.095, 0.245, 0.148, { cast: false });
      // Kaki belakang.
      addMesh(g, capsuleGeo(0.045, 0.1, 4, 6), skin, side * 0.17, 0.075, -0.08, { cast: false, rz: side * 0.75, rx: 0.35 });
      addMesh(g, sphereGeo(0.055, 8, 6), skin, side * 0.22, 0.03, -0.02, { cast: false, scale: [1.25, 0.45, 1.55] });
    }
    addMesh(g, new THREE.TorusGeometry(0.075, 0.018, 6, 12, Math.PI), mat(0x263b27, { roughness: 0.9 }), 0, 0.135, 0.195, { cast: false, rx: -0.25 });
    mergeObjectByMaterial(g);
    g.userData = { baseY: 0, phase: rand(0, 2.4) };
    return g;
  }
  for (const [tx, ty, tz, sc, tint, rot] of [
    [-0.35, 0.345, 0.16, 1.0, 0x567f46, 0.4],
    [0.5, 0.345, 0.14, 0.9, 0x4d7244, -0.8],
    [1.35, 0.345, 0.16, 1.05, 0x6a7a3c, 2.1],
  ]) {
    const toad = createToad(tint);
    toad.position.set(tx, ty, tz);
    toad.rotation.y = rot;
    toad.scale.setScalar(sc);
    toad.userData.baseY = ty;
    toad.userData.baseScale = sc;
    scene.add(toad);
    toads.push(toad);
  }

  // ── Rusa patronus perak yang melompat di halaman ───────────────────────────
  const patronusRoot = new THREE.Group();
  const patronusMat = new THREE.MeshBasicMaterial({
    color: 0x70c8ff,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const patronusGlow = makeGlowSprite(0x5fc0ff, 3.0, 0.15);
  patronusGlow.position.set(0, 1.8, 0);
  patronusRoot.add(patronusGlow);
  {
    addMesh(patronusRoot, sphereGeo(0.5, 16, 12), patronusMat, 0, 1.5, 0, { cast: false, scale: [0.78, 0.88, 1.42] });
    addMesh(patronusRoot, capsuleGeo(0.2, 0.62, 5, 10), patronusMat, 0, 2.04, 0.5, { cast: false, rx: -0.52 });
    addMesh(patronusRoot, sphereGeo(0.24, 14, 10), patronusMat, 0, 2.58, 0.86, { cast: false, scale: [0.78, 0.82, 1.12] });
    addMesh(patronusRoot, cylinderGeoForPatronus(), patronusMat, 0, 2.5, 1.12, { cast: false, rx: Math.PI / 2, scale: [0.62, 1, 0.52] });
    for (const side of [-1, 1]) {
      addMesh(patronusRoot, coneGeo(0.085, 0.26, 5), patronusMat, side * 0.17, 2.78, 0.78, { cast: false, rz: -side * 0.7 });
      // Rusa tanduk bercabang.
      const beam = addMesh(patronusRoot, cylGeo(0.035, 0.045, 0.85, 6), patronusMat, side * 0.17, 3.1, 0.82, { cast: false, rz: -side * 0.38, rx: -0.2 });
      addMesh(patronusRoot, cylGeo(0.028, 0.035, 0.48, 6), patronusMat, side * 0.32, 3.32, 0.74, { cast: false, rz: -side * 0.95 });
      addMesh(patronusRoot, cylGeo(0.026, 0.032, 0.42, 6), patronusMat, side * 0.42, 3.22, 0.96, { cast: false, rz: -side * 0.2, rx: -0.5 });
      addMesh(patronusRoot, cylGeo(0.022, 0.03, 0.34, 6), patronusMat, side * 0.55, 3.48, 0.72, { cast: false, rz: -side * 1.15 });
      void beam;
    }
    addMesh(patronusRoot, sphereGeo(0.12, 8, 6), patronusMat, 0, 1.62, -0.68, { cast: false, scale: [0.8, 1.25, 0.6] });
    // Kaki dalam posisi melompat.
    for (const [lx, lz, rx] of [[-0.22, 0.48, 0.95], [0.22, 0.48, 0.7], [-0.2, -0.5, -0.85], [0.2, -0.5, -0.65]]) {
      addMesh(patronusRoot, capsuleGeo(0.07, 0.66, 4, 8), patronusMat, lx, 0.92, lz, { cast: false, rx });
      addMesh(patronusRoot, sphereGeo(0.08, 8, 6), patronusMat, lx, 0.38, lz + 0.35, { cast: false, scale: [0.8, 0.75, 1.35] });
    }
  }
  mergeObjectByMaterial(patronusRoot, { includeTransparent: true });
  scene.add(patronusRoot);
  function cylinderGeoForPatronus() {
    return cylGeo(0.13, 0.2, 0.4, 10);
  }

  // ── Debu sihir / kunang-kunang yang melayang ───────────────────────────────
  const MOTE_COUNT = 88;
  const moteGeo = new THREE.BufferGeometry();
  const moteBase = new Float32Array(MOTE_COUNT * 3);
  const motePos = new Float32Array(MOTE_COUNT * 3);
  const moteCol = new Float32Array(MOTE_COUNT * 3);
  const motePhase = new Float32Array(MOTE_COUNT);
  {
    let seed = 77;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const gold = new THREE.Color(0xffd68a);
    const cyan = new THREE.Color(0x8fd8ff);
    const green = new THREE.Color(0x9dff9a);
    for (let i = 0; i < MOTE_COUNT; i += 1) {
      const z = -5.5 + rnd() * 8.8;
      const x = -11.5 + rnd() * 17.2;
      const y = 0.8 + rnd() * 6.1;
      moteBase[i * 3] = x;
      moteBase[i * 3 + 1] = y;
      moteBase[i * 3 + 2] = z;
      motePos[i * 3] = x;
      motePos[i * 3 + 1] = y;
      motePos[i * 3 + 2] = z;
      motePhase[i] = rnd() * TAU;
      const c = rnd() < 0.5 ? gold : rnd() < 0.78 ? cyan : green;
      moteCol[i * 3] = c.r;
      moteCol[i * 3 + 1] = c.g;
      moteCol[i * 3 + 2] = c.b;
    }
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    moteGeo.setAttribute('color', new THREE.BufferAttribute(moteCol, 3));
  }
  const moteMat = new THREE.PointsMaterial({
    map: glowTex,
    size: 0.26,
    transparent: true,
    opacity: 0.85,
    vertexColors: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  motes.frustumCulled = false;
  scene.add(motes);

  // ── Sorting Hat 3D ─────────────────────────────────────────────────────────
  const sortingHat = new THREE.Group();
  const hatLeather = mat(0x6d4a2e, { roughness: 0.9, emissive: 0x2a1608, emissiveIntensity: 0.3 });
  const hatLeatherDark = mat(0x4c3220, { roughness: 0.93, emissive: 0x1a0d05, emissiveIntensity: 0.3 });
  const hatLeatherLight = mat(0x86603e, { roughness: 0.88, emissive: 0x2a1808, emissiveIntensity: 0.25 });
  {
    addMesh(sortingHat, cylGeo(0.74, 0.86, 0.14, 20), hatLeatherDark, 0, -0.3, 0, { cast: false });
    addMesh(sortingHat, sphereGeo(0.58, 18, 12), hatLeather, 0, -0.1, 0, { cast: false, scale: [1.06, 0.62, 1.04] });
    addMesh(sortingHat, coneGeo(0.52, 1.2, 14), hatLeather, 0, 0.55, 0, { cast: false });
    const tip = new THREE.Group();
    tip.position.set(0.1, 1.02, 0);
    tip.rotation.z = -0.55;
    sortingHat.add(tip);
    addMesh(tip, coneGeo(0.26, 0.72, 12), hatLeatherLight, 0, 0.28, 0, { cast: false });
    addMesh(tip, sphereGeo(0.09, 8, 6), hatLeatherLight, 0, 0.65, 0, { cast: false });
    addMesh(sortingHat, new THREE.TorusGeometry(0.47, 0.055, 8, 20), goldMat, 0, 0.12, 0, { cast: false, rx: Math.PI / 2, scale: [1.02, 1.02, 1] });
    // Lipatan & mata.
    addMesh(sortingHat, new THREE.TorusGeometry(0.4, 0.07, 8, 20, Math.PI), hatLeatherDark, 0, 0.3, 0.13, { cast: false, rz: Math.PI, rx: -0.25 });
    for (const side of [-1, 1]) {
      const eye = addMesh(sortingHat, sphereGeo(0.075, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffdc7a, fog: false }), side * 0.22, 0.02, 0.47, { cast: false, scale: [1.15, 0.65, 0.45] });
      eye.rotation.z = side * 0.25;
      addMesh(sortingHat, boxGeo(0.18, 0.045, 0.06), hatLeatherDark, side * 0.21, 0.12, 0.45, { cast: false, rz: -side * 0.35 });
    }
    addMesh(sortingHat, new THREE.TorusGeometry(0.16, 0.035, 6, 14, Math.PI), hatLeatherDark, 0, -0.06, 0.5, { cast: false, rz: Math.PI });
    const glow = makeGlowSprite(0xffc46a, 1.6, 0.4);
    glow.position.set(0, 0.25, 0.2);
    sortingHat.add(glow);
    sortingHat.userData.glow = glow;
    mergeObjectByMaterial(sortingHat);
  }
  sortingHat.visible = false;
  scene.add(sortingHat);

  // Berkas cahaya tim saat reveal (di portal tim yang aktif).
  const houseBeamMat = new THREE.MeshBasicMaterial({
    color: 0xffd15c,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });
  const houseBeam = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 0.5, 8, 20, 1, true), houseBeamMat);
  houseBeam.position.set(DAIS.x, 2.6, 1.0);
  houseBeam.visible = false;
  houseBeam.renderOrder = 4;
  scene.add(houseBeam);

  // ── Static batching: gabungkan mesh statis per material (hemat draw call) ──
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
    return mergedGroup;
  }

  mergeStaticMeshes([gateStatic, perchRoot, castleRoot, groundRoot, daisRoot, hillsRoot, forestRoot, frontProps]);

  // ── Kepala Hogwarts 3D: jubah putih, topi sihir putih, janggut putih, tongkat & wand ──
  const headmasterRoot = new THREE.Group();
  headmasterRoot.position.set(HEADMASTER_HOME.x, HEADMASTER_HOME.y, HEADMASTER_HOME.z);
  headmasterRoot.rotation.y = HEADMASTER_HOME.rotY;
  headmasterRoot.scale.setScalar(HEADMASTER_HOME.scale);
  scene.add(headmasterRoot);
  const headmasterShadow = makeBlobShadow(1.45, 1.02, 0.4);
  headmasterShadow.position.set(HEADMASTER_HOME.x + 0.05, 0.035, HEADMASTER_HOME.z + 0.25);
  scene.add(headmasterShadow);
  const mouthGroups = {};

  function buildHeadmaster(root) {
    const robeWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xf3f6ff,
      roughness: 0.8,
      emissive: 0x4b5a9c,
      emissiveIntensity: 0.3,
    });
    const robeShadeMat = new THREE.MeshStandardMaterial({
      color: 0xd5defa,
      roughness: 0.84,
      emissive: 0x36457e,
      emissiveIntensity: 0.3,
    });
    const robeCreamMat = new THREE.MeshStandardMaterial({
      color: 0xffedc8,
      roughness: 0.82,
      emissive: 0x5a4520,
      emissiveIntensity: 0.26,
    });
    const hatWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xfbfcff,
      roughness: 0.76,
      emissive: 0x596aa8,
      emissiveIntensity: 0.34,
    });
    const beardMat = new THREE.MeshStandardMaterial({
      color: 0xf7f9ff,
      roughness: 0.9,
      emissive: 0x46558c,
      emissiveIntensity: 0.24,
    });
    const beardShade = new THREE.MeshStandardMaterial({
      color: 0xdde4f8,
      roughness: 0.92,
      emissive: 0x334175,
      emissiveIntensity: 0.22,
    });
    const skinMat = mat(0xf2c39c, { roughness: 0.78, emissive: 0x3c2614, emissiveIntensity: 0.18 });
    const skinShadeMat = mat(0xdba17a, { roughness: 0.82, emissive: 0x2a180c, emissiveIntensity: 0.15 });
    const bootMat = mat(0x27315e, { roughness: 0.65, metalness: 0.1 });
    const gold = goldMat;
    const goldBrightM = new THREE.MeshStandardMaterial({
      color: 0xffe3a1,
      roughness: 0.3,
      metalness: 0.45,
      emissive: 0x7a5512,
      emissiveIntensity: 0.55,
    });
    const pupilMat = mat(0x1c2a5c, { roughness: 0.32 });
    const eyeWhiteMat = mat(0xfffbf2, { roughness: 0.3, emissive: 0x3d4266, emissiveIntensity: 0.16 });
    const mouthDark = mat(0x5e1d2e, { roughness: 0.72 });
    const mouthPink = mat(0xff8b99, { roughness: 0.72 });

    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    // Sepatu.
    for (const side of [-1, 1]) {
      addMesh(root, sphereGeo(0.31, 14, 10), bootMat, side * 0.42, 0.16, 0.16, { cast: false, scale: [1.04, 0.56, 1.32] });
      addMesh(root, boxGeo(0.52, 0.065, 0.8), mat(0x161d3d, { roughness: 0.8 }), side * 0.42, 0.05, 0.18, { cast: false });
    }

    // Jubah bawah (mengembang ke lantai) + tepi emas.
    addMesh(bodyGroup, cylGeo(0.8, 1.2, 1.98, 24), robeWhiteMat, 0, 1.12, 0.02, { cast: false });
    addMesh(bodyGroup, cylGeo(1.205, 1.245, 0.16, 24), gold, 0, 0.19, 0.02, { cast: false });
    addMesh(bodyGroup, cylGeo(1.12, 1.15, 0.06, 24), goldBrightM, 0, 0.37, 0.02, { cast: false });
    // Perut / dada.
    addMesh(bodyGroup, sphereGeo(1, 28, 22), robeWhiteMat, 0, 1.86, 0, { cast: false, scale: [1.02, 1.16, 0.87] });
    // Panel jubah depan krem dengan lis emas.
    addMesh(bodyGroup, boxGeo(0.42, 1.82, 0.09), robeCreamMat, 0, 1.6, 0.84, { cast: false, rx: -0.06 });
    addMesh(bodyGroup, boxGeo(0.055, 1.84, 0.11), gold, -0.225, 1.6, 0.845, { cast: false, rx: -0.06 });
    addMesh(bodyGroup, boxGeo(0.055, 1.84, 0.11), gold, 0.225, 1.6, 0.845, { cast: false, rx: -0.06 });
    for (const by of [1.0, 1.35, 1.7, 2.05, 2.36]) {
      const dy = (by - 1.86) / 1.16;
      const bz = 0.9 * Math.sqrt(Math.max(0.08, 1 - dy * dy)) + 0.04;
      addMesh(bodyGroup, sphereGeo(0.075, 10, 8), goldBrightM, 0, by, bz, { cast: false, scale: [1, 1, 0.55] });
    }
    // Sabuk emas & gesper bintang.
    const belt = addMesh(bodyGroup, new THREE.TorusGeometry(0.86, 0.078, 10, 32), gold, 0, 1.16, 0.03, { cast: false, rx: Math.PI / 2 });
    belt.scale.set(1.02, 0.88, 1);
    addMesh(bodyGroup, boxGeo(0.36, 0.28, 0.12), goldBrightM, 0, 1.16, 0.9, { cast: false });
    addMesh(bodyGroup, boxGeo(0.2, 0.14, 0.14), mat(0x1a2552, { roughness: 0.6 }), 0, 1.16, 0.92, { cast: false });
    // Jubah belakang.
    addMesh(bodyGroup, boxGeo(1.72, 2.45, 0.14), robeShadeMat, 0, 1.62, -0.72, { cast: false, rx: 0.08 });
    addMesh(bodyGroup, boxGeo(1.78, 0.09, 0.16), gold, 0, 0.38, -0.86, { cast: false });
    // Kerah & selempang rantai emas.
    const collar = addMesh(bodyGroup, new THREE.TorusGeometry(0.56, 0.12, 10, 28), robeShadeMat, 0, 2.62, 0.05, { cast: false, rx: Math.PI / 2 });
    collar.scale.set(1.1, 0.94, 1);
    for (const side of [-1, 1]) {
      addMesh(bodyGroup, capsuleGeo(0.045, 0.62, 4, 8), gold, side * 0.35, 2.38, 0.78, { cast: false, rz: side * 1.18, rx: 0.12 });
      addMesh(bodyGroup, sphereGeo(0.115, 10, 8), goldBrightM, side * 0.56, 2.58, 0.3, { cast: false });
      // Epaulet bahu.
      addMesh(bodyGroup, sphereGeo(0.36, 16, 12), robeWhiteMat, side * 0.84, 2.52, 0.02, { cast: false, scale: [0.92, 0.58, 0.92] });
      addMesh(bodyGroup, boxGeo(0.5, 0.14, 0.56), gold, side * 0.85, 2.68, 0.02, { cast: false, rz: side * 0.22 });
      addMesh(bodyGroup, boxGeo(0.36, 0.06, 0.4), goldBrightM, side * 0.88, 2.76, 0.02, { cast: false, rz: side * 0.22 });
    }
    // Bintang orde di dada kiri.
    addMesh(bodyGroup, cylGeo(0.17, 0.17, 0.065, 18), gold, -0.46, 2.14, 0.81, { cast: false, rx: Math.PI / 2, rz: 0.1 });
    const orderStar = addMesh(bodyGroup, starGeo, goldBrightM, -0.46, 2.14, 0.86, { cast: false, scale: [1.45, 1.45, 1] });
    orderStar.rotation.z = 0.1;

    // ── Kepala ──
    const head = new THREE.Group();
    head.position.set(0, 2.78, 0);
    root.add(head);
    addMesh(head, cylGeo(0.32, 0.37, 0.32, 16), skinShadeMat, 0, 0.02, 0, { cast: false });
    addMesh(head, sphereGeo(0.86, 32, 24), skinMat, 0, 0.72, 0.02, { cast: false, scale: [1, 0.94, 0.94] });
    for (const side of [-1, 1]) {
      addMesh(head, sphereGeo(0.22, 14, 12), skinShadeMat, side * 0.86, 0.68, 0.02, { cast: false, scale: [0.7, 1, 0.7] });
      addMesh(head, sphereGeo(0.11, 10, 8), mat(0xd69166, { roughness: 0.85 }), side * 0.92, 0.68, 0.06, { cast: false, scale: [0.45, 0.75, 0.45] });
      // Cambang / rambut samping putih.
      addMesh(head, sphereGeo(0.24, 14, 12), beardMat, side * 0.8, 0.72, -0.08, { cast: false, scale: [0.62, 1.25, 0.82], rz: side * 0.18 });
      addMesh(head, sphereGeo(0.2, 14, 10), new THREE.MeshStandardMaterial({ color: 0xf28b7c, transparent: true, opacity: 0.42, roughness: 0.9, depthWrite: false }), side * 0.5, 0.47, 0.67, { cast: false, scale: [1, 0.62, 0.25] });
    }
    // Rambut belakang.
    addMesh(head, sphereGeo(0.7, 22, 16), beardMat, 0, 0.74, -0.32, { cast: false, scale: [0.96, 0.9, 0.72] });
    // Hidung.
    addMesh(head, sphereGeo(0.23, 18, 14), mat(0xebac80, { roughness: 0.75 }), 0, 0.58, 0.79, { cast: false, scale: [1, 0.92, 1.06] });
    addMesh(head, sphereGeo(0.06, 8, 6), mat(0xffd9b6, { roughness: 0.6 }), -0.07, 0.65, 0.99, { cast: false, scale: [1, 0.6, 0.5] });
    // Kumis putih tebal.
    for (const side of [-1, 1]) {
      addMesh(head, sphereGeo(0.24, 16, 12), beardMat, side * 0.26, 0.41, 0.8, { cast: false, scale: [1.18, 0.44, 0.5], rz: side * 0.28 });
      addMesh(head, sphereGeo(0.15, 12, 10), beardMat, side * 0.54, 0.36, 0.74, { cast: false, scale: [0.95, 0.42, 0.48], rz: side * 0.58 });
      addMesh(head, sphereGeo(0.09, 10, 8), beardMat, side * 0.71, 0.29, 0.68, { cast: false, scale: [0.8, 0.6, 0.5], rz: side * 0.4 });
    }
    // Janggut panjang putih.
    const beard = new THREE.Group();
    head.add(beard);
    addMesh(beard, sphereGeo(0.46, 18, 14), beardMat, 0, 0.08, 0.54, { cast: false, scale: [1.08, 0.72, 0.7] });
    addMesh(beard, sphereGeo(0.4, 16, 12), beardMat, 0, -0.23, 0.56, { cast: false, scale: [0.98, 1.0, 0.64] });
    addMesh(beard, sphereGeo(0.33, 16, 12), beardShade, 0, -0.58, 0.52, { cast: false, scale: [0.95, 1.08, 0.6] });
    addMesh(beard, sphereGeo(0.26, 16, 12), beardMat, 0, -0.9, 0.46, { cast: false, scale: [0.9, 1.15, 0.58] });
    addMesh(beard, coneGeo(0.2, 0.62, 12), beardMat, 0.02, -1.24, 0.42, { cast: false, rx: Math.PI, rz: 0.06 });
    for (const side of [-1, 1]) {
      addMesh(beard, sphereGeo(0.24, 14, 10), beardMat, side * 0.3, -0.16, 0.5, { cast: false, scale: [0.78, 1.15, 0.6], rz: side * 0.12 });
      addMesh(beard, sphereGeo(0.2, 14, 10), beardShade, side * 0.26, -0.58, 0.48, { cast: false, scale: [0.72, 1.22, 0.58], rz: side * 0.16 });
      addMesh(beard, sphereGeo(0.15, 12, 10), beardMat, side * 0.17, -0.96, 0.44, { cast: false, scale: [0.72, 1.15, 0.56], rz: side * 0.2 });
    }
    // Cincin emas kecil di janggut.
    addMesh(beard, new THREE.TorusGeometry(0.19, 0.045, 8, 16), gold, 0, -0.68, 0.53, { cast: false, rx: 0.15 });

    // Mata.
    const eyeOpen = new THREE.Group();
    eyeOpen.position.set(0, 0.86, 0);
    head.add(eyeOpen);
    for (const side of [-1, 1]) {
      addMesh(eyeOpen, sphereGeo(0.19, 16, 12), eyeWhiteMat, side * 0.32, 0, 0.72, { cast: false, scale: [1, 1.06, 0.48] });
    }
    const pupils = new THREE.Group();
    eyeOpen.add(pupils);
    for (const side of [-1, 1]) {
      addMesh(pupils, sphereGeo(0.092, 12, 10), mat(0x3c62b5, { roughness: 0.35, emissive: 0x162a66, emissiveIntensity: 0.35 }), side * 0.32, 0, 0.835, { cast: false, scale: [1, 1, 0.5] });
      addMesh(pupils, sphereGeo(0.05, 10, 8), pupilMat, side * 0.32, 0, 0.87, { cast: false, scale: [1, 1, 0.5] });
      addMesh(pupils, sphereGeo(0.026, 8, 6), basic(0xffffff), side * 0.32 - 0.03, 0.03, 0.905, { cast: false });
    }
    const eyesHappy = new THREE.Group();
    head.add(eyesHappy);
    for (const side of [-1, 1]) {
      addMesh(eyesHappy, new THREE.TorusGeometry(0.17, 0.05, 8, 20, Math.PI), pupilMat, side * 0.32, 0.84, 0.84, { cast: false, rx: -0.08 });
    }
    eyesHappy.visible = false;
    // Alis putih lebat.
    const browL = new THREE.Group();
    const browR = new THREE.Group();
    browL.position.set(-0.32, 1.12, 0.8);
    browR.position.set(0.32, 1.12, 0.8);
    head.add(browL, browR);
    for (const [grp, side] of [[browL, -1], [browR, 1]]) {
      const bar = addMesh(grp, capsuleGeo(0.07, 0.3, 4, 8), beardMat, 0, 0, 0, { cast: false });
      bar.rotation.z = Math.PI / 2;
      bar.rotation.y = -side * 0.2;
    }

    // Mulut-mulut.
    const mouths = new THREE.Group();
    mouthGroups.mouths = mouths;
    head.add(mouths);
    const mouthSmile = addMesh(mouths, new THREE.TorusGeometry(0.13, 0.04, 8, 18, Math.PI), mouthDark, 0, 0.25, 0.845, { cast: false, rz: Math.PI, rx: -0.08 });
    const mouthFlat = addMesh(mouths, capsuleGeo(0.042, 0.18, 4, 8), mouthDark, 0, 0.22, 0.855, { cast: false, rz: Math.PI / 2, rx: -0.08 });
    const mouthFrown = addMesh(mouths, new THREE.TorusGeometry(0.11, 0.042, 8, 18, Math.PI), mouthDark, 0, 0.19, 0.855, { cast: false, rx: -0.08 });
    const mouthOpenHappy = new THREE.Group();
    addMesh(mouthOpenHappy, sphereGeo(0.18, 16, 12), mouthDark, 0, 0.17, 0.77, { cast: false, scale: [1.05, 0.82, 0.55] });
    addMesh(mouthOpenHappy, sphereGeo(0.1, 12, 8), mouthPink, 0, 0.12, 0.865, { cast: false, scale: [1.1, 0.5, 0.4] });
    mouths.add(mouthOpenHappy);
    const mouthOpenAngry = new THREE.Group();
    addMesh(mouthOpenAngry, sphereGeo(0.2, 16, 12), mouthDark, 0, 0.16, 0.77, { cast: false, scale: [1, 0.95, 0.55] });
    addMesh(mouthOpenAngry, sphereGeo(0.095, 12, 8), mouthPink, 0, 0.1, 0.865, { cast: false, scale: [1.15, 0.5, 0.4] });
    addMesh(mouthOpenAngry, boxGeo(0.25, 0.05, 0.04), eyeWhiteMat, 0, 0.27, 0.87, { cast: false });
    mouths.add(mouthOpenAngry);
    const mouthTalk = new THREE.Group();
    mouthTalk.position.set(0, 0.2, 0.84);
    addMesh(mouthTalk, sphereGeo(0.165, 16, 12), mouthDark, 0, 0, 0, { cast: false, scale: [1.1, 0.88, 0.52] });
    addMesh(mouthTalk, sphereGeo(0.085, 12, 8), mouthPink, 0, -0.06, 0.055, { cast: false, scale: [1.05, 0.5, 0.4] });
    addMesh(mouthTalk, boxGeo(0.21, 0.046, 0.035), eyeWhiteMat, 0, 0.072, 0.072, { cast: false });
    mouths.add(mouthTalk);
    mouthGroups.smile = mouthSmile;
    mouthGroups.flat = mouthFlat;
    mouthGroups.frown = mouthFrown;
    mouthGroups.happy = mouthOpenHappy;
    mouthGroups.angry = mouthOpenAngry;
    mouthGroups.talk = mouthTalk;

    // ── Topi sihir putih ──
    const hatGroup = new THREE.Group();
    hatGroup.position.y = 0.14;
    head.add(hatGroup);
    addMesh(hatGroup, cylGeo(1.22, 1.32, 0.11, 26), hatWhiteMat, 0, 1.3, 0, { cast: false });
    addMesh(hatGroup, new THREE.TorusGeometry(1.24, 0.05, 8, 30), gold, 0, 1.25, 0, { cast: false, rx: Math.PI / 2 });
    addMesh(hatGroup, cylGeo(1.04, 1.18, 0.08, 26), hatWhiteMat, 0, 1.39, 0, { cast: false });
    const hatCone = new THREE.Group();
    hatCone.position.set(0, 1.36, 0.02);
    hatCone.rotation.z = -0.07;
    hatCone.rotation.x = -0.035;
    hatGroup.add(hatCone);
    addMesh(hatCone, cylGeo(0.56, 0.94, 1.12, 22), hatWhiteMat, 0, 0.56, 0, { cast: false });
    addMesh(hatCone, cylGeo(0.94, 0.955, 0.16, 22), gold, 0, 0.11, 0, { cast: false });
    addMesh(hatCone, sphereGeo(0.1, 10, 8), goldBrightM, 0, 0.11, 0.94, { cast: false, scale: [1, 1, 0.5] });
    const hatUpper = new THREE.Group();
    hatUpper.position.set(0.08, 1.06, 0);
    hatUpper.rotation.z = -0.24;
    hatCone.add(hatUpper);
    addMesh(hatUpper, cylGeo(0.3, 0.57, 0.76, 18), hatWhiteMat, 0, 0.38, 0, { cast: false });
    const hatTip = new THREE.Group();
    hatTip.position.set(0.08, 0.74, 0);
    hatTip.rotation.z = -0.32;
    hatUpper.add(hatTip);
    addMesh(hatTip, coneGeo(0.3, 0.56, 14), hatWhiteMat, 0, 0.27, 0, { cast: false });
    // Bintang-bintang emas di topi.
    for (const [sx, sy, sz, ss, rz] of [[0.02, 0.55, 0.77, 0.8, 0.1], [-0.4, 0.68, 0.5, 0.58, 0.4], [0.32, 0.34, 0.67, 0.62, -0.3], [-0.08, 0.94, 0.4, 0.5, 0.2]]) {
      const star = addMesh(hatCone, starGeo, goldBrightM, sx, sy, sz, { cast: false, scale: [ss * 1.25, ss * 1.25, 1] });
      star.rotation.z = rz;
    }
    // Ujung topi melengkung dengan bintang kecil.
    addMesh(hatTip, starGeo, goldBrightM, 0, 0.2, 0.16, { cast: false, scale: [0.55, 0.55, 1] });

    // ── Lengan kiri: memegang tongkat sihir bercahaya ──
    const leftArm = new THREE.Group();
    leftArm.position.set(-1.0, 2.38, 0.08);
    root.add(leftArm);
    addMesh(leftArm, capsuleGeo(0.3, 0.68, 5, 12), robeWhiteMat, 0, -0.6, 0, { cast: false });
    addMesh(leftArm, new THREE.TorusGeometry(0.28, 0.055, 8, 20), gold, 0, -1.0, 0, { cast: false, rx: Math.PI / 2 });
    addMesh(leftArm, sphereGeo(0.29, 18, 14), skinMat, 0, -1.28, 0.06, { cast: false });
    // Tongkat berdiri tegak di sisi kiri (tidak ikut miring saat lengan bergerak),
    // supaya bola kristalnya selalu terlihat di samping topi putih.
    const staff = new THREE.Group();
    staff.position.set(-1.42, 2.38, 0.32);
    root.add(staff);
    addMesh(staff, cylGeo(0.06, 0.075, 3.72, 10), mat(0x5a3b2c, { roughness: 0.7, emissive: 0x26140a, emissiveIntensity: 0.3 }), 0, -0.18, 0, { cast: false });
    addMesh(staff, new THREE.TorusGeometry(0.1, 0.035, 8, 16), gold, 0, -1.95, 0, { cast: false, rx: Math.PI / 2 });
    addMesh(staff, coneGeo(0.095, 0.26, 8), gold, 0, -2.16, 0, { cast: false, rx: Math.PI });
    // Pegangan ornamen di atas tongkat.
    addMesh(staff, cylGeo(0.14, 0.085, 0.34, 12), gold, 0, 1.68, 0, { cast: false });
    for (const side of [-1, 1]) {
      addMesh(staff, new THREE.TorusGeometry(0.18, 0.04, 8, 16, Math.PI), gold, side * 0.18, 1.88, 0, { cast: false, rz: side * 0.2, rx: Math.PI / 2 });
    }
    const staffOrb = addMesh(staff, sphereGeo(0.19, 18, 14), new THREE.MeshBasicMaterial({ color: 0xfff4d2, fog: false }), 0, 1.99, 0, { cast: false });
    const staffGlow = makeGlowSprite(0xffe3a1, 1.75, 0.85);
    staffGlow.position.set(0, 1.99, 0);
    staff.add(staffGlow);
    const staffCore = addMesh(staff, sphereGeo(0.1, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), 0, 1.99, 0.04, { cast: false });

    // ── Lengan kanan: memegang wand ──
    const rightArm = new THREE.Group();
    rightArm.position.set(1.0, 2.38, 0.08);
    root.add(rightArm);
    addMesh(rightArm, capsuleGeo(0.3, 0.68, 5, 12), robeWhiteMat, 0, -0.6, 0, { cast: false });
    addMesh(rightArm, new THREE.TorusGeometry(0.28, 0.055, 8, 20), gold, 0, -1.0, 0, { cast: false, rx: Math.PI / 2 });
    addMesh(rightArm, sphereGeo(0.29, 18, 14), skinMat, 0, -1.28, 0.06, { cast: false });
    const wand = new THREE.Group();
    wand.position.set(0.02, -1.3, 0.28);
    wand.rotation.x = 1.05;
    rightArm.add(wand);
    addMesh(wand, cylGeo(0.036, 0.055, 0.92, 8), mat(0x35201a, { roughness: 0.7, emissive: 0x1a0c06, emissiveIntensity: 0.3 }), 0, 0.4, 0, { cast: false });
    const wandTipMat = new THREE.MeshBasicMaterial({ color: 0xffedb8, fog: false });
    addMesh(wand, sphereGeo(0.07, 10, 8), wandTipMat, 0, 0.9, 0, { cast: false });
    const wandGlow = makeGlowSprite(0xffd88a, 0.95, 0.82);
    wandGlow.position.set(0, 0.9, 0);
    wand.add(wandGlow);

    leftArm.rotation.set(0, 0, -0.2);
    rightArm.rotation.set(0, 0, 0.24);

    // Uap / asap marah.
    const steam = new THREE.Group();
    root.add(steam);
    const steamPuffs = [];
    for (let i = 0; i < 4; i += 1) {
      const puff = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: 0xd8e2ff, transparent: true, opacity: 0, depthWrite: false }));
      puff.scale.set(0.7, 0.7, 1);
      steam.add(puff);
      steamPuffs.push(puff);
    }

    return {
      root,
      bodyGroup,
      head,
      eyeOpen,
      pupils,
      eyesHappy,
      browL,
      browR,
      mouths,
      mouthSmile,
      mouthFlat,
      mouthFrown,
      mouthOpenHappy,
      mouthOpenAngry,
      mouthTalk,
      beard,
      hatGroup,
      hatCone,
      leftArm,
      rightArm,
      staff,
      staffOrb,
      staffGlow,
      staffCore,
      wand,
      wandGlow,
      wandTipMat,
      steam,
      steamPuffs,
    };
  }

  const headmaster = buildHeadmaster(headmasterRoot);

  // ── Penyihir kecil (chibi) per tim ─────────────────────────────────────────
  const SKIN_TONES = [0xffd2a8, 0xf3ba8c, 0xdc9f70, 0xb87a52, 0xffe0bd, 0xe8ad80];
  const HAIR_COLORS = [0x2a1c18, 0x4a2c1c, 0x6a4426, 0xc08a45, 0x1c1f30, 0x8a3a2a, 0xd0c5b0];
  const STUDENT_CROWN_GEM = new THREE.MeshBasicMaterial({ color: 0xff5c7c, fog: false });
  const STUDENT_WAND_TIP_STD = new THREE.MeshBasicMaterial({ color: 0xffe6b0, fog: false });
  const STUDENT_WAND_TIP_ROYAL = new THREE.MeshBasicMaterial({ color: 0xffe3a1, fog: false });
  const STUDENT_WAND_TIP_DARK = new THREE.MeshBasicMaterial({ color: 0x9dff86, fog: false });
  const STUDENT_EYE_DARK = new THREE.MeshBasicMaterial({ color: 0x9dff86, fog: false });

  function disposeChibi(chibi) {
    if (!chibi) return;
    for (const item of chibi.disposables || []) {
      try {
        item?.dispose?.();
      } catch {
        // abaikan
      }
    }
  }

  function createStudent({ username, initial, teamId = 'neutral', vip = false, heightScale = 1, label = true }) {
    const teamKey = TEAM_SCENE[teamId] ? teamId : 'neutral';
    const team = TEAM_SCENE[teamKey];
    const isRoyal = teamKey === 'royal';
    const isDark = teamKey === 'death';
    const seed = hashString(`${username}|${teamKey}`);
    const skinTone = SKIN_TONES[seed % SKIN_TONES.length];
    const hairColor = HAIR_COLORS[(seed >> 4) % HAIR_COLORS.length];
    const robeColor = new THREE.Color(team.color);
    const accentColor = new THREE.Color(team.accent);
    const robeDark = robeColor.clone().multiplyScalar(0.55).getHex();
    const robeMat = mat(team.color, {
      roughness: 0.82,
      emissive: robeColor.clone().multiplyScalar(0.3).getHex(),
      emissiveIntensity: 0.36,
    });
    const robeDarkMat = mat(robeDark, { roughness: 0.86, emissive: robeColor.clone().multiplyScalar(0.14).getHex(), emissiveIntensity: 0.3 });
    const trimMat = mat(team.accent, {
      roughness: 0.55,
      metalness: isRoyal ? 0.35 : 0.05,
      emissive: accentColor.clone().multiplyScalar(0.28).getHex(),
      emissiveIntensity: 0.34,
    });
    const skinMat = mat(skinTone, { roughness: 0.8, emissive: 0x2c1a0e, emissiveIntensity: 0.16 });
    const hairMat = mat(hairColor, { roughness: 0.9, emissive: 0x100c0a, emissiveIntensity: 0.25 });
    const legMat = mat(0x1a2242, { roughness: 0.82 });
    const shoeMat = mat(0x10162e, { roughness: 0.72 });
    const whiteMat = mat(0xf3f6ff, { roughness: 0.85, emissive: 0x39457a, emissiveIntensity: 0.25 });

    const group = new THREE.Group();
    const bodyGroup = new THREE.Group();
    group.add(bodyGroup);
    const disposables = [];

    const shadow = makeBlobShadow(0.5, 0.38, 0.3);
    shadow.position.set(0, 0.025, 0.02);
    group.add(shadow);
    disposables.push(shadow.material);

    // Kaki.
    const legL = new THREE.Group();
    const legR = new THREE.Group();
    legL.position.set(-0.15, 0.48, 0);
    legR.position.set(0.15, 0.48, 0);
    bodyGroup.add(legL, legR);
    for (const leg of [legL, legR]) {
      addMesh(leg, capsuleGeo(0.085, 0.2, 4, 8), legMat, 0, -0.24, 0, { cast: false });
      addMesh(leg, sphereGeo(0.11, 10, 8), shoeMat, 0, -0.43, 0.055, { cast: false, scale: [1, 0.62, 1.35] });
    }

    // Jubah bawah + badan.
    addMesh(bodyGroup, cylGeo(0.28, 0.5, 0.72, 16), robeMat, 0, 0.82, 0, { cast: false });
    addMesh(bodyGroup, cylGeo(0.505, 0.52, 0.075, 16), trimMat, 0, 0.48, 0, { cast: false });
    addMesh(bodyGroup, sphereGeo(0.4, 20, 14), robeMat, 0, 1.14, 0, { cast: false, scale: [0.95, 1.06, 0.82] });
    // Lis jubah depan.
    addMesh(bodyGroup, boxGeo(0.075, 0.78, 0.04), trimMat, 0, 1.0, 0.355, { cast: false });
    // Kerah / syal warna tim.
    const scarf = addMesh(bodyGroup, new THREE.TorusGeometry(0.35, 0.072, 8, 18), trimMat, 0, 1.42, 0.03, { cast: false, rx: Math.PI / 2 });
    scarf.scale.set(1.02, 0.95, 1);
    addMesh(bodyGroup, boxGeo(0.115, 0.36, 0.045), trimMat, -0.17, 1.22, 0.36, { cast: false, rz: 0.1 });
    if (isRoyal) {
      // Jubah kebesaran Royal Champion: kerah bulu putih, cape ungu-emas, gesper emas.
      addMesh(bodyGroup, new THREE.TorusGeometry(0.38, 0.11, 8, 20), whiteMat, 0, 1.44, 0.02, { cast: false, rx: Math.PI / 2 });
      addMesh(bodyGroup, boxGeo(0.7, 0.85, 0.07), mat(0x3a1e88, { roughness: 0.8, emissive: 0x1c0f52, emissiveIntensity: 0.35 }), 0, 0.88, -0.34, { cast: false, rx: 0.1 });
      addMesh(bodyGroup, boxGeo(0.74, 0.08, 0.09), trimMat, 0, 0.46, -0.39, { cast: false, rx: 0.1 });
      addMesh(bodyGroup, sphereGeo(0.1, 10, 8), trimMat, 0, 1.42, 0.37, { cast: false, scale: [1.15, 1, 0.55] });
    }
    if (isDark) {
      // Robe bergerigi khas Death Eaters.
      addMesh(bodyGroup, boxGeo(0.2, 0.5, 0.04), trimMat, -0.2, 0.6, 0.34, { cast: false, rz: 0.2 });
      addMesh(bodyGroup, boxGeo(0.2, 0.44, 0.04), trimMat, 0.22, 0.62, 0.33, { cast: false, rz: -0.18 });
      addMesh(bodyGroup, sphereGeo(0.11, 10, 8), trimMat, 0, 1.42, 0.37, { cast: false, scale: [1.1, 1.1, 0.55] });
    }

    // Tangan.
    const armL = new THREE.Group();
    const armR = new THREE.Group();
    armL.position.set(-0.44, 1.25, 0);
    armR.position.set(0.44, 1.25, 0);
    bodyGroup.add(armL, armR);
    for (const [arm, side] of [[armL, -1], [armR, 1]]) {
      addMesh(arm, capsuleGeo(0.085, 0.22, 4, 8), robeMat, 0, -0.2, 0, { cast: false });
      addMesh(arm, cylGeo(0.095, 0.1, 0.075, 10), trimMat, 0, -0.37, 0, { cast: false });
      addMesh(arm, sphereGeo(0.092, 12, 10), skinMat, 0, -0.45, 0.02, { cast: false });
      arm.rotation.z = side * 0.26;
    }
    // Wand kecil di tangan kanan.
    const wandGroup = new THREE.Group();
    wandGroup.position.set(0.02, -0.47, 0.14);
    wandGroup.rotation.x = 0.95;
    armR.add(wandGroup);
    addMesh(wandGroup, cylGeo(0.022, 0.032, 0.4, 6), darkWood, 0, 0.18, 0, { cast: false });
    addMesh(wandGroup, sphereGeo(0.045, 8, 6), isDark ? STUDENT_WAND_TIP_DARK : isRoyal ? STUDENT_WAND_TIP_ROYAL : STUDENT_WAND_TIP_STD, 0, 0.4, 0, { cast: false });

    // Kepala.
    const head = new THREE.Group();
    head.position.set(0, 1.76, 0.01);
    bodyGroup.add(head);
    addMesh(head, sphereGeo(0.36, 24, 18), skinMat, 0, 0, 0, { cast: false, scale: [1, 0.96, 0.96] });
    // Rambut.
    addMesh(head, sphereGeo(0.38, 20, 14), hairMat, 0, 0.09, -0.05, { cast: false, scale: [1.02, 0.84, 1.0] });
    addMesh(head, sphereGeo(0.16, 12, 10), hairMat, -0.22, 0.2, 0.22, { cast: false, scale: [1, 0.72, 0.7], rz: 0.3 });
    addMesh(head, sphereGeo(0.15, 12, 10), hairMat, 0.2, 0.22, 0.2, { cast: false, scale: [1, 0.7, 0.7], rz: -0.3 });
    const eyeMat = isDark ? STUDENT_EYE_DARK : mat(0x1a1f44, { roughness: 0.4 });
    const cheekMat = mat(0xf2948b, { roughness: 0.9, transparent: true, opacity: 0.45 });
    const earMat = mat(new THREE.Color(skinTone).multiplyScalar(0.84).getHex(), { roughness: 0.8 });
    for (const side of [-1, 1]) {
      addMesh(head, sphereGeo(0.048, 10, 8), eyeMat, side * 0.125, 0.0, 0.335, { cast: false, scale: [0.86, 1.12, 0.5] });
      if (!isDark) addMesh(head, sphereGeo(0.018, 8, 6), basic(0xffffff), side * 0.125 - 0.02, 0.025, 0.357, { cast: false });
      addMesh(head, sphereGeo(0.046, 10, 8), cheekMat, side * 0.21, -0.075, 0.3, { cast: false, scale: [0.95, 0.55, 0.3] });
      addMesh(head, sphereGeo(0.075, 8, 6), earMat, side * 0.34, 0.0, 0.02, { cast: false, scale: [0.5, 1, 0.7] });
    }
    const smile = addMesh(head, new THREE.TorusGeometry(0.06, 0.02, 6, 14, Math.PI), eyeMat, 0, -0.09, 0.35, { cast: false, rz: Math.PI });
    smile.rotation.x = -0.08;

    // Topi / mahkota / hood.
    const hat = new THREE.Group();
    head.add(hat);
    const crown = new THREE.Group();
    crown.visible = false;
    head.add(crown);
    if (isRoyal) {
      crown.visible = true;
      addMesh(crown, new THREE.TorusGeometry(0.205, 0.048, 8, 20), goldMat, 0, 0.32, -0.02, { cast: false, rx: Math.PI / 2 });
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * TAU + Math.PI / 2;
        addMesh(crown, coneGeo(0.062, 0.18, 6), goldMat, Math.cos(a) * 0.18, 0.43, Math.sin(a) * 0.18 - 0.02, { cast: false });
        addMesh(crown, sphereGeo(0.025, 6, 5), STUDENT_CROWN_GEM, Math.cos(a) * 0.18, 0.52, Math.sin(a) * 0.18 - 0.02, { cast: false });
      }
      addMesh(crown, sphereGeo(0.06, 10, 8), STUDENT_WAND_TIP_ROYAL, 0, 0.36, 0.18, { cast: false });
      addMesh(crown, new THREE.TorusGeometry(0.29, 0.035, 6, 18), goldMat, 0, 0.24, -0.02, { cast: false, rx: Math.PI / 2 });
    } else if (isDark) {
      // Hood gelap dengan ujung runcing.
      addMesh(hat, sphereGeo(0.43, 18, 14), robeDarkMat, 0, 0.07, -0.12, { cast: false, scale: [1.1, 1.06, 1.0] });
      const tip = addMesh(hat, coneGeo(0.25, 0.54, 12), robeDarkMat, 0.02, 0.46, -0.2, { cast: false });
      tip.rotation.x = -0.55;
      tip.rotation.z = 0.12;
      addMesh(hat, new THREE.TorusGeometry(0.34, 0.05, 6, 18), trimMat, 0, 0.0, -0.04, { cast: false, rx: 1.15 });
    } else {
      // Topi sihir penyihir standar.
      addMesh(hat, cylGeo(0.43, 0.46, 0.075, 16), robeDarkMat, 0, 0.0, -0.01, { cast: false });
      addMesh(hat, coneGeo(0.335, 0.58, 14), robeMat, 0.04, 0.34, -0.03, { cast: false, rz: -0.12 });
      addMesh(hat, cylGeo(0.332, 0.35, 0.08, 14), trimMat, 0.015, 0.12, -0.02, { cast: false, rz: -0.05 });
      addMesh(hat, sphereGeo(0.055, 8, 6), trimMat, 0.12, 0.64, -0.03, { cast: false });
      if (isRoyal) addMesh(hat, sphereGeo(0.08, 8, 6), goldMat, 0, 0.18, 0.32, { cast: false });
    }

    // Aura gelap / cahaya royal.
    const aura = new THREE.Group();
    bodyGroup.add(aura);
    if (isDark) {
      for (const [ax, ay, az, sc, col, op] of [[0, 0.9, -0.2, 2.1, 0x5a2a95, 0.24], [0, 0.55, 0.1, 1.45, 0x5dff8f, 0.16]]) {
        const m = new THREE.SpriteMaterial({ map: glowTex, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false });
        m.userData.baseOpacity = op;
        const s = new THREE.Sprite(m);
        s.position.set(ax, ay, az);
        s.scale.set(sc, sc, 1);
        aura.add(s);
        disposables.push(m);
      }
    } else if (isRoyal) {
      const m = new THREE.SpriteMaterial({ map: glowTex, color: 0xffd15c, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false });
      m.userData.baseOpacity = 0.22;
      const s = new THREE.Sprite(m);
      s.position.set(0, 1.05, -0.25);
      s.scale.set(2.0, 2.0, 1);
      aura.add(s);
      disposables.push(m);
    }

    // Label nama.
    let labelSprite = null;
    if (label) {
      const labelTex = createLabelTexture({ username, initial, teamId: teamKey, vip: isRoyal || vip });
      const labelMat = new THREE.SpriteMaterial({ map: labelTex, transparent: true, depthWrite: false });
      disposables.push(labelTex, labelMat);
      labelSprite = new THREE.Sprite(labelMat);
      labelSprite.position.set(0, 2.72, 0);
      const baseW = isRoyal ? 2.18 : 2.02;
      const baseH = isRoyal ? 0.56 : 0.52;
      labelSprite.scale.set(baseW, baseH, 1);
      labelSprite.userData.baseW = baseW;
      labelSprite.userData.baseH = baseH;
      group.add(labelSprite);
    }

    // Gabungkan bagian statis per material supaya draw call tiap penyihir jauh lebih hemat,
    // tanpa mengganggu bagian yang beranimasi (kepala, topi, mahkota, lengan, kaki, aura).
    armL.userData.dynamic = true;
    armR.userData.dynamic = true;
    legL.userData.dynamic = true;
    legR.userData.dynamic = true;
    head.userData.dynamic = true;
    crown.userData.dynamic = true;
    aura.userData.dynamic = true;
    mergeObjectByMaterial(bodyGroup, { disposables });
    hat.userData.dynamic = true;
    mergeObjectByMaterial(head, { disposables });
    mergeObjectByMaterial(hat, { disposables });
    if (isRoyal) mergeObjectByMaterial(crown, { disposables });

    group.scale.setScalar(heightScale);
    return {
      group,
      parts: { bodyGroup, armL, armR, legL, legR, head, hat, crown, label: labelSprite, shadow, aura, wand: wandGroup },
      teamId: teamKey,
      teamLabel: team.label,
      vip: isRoyal || Boolean(vip),
      seed,
      disposables,
    };
  }

  function resetStudentPose(chibi, dt, lambda = 11) {
    const p = chibi.parts;
    p.armL.rotation.x = damp(p.armL.rotation.x, 0, lambda, dt);
    p.armL.rotation.z = damp(p.armL.rotation.z, -0.26, lambda, dt);
    p.armR.rotation.x = damp(p.armR.rotation.x, 0, lambda, dt);
    p.armR.rotation.z = damp(p.armR.rotation.z, 0.26, lambda, dt);
    p.legL.rotation.x = damp(p.legL.rotation.x, 0, lambda, dt);
    p.legR.rotation.x = damp(p.legR.rotation.x, 0, lambda, dt);
    p.bodyGroup.position.y = damp(p.bodyGroup.position.y, 0, lambda, dt);
    p.bodyGroup.rotation.z = damp(p.bodyGroup.rotation.z, 0, lambda, dt);
    p.bodyGroup.rotation.x = damp(p.bodyGroup.rotation.x, 0, lambda, dt);
    p.head.rotation.z = damp(p.head.rotation.z, 0, lambda, dt);
    p.head.rotation.x = damp(p.head.rotation.x, 0, lambda, dt);
  }

  function animateWalk(chibi, phase, amount = 1) {
    const p = chibi.parts;
    const swing = Math.sin(phase);
    p.legL.rotation.x = swing * 0.7 * amount;
    p.legR.rotation.x = -swing * 0.7 * amount;
    p.armL.rotation.x = -swing * 0.55 * amount;
    p.armR.rotation.x = swing * 0.55 * amount;
    p.armL.rotation.z = damp(p.armL.rotation.z, -0.26, 10, 0.016);
    p.armR.rotation.z = damp(p.armR.rotation.z, 0.26, 10, 0.016);
    p.bodyGroup.position.y = Math.abs(Math.sin(phase)) * 0.055 * amount;
    p.bodyGroup.rotation.z = swing * 0.045 * amount;
    p.head.rotation.z = -swing * 0.03 * amount;
  }

  function danceSpell(chibi, beat, dt) {
    const p = chibi.parts;
    const wave = Math.sin(beat * 0.55);
    p.armL.rotation.z = damp(p.armL.rotation.z, -1.95 - wave * 0.38, 14, dt);
    p.armR.rotation.z = damp(p.armR.rotation.z, 1.95 + Math.sin(beat * 0.55 + 0.8) * 0.38, 14, dt);
    p.armL.rotation.x = Math.sin(beat * 0.5) * 0.22;
    p.armR.rotation.x = -Math.sin(beat * 0.5) * 0.22;
    p.legL.rotation.x = Math.sin(beat * 0.5) * 0.32;
    p.legR.rotation.x = -Math.sin(beat * 0.5) * 0.32;
    p.bodyGroup.rotation.z = Math.sin(beat * 0.26) * 0.17;
    p.head.rotation.z = Math.sin(beat * 0.26 + 0.5) * 0.13;
    p.bodyGroup.rotation.x = 0;
  }

  function danceBall(chibi, beat, dt) {
    const p = chibi.parts;
    p.armL.rotation.z = damp(p.armL.rotation.z, -2.08, 12, dt);
    p.armR.rotation.z = damp(p.armR.rotation.z, 2.08, 12, dt);
    p.armL.rotation.x = damp(p.armL.rotation.x, -0.25 + Math.sin(beat * 0.5) * 0.12, 12, dt);
    p.armR.rotation.x = damp(p.armR.rotation.x, -0.25 - Math.sin(beat * 0.5) * 0.12, 12, dt);
    p.legL.rotation.x = Math.sin(beat * 0.5) * 0.28;
    p.legR.rotation.x = -Math.sin(beat * 0.5) * 0.28;
    p.bodyGroup.rotation.z = Math.sin(beat * 0.5) * 0.09;
    p.head.rotation.z = Math.sin(beat * 0.5 + 0.4) * 0.08;
    p.bodyGroup.position.y = Math.abs(Math.sin(beat * 0.5)) * 0.08;
  }

  // ── State animasi & interaksi ──────────────────────────────────────────────
  const state = {
    time: 0,
    headmasterMood: 'idle',
    moodSince: 0,
    portalActive: { team: null, life: 0, maxLife: 2.3 },
    portalTeam: 'neutral',
    shake: 0,
    darkAlarm: false,
    alarmT: 0,
    gateFlash: 0,
    talking: false,
    talkTime: 0,
    camMode: 'wide',
    camBlend: 0,
    sortingHat: { visible: false, phase: 0, scale: 0, mode: 'hidden', vanishT: 0 },
    houseBeam: { life: 0, maxLife: 2.2, color: new THREE.Color(0xffd15c), ember: 0 },
    celebration: null,
    stage: { blend: 0, target: 0 },
    partyGuest: null,
    giverResidentId: null,
    bursts: 0,
    burstTimer: 0,
    residents: new Map(),
    entrant: null,
    lastCitizens: [],
    resetRequested: false,
    skippedEntrantId: null,
    houseCup: { weekLeader: null, monthLeader: null },
    giftFx: { count: 0, lastKind: null, lastLabel: null, lastUsername: null, lastAt: 0 },
    duel: null,
    patronusCast: { count: 0, lastTeam: null, lastUsername: null, lastAt: 0 },
  };

  // ── Efek partikel 3D ───────────────────────────────────────────────────────
  const fx = [];
  const fxGlowGeo = new THREE.PlaneGeometry(1, 1);
  const fxConfettiGeo = new THREE.PlaneGeometry(0.22, 0.13);

  function spawnFxMesh(mesh, opts) {
    mesh.renderOrder = 6;
    scene.add(mesh);
    fx.push({ mesh, ...opts });
    return mesh;
  }

  function spawnGlowBurst(origin, colorHex, count = 16, speed = 2.6, size = 0.6, life = 1.1, gravity = -0.8) {
    for (let i = 0; i < count; i += 1) {
      const m = new THREE.SpriteMaterial({
        map: glowTex,
        color: colorHex,
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(m);
      const s = size * rand(0.55, 1.25);
      sprite.scale.set(s, s, 1);
      sprite.position.copy(origin);
      const a = rand(0, TAU);
      const el = rand(-0.2, 1.2);
      const v = speed * rand(0.45, 1.15);
      spawnFxMesh(sprite, {
        kind: 'glow',
        vel: new THREE.Vector3(Math.cos(a) * v * Math.cos(el), Math.sin(el) * v + 0.8, Math.sin(a) * v * Math.cos(el) * 0.5),
        gravity,
        drag: 1.2,
        age: 0,
        life: life * rand(0.7, 1.25),
        material: m,
        fade: true,
        baseScale: s,
      });
    }
  }

  function spawnConfetti(teamId = 'gryffindor', intensity = 1, center = null) {
    const team = TEAM_SCENE[teamId] || TEAM_SCENE.gryffindor;
    const palette = [team.portal, team.portalAccent, team.color, '#fff3d6', team.id === 'death' ? '#b98cff' : '#ffffff'];
    const count = Math.round(44 * intensity);
    const cx = center ? center.x : 0.5;
    const cy = center ? center.y + 1.2 : 4.4;
    const cz = center ? center.z + 0.9 : 2.2;
    for (let i = 0; i < count; i += 1) {
      const material = new THREE.MeshBasicMaterial({ color: palette[i % palette.length], side: THREE.DoubleSide, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(fxConfettiGeo, material);
      mesh.position.set(cx + rand(-2.2, 2.2), cy + rand(0.4, 2.8), cz + rand(-0.3, 1.8));
      mesh.rotation.set(rand(0, TAU), rand(0, TAU), rand(0, TAU));
      const sc = rand(0.7, 1.35);
      mesh.scale.setScalar(sc);
      spawnFxMesh(mesh, {
        kind: 'confetti',
        vel: new THREE.Vector3(rand(-2.2, 2.2), rand(-0.8, 1.4), rand(-0.4, 2.2)),
        spin: new THREE.Vector3(rand(-7, 7), rand(-8, 8), rand(-9, 9)),
        gravity: -2.3,
        drag: 0.65,
        age: 0,
        life: rand(2.2, 3.4),
        material,
        fade: true,
      });
    }
  }

  function spawnPuffs(origin, count = 10, spreadX = 1.2, color = 0xcdd6f4) {
    for (let i = 0; i < count; i += 1) {
      const m = new THREE.SpriteMaterial({ map: puffTex, color, transparent: true, opacity: 0.6, depthWrite: false });
      const sprite = new THREE.Sprite(m);
      const s = rand(0.45, 0.95);
      sprite.scale.set(s, s, 1);
      sprite.position.set(origin.x + rand(-spreadX, spreadX), origin.y + rand(0.05, 0.45), origin.z + rand(-0.3, 0.5));
      spawnFxMesh(sprite, {
        kind: 'puff',
        vel: new THREE.Vector3(rand(-1.2, 1.2), rand(0.5, 1.3), rand(-0.2, 0.9)),
        gravity: 0.2,
        drag: 1.8,
        age: 0,
        life: rand(0.6, 1.2),
        material: m,
        fade: true,
        grow: rand(1.0, 1.8),
        baseScale: s,
      });
    }
  }

  function spawnLightning(from, to, colorHex = 0xb06bff, glowHex = 0x8dff77) {
    for (let bolt = 0; bolt < 2; bolt += 1) {
      const pts = [];
      const steps = 7;
      for (let i = 0; i <= steps; i += 1) {
        const t = i / steps;
        pts.push(
          new THREE.Vector3(
            lerp(from.x, to.x, t) + rand(-0.45, 0.45) * Math.sin(t * Math.PI),
            lerp(from.y, to.y, t) + rand(-0.35, 0.35) * Math.sin(t * Math.PI) + Math.sin(t * Math.PI) * 0.8,
            lerp(from.z, to.z, t) + rand(-0.3, 0.3) * Math.sin(t * Math.PI),
          ),
        );
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const material = new THREE.LineBasicMaterial({ color: bolt === 0 ? colorHex : 0xffffff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false });
      const line = new THREE.Line(geo, material);
      spawnFxMesh(line, { kind: 'lightning', vel: new THREE.Vector3(0, 0, 0), gravity: 0, drag: 0, age: 0, life: 0.34, material, fade: true, geometry: geo });
    }
    spawnGlowBurst(to, glowHex, 16, 3.2, 0.55, 0.9, -0.4);
    spawnGlowBurst(to, colorHex, 12, 2.6, 0.75, 1.0, -0.2);
  }

  function spawnFirework(origin, palette, intensity = 1) {
    const count = Math.round(22 * intensity);
    for (let i = 0; i < count; i += 1) {
      const m = new THREE.SpriteMaterial({
        map: glowTex,
        color: palette[i % palette.length],
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(m);
      const s = rand(0.55, 1.05) * intensity;
      sprite.scale.set(s, s, 1);
      sprite.position.copy(origin);
      const a = (i / count) * TAU + rand(-0.15, 0.15);
      const el = rand(-0.55, 0.95);
      const v = rand(2.8, 4.6) * intensity;
      spawnFxMesh(sprite, {
        kind: 'glow',
        vel: new THREE.Vector3(Math.cos(a) * v * Math.cos(el), Math.sin(el) * v, Math.sin(a) * v * Math.cos(el) * 0.45),
        gravity: -1.15,
        drag: 1.1,
        age: 0,
        life: rand(1.0, 1.7),
        material: m,
        fade: true,
        baseScale: s,
      });
    }
    spawnGlowBurst(origin, palette[0], 8, 1.4, 0.9 * intensity, 0.75, -0.2);
  }

  // ── Efek gift kecil: taburan bintang, kilat langit, hujan meteor, percikan Royal ──
  function spawnStarShower(colorHex = '#ffd15c') {
    const palette = [colorHex, '#ff9ed8', '#fff3d6', '#ffe27a', '#bfe6ff'];
    for (let i = 0; i < 38; i += 1) {
      const material = new THREE.SpriteMaterial({
        map: starTex,
        color: palette[i % palette.length],
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(material);
      const s = rand(0.38, 0.8);
      sprite.scale.set(s, s, 1);
      const x = rand(-5.6, 5.0);
      sprite.position.set(x, rand(8.4, 10.2), rand(0.4, 3.4));
      spawnFxMesh(sprite, {
        kind: 'star',
        vel: new THREE.Vector3(rand(-0.5, 0.5), rand(-2.9, -1.8), rand(-0.2, 0.4)),
        gravity: -0.55,
        drag: 0.15,
        spin: new THREE.Vector3(0, 0, rand(-2.4, 2.4)),
        age: 0,
        life: rand(2.2, 3.3),
        material,
        fade: true,
      });
    }
  }

  function spawnMeteorRain(colorHex = '#b07bff') {
    const palette = [colorHex, '#ffd15c', '#ffe9a3', '#9bd7ff', '#b07bff'];
    for (let i = 0; i < 24; i += 1) {
      const material = new THREE.SpriteMaterial({
        map: glowTex,
        color: palette[i % palette.length],
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const vx = rand(-11.5, -8.6);
      const vy = rand(-7.0, -5.3);
      const vz = rand(0.3, 1.1);
      const len = Math.hypot(vx, vy);
      material.rotation = Math.atan2(-vx, vy);
      const sprite = new THREE.Sprite(material);
      const s = rand(0.55, 0.95);
      sprite.scale.set(s * 0.5, s * 2.5, 1);
      sprite.position.set(rand(0.8, 8.8), rand(7.4, 10.0), rand(-1.8, 2.2));
      const life = rand(0.95, 1.35);
      spawnFxMesh(sprite, {
        kind: 'meteor',
        vel: new THREE.Vector3(vx, vy, vz),
        gravity: 0,
        drag: 0,
        age: 0,
        life,
        material,
        fade: true,
        onEnd: (pos) => {
          spawnGlowBurst(pos.clone(), new THREE.Color(palette[i % palette.length]).getHex(), 4, 1.0, 0.4, 0.55, -0.2);
        },
      });
      if (i < 10) {
        // Kepala meteor lebih terang di depan ekor.
        const headMat = new THREE.SpriteMaterial({
          map: glowTex,
          color: '#ffffff',
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const head = new THREE.Sprite(headMat);
        head.scale.set(s * 0.75, s * 0.75, 1);
        head.position.copy(sprite.position);
        spawnFxMesh(head, {
          kind: 'meteor',
          vel: new THREE.Vector3(vx, vy, vz),
          gravity: 0,
          drag: 0,
          age: 0,
          life,
          material: headMat,
          fade: true,
        });
      }
    }
  }

  function spawnSkyLightning(colorHex = '#9bd7ff', glowHex = '#fff3d6') {
    const bolts = [
      [new THREE.Vector3(-6.6, 9.2, -2.8), new THREE.Vector3(-5.2, 3.6, -2.0)],
      [new THREE.Vector3(3.4, 9.0, -2.4), new THREE.Vector3(2.2, 4.4, -1.3)],
      [new THREE.Vector3(-1.0, 9.6, -4.0), new THREE.Vector3(0.4, 5.6, -2.6)],
    ];
    for (const [from, to] of bolts) {
      spawnLightning(from, to, new THREE.Color(colorHex).getHex(), new THREE.Color(glowHex).getHex());
    }
    spawnPuffs(new THREE.Vector3(-2.4, 3.0, -0.2), 8, 2.2, 0xbfd8ff);
  }

  function spawnRoyalSparkles(colorHex = '#ffd15c', accentHex = '#c39bff') {
    const gold = new THREE.Color(colorHex).getHex();
    const accent = new THREE.Color(accentHex).getHex();
    spawnGlowBurst(portal.center.clone(), gold, 26, 3.0, 0.62, 1.35, -0.5);
    spawnGlowBurst(portal.center.clone(), accent, 16, 2.3, 0.5, 1.15, -0.4);
    spawnGlowBurst(new THREE.Vector3(DAIS.x, DAIS.topY + 1.0, DAIS.z), gold, 10, 1.7, 0.42, 0.9, -0.25);
  }

  /** Efek 3D singkat untuk gift kecil (dipanggil overlay saat menerima pesan `giftEffect`). */
  function playGiftEffect(effect) {
    const kind = ['stars', 'lightning', 'meteor', 'sparkle'].includes(effect?.kind) ? effect.kind : 'sparkle';
    const color = /^#[0-9a-f]{6}$/i.test(String(effect?.color || '')) ? effect.color : '#ffd15c';
    if (kind === 'stars') spawnStarShower(color);
    else if (kind === 'lightning') spawnSkyLightning(color);
    else if (kind === 'meteor') spawnMeteorRain(color);
    else spawnRoyalSparkles(color);
    state.giftFx.count += 1;
    state.giftFx.lastKind = kind;
    state.giftFx.lastLabel = String(effect?.label || kind);
    state.giftFx.lastUsername = String(effect?.username || '');
    state.giftFx.lastAt = state.time;
    return kind;
  }

  /** Sambaran patronus: kilau perak-biru di sekitar rusa patronus + burst di halaman. */
  function castPatronus(spell = {}) {
    const teamId = TEAM_SCENE[spell?.team] ? spell.team : 'ravenclaw';
    const accent = TEAM_SCENE[teamId]?.portalAccent || '#bfe6ff';
    const origin = patronusRoot.position.clone();
    spawnGlowBurst(origin, 0xbfe6ff, 22, 2.8, 0.6, 1.25, -0.35);
    spawnGlowBurst(origin, new THREE.Color(accent).getHex(), 12, 2.0, 0.46, 1.0, -0.2);
    spawnPuffs(new THREE.Vector3(origin.x, 0.25, origin.z + 1.6), 8, 1.6, 0xcfe4ff);
    state.patronusCast.count += 1;
    state.patronusCast.lastTeam = teamId;
    state.patronusCast.lastUsername = String(spell?.username || '');
    state.patronusCast.lastAt = state.time;
    return teamId;
  }

  function clearFx() {
    for (const item of fx) {
      if (item.mesh.parent) item.mesh.parent.remove(item.mesh);
      if (item.material) item.material.dispose?.();
      if (item.geometry) item.geometry.dispose?.();
    }
    fx.length = 0;
  }

  function updateFx(dt) {
    for (let i = fx.length - 1; i >= 0; i -= 1) {
      const item = fx[i];
      item.age += dt;
      item.mesh.position.addScaledVector(item.vel, dt);
      item.vel.y += (item.gravity || 0) * dt;
      if (item.drag) item.vel.multiplyScalar(Math.exp(-item.drag * dt));
      if (item.spin) {
        item.mesh.rotation.x += item.spin.x * dt;
        item.mesh.rotation.y += item.spin.y * dt;
        item.mesh.rotation.z += item.spin.z * dt;
      }
      const k = clamp(1 - item.age / item.life, 0, 1);
      if (item.fade && item.material) item.material.opacity = item.kind === 'confetti' ? Math.min(1, k * 2.2) : Math.max(0, Math.min(1, k * 1.25));
      if (item.grow && item.mesh.isSprite) {
        const s = item.baseScale * (1 + item.grow * (1 - k));
        item.mesh.scale.set(s, s, 1);
      }
      if (item.kind === 'lightning' && item.material) item.material.opacity = Math.max(0, k * 1.2);
      if (item.age >= item.life) {
        if (item.onEnd) {
          try {
            item.onEnd(item.mesh.position);
          } catch {
            // efek lanjutan opsional
          }
        }
        if (item.mesh.parent) item.mesh.parent.remove(item.mesh);
        item.material?.dispose?.();
        item.geometry?.dispose?.();
        fx.splice(i, 1);
      }
    }
  }

  // ── Warga (penyihir per tim) di halaman Hogwarts ───────────────────────────
  const tempV = new THREE.Vector3();
  const tempV2 = new THREE.Vector3();

  function residentParams(username, index = 0, phaseOverride = null) {
    const seed = hashString(username);
    const rx = LOOP.rx + (((seed >> 3) % 100) / 100 - 0.5) * 0.26;
    const rz = LOOP.rz + (((seed >> 9) % 100) / 100 - 0.5) * 0.2;
    const speed = 0.34 + ((seed >> 15) % 100) / 100 * 0.12;
    const phase = phaseOverride !== null ? phaseOverride : (index * 2.399963 + 0.9) % TAU;
    return { rx, rz, speed, phase };
  }

  function createResidentChibi(citizen, heightScale) {
    const teamKey = TEAM_SCENE[citizen.team] ? citizen.team : 'neutral';
    return createStudent({
      username: citizen.username || 'penyihir',
      initial: citizen.initial || '★',
      teamId: teamKey,
      vip: teamKey === 'royal' || Boolean(citizen.vip),
      heightScale,
      label: true,
    });
  }

  function addResident(citizen, { phase = null, phaseIndex = 0 } = {}) {
    if (!citizen || !citizen.id) return null;
    const existingId = state.residents.get(citizen.id);
    if (existingId) return existingId;
    for (const [id, res] of state.residents) {
      if (String(res.username).toLowerCase() === String(citizen.username).toLowerCase()) {
        scene.remove(res.chibi.group);
        disposeChibi(res.chibi);
        state.residents.delete(id);
      }
    }
    const heightScale = 0.8 + (((hashString(citizen.id || citizen.username) >> 5) % 100) / 100) * 0.07;
    const chibi = createResidentChibi(citizen, heightScale);
    const params = residentParams(citizen.username || citizen.id, phaseIndex, phase);
    const teamKey = chibi.teamId;
    const res = {
      id: citizen.id,
      username: citizen.username || 'penyihir',
      teamId: teamKey,
      teamLabel: TEAM_SCENE[teamKey].label,
      vip: teamKey === 'royal' || Boolean(citizen.vip),
      citizen,
      chibi,
      ...params,
      t: params.phase,
      bob: rand(0, TAU),
      walkPhase: rand(0, TAU),
      fadeIn: phase !== null ? 1 : 0,
    };
    chibi.group.position.set(LOOP.cx + res.rx * Math.cos(res.t), 0.035, LOOP.cz + res.rz * Math.sin(res.t));
    chibi.group.rotation.y = Math.atan2(-Math.sin(res.t) * res.rx, Math.cos(res.t) * res.rz);
    scene.add(chibi.group);
    state.residents.set(citizen.id, res);
    return res;
  }

  function upgradeResidentLook(res, citizen) {
    const nextTeam = TEAM_SCENE[citizen.team] ? citizen.team : 'neutral';
    const nextVip = nextTeam === 'royal' || Boolean(citizen.vip);
    if (res.teamId === nextTeam && res.vip === nextVip) {
      res.citizen = citizen;
      return;
    }
    const old = res.chibi;
    const pos = old.group.position.clone();
    const rotY = old.group.rotation.y;
    const scale = old.group.scale.x;
    const next = createResidentChibi(citizen, scale);
    next.group.position.copy(pos);
    next.group.rotation.y = rotY;
    scene.remove(old.group);
    disposeChibi(old);
    scene.add(next.group);
    res.chibi = next;
    res.teamId = nextTeam;
    res.teamLabel = TEAM_SCENE[nextTeam].label;
    res.vip = nextVip;
    res.citizen = citizen;
  }

  function syncCitizens(citizens = [], { skipId = null, reset = false } = {}) {
    const list = Array.isArray(citizens) ? citizens.filter((c) => c && c.id) : [];
    state.lastCitizens = list;
    if (reset) {
      state.resetRequested = true;
      setPortalTheme('neutral');
    }

    const wanted = new Map(list.map((c) => [c.id, c]));
    for (const [id, res] of [...state.residents]) {
      if (!wanted.has(id)) {
        scene.remove(res.chibi.group);
        disposeChibi(res.chibi);
        state.residents.delete(id);
      }
    }
    list.forEach((citizen, index) => {
      if (skipId && citizen.id === skipId) return;
      const existing = state.residents.get(citizen.id);
      if (!existing) {
        addResident(citizen, { phaseIndex: index });
        return;
      }
      upgradeResidentLook(existing, citizen);
    });
  }

  function promoteEntrant() {
    const e = state.entrant;
    if (!e || !e.pendingResident || e.promoted) return;
    e.promoted = true;
    if (state.resetRequested) return;
    const citizen = e.pendingResident;
    addResident(citizen, { phase: Math.PI / 2 });
    const res = state.residents.get(citizen.id);
    if (res) {
      res.t = Math.PI / 2;
      res.fadeIn = 0;
    }
  }

  function removeEntrant() {
    const e = state.entrant;
    if (e?.chibi) {
      if (e.chibi.group?.parent) e.chibi.group.parent.remove(e.chibi.group);
      disposeChibi(e.chibi);
    }
    state.entrant = null;
  }

  function spawnEntrant(decision) {
    removeEntrant();
    const chibi = createStudent({
      username: decision.username,
      initial: decision.initial || '★',
      teamId: 'neutral',
      vip: false,
      heightScale: 1.02,
      label: true,
    });
    chibi.group.position.set(4.95, 0.035, 6.15);
    chibi.group.rotation.y = Math.PI * 0.78;
    scene.add(chibi.group);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(4.95, 0.035, 6.15),
      new THREE.Vector3(4.05, 0.035, 4.75),
      new THREE.Vector3(2.65, 0.035, 3.7),
      new THREE.Vector3(1.3, DAIS.topY, 2.78),
      SORT_SPOT.clone(),
    ]);
    state.entrant = {
      chibi,
      decision,
      state: 'runToGate',
      t: 0,
      dur: 0.72,
      curve,
      curveIn: null,
      rejectCurve: null,
      promoted: false,
      pendingResident: null,
      walkPhase: 0,
      launchVel: new THREE.Vector3(),
      spin: new THREE.Vector3(),
      sortedTeam: null,
      idleT: 0,
    };
  }

  function replaceEntrantLook(e, teamId, vip) {
    const old = e.chibi;
    const pos = old.group.position.clone();
    const rotY = old.group.rotation.y;
    const next = createStudent({
      username: e.decision.username,
      initial: e.decision.initial || '★',
      teamId,
      vip,
      heightScale: 1.02,
      label: true,
    });
    next.group.position.copy(pos);
    next.group.rotation.y = rotY;
    scene.remove(old.group);
    disposeChibi(old);
    scene.add(next.group);
    e.chibi = next;
  }

  // ── Panggung Royal Ball (muncul khusus Pesta Royal Ball) ───────────────────
  const stageRoot = new THREE.Group();
  stageRoot.visible = false;
  scene.add(stageRoot);
  const stageMaterials = [];
  const stageOrbs = [];
  let stageOrbGroup = null;
  let stageFloorMat = null;
  let stageGoldMat = null;
  let stageOrbCoreMat = null;
  let stageOrbGlowMat = null;

  function registerStageMaterial(material, baseOpacity = 1) {
    material.transparent = true;
    material.opacity = 0;
    stageMaterials.push({ m: material, baseOpacity });
    return material;
  }

  {
    const baseMat = registerStageMaterial(
      new THREE.MeshStandardMaterial({ color: 0x1b1648, roughness: 0.55, metalness: 0.25, emissive: 0x1b0f50, emissiveIntensity: 0.55 }),
      0.96,
    );
    const midMat = registerStageMaterial(
      new THREE.MeshStandardMaterial({ color: 0x3d2390, roughness: 0.5, metalness: 0.3, emissive: 0x2a146e, emissiveIntensity: 0.6 }),
      0.96,
    );
    stageGoldMat = registerStageMaterial(
      new THREE.MeshStandardMaterial({ color: 0xffd15c, roughness: 0.3, metalness: 0.65, emissive: 0x926014, emissiveIntensity: 0.6 }),
      0.96,
    );
    stageFloorMat = registerStageMaterial(
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.45, metalness: 0.1, emissive: 0x3d1c82, emissiveIntensity: 0.65 }),
      0.97,
    );
    const glowRimMat = registerStageMaterial(
      new THREE.MeshBasicMaterial({ color: 0xc08cff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
      0.85,
    );

    addMesh(stageRoot, cylGeo(5.05, 5.3, 0.36, 40), baseMat, STAGE.x, 0.17, STAGE.z, { cast: false });
    addMesh(stageRoot, cylGeo(4.76, 4.95, 0.4, 40), midMat, STAGE.x, 0.55, STAGE.z, { cast: false });
    addMesh(stageRoot, cylGeo(4.62, 4.72, 0.2, 40), stageGoldMat, STAGE.x, 0.85, STAGE.z, { cast: false });
    const floorDisc = addMesh(stageRoot, new THREE.CircleGeometry(4.58, 48), stageFloorMat, STAGE.x, 0.962, STAGE.z, { cast: false, rx: -Math.PI / 2 });
    floorDisc.renderOrder = 1;
    addMesh(stageRoot, new THREE.TorusGeometry(4.64, 0.12, 10, 48), glowRimMat, STAGE.x, 0.97, STAGE.z, { cast: false, rx: Math.PI / 2 });
    // Tangga depan panggung.
    addMesh(stageRoot, boxGeo(2.8, 0.22, 0.7), baseMat, STAGE.x, 0.11, STAGE.z + 5.25, { cast: false });
    addMesh(stageRoot, boxGeo(2.3, 0.24, 0.7), midMat, STAGE.x, 0.34, STAGE.z + 4.85, { cast: false });
    addMesh(stageRoot, boxGeo(1.8, 0.26, 0.7), stageGoldMat, STAGE.x, 0.58, STAGE.z + 4.45, { cast: false });

    // Backdrop pesta.
    const backdropMat = registerStageMaterial(
      new THREE.MeshBasicMaterial({ map: backdropTex, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }),
      0.97,
    );
    const backdrop = addMesh(stageRoot, planeGeo(12.4, 7.05), backdropMat, STAGE.x, 4.55, 2.88, { cast: false, renderOrder: 2 });
    backdrop.renderOrder = 2;

    // Dua pilar emas dengan bola cahaya.
    for (const side of [-1, 1]) {
      const cx = STAGE.x + side * 4.85;
      const cz = STAGE.z - 1.7;
      addMesh(stageRoot, cylGeo(0.34, 0.5, 0.36, 14), baseMat, cx, 0.18, cz, { cast: false });
      addMesh(stageRoot, cylGeo(0.24, 0.3, 4.65, 14), stageGoldMat, cx, 2.6, cz, { cast: false });
      addMesh(stageRoot, cylGeo(0.4, 0.28, 0.3, 14), stageGoldMat, cx, 5.02, cz, { cast: false });
      const orbMat = registerStageMaterial(
        new THREE.MeshBasicMaterial({ color: side < 0 ? 0xffe3a1 : 0xc7a0ff, transparent: true, opacity: 0, fog: false }),
        0.96,
      );
      addMesh(stageRoot, sphereGeo(0.32, 18, 14), orbMat, cx, 5.48, cz, { cast: false });
      const glowMat = registerStageMaterial(
        new THREE.SpriteMaterial({ map: glowTex, color: side < 0 ? 0xffd15c : 0xb07bff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
        0.85,
      );
      const glow = new THREE.Sprite(glowMat);
      glow.scale.set(3.4, 3.4, 1);
      glow.position.set(cx, 5.5, cz);
      glow.renderOrder = 4;
      stageRoot.add(glow);
    }
    // Bola sihir menggantung di atas panggung.
    stageOrbGroup = new THREE.Group();
    stageOrbGroup.position.set(STAGE.x, 7.25, STAGE.z - 0.9);
    stageRoot.add(stageOrbGroup);
    stageOrbCoreMat = registerStageMaterial(
      new THREE.MeshBasicMaterial({ color: 0xffe3a1, transparent: true, opacity: 0, fog: false }),
      0.95,
    );
    addMesh(stageOrbGroup, sphereGeo(0.58, 22, 16), stageOrbCoreMat, 0, 0, 0, { cast: false });
    addMesh(stageOrbGroup, new THREE.TorusGeometry(0.86, 0.055, 8, 28), stageGoldMat, 0, 0, 0, { cast: false, rx: Math.PI / 2 });
    addMesh(stageOrbGroup, new THREE.TorusGeometry(0.86, 0.045, 8, 28), stageGoldMat, 0, 0, 0, { cast: false, rx: 0.9 });
    stageOrbGlowMat = registerStageMaterial(
      new THREE.SpriteMaterial({ map: glowTex, color: 0xffd98a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
      0.8,
    );
    const bigGlow = new THREE.Sprite(stageOrbGlowMat);
    bigGlow.scale.set(4.8, 4.8, 1);
    bigGlow.renderOrder = 4;
    stageOrbGroup.add(bigGlow);
    // Orb warna yang mengelilingi panggung.
    const orbColors = [0xffd15c, 0xb07bff, 0x8fe8ff, 0xff9de2, 0xffe9a3, 0x9b7bff, 0xffc46a, 0xd6b3ff];
    for (let i = 0; i < orbColors.length; i += 1) {
      const matO = registerStageMaterial(
        new THREE.SpriteMaterial({ map: glowTex, color: orbColors[i], transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
        0.9,
      );
      const orb = new THREE.Sprite(matO);
      orb.scale.set(0.95, 0.95, 1);
      orb.renderOrder = 4;
      stageRoot.add(orb);
      stageOrbs.push(orb);
    }
  }

  function spawnStageConfetti(intensity = 1) {
    const palette = ['#ffd15c', '#b07bff', '#fff3d6', '#7b3fe4', '#ff9de2', '#ffe9a3'];
    const count = Math.round(38 * intensity);
    for (let i = 0; i < count; i += 1) {
      const material = new THREE.MeshBasicMaterial({ color: palette[i % palette.length], side: THREE.DoubleSide, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(fxConfettiGeo, material);
      mesh.position.set(STAGE.x + rand(-4.3, 4.3), rand(4.6, 7.8), STAGE.z + rand(-2.4, 2.8));
      mesh.rotation.set(rand(0, TAU), rand(0, TAU), rand(0, TAU));
      mesh.scale.setScalar(rand(0.75, 1.4));
      spawnFxMesh(mesh, {
        kind: 'confetti',
        vel: new THREE.Vector3(rand(-1.8, 1.8), rand(-0.6, 1.1), rand(-0.6, 1.8)),
        spin: new THREE.Vector3(rand(-6, 6), rand(-7, 7), rand(-8, 8)),
        gravity: -2.0,
        drag: 0.7,
        age: 0,
        life: rand(2.2, 3.4),
        material,
        fade: true,
      });
    }
  }

  function stageRingPose(index, total, baseAngle = state.time * STAGE.speed + 0.6) {
    const angle = baseAngle + (index / Math.max(1, total)) * TAU;
    const x = STAGE.x + Math.cos(angle) * STAGE.rx;
    const z = STAGE.z + Math.sin(angle) * STAGE.rz;
    const dx = -Math.sin(angle) * STAGE.rx;
    const dz = Math.cos(angle) * STAGE.rz;
    return { angle, x, z, yaw: Math.atan2(dx, dz) };
  }

  function findResidentByUsername(username) {
    const key = String(username ?? '').trim().replace(/^@+/, '').toLowerCase();
    if (!key) return null;
    for (const res of state.residents.values()) {
      if (String(res.username || '').toLowerCase() === key) return res;
    }
    return null;
  }

  function removePartyGuest(immediate = false) {
    const guest = state.partyGuest;
    if (!guest) return;
    if (guest.leaving && !immediate) return;
    if (guest.chibi?.group?.parent) guest.chibi.group.parent.remove(guest.chibi.group);
    disposeChibi(guest.chibi);
    state.partyGuest = null;
  }

  function setupCelebrationGiver(celebration) {
    const resident = findResidentByUsername(celebration.username);
    if (resident) {
      // Penyihir yang sudah masuk langsung naik kelas jadi Royal Champion.
      upgradeResidentLook(resident, {
        ...resident.citizen,
        team: 'royal',
        teamLabel: 'Royal Champion',
        teamColor: TEAM_SCENE.royal.color,
        teamAccent: TEAM_SCENE.royal.accent,
        teamKind: 'special',
        vip: true,
      });
      state.giverResidentId = resident.id;
      return;
    }
    state.giverResidentId = null;
    removePartyGuest(true);
    const chibi = createStudent({
      username: celebration.username || 'tamu',
      initial: celebration.initial || '★',
      teamId: 'royal',
      vip: true,
      heightScale: 1.06,
      label: true,
    });
    if (celebration.tier === 'spell') {
      chibi.group.position.set(2.5, 0.035, 3.05);
      chibi.group.rotation.y = -0.12;
    } else {
      chibi.group.position.set(STAGE.x, STAGE.top, STAGE.z + STAGE.rz);
      chibi.group.scale.setScalar(0.01);
    }
    scene.add(chibi.group);
    state.partyGuest = {
      chibi,
      username: celebration.username || 'tamu',
      kind: celebration.tier === 'spell' ? 'spell' : 'ball',
      leaving: false,
      leaveT: 0,
    };
  }

  function cleanupCelebrationNow() {
    const guest = state.partyGuest;
    if (guest) {
      if (guest.chibi?.group?.parent) guest.chibi.group.parent.remove(guest.chibi.group);
      disposeChibi(guest.chibi);
      state.partyGuest = null;
    }
    state.celebration = null;
    state.stage.target = 0;
    state.stage.blend = 0;
    stageRoot.visible = false;
    for (const item of stageMaterials) item.m.opacity = 0;
    state.giverResidentId = null;
    state.bursts = 0;
  }

  function startCelebration(celebration) {
    const tier = celebration?.tier === 'ball' ? 'ball' : 'spell';
    const fallbackMs = tier === 'ball' ? 14000 : 9000;
    const durationMs = Math.min(60000, Math.max(2000, Number(celebration?.durationMs) || fallbackMs));
    if (state.celebration) cleanupCelebrationNow();
    const palette =
      tier === 'ball'
        ? ['#ffd15c', '#b07bff', '#fff3d6', '#7b3fe4', '#ffe9a3', '#ff9de2']
        : ['#ffe9a3', '#b07bff', '#8fe8ff', '#ff9de2', '#fff6dc', '#9dffb4'];
    state.celebration = {
      id: celebration?.id || null,
      tier,
      elapsed: 0,
      duration: durationMs / 1000,
      ending: false,
      burstTimer: 0.55,
      bursts: 0,
      giverResidentId: null,
      palette,
    };
    setupCelebrationGiver({ ...celebration, tier });
    state.celebration.giverResidentId = state.giverResidentId;
    if (tier === 'ball') {
      state.stage.target = 1;
      stageRoot.visible = true;
      stageRoot.scale.setScalar(1.04);
      spawnStageConfetti(1.25);
      spawnGlowBurst(new THREE.Vector3(STAGE.x, STAGE.top + 1.6, STAGE.z), 0xffd15c, 16, 3.2, 0.72, 1.1, -0.3);
    } else {
      state.stage.target = 0;
      spawnFirework(new THREE.Vector3(-8.6, 6.3, -2.2), palette, 1.0);
    }
  }

  function stopCelebration(immediate = false) {
    const p = state.celebration;
    if (!p) {
      if (immediate) cleanupCelebrationNow();
      return;
    }
    if (p.tier === 'ball') {
      if (immediate) {
        cleanupCelebrationNow();
        return;
      }
      if (!p.ending) {
        p.ending = true;
        state.stage.target = 0;
        spawnFirework(new THREE.Vector3(rand(-9.6, -8.4), rand(5.6, 6.4), rand(-2.6, -1.6)), p.palette, 1.15);
      }
      return;
    }
    // Pesta Sihir selesai: tamu mengecil lalu hilang, semua kembali menari.
    if (!immediate && state.partyGuest && state.partyGuest.kind === 'spell') {
      state.partyGuest.leaving = true;
      state.partyGuest.leaveT = 0.35;
    }
    state.celebration = null;
    state.giverResidentId = null;
    state.stage.target = 0;
    if (immediate) cleanupCelebrationNow();
  }

  function updateCelebration(dt) {
    const t = state.time;
    // Blend panggung & fade material.
    const sp = state.stage;
    if (sp.blend !== sp.target) {
      const step = dt / STAGE_FADE_SEC;
      sp.blend = sp.target > sp.blend ? Math.min(sp.target, sp.blend + step) : Math.max(sp.target, sp.blend - step);
    }
    const ease = smoothstep(clamp(sp.blend, 0, 1));
    const stageVisible = sp.blend > 0.001;
    if (stageRoot.visible !== stageVisible) stageRoot.visible = stageVisible;
    if (stageVisible) {
      for (const item of stageMaterials) item.m.opacity = item.baseOpacity * ease;
      if (stageFloorMat) {
        const pulse = 0.86 + 0.14 * Math.sin(t * 6.2);
        stageFloorMat.emissiveIntensity = 0.55 + 0.35 * pulse;
        stageFloorMat.color.setScalar(0.84 + 0.16 * Math.sin(t * 6.2));
      }
      if (stageOrbGroup) {
        stageOrbGroup.rotation.y += dt * 1.1;
        stageOrbGroup.position.y = 7.25 + Math.sin(t * 1.7) * 0.14;
        stageOrbCoreMat.color.setHSL((0.11 + Math.sin(t * 0.7) * 0.02 + 1) % 1, 0.82, 0.7);
        stageOrbGlowMat.opacity = (0.72 + 0.16 * Math.sin(t * 5)) * ease;
      }
      stageOrbs.forEach((orb, i) => {
        const a = t * 1.15 + (i / stageOrbs.length) * TAU;
        const r = 1.5 + Math.sin(t * 1.7 + i * 1.1) * 0.28;
        orb.position.set(STAGE.x + Math.cos(a) * r * 1.55, 6.9 + Math.sin(a * 1.3 + i) * 0.75, STAGE.z - 0.5 + Math.sin(a) * r * 0.6);
        const s = 0.78 + 0.26 * Math.sin(t * 5.2 + i * 1.3);
        orb.scale.set(s, s, 1);
      });
    }

    const p = state.celebration;
    if (p) {
      if (!p.ending) {
        p.elapsed += dt;
        p.burstTimer -= dt;
        if (p.burstTimer <= 0) {
          p.burstTimer = p.tier === 'ball' ? 0.9 : 1.05;
          p.bursts += 1;
          // Kembang api sihir di celah langit kiri (antara topi Kepala Hogwarts & papan nama) supaya selalu terlihat.
          const origin =
            p.bursts % 2 === 0
              ? new THREE.Vector3(rand(-10.3, -9.0), rand(5.5, 6.4), rand(-2.8, -1.8))
              : new THREE.Vector3(rand(-7.2, -6.2), rand(5.7, 6.5), rand(-3.0, -2.0));
          spawnFirework(origin, p.palette, p.tier === 'ball' ? 1.18 : 1.05);
          if (p.tier === 'ball') spawnStageConfetti(0.85);
        }
        if (p.elapsed >= p.duration) {
          if (p.tier === 'ball') {
            p.ending = true;
            sp.target = 0;
            spawnFirework(new THREE.Vector3(rand(-9.5, -8.3), rand(5.7, 6.5), rand(-2.6, -1.6)), p.palette, 1.2);
          } else {
            stopCelebration(false);
          }
        }
      } else if (p.tier === 'ball' && sp.blend <= 0.001) {
        cleanupCelebrationNow();
      }
    }

    // Tamu Royal Champion (pengirim gift) saat Pesta Sihir / Royal Ball.
    const guest = state.partyGuest;
    if (guest) {
      const g = guest.chibi.group;
      const active = state.celebration;
      if (guest.leaving) {
        guest.leaveT -= dt;
        const k = clamp(guest.leaveT / 0.35, 0, 1);
        g.scale.setScalar(1.06 * k);
        resetStudentPose(guest.chibi, dt, 12);
        if (guest.leaveT <= 0) removePartyGuest(true);
      } else if (guest.kind === 'spell' && active?.tier === 'spell') {
        const beat = t * 7.2 + 1.1;
        g.position.set(2.5, 0.035 + Math.abs(Math.sin(beat * 0.5)) * 0.24, 3.05);
        g.rotation.y = -0.12 + Math.sin(beat * 0.25) * 0.28;
        g.scale.setScalar(1.06);
        danceSpell(guest.chibi, beat, dt);
        updateLabelScale(guest.chibi, g.position.z, 0.9);
      } else if (guest.kind === 'ball' && active?.tier === 'ball' && sp.blend > 0.001) {
        const total = state.residents.size + 1;
        const pose = stageRingPose(state.residents.size, total, t * STAGE.speed + 0.6);
        const beat = t * 8.2 + 1.4;
        const k = ease;
        g.visible = true;
        g.scale.setScalar(Math.max(0.01, 1.06 * k));
        g.position.set(pose.x, STAGE.top + (Math.abs(Math.sin(beat * 0.5)) * 0.22 * k), pose.z);
        g.rotation.y = pose.yaw + Math.sin(t * 2.0 + 1.2) * 0.42;
        danceSpell(guest.chibi, beat, dt);
        updateLabelScale(guest.chibi, g.position.z, 0.84);
      }
    }
  }

  // ── Duel Penyihir: 2 karakter saling tembak sihir ±6 dtk, pemenang dirayakan ──
  const DUEL_POS = {
    challenger: new THREE.Vector3(-1.25, 0.035, 4.75),
    opponent: new THREE.Vector3(2.05, 0.035, 4.75),
  };

  function spawnDuelBolt(from, to, colorHex, accentHex, onEnd, { life = 0.24, size = 0.92 } = {}) {
    const vel = to.clone().sub(from).divideScalar(life);
    const color = new THREE.Color(colorHex).getHex();
    const accent = new THREE.Color(accentHex).getHex();
    const layers = [
      { color, scale: size * 1.3, opacity: 0.95, onEnd },
      { color: 0xffffff, scale: size * 0.52, opacity: 0.95, onEnd: null },
      { color: accent, scale: size * 0.9, opacity: 0.72, onEnd: null },
    ];
    layers.forEach((layer, index) => {
      const material = new THREE.SpriteMaterial({
        map: glowTex,
        color: layer.color,
        transparent: true,
        opacity: layer.opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(material);
      const spread = index === 2 ? 0.24 : 0.1;
      sprite.position.copy(from).add(new THREE.Vector3(rand(-spread, spread), rand(-spread, spread), 0));
      sprite.scale.set(layer.scale, layer.scale, 1);
      spawnFxMesh(sprite, {
        kind: 'bolt',
        vel: vel.clone(),
        gravity: 0,
        drag: 0,
        age: 0,
        life,
        material,
        fade: true,
        onEnd: layer.onEnd || undefined,
      });
    });
    spawnGlowBurst(from, color, 4, 1.2, 0.3, 0.25, 0);
  }

  function cleanupDuelNow() {
    const d = state.duel;
    if (!d) return;
    for (const side of ['challenger', 'opponent']) {
      const chibi = d[side]?.chibi;
      if (!chibi) continue;
      if (chibi.group?.parent) chibi.group.parent.remove(chibi.group);
      disposeChibi(chibi);
    }
    state.duel = null;
  }

  function startDuel(duel) {
    cleanupDuelNow();
    const durationMs = Math.min(20000, Math.max(2000, Number(duel?.durationMs) || 6000));
    const winnerAtMs = Math.min(
      durationMs - 300,
      Math.max(800, Number(duel?.winnerAtMs) || Math.round(durationMs * 0.72)),
    );
    const makeSide = (data, side) => {
      const teamKey = TEAM_SCENE[data?.team] ? data.team : 'gryffindor';
      const team = TEAM_SCENE[teamKey];
      const username = String(data?.username || side);
      const chibi = createStudent({
        username,
        initial: data?.initial || Array.from(username)[0]?.toUpperCase() || '★',
        teamId: teamKey,
        vip: teamKey === 'royal' || Boolean(data?.vip),
        heightScale: 1.04,
        label: true,
      });
      const home = DUEL_POS[side];
      chibi.group.position.copy(home);
      chibi.group.rotation.y = side === 'challenger' ? Math.PI / 2 : -Math.PI / 2;
      scene.add(chibi.group);
      return {
        username,
        teamId: teamKey,
        teamLabel: team.label,
        chibi,
        baseX: home.x,
        baseZ: home.z,
        hit: 0,
        loserFxDone: false,
        teamPortal: team.portal,
        teamAccent: team.portalAccent,
        teamColor: team.color,
      };
    };
    state.duel = {
      id: duel?.id || null,
      elapsed: 0,
      duration: durationMs / 1000,
      winnerAt: winnerAtMs / 1000,
      winner: duel?.winner === 'opponent' ? 'opponent' : 'challenger',
      winnerUsername: String(duel?.winnerUsername || duel?.[duel?.winner === 'opponent' ? 'opponent' : 'challenger']?.username || ''),
      winnerTeam: String(duel?.winnerTeam || ''),
      phase: 'faceoff',
      ending: false,
      endT: 0,
      castCount: 0,
      castSide: 'challenger',
      nextCastAt: 0.85,
      finisherDone: false,
      winFxDone: false,
      challenger: makeSide(duel?.challenger, 'challenger'),
      opponent: makeSide(duel?.opponent, 'opponent'),
    };
  }

  function stopDuel(immediate = false) {
    const d = state.duel;
    if (!d) return;
    if (immediate) {
      cleanupDuelNow();
      return;
    }
    if (!d.ending) {
      d.ending = true;
      d.endT = 0.42;
    }
  }

  function updateDuel(dt) {
    const d = state.duel;
    if (!d) return;
    const t = state.time;

    if (d.ending) {
      d.endT -= dt;
      const k = clamp(d.endT / 0.42, 0, 1);
      for (const side of ['challenger', 'opponent']) {
        const f = d[side];
        f.chibi.group.scale.setScalar(1.04 * Math.max(0.01, k));
      }
      if (d.endT <= 0) cleanupDuelNow();
      return;
    }

    d.elapsed += dt;
    const elapsed = d.elapsed;
    const isCast = elapsed >= 0.8 && elapsed < d.winnerAt;
    const isFinish = elapsed >= d.winnerAt;
    if (isFinish) {
      d.phase = 'finish';
    } else if (elapsed >= 0.8) {
      d.phase = 'cast';
    } else {
      d.phase = 'faceoff';
    }

    for (const side of ['challenger', 'opponent']) {
      const f = d[side];
      const g = f.chibi.group;
      const p = f.chibi.parts;
      const dir = side === 'challenger' ? 1 : -1;
      let x = f.baseX;
      let z = f.baseZ;
      let y = 0.035;
      let yaw = side === 'challenger' ? Math.PI / 2 : -Math.PI / 2;
      resetStudentPose(f.chibi, dt, 10);
      p.shadow.position.y = 0.025;

      if (d.phase === 'faceoff') {
        const bob = Math.abs(Math.sin(t * 4.6 + (side === 'challenger' ? 0 : 1.7))) * 0.045;
        y = 0.035 + bob;
        p.armL.rotation.x = -0.55;
        p.armR.rotation.x = -0.55;
        p.bodyGroup.position.y = Math.sin(t * 3.4 + dir) * 0.02;
      } else if (isCast) {
        if (f.hit > 0) {
          f.hit = Math.max(0, f.hit - dt);
          const h = f.hit / 0.25;
          x -= dir * 0.16 * h;
          p.bodyGroup.rotation.x = 0.17 * h;
        }
        p.armR.rotation.x = -1.3 + Math.sin(t * 13 + dir) * 0.14;
        p.armL.rotation.x = -0.35;
        p.bodyGroup.position.y = Math.sin(t * 7.5 + dir) * 0.03;
      } else {
        const won = d.winner === side;
        if (won) {
          const beat = t * 8.6 + (side === 'challenger' ? 0 : 0.8);
          const jump = Math.abs(Math.sin(beat * 0.5)) * 0.36;
          y = 0.035 + jump;
          yaw = side === 'challenger' ? Math.PI / 2 - 0.28 : -Math.PI / 2 + 0.28;
          danceSpell(f.chibi, beat, dt);
          p.shadow.position.y = 0.025 - jump;
          p.shadow.scale.setScalar(Math.max(0.55, 1 - jump * 0.55));
          if (!d.winFxDone) {
            d.winFxDone = true;
            const origin = new THREE.Vector3(x, 1.25, z + 0.15);
            spawnConfetti(f.teamId, 1.15, origin);
            spawnFirework(
              new THREE.Vector3(x + dir * 0.4, 6.0, z - 1.7),
              [f.teamPortal, f.teamAccent, '#fff3d6', f.teamColor],
              1.06,
            );
            spawnGlowBurst(origin, new THREE.Color(f.teamPortal).getHex(), 20, 3.1, 0.6, 1.2, -0.4);
          }
        } else {
          // Kalah: terlempar ke belakang, tertunduk, lalu asap kecil.
          const since = elapsed - d.winnerAt;
          const k = clamp(since / 0.45, 0, 1);
          x = f.baseX + dir * 0.58 * k;
          z = f.baseZ - 0.22 * k;
          const hop = Math.sin(clamp(since / 0.3, 0, 1) * Math.PI) * 0.22;
          y = 0.035 + hop;
          yaw = (side === 'challenger' ? Math.PI / 2 : -Math.PI / 2) - dir * 0.55 * k;
          p.bodyGroup.rotation.x = -0.48 * k;
          p.head.rotation.x = -0.26 * k;
          p.armL.rotation.z = -0.55 * k;
          p.armR.rotation.z = 0.55 * k;
          p.shadow.position.y = 0.025 - hop;
          if (!f.loserFxDone && since > 0.3) {
            f.loserFxDone = true;
            spawnPuffs(new THREE.Vector3(x, 0.18, z), 8, 0.75, 0xb9c4e8);
          }
        }
      }
      g.position.set(x, y, z);
      g.rotation.y = dampAngle(g.rotation.y, yaw, 8, dt);
      g.scale.setScalar(1.04);
      updateLabelScale(f.chibi, z, 0.9);
    }

    if (d.phase === 'cast') {
      const totalCasts = Math.max(1, Math.floor((d.winnerAt - 0.85) / 0.42));
      while (elapsed >= d.nextCastAt && d.castCount < totalCasts) {
        d.castCount += 1;
        d.nextCastAt += 0.42;
        const side = d.castSide;
        d.castSide = side === 'challenger' ? 'opponent' : 'challenger';
        const from = d[side];
        const to = d[side === 'challenger' ? 'opponent' : 'challenger'];
        const start = new THREE.Vector3(from.chibi.group.position.x, 1.38, from.chibi.group.position.z + 0.08);
        const target = new THREE.Vector3(to.chibi.group.position.x, 1.25, to.chibi.group.position.z + 0.08);
        spawnDuelBolt(start, target, from.teamPortal, from.teamAccent, (pos) => {
          to.hit = 0.25;
          spawnGlowBurst(pos.clone(), new THREE.Color(from.teamAccent).getHex(), 10, 1.8, 0.42, 0.6, -0.2);
        });
      }
    }

    if (d.phase === 'finish' && !d.finisherDone) {
      d.finisherDone = true;
      const wSide = d.winner;
      const lSide = wSide === 'challenger' ? 'opponent' : 'challenger';
      const w = d[wSide];
      const l = d[lSide];
      const start = new THREE.Vector3(w.baseX + (wSide === 'challenger' ? 0.35 : -0.35), 1.5, w.baseZ + 0.05);
      const target = new THREE.Vector3(l.baseX + (lSide === 'challenger' ? -0.35 : 0.35), 1.3, l.baseZ + 0.05);
      spawnDuelBolt(
        start,
        target,
        w.teamPortal,
        w.teamAccent,
        (pos) => {
          spawnGlowBurst(pos.clone(), new THREE.Color(w.teamPortal).getHex(), 24, 3.4, 0.68, 1.0, -0.3);
          spawnLightning(
            new THREE.Vector3(pos.x, 5.2, pos.z - 0.8),
            pos.clone(),
            new THREE.Color(w.teamAccent).getHex(),
            new THREE.Color(w.teamPortal).getHex(),
          );
        },
        { life: 0.34, size: 1.3 },
      );
    }
  }

  // ── Util animasi tambahan ──────────────────────────────────────────────────
  const gateIdleColor = new THREE.Color(0xffc070);
  const gateAlarmColorA = new THREE.Color(0x9b4dff);
  const gateAlarmColorB = new THREE.Color(0x73ff86);
  const courtIdleColor = new THREE.Color(0x8fb4ff);
  const courtBallColorA = new THREE.Color(0xffd15c);
  const courtBallColorB = new THREE.Color(0xb07bff);

  function sampleKeys(keys, time) {
    if (time <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i += 1) {
      const [t1, v1] = keys[i];
      if (time <= t1) {
        const [t0, v0] = keys[i - 1];
        const u = (time - t0) / Math.max(1e-5, t1 - t0);
        return lerp(v0, v1, smoothstep(u));
      }
    }
    return keys[keys.length - 1][1];
  }

  function updateLabelScale(chibi, z, extra = 1) {
    const label = chibi?.parts?.label;
    if (!label?.userData?.baseW) return;
    const k = (0.64 + clamp((z + 10) / 8, 0, 1) * 0.24) * extra;
    label.scale.set(label.userData.baseW * k, label.userData.baseH * k, 1);
  }

  function animateAura(chibi, time, phase = 0) {
    const aura = chibi?.parts?.aura;
    if (!aura) return;
    for (let i = 0; i < aura.children.length; i += 1) {
      const sprite = aura.children[i];
      const mat = sprite.material;
      const base = mat.userData.baseOpacity ?? 0.2;
      mat.opacity = base * (0.74 + 0.26 * Math.sin(time * 3.2 + phase + i * 1.7));
    }
  }

  // ── Animasi Kepala Hogwarts ────────────────────────────────────────────────
  function updateHeadmaster(dt) {
    const m = headmaster;
    const t = state.time;
    const mood = state.headmasterMood;
    if (mood !== 'idle') state.moodSince += dt;
    const mt = state.moodSince;
    if (mood === 'speaking' && state.talking) state.talkTime += dt;

    let headX = 0;
    let headY = 0;
    let headZ = Math.sin(t * 0.85) * 0.018;
    let leftZ = -0.2;
    let leftX = 0;
    let rightZ = 0.24;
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

    const celebration = state.celebration;
    const stageEase = smoothstep(clamp(state.stage.blend, 0, 1));
    const onStage = stageEase > 0.001;
    const partyDancing = Boolean(celebration) && mood !== 'speaking' && mood !== 'review';
    const partyTier = celebration?.tier || 'spell';
    const partyBeatRate = partyTier === 'ball' ? 8.2 : 7.4;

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
      leftZ = -0.34;
      leftX = -0.32;
      rightZ = 0.5;
      rightX = 0.14;
    } else if (mood === 'happy') {
      happyEyes = true;
      mouth = 'happy';
      headZ = Math.sin(mt * 5.2) * 0.05 * Math.exp(-mt * 1.2);
      headX = Math.sin(mt * 8.5) * 0.1 * Math.exp(-mt * 2.2);
      browLY = 0.06;
      browRY = 0.06;
      browLZ = -0.12;
      browRZ = 0.12;
      // Melambai dengan wand di tangan kanan.
      rightZ = 1.96 + Math.sin(t * 9) * 0.22;
      rightX = -0.28;
      // Mengangkat tongkat sihir lalu menurunkannya dengan anggun.
      leftZ = sampleKeys([[0, -0.25], [0.3, -1.12], [0.72, -1.18], [1.02, -0.58], [1.45, -0.22]], mt);
      leftX = sampleKeys([[0, -0.1], [0.3, -0.04], [1.0, -0.04], [1.45, 0]], mt);
      const hop = mt > 0.58 && mt < 0.9 ? Math.sin(((mt - 0.58) / 0.32) * Math.PI) * 0.11 : 0;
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
      leftZ = -0.16;
      leftX = -0.08;
      rightZ = 0.16;
      rightX = -0.06;
    } else if (mood === 'speaking') {
      mouth = 'talk';
      headX = Math.sin(t * 4.6) * 0.045 + Math.sin(t * 9.3) * 0.012;
      headY = Math.sin(t * 1.5) * 0.04;
      headZ = Math.sin(t * 2.4) * 0.035;
      browLY = 0.035 + Math.sin(t * 3.1) * 0.03;
      browRY = 0.03 + Math.sin(t * 2.7 + 0.7) * 0.03;
      browLZ = -0.05;
      browRZ = 0.05;
      pupilX = Math.sin(t * 1.8) * 0.022;
      rightZ = 0.62 + Math.sin(t * 3.2) * 0.16;
      rightX = -0.24 + Math.sin(t * 2.4) * 0.08;
      leftZ = -0.4 + Math.sin(t * 2.1) * 0.06;
      leftX = -0.4 + Math.sin(t * 1.9) * 0.06;
      bodySway = Math.sin(t * 3.6) * 0.022;
    } else if (mood === 'angry') {
      mouth = 'angry';
      headZ = Math.sin(t * 24) * 0.045;
      browLY = -0.04;
      browRY = -0.04;
      browLZ = -0.52;
      browRZ = 0.52;
      headX = 0.04;
      rightZ = 1.34 + Math.sin(t * 25) * 0.16;
      rightX = -0.3;
      leftZ = -0.7;
      leftX = -0.28;
      bodySway = Math.abs(Math.sin(t * 20)) * 0.035;
      steamTarget = 1;
    }

    if (partyDancing) {
      const beat = (celebration?.elapsed || 0) * partyBeatRate + 0.4;
      happyEyes = true;
      mouth = 'happy';
      headX = Math.sin(beat * 0.5) * 0.09;
      headY = Math.sin(beat * 0.25) * 0.2;
      headZ = Math.sin(beat * 0.5) * 0.19;
      browLY = 0.07;
      browRY = 0.07;
      browLZ = -0.14;
      browRZ = 0.14;
      leftZ = -1.9 - Math.sin(beat + 0.6) * 0.38;
      leftX = -0.12;
      rightZ = 2.02 + Math.sin(beat) * 0.4;
      rightX = -0.16;
      bodySway = Math.abs(Math.sin(beat * 0.5)) * (partyTier === 'ball' ? 0.22 : 0.16);
      steamTarget = 0;
    }

    const f = (cur, target, lambda = 12) => damp(cur, target, lambda, dt);
    m.head.rotation.x = f(m.head.rotation.x, headX);
    m.head.rotation.y = f(m.head.rotation.y, headY);
    m.head.rotation.z = f(m.head.rotation.z, headZ);
    m.leftArm.rotation.z = f(m.leftArm.rotation.z, leftZ, partyDancing ? 24 : mood === 'happy' ? 20 : 12);
    m.leftArm.rotation.x = f(m.leftArm.rotation.x, leftX, partyDancing ? 20 : mood === 'happy' ? 20 : 12);
    m.rightArm.rotation.z = f(m.rightArm.rotation.z, rightZ, partyDancing ? 24 : mood === 'happy' || mood === 'angry' ? 22 : 12);
    m.rightArm.rotation.x = f(m.rightArm.rotation.x, rightX, partyDancing ? 20 : 14);

    m.browL.position.y = f(m.browL.position.y, 1.12 + browLY, 16);
    m.browR.position.y = f(m.browR.position.y, 1.12 + browRY, 16);
    m.browL.rotation.z = f(m.browL.rotation.z, browLZ, 16);
    m.browR.rotation.z = f(m.browR.rotation.z, browRZ, 16);

    m.pupils.position.x = f(m.pupils.position.x, pupilX, 14);
    m.pupils.position.y = f(m.pupils.position.y, pupilY, 14);
    m.pupils.scale.setScalar(f(m.pupils.scale.x, pupilScale, 14));

    m.eyeOpen.visible = !happyEyes;
    m.eyesHappy.visible = happyEyes;
    if (!happyEyes) {
      m.eyeOpen.scale.y = f(m.eyeOpen.scale.y, eyeScaleY, 26);
    }

    m.mouthSmile.visible = mouth === 'smile';
    m.mouthFlat.visible = mouth === 'flat';
    m.mouthFrown.visible = mouth === 'frown';
    m.mouthOpenHappy.visible = mouth === 'happy';
    m.mouthOpenAngry.visible = mouth === 'angry';
    m.mouthTalk.visible = mouth === 'talk';
    m.mouthOpenHappy.scale.setScalar(f(m.mouthOpenHappy.scale.x, mouth === 'happy' ? 1 : 0.2, 20));
    m.mouthOpenAngry.scale.setScalar(f(m.mouthOpenAngry.scale.x, mouth === 'angry' ? 1 : 0.2, 20));
    if (mouth === 'talk') {
      const talkOpen = clamp(
        0.5 + 0.3 * Math.sin(t * 19.5) + 0.18 * Math.sin(t * 11.3 + 1.4) + 0.1 * Math.sin(t * 31 + 0.6),
        0.16,
        1.06,
      );
      m.mouthTalk.scale.set(1, talkOpen, 1);
      m.mouthTalk.position.z = 0.84 + talkOpen * 0.04;
    }

    // Uap marah di atas topi.
    let anySteam = false;
    m.steamPuffs.forEach((puff, i) => {
      const phase = (mt * 0.85 + i * 0.27) % 1;
      const active = steamTarget > 0 && mood === 'angry' && mt > 0.05;
      const op = active ? Math.sin(Math.min(1, phase * 1.25) * Math.PI) * 0.8 : 0;
      puff.material.opacity = f(puff.material.opacity, op, 12);
      if (puff.material.opacity > 0.02) anySteam = true;
      const baseX = 0.35 + i * 0.16 - (i % 2) * 0.06;
      puff.position.set(baseX + Math.sin(phase * 5 + i) * 0.12, 5.8 + phase * 1.0, 0.3);
      const sc = 0.64 + phase * 0.9;
      puff.scale.set(sc, sc, 1);
    });
    m.steam.visible = anySteam;

    // Cahaya tongkat & wand.
    const staffPulse = 0.76 + 0.16 * Math.sin(t * 4.2) + (partyDancing ? 0.12 : 0) + (mood === 'speaking' ? 0.08 : 0);
    m.staffGlow.material.opacity = staffPulse;
    const staffScale = 1.42 + 0.16 * Math.sin(t * 3.1) + (partyDancing ? 0.22 : 0);
    m.staffGlow.scale.set(staffScale, staffScale, 1);
    m.staffOrb.scale.setScalar(1 + 0.08 * Math.sin(t * 5.0));
    m.wandGlow.material.opacity = 0.7 + 0.22 * Math.sin(t * 6.1) + (mood === 'speaking' ? 0.1 : 0);
    m.wandTipMat.color.setHSL(0.12, 0.85, 0.78 + 0.12 * Math.sin(t * 7.2));

    // Posisi: rumah ↔ panggung Royal Ball.
    const stageLift = STAGE.top * stageEase;
    headmasterRoot.position.x = lerp(HEADMASTER_HOME.x, STAGE.x, stageEase);
    headmasterRoot.position.z = lerp(HEADMASTER_HOME.z, STAGE.z - 0.15, stageEase);
    headmasterRoot.position.y = stageLift + Math.sin(t * 1.65) * 0.032 + bodySway;
    headmasterRoot.scale.setScalar(lerp(HEADMASTER_HOME.scale, 0.96, stageEase));
    headmasterRoot.rotation.z = f(
      headmasterRoot.rotation.z,
      partyDancing ? Math.sin((celebration?.elapsed || 0) * partyBeatRate * 0.5 + 0.4) * (onStage ? 0.08 : 0.045) : mood === 'angry' ? Math.sin(t * 22) * 0.018 : 0,
      partyDancing ? 16 : 14,
    );
    headmasterRoot.rotation.y = f(
      headmasterRoot.rotation.y,
      lerp(HEADMASTER_HOME.rotY, 0, stageEase) +
        (mood === 'review' ? 0.05 : 0) +
        (partyDancing ? Math.sin((celebration?.elapsed || 0) * partyBeatRate * 0.5 + 0.8) * (onStage ? 0.4 : 0.24) : 0),
      partyDancing ? 16 : 6,
    );
    headmasterShadow.position.x = lerp(HEADMASTER_HOME.x + 0.05, STAGE.x, stageEase);
    headmasterShadow.position.z = lerp(HEADMASTER_HOME.z + 0.25, STAGE.z - 0.15, stageEase);
    headmasterShadow.position.y = 0.035 + (STAGE.top - 0.03) * stageEase;
    m.head.position.y = 2.78 + Math.sin(t * 1.65 + 0.4) * 0.015;
  }

  // ── Update penyihir (warga halaman & panggung) ─────────────────────────────
  function updateResidents(dt) {
    const t = state.time;
    const celebration = state.celebration;
    const stageEase = smoothstep(clamp(state.stage.blend, 0, 1));
    const stageOn = stageEase > 0.001 && celebration?.tier === 'ball';
    const spellOn = celebration?.tier === 'spell';
    const total = state.residents.size;
    let index = 0;

    for (const res of state.residents.values()) {
      const g = res.chibi.group;
      const townX = LOOP.cx + res.rx * Math.cos(res.t);
      const townZ = LOOP.cz + res.rz * Math.sin(res.t);
      const townDx = -res.rx * Math.sin(res.t);
      const townDz = res.rz * Math.cos(res.t);
      const townYaw = Math.atan2(townDx, townDz);

      if (stageOn) {
        const pose = stageRingPose(index, total, t * STAGE.speed + 0.6);
        const beat = t * 8.2 + res.bob * 0.7 + index * 0.42;
        const bounce = Math.abs(Math.sin(beat * 0.5)) * 0.22 * stageEase;
        g.position.set(
          lerp(townX, pose.x, stageEase),
          0.035 + (STAGE.top - 0.035) * stageEase + bounce,
          lerp(townZ, pose.z, stageEase),
        );
        g.rotation.y = lerpAngle(townYaw, pose.yaw + Math.sin(beat * 0.25) * 0.3, stageEase);
        danceSpell(res.chibi, beat, dt);
      } else if (spellOn) {
        const beat = t * 7.4 + res.bob * 0.8;
        g.position.set(townX, 0.035 + Math.abs(Math.sin(beat * 0.5)) * 0.24, townZ);
        g.rotation.y = dampAngle(g.rotation.y, Math.sin(beat * 0.25 + res.bob) * 0.55, 7, dt);
        danceSpell(res.chibi, beat, dt);
      } else {
        res.t += res.speed * dt;
        const x = LOOP.cx + res.rx * Math.cos(res.t);
        const z = LOOP.cz + res.rz * Math.sin(res.t);
        const dx = -res.rx * Math.sin(res.t);
        const dz = res.rz * Math.cos(res.t);
        const walkY = 0.035 + Math.abs(Math.sin(res.t * 11 + res.bob * 2)) * 0.035;
        g.position.x = x;
        g.position.z = z;
        g.position.y = damp(g.position.y, walkY, 10, dt);
        g.rotation.y = dampAngle(g.rotation.y, Math.atan2(dx, dz), 8, dt);
        animateWalk(res.chibi, res.t * 11 + res.bob * 2, 0.92);
      }

      if (res.fadeIn < 1) res.fadeIn = Math.min(1, res.fadeIn + dt * 3.5);
      updateLabelScale(res.chibi, g.position.z, lerp(0.86, 0.8, stageEase));
      animateAura(res.chibi, t, res.bob);
      index += 1;
    }
  }

  // ── Update pengunjung (entrant) ────────────────────────────────────────────
  function updateEntrant(dt) {
    const e = state.entrant;
    if (!e) return;
    const g = e.chibi.group;
    const t = state.time;
    const base = 1.02;

    if (e.state === 'runToGate') {
      e.t += dt;
      const u = clamp(e.t / e.dur, 0, 1);
      const eased = easeInOutCubic(u);
      const p = e.curve.getPointAt(eased);
      const tan = e.curve.getTangentAt(eased);
      g.position.set(p.x, p.y + Math.abs(Math.sin(u * Math.PI * 4)) * 0.05, p.z);
      g.rotation.y = Math.atan2(tan.x, tan.z);
      resetStudentPose(e.chibi, dt, 10);
      animateWalk(e.chibi, e.t * 15, 1);
      if (u >= 1) {
        e.state = 'waiting';
        e.t = 0;
        g.position.copy(SORT_SPOT);
        g.rotation.y = 0.08;
      }
    } else if (e.state === 'waiting') {
      e.t += dt;
      g.position.copy(SORT_SPOT);
      g.rotation.y = dampAngle(g.rotation.y, 0.08, 6, dt);
      resetStudentPose(e.chibi, dt, 10);
      e.chibi.parts.bodyGroup.position.y = Math.sin(t * 3.2) * 0.022 + Math.abs(Math.sin(t * 2.1)) * 0.018;
      e.chibi.parts.head.rotation.z = Math.sin(t * 1.8) * 0.04;
    } else if (e.state === 'walkIn') {
      // Berjalan/terbang magis menuju portal timnya lalu tersedot ke dalam pusaran.
      e.t += dt;
      const u = clamp(e.t / e.dur, 0, 1);
      const eased = easeInOutCubic(u);
      const p = e.curveIn.getPointAt(eased);
      const tan = e.curveIn.getTangentAt(eased);
      g.position.set(p.x, p.y, p.z);
      const horiz = Math.hypot(tan.x, tan.z);
      if (u < 0.82 && horiz > 0.05) g.rotation.y = dampAngle(g.rotation.y, Math.atan2(tan.x, tan.z), 10, dt);
      else g.rotation.y = dampAngle(g.rotation.y, 0.05, 8, dt);
      e.chibi.parts.shadow.visible = p.y < DAIS.topY + 0.25;
      animateWalk(e.chibi, e.t * 15, 0.85);
      if (!e.portalFxDone && u > 0.72) {
        e.portalFxDone = true;
        state.portalActive.team = e.sortedTeam;
        state.portalActive.life = Math.max(state.portalActive.life, 1.35);
        const fxColor = new THREE.Color(TEAM_SCENE[e.sortedTeam]?.portalAccent || '#ffffff').getHex();
        spawnGlowBurst(portal.center.clone(), fxColor, 12, 2.2, 0.46, 0.85, -0.2);
      }
      const shrink = u > 0.86 ? Math.max(0.06, 1 - (u - 0.86) / 0.14) : 1;
      g.scale.setScalar(base * shrink);
      if (u >= 1) {
        // Karakter sudah tersedot masuk: portal kembali ke warna & papan nama netral.
        setPortalTheme('neutral');
        state.portalActive.life = Math.min(state.portalActive.life, 0.35);
        promoteEntrant();
        removeEntrant();
        return;
      }
    } else if (e.state === 'rejectReturn') {
      e.t += dt;
      const u = clamp(e.t / e.dur, 0, 1);
      resetStudentPose(e.chibi, dt, 10);
      if (u < 0.2) {
        g.rotation.z = Math.sin(u * 46) * 0.05;
        g.position.y = SORT_SPOT.y - Math.sin((u / 0.2) * Math.PI) * 0.035;
        animateWalk(e.chibi, 0, 0);
      } else {
        const wu = (u - 0.2) / 0.8;
        const eased = easeInOutCubic(wu);
        const p = e.rejectCurve.getPointAt(eased);
        const tan = e.rejectCurve.getTangentAt(eased);
        g.position.set(p.x, p.y, p.z);
        g.rotation.y = Math.atan2(tan.x, tan.z);
        g.rotation.z = 0;
        animateWalk(e.chibi, e.t * 13, 0.8);
        e.chibi.parts.head.rotation.x = 0.22;
        if (u > 0.84) {
          const fade = 1 - (u - 0.84) / 0.16;
          g.scale.setScalar(base * Math.max(0.4, fade));
        }
      }
      if (u >= 1) {
        removeEntrant();
        return;
      }
    } else if (e.state === 'banished') {
      e.t += dt;
      e.chibi.parts.shadow.visible = false;
      const u = clamp(e.t / e.dur, 0, 1);
      e.launchVel.y -= 14 * dt;
      g.position.x += e.launchVel.x * dt;
      g.position.y += e.launchVel.y * dt;
      g.position.z += e.launchVel.z * dt;
      g.rotation.x += e.spin.x * dt;
      g.rotation.y += e.spin.y * dt;
      g.rotation.z += e.spin.z * dt;
      g.scale.setScalar(base * Math.max(0.3, 1 - u * 0.5));
      if (u >= 1) {
        removeEntrant();
        return;
      }
    }
    updateLabelScale(e.chibi, g.position.z);
    animateAura(e.chibi, t, 0);
  }

  // ── Update Sorting Hat & 6 portal tim ──────────────────────────────────────
  function updateSortingHat(dt) {
    const h = state.sortingHat;
    const t = state.time;
    if (h.mode === 'hidden') {
      h.scale = damp(h.scale, 0, 14, dt);
      if (h.scale < 0.015) sortingHat.visible = false;
      return;
    }
    sortingHat.visible = true;
    if (h.mode === 'active') {
      h.scale = damp(h.scale, 1.02, 9, dt);
      h.phase += dt * 2.2;
      sortingHat.position.set(SORT_HAT_POS.x + Math.sin(t * 0.9) * 0.05, SORT_HAT_POS.y + Math.sin(t * 2.2) * 0.1, SORT_HAT_POS.z);
      sortingHat.rotation.set(0.06, h.phase, Math.sin(t * 1.7) * 0.08);
      sortingHat.scale.setScalar(clamp(h.scale, 0.01, 1.2));
      if (sortingHat.userData.glow) sortingHat.userData.glow.material.opacity = 0.34 + 0.14 * Math.sin(t * 5.2);
    } else if (h.mode === 'vanish') {
      h.vanishT += dt;
      const k = clamp(1 - h.vanishT / 0.42, 0, 1);
      sortingHat.position.set(SORT_HAT_POS.x, SORT_HAT_POS.y + (1 - k) * 0.7, SORT_HAT_POS.z);
      sortingHat.rotation.y += dt * 18;
      sortingHat.scale.setScalar(Math.max(0.001, k * k * 1.08));
      if (k <= 0) {
        h.mode = 'hidden';
        h.scale = 0;
        sortingHat.visible = false;
      }
    }
  }

  function setPortalTheme(teamId) {
    const id = PORTAL_THEME_IDS.includes(teamId) ? teamId : 'neutral';
    state.portalTeam = id;
    portal.swirlMat.map = portalSwirlTextures[id];
    portal.swirlMat.needsUpdate = true;
    portal.labelMesh.material.map = portalLabelTextures[id];
    portal.labelMesh.material.needsUpdate = true;
  }

  const portalIdleLight = new THREE.Color(0xffc070);

  function updatePortals(dt) {
    const t = state.time;
    const pa = state.portalActive;
    if (pa.life > 0) pa.life = Math.max(0, pa.life - dt);

    // Warna portal di-blend halus menuju palet tim yang dipilih (netral saat idle).
    const targetPalette = portalPalette(state.portalTeam);
    const colorK = 1 - Math.exp(-4.8 * dt);
    portalColors.portal.lerp(targetPalette.portal, colorK);
    portalColors.deep.lerp(targetPalette.deep, colorK);
    portalColors.accent.lerp(targetPalette.accent, colorK);
    portal.backingMat.color.copy(portalColors.deep);
    portal.ringMatA.color.copy(portalColors.portal);
    portal.ringMatB.color.copy(portalColors.accent);
    portal.glowBackMat.color.copy(portalColors.portal);
    portal.glowFrontMat.color.copy(portalColors.accent);
    portal.trimMat.color.copy(portalColors.portal);
    portal.trimMat.emissive.copy(portalColors.portal);
    portal.accentMat.color.copy(portalColors.accent);
    portal.accentMat.emissive.copy(portalColors.accent);
    portal.orbiters.forEach((orb, i) => {
      orb.material.color.copy(i % 2 === 0 ? portalColors.accent : portalColors.portal);
    });

    // Animasi pusaran, cincin, glow, & orb portal tunggal.
    const activeTarget = pa.life > 0 ? clamp(pa.life / pa.maxLife, 0, 1) : 0;
    portal.intensity = damp(portal.intensity, activeTarget, activeTarget > portal.intensity ? 10 : 4.5, dt);
    const act = smoothstep(clamp(portal.intensity, 0, 1));
    const idlePulse = 0.5 + 0.5 * Math.sin(t * 2.2 + portal.phase);
    const idlePulse2 = 0.5 + 0.5 * Math.sin(t * 3.1 + portal.phase * 1.7);
    portal.swirl.rotation.z = t * (0.5 + act * 1.8) * portal.spinDir + portal.phase;
    const swirlScale = 1 + 0.03 * idlePulse + act * 0.075;
    portal.swirl.scale.set(swirlScale, swirlScale, 1);
    portal.swirlMat.opacity = clamp(0.8 + 0.12 * idlePulse + act * 0.22, 0, 1);
    portal.ringA.rotation.z = -t * 0.65 * portal.spinDir;
    portal.ringB.rotation.z = t * 1.05 * portal.spinDir;
    portal.ringMatA.opacity = clamp(0.62 + 0.22 * idlePulse + act * 0.3, 0, 1);
    portal.ringMatB.opacity = clamp(0.48 + 0.22 * idlePulse2 + act * 0.3, 0, 1);
    const ringScaleA = 1 + 0.02 * idlePulse + act * 0.055;
    portal.ringA.scale.set(ringScaleA, ringScaleA, 1);
    const ringScaleB = 1 + 0.04 * idlePulse2 + act * 0.09;
    portal.ringB.scale.set(ringScaleB, ringScaleB, 1);
    portal.glowBackMat.opacity = clamp(0.24 + 0.1 * idlePulse + act * 0.36, 0, 0.95);
    const gs = 7.0 + idlePulse * 0.5 + act * 2.4;
    portal.glowBack.scale.set(gs, gs, 1);
    portal.glowFrontMat.opacity = clamp(0.2 + 0.1 * idlePulse2 + act * 0.36, 0, 0.9);
    const fs = 4.2 + idlePulse2 * 0.35 + act * 1.4;
    portal.glowFront.scale.set(fs, fs, 1);
    const labelPop = 1 + act * 0.035;
    portal.labelMesh.scale.set(labelPop, labelPop, 1);
    portal.labelMesh.material.opacity = 0.92 + 0.08 * idlePulse;
    portal.orbiters.forEach((orb, i) => {
      const speed = (0.85 + i * 0.35 + act * 1.9) * portal.spinDir;
      const ang = t * speed + portal.phase + i * 2.1;
      const r = 0.8 + i * 0.3 + act * 0.22;
      orb.position.set(Math.cos(ang) * r, PORTAL_GEOM.springY + Math.sin(ang * 1.3) * r, 0.8);
      const os = 0.46 + 0.12 * Math.sin(t * 4 + i * 2 + portal.phase) + act * 0.2;
      orb.scale.set(os, os, 1);
      orb.material.opacity = clamp(0.6 + 0.25 * Math.sin(t * 5 + i + portal.phase) + act * 0.2, 0.2, 1);
    });

    // Aksen emas Piala Asrama (opsional, jika state.houseCup diisi): pemimpin minggu/bulan berjalan.
    const cup = state.houseCup || {};
    const hasChampion = Boolean(cup.weekLeader || cup.monthLeader);
    if (portal.champion?.group) {
      portal.champion.group.visible = hasChampion;
      if (hasChampion) {
        const goldPulse = 0.5 + 0.5 * Math.sin(t * 3.4 + portal.phase);
        portal.champion.ringMat.opacity = 0.55 + 0.3 * goldPulse;
        portal.champion.glowMat.opacity = (cup.weekLeader ? 0.42 : 0.28) + 0.18 * goldPulse;
        const cgs = 8.0 + 0.5 * goldPulse;
        portal.champion.glow.scale.set(cgs, cgs, 1);
      }
    }
    // Dais & rune berdenyut.
    const daisPulse = 0.5 + 0.5 * Math.sin(t * 3.1);
    daisRuneMat.opacity = 0.55 + 0.28 * daisPulse + (state.celebration ? 0.12 : 0);
    daisRuneOuter.rotation.z = t * 0.35;
    daisRuneInner.rotation.z = -t * 0.55;
    daisGlowMat.opacity = 0.22 + 0.12 * daisPulse + (state.celebration ? 0.12 : 0);

    if (state.gateFlash > 0) state.gateFlash = Math.max(0, state.gateFlash - dt * 1.45);

    // Berkas cahaya dari portal tim yang aktif.
    const beam = state.houseBeam;
    if (beam.life > 0) {
      beam.life = Math.max(0, beam.life - dt);
      const k = beam.life / beam.maxLife;
      const fadeIn = Math.min(1, (1 - k) * 5);
      houseBeam.visible = true;
      houseBeamMat.color.copy(beam.color);
      houseBeamMat.opacity = fadeIn * k * 0.26;
      const s = 1 + (1 - k) * 0.16;
      houseBeam.scale.set(s * 1.5, 0.62, s * 1.5);
    } else if (houseBeam.visible) {
      houseBeam.visible = false;
    }

    // Warna & intensitas lampu utama mengikuti suasana.
    const inBallStage = state.celebration?.tier === 'ball' && (state.stage.target === 1 || state.stage.blend > 0.02);
    portalIdleLight.copy(portalColors.portal).lerp(gateIdleColor, 0.42);
    gateLight.color.lerp(inBallStage ? courtBallColorA : portalIdleLight, 1 - Math.exp(-3.2 * dt));
    let intensity = GATE_LIGHT_IDLE * (0.9 + 0.1 * Math.sin(t * 2.1)) + state.gateFlash * 11;
    if (beam.life > 0) {
      gateLight.color.lerp(beam.color, 1 - Math.exp(-6 * dt));
      intensity += beam.life * 8;
    }
    if (inBallStage) intensity += 22;
    if (state.darkAlarm) {
      const blink = (Math.sin(state.alarmT * 13) + 1) * 0.5;
      gateLight.color.copy(blink > 0.5 ? gateAlarmColorA : gateAlarmColorB);
      intensity = 48 + blink * 34;
    }
    gateLight.intensity = intensity;

    courtLight.color.lerp(inBallStage ? (Math.sin(t * 2.4) > 0 ? courtBallColorA : courtBallColorB) : courtIdleColor, 1 - Math.exp(-2.8 * dt));
    courtLight.intensity = 32 + (inBallStage ? 22 : 0) + (state.celebration?.tier === 'spell' ? 6 * Math.abs(Math.sin(t * 3.2)) : 0);
  }

  function updateAmbient(dt) {
    const t = state.time;
    // Jam tema: malam (18.00–06.00) ↔ pagi (06.00–18.00), mengikuti jam lokal atau ?time=pagi|malam.
    if (t >= owlClock.nextCheck) {
      owlClock.nextCheck = t + 12;
      owlClock.mode = resolveOwlMode();
    }
    const dayTarget = owlClock.mode === 'day' ? 1 : 0;
    owlClock.blend = damp(owlClock.blend, dayTarget, 3.2, dt);
    if (Math.abs(owlClock.blend - dayTarget) < 0.003) owlClock.blend = dayTarget;
    const owlSleep = owlClock.blend;
    const themeBlend = smoothstep(clamp(owlSleep, 0, 1));

    // Terapkan tema pagi ↔ malam: langit, kabut, bintang, bulan ↔ matahari, awan, dan lampu utama.
    sky.draw(themeBlend);
    scene.fog.color.lerpColors(THEME.fogNight, THEME.fogDay, themeBlend);
    starUniforms.uTime.value = t;
    starUniforms.uFade.value = 1 - themeBlend;
    stars.visible = themeBlend < 0.98;
    moonGroup.position.y = 10.9 + Math.sin(t * 0.25) * 0.16;
    // Bulan benar-benar hilang saat tema pagi (bukan sekadar mengecil).
    moonGroup.visible = themeBlend < 0.02;
    moonGroup.scale.setScalar(Math.max(0.001, 1 - themeBlend));
    sunGroup.position.y = 11.7 + Math.sin(t * 0.21 + 1.2) * 0.14;
    sunGroup.visible = themeBlend > 0.005;
    sunGroup.scale.setScalar(Math.max(0.001, themeBlend));
    sunRays.rotation.z = t * 0.16;
    sunHalo1.material.opacity = 0.55 + 0.12 * Math.sin(t * 1.9);
    sunHalo2.material.opacity = 0.26 + 0.07 * Math.sin(t * 1.3 + 0.8);
    hemiLight.color.lerpColors(THEME.hemiSkyNight, THEME.hemiSkyDay, themeBlend);
    hemiLight.groundColor.lerpColors(THEME.hemiGroundNight, THEME.hemiGroundDay, themeBlend);
    hemiLight.intensity = lerp(1.02, 1.42, themeBlend);
    moonKey.color.lerpColors(THEME.keyNight, THEME.keyDay, themeBlend);
    moonKey.intensity = lerp(1.95, 2.55, themeBlend);

    for (const c of clouds) {
      c.position.x = c.userData.baseX + Math.sin(t * 0.045 * c.userData.speed + c.userData.baseX) * 2.4;
      c.material.color.lerpColors(c.userData.nightCol, c.userData.dayCol, themeBlend);
      c.material.opacity = lerp(c.userData.baseOp, c.userData.dayOp, themeBlend);
    }

    // Ghoul-ghoul melayang seperti hantu (tanpa sapu): hanya muncul saat tema malam;
    // saat pagi mereka memudar & menghilang, digantikan penyihir yang terbang menaiki sapu.
    const ghoulFade = ghoulsEnabled ? 1 - smoothstep(clamp((themeBlend - 0.12) / 0.38, 0, 1)) : 0;
    for (const gh of ghouls) {
      const p = gh.path;
      const ghoulVisible = ghoulFade > 0.02;
      gh.group.visible = ghoulVisible;
      gh.group.scale.setScalar(gh.baseScale * Math.max(0.001, ghoulFade));
      if (!ghoulVisible) continue;
      const a = t * p.speed + p.phase;
      const x = p.cx + Math.cos(a) * p.rx;
      const z = p.cz + Math.sin(a) * p.rz;
      const bob = Math.sin(t * 1.35 + p.phase * 1.7);
      const y = p.y + bob * 0.28 + Math.sin(t * 0.7 + p.phase) * 0.08;
      const dx = -Math.sin(a) * p.rx * p.speed;
      const dz = Math.cos(a) * p.rz * p.speed;
      const ghost = gh.group.userData.ghost;
      gh.group.position.set(x, y, z);
      gh.group.rotation.set(
        0.05 + Math.sin(t * 1.05 + p.phase) * 0.06,
        Math.atan2(dx, dz) + Math.sin(t * 0.55 + p.phase) * 0.16,
        Math.sin(t * 0.9 + p.phase * 1.3) * 0.09,
      );
      ghost.tail.rotation.set(0.14 + Math.sin(t * 1.5 + p.phase) * 0.2, 0, Math.sin(t * 1.1 + p.phase * 1.4) * 0.2);
      for (const arm of ghost.arms) {
        const side = arm.userData.side;
        const swing = Math.sin(t * 1.8 + p.phase + (side > 0 ? 0.6 : 0));
        arm.rotation.set(-1.1 + swing * 0.16, 0, side * (0.5 + swing * 0.1));
      }
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.3 + p.phase);
      ghost.aura.material.opacity = 0.12 + 0.08 * pulse;
      const auraScale = 2.05 + pulse * 0.22;
      ghost.aura.scale.set(auraScale, auraScale, 1);
      ghost.eyeGlow.material.opacity = 0.4 + 0.22 * pulse;
      ghost.tailGlow.material.opacity = 0.18 + 0.16 * (1 - pulse);
      const tailScale = 0.9 + pulse * 0.25;
      ghost.tailGlow.scale.set(tailScale, tailScale, 1);
    }

    // Penyihir menaiki sapu terbang di langit pagi (muncul saat pagi, hilang saat malam).
    const broomFade = broomRidersEnabled ? smoothstep(clamp((themeBlend - 0.25) / 0.35, 0, 1)) : 0;
    for (const br of broomRiders) {
      const p = br.path;
      const riderVisible = broomFade > 0.02;
      br.group.visible = riderVisible;
      if (!riderVisible) continue;
      const a = t * p.speed + p.phase;
      const x = p.cx + Math.cos(a) * p.rx;
      const z = p.cz + Math.sin(a) * p.rz;
      const y = p.y + Math.sin(t * 1.6 + p.phase) * 0.25 + Math.sin(t * 0.7 + p.phase * 2) * 0.08;
      const dx = -Math.sin(a) * p.rx * p.speed;
      const dz = Math.cos(a) * p.rz * p.speed;
      br.group.position.set(x, y, z);
      br.group.rotation.set(
        Math.sin(t * 1.4 + p.phase) * 0.07,
        Math.atan2(-dz, dx) + Math.sin(t * 0.5 + p.phase) * 0.05,
        -Math.sign(p.speed) * 0.2 + Math.sin(t * 1.8 + p.phase) * 0.06,
      );
      br.group.scale.setScalar(br.baseScale * broomFade);
    }

    // Burung hantu nocturnal di kayu T: malam (18.00–06.00) melek & menoleh; pagi/siang (06.00–18.00) tidur dengan Zzz melayang.
    for (const o of owls) {
      const p = o.perch;
      const ph = o.phase;
      const breath = Math.sin(t * (1.55 + owlSleep * 0.35) + ph);
      const lift = (0.008 + 0.012 * owlSleep) * breath;
      const x = p.x;
      const y = p.y + lift;
      const z = p.z;
      o.group.position.set(x, y, z);
      // Tubuh: saat melek sesekali mengembangkan sayap sedikit; saat tidur lebih membungkuk.
      o.group.rotation.set(
        0.08 * owlSleep + 0.02 * breath * owlSleep,
        p.yaw + Math.sin(t * 0.35 + ph) * 0.05 * (1 - owlSleep),
        Math.sin(t * 0.5 + ph) * 0.02 * (1 - owlSleep) + 0.03 * breath * owlSleep,
      );
      // Sayap selalu terlipat rapi di samping tubuh (burung hantu ini tidak terbang).
      const shuffle =
        owlSleep < 0.5 ? Math.pow(Math.max(0, Math.sin(t * 0.8 + ph)), 12) * (1 - owlSleep) : 0;
      const foldZ = 0.6 + shuffle * 0.2;
      const wrapY = 0.66 - shuffle * 0.16;
      o.wingL.rotation.set(-0.1 - shuffle * 0.06, wrapY, foldZ);
      o.wingR.rotation.set(-0.1 - shuffle * 0.06, -wrapY, -foldZ);
      o.wingL.scale.set(0.46 + shuffle * 0.08, 1, 0.9);
      o.wingR.scale.set(0.46 + shuffle * 0.08, 1, 0.9);
      // Kepala: melek = menoleh penasaran kiri-kanan; tidur = menunduk miring.
      const awakeYaw = Math.sin(t * 0.62 + ph) * 0.5 + Math.sin(t * 1.45 + ph * 1.7) * 0.09;
      const awakeTilt = Math.sin(t * 0.43 + 0.6) * 0.16;
      o.head.rotation.set(
        0.27 * owlSleep + breath * 0.02 * owlSleep + Math.sin(t * 0.9 + ph) * 0.025 * (1 - owlSleep),
        awakeYaw * (1 - owlSleep) + Math.sin(t * 0.3 + ph) * 0.05 * owlSleep,
        awakeTilt * (1 - owlSleep) + 0.2 * owlSleep,
      );
      // Mata: melek dengan kedip sesekali saat malam; terpejam penuh saat tidur.
      const blinkT = (t + 0.4) % 3.8;
      const blinking = owlSleep < 0.5 && (blinkT < 0.13 || (blinkT > 0.27 && blinkT < 0.37));
      const eyesClosed = owlSleep >= 0.5 || blinking;
      o.eyesOpen.visible = !eyesClosed;
      o.eyesClosed.visible = eyesClosed;
      // Zzzz melayang naik & bergoyang dari kepala burung hantu yang tidur.
      const showZzz = owlDebug.visible && owlSleep > 0.02;
      const headY = y + 0.36 * o.scale;
      for (let k = 0; k < o.zzz.length; k += 1) {
        const zs = o.zzz[k];
        if (!showZzz) {
          zs.visible = false;
          continue;
        }
        const u = (t * 0.34 + k / o.zzz.length + ph) % 1;
        const sway = Math.sin(u * 6.0 + k * 1.7 + ph) * 0.07;
        zs.visible = true;
        zs.position.set(x + 0.05 + u * 0.42 + sway, headY + 0.06 + u * 1.0, z + 0.3);
        const size = (0.21 + u * 0.28) * (0.84 + o.scale * 0.16);
        zs.scale.set(size, size, 1);
        zs.material.opacity = clamp(Math.sin(Math.PI * u) * 1.25, 0, 0.96) * owlSleep;
      }
    }

    // Kucing di tembok & halaman.
    const wc = wallCat.userData;
    wc.head.rotation.y = Math.sin(t * 0.6 + 0.4) * 0.45 + 0.25;
    wc.head.rotation.z = Math.sin(t * 0.4) * 0.08;
    wc.tail.rotation.z = Math.sin(t * 1.8) * 0.42;
    wc.tail2.rotation.z = Math.sin(t * 2.2 + 0.7) * 0.5;
    const cc = courtCat.userData;
    const ca = t * 0.34;
    const cxp = 1.65 + Math.sin(ca) * 0.62;
    const czp = 1.15 + Math.cos(ca) * 0.22;
    courtCat.position.set(cxp, 0.03 + Math.abs(Math.sin(t * 6.2)) * 0.022, czp);
    courtCat.rotation.y = Math.atan2(Math.cos(ca) * 0.62, -Math.sin(ca) * 0.22);
    cc.head.rotation.y = Math.sin(t * 1.1) * 0.3;
    cc.tail.rotation.z = Math.sin(t * 2.4 + 1) * 0.5;
    cc.tail2.rotation.z = Math.sin(t * 2.9) * 0.55;

    // Kodok melompat sesekali.
    for (const toad of toads) {
      const baseScale = toad.userData.baseScale || 1;
      const cycle = ((t + toad.userData.phase) % 2.9) / 2.9;
      if (cycle < 0.22) {
        const u = cycle / 0.22;
        const lift = Math.sin(u * Math.PI);
        toad.position.y = toad.userData.baseY + lift * 0.36;
        toad.scale.set(baseScale * (1 + 0.06 * lift), baseScale * (1 - 0.1 * lift), baseScale);
      } else {
        toad.position.y = toad.userData.baseY;
        toad.scale.setScalar(baseScale);
      }
    }

    // Rusa patronus perak melompat di langit kiri, di bawah bulan.
    const pa = t * 0.62;
    const pScale = 1.16;
    patronusRoot.scale.setScalar(pScale);
    patronusRoot.position.set(-9.8 + Math.sin(pa) * 0.85, 4.85 + Math.abs(Math.sin(t * 1.9)) * 0.6, -2.9 + Math.cos(pa) * 0.32);
    patronusRoot.rotation.set(0.04 * Math.sin(t * 1.9), -0.9 + Math.sin(pa) * 0.3, Math.sin(t * 1.9 + 0.5) * 0.09);
    patronusGlow.material.opacity = 0.13 + 0.04 * Math.sin(t * 2.6);

    // Lilin melayang.
    for (const candle of floatingCandles) {
      candle.position.y = candle.userData.baseY + Math.sin(t * candle.userData.speed + candle.userData.phase) * 0.17;
      candle.rotation.y += dt * 0.25;
      if (candle.userData.glow) candle.userData.glow.material.opacity = 0.52 + 0.2 * Math.sin(t * 4.2 + candle.userData.phase);
    }

    // Debu sihir.
    const posAttr = moteGeo.attributes.position;
    for (let i = 0; i < MOTE_COUNT; i += 1) {
      const ph = motePhase[i];
      posAttr.array[i * 3] = moteBase[i * 3] + Math.sin(t * 0.34 + ph) * 0.48;
      posAttr.array[i * 3 + 1] = moteBase[i * 3 + 1] + Math.sin(t * 0.62 + ph * 1.3) * 0.36;
      posAttr.array[i * 3 + 2] = moteBase[i * 3 + 2] + Math.cos(t * 0.29 + ph) * 0.38;
    }
    posAttr.needsUpdate = true;
    moteMat.opacity = 0.78 + 0.12 * Math.sin(t * 1.6) + (state.celebration ? 0.1 : 0);
  }

  // ── Kontrol presentasi (dipanggil overlay.js) ──────────────────────────────
  function resetPerformance() {
    state.darkAlarm = false;
    state.alarmT = 0;
    state.shake = 0;
    state.gateFlash = 0;
    state.talking = false;
    state.talkTime = 0;
    state.portalActive.team = null;
    state.portalActive.life = 0;
    setPortalTheme('neutral');
    state.houseBeam.life = 0;
    houseBeam.visible = false;
    state.camMode = 'wide';
  }

  function beginReview(decision) {
    clearFx();
    resetPerformance();
    state.headmasterMood = 'review';
    state.moodSince = 0;
    state.sortingHat.visible = true;
    state.sortingHat.mode = 'active';
    state.sortingHat.scale = 0.02;
    state.sortingHat.phase = 0;
    state.sortingHat.vanishT = 0;
    syncCitizens(state.lastCitizens);
    spawnEntrant(decision);
  }

  function beginSpeaking() {
    state.headmasterMood = 'speaking';
    state.moodSince = 0;
    state.talking = true;
    state.talkTime = 0;
    state.camMode = 'closeup';
  }

  function reveal(decision, stateSnapshot) {
    const citizens = stateSnapshot?.citizens ?? state.lastCitizens;
    state.lastCitizens = Array.isArray(citizens) ? citizens : state.lastCitizens;
    const kind = decision.decision;
    const teamId = kind === 'allow' && TEAM_SCENE[decision.team] ? decision.team : decision.vip ? 'royal' : 'gryffindor';
    const skipId = kind === 'allow' ? decision.id : null;
    state.resetRequested = false;
    state.skippedEntrantId = skipId;

    const e = state.entrant;
    state.headmasterMood = ['happy', 'angry', 'bored'].includes(decision.mood)
      ? decision.mood
      : kind === 'allow'
        ? 'happy'
        : kind === 'ban'
          ? 'angry'
          : 'bored';
    state.moodSince = 0;
    state.talking = false;
    state.camMode = 'wide';
    if (state.sortingHat.mode === 'active') {
      state.sortingHat.mode = 'vanish';
      state.sortingHat.vanishT = 0;
    }

    if (kind === 'allow') {
      const team = TEAM_SCENE[teamId] || TEAM_SCENE.gryffindor;
      state.portalActive.team = teamId;
      state.portalActive.life = state.portalActive.maxLife;
      setPortalTheme(teamId);
      state.gateFlash = 1;
      const beamColor = team.portal;
      state.houseBeam.life = state.houseBeam.maxLife;
      state.houseBeam.color.set(beamColor);
      houseBeamMat.color.set(beamColor);
      houseBeam.position.set(portal.center.x, portal.center.y + 0.9, portal.center.z + 0.2);
      const burstOrigin = portal.center.clone();
      spawnConfetti(teamId, 1, portal.center);
      spawnGlowBurst(burstOrigin, new THREE.Color(team.portal).getHex(), 14, 2.9, 0.55, 1.15, -0.35);
      spawnGlowBurst(burstOrigin, new THREE.Color(team.portalAccent).getHex(), 9, 2.2, 0.42, 0.95, -0.3);
      spawnPuffs(new THREE.Vector3(portal.center.x, portal.center.y - 0.35, portal.center.z + 0.3), 5, 0.8, 0xe2e8ff);
      if (e) {
        replaceEntrantLook(e, teamId, teamId === 'royal' || Boolean(decision.vip));
        e.sortedTeam = teamId;
        e.state = 'walkIn';
        e.t = 0;
        e.portalFxDone = false;
        // Terbang melengkung naik dari panggung Sortir lalu tersedot ke pusaran portal tunggal.
        e.dur = 1.95;
        const start = e.chibi.group.position.clone();
        const px = portal.center.x;
        const py = portal.center.y;
        const pz = portal.center.z;
        e.curveIn = new THREE.CatmullRomCurve3([
          start.clone(),
          new THREE.Vector3(start.x - 0.5, lerp(start.y, py, 0.34), start.z - 0.3),
          new THREE.Vector3(px - 0.32, py - 0.5, 1.75),
          new THREE.Vector3(px, py, pz + 0.3),
          new THREE.Vector3(px, py, pz - 0.05),
        ]);
        e.pendingResident = {
          id: decision.id,
          username: decision.username,
          initial: decision.initial || '★',
          color: decision.color || team.color,
          team: teamId,
          teamLabel: team.label,
          teamColor: team.color,
          teamAccent: team.accent,
          teamKind: team.kind,
          teamEmblem: decision.teamEmblem || null,
          vip: teamId === 'royal' || Boolean(decision.vip),
        };
      }
      syncCitizens(state.lastCitizens, { skipId });
    } else if (kind === 'reject') {
      state.shake = 0.13;
      state.portalActive.life = 0;
      setPortalTheme('neutral');
      spawnPuffs(new THREE.Vector3(SORT_SPOT.x, SORT_SPOT.y + 0.15, SORT_SPOT.z + 0.1), 12, 1.0);
      if (e) {
        e.state = 'rejectReturn';
        e.t = 0;
        e.dur = 1.55;
        const start = e.chibi.group.position.clone();
        e.rejectCurve = new THREE.CatmullRomCurve3([
          start,
          new THREE.Vector3(1.5, 0.14, 3.2),
          new THREE.Vector3(2.95, 0.035, 4.35),
          new THREE.Vector3(4.45, 0.035, 5.55),
          new THREE.Vector3(5.5, 0.035, 6.3),
        ]);
      }
      syncCitizens(state.lastCitizens);
    } else {
      state.shake = 0.55;
      state.darkAlarm = true;
      state.alarmT = 0;
      // Kutukan Death Eaters: portal berubah ungu–hijau & petir menyambar dari lengkungan.
      state.portalActive.team = 'death';
      state.portalActive.life = 1.2;
      setPortalTheme('death');
      const entrantPos = e ? e.chibi.group.position.clone() : SORT_SPOT.clone();
      const target = new THREE.Vector3(entrantPos.x, entrantPos.y + 1.35, entrantPos.z);
      spawnLightning(new THREE.Vector3(0.5, 5.9, 0.8), target, 0xb06bff, 0x8dff77);
      spawnLightning(new THREE.Vector3(-1.6, 4.5, 0.9), target, 0x7a3fff, 0x8dff77);
      spawnLightning(new THREE.Vector3(2.6, 4.5, 0.9), target, 0xb06bff, 0x8dff77);
      spawnPuffs(new THREE.Vector3(entrantPos.x, entrantPos.y + 0.15, entrantPos.z), 12, 1.0, 0x9b8fd8);
      if (e) {
        e.state = 'banished';
        e.t = 0;
        e.dur = 1.45;
        e.launchVel.set(rand(1.8, 2.8), rand(5.2, 6.2), rand(2.2, 3.2));
        e.spin.set(rand(-5, 5), rand(-7, 7), rand(-6, 6));
      }
      syncCitizens(state.lastCitizens);
    }
  }

  function goIdle() {
    state.headmasterMood = 'idle';
    state.moodSince = 0;
    state.talking = false;
    state.camMode = 'wide';
    state.shake = 0;
    state.darkAlarm = false;
    state.alarmT = 0;
    state.gateFlash = Math.min(state.gateFlash, 0.15);
    if (state.sortingHat.mode === 'active') {
      state.sortingHat.mode = 'vanish';
      state.sortingHat.vanishT = 0;
    }
    if (state.entrant) {
      // Kalau presentasi dipotong (mis. pesta datang) saat pengunjung masih berjalan, hapus dulu;
      // overlay akan memanggil setCitizens(state) sehingga penyihir yang sudah diterima tetap muncul.
      removeEntrant();
    }
    state.houseBeam.life = Math.min(state.houseBeam.life, 0.3);
    state.portalActive.life = 0;
    state.portalActive.team = null;
    setPortalTheme('neutral');
  }

  // ── Loop render ────────────────────────────────────────────────────────────
  let lastTime = performance.now();
  let running = true;
  const introStart = performance.now();

  function render(now) {
    if (!running) return;
    requestAnimationFrame(render);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    state.time += dt;
    const t = state.time;

    if (state.darkAlarm) state.alarmT += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 1.35);

    updateCelebration(dt);
    updateDuel(dt);
    updatePortals(dt);
    updateHeadmaster(dt);
    updateResidents(dt);
    updateEntrant(dt);
    updateSortingHat(dt);
    updateAmbient(dt);
    updateFx(dt);

    // Kamera: wide ↔ close-up wajah Kepala Hogwarts ↔ panggung Royal Ball.
    state.camBlend = damp(state.camBlend, state.camMode === 'closeup' ? 1 : 0, state.camMode === 'closeup' ? 3.2 : 4.2, dt);
    const camB = smoothstep(clamp(state.camBlend, 0, 1));
    const intro = clamp((now - introStart) / 2800, 0, 1);
    const wideZ = CAM_BASE.z + (preview ? 0 : (1 - easeOutCubic(intro)) * 0.9);
    const swayX = Math.sin(t * 0.22) * 0.16 * (1 - camB * 0.8);
    const swayY = Math.sin(t * 0.33) * 0.06 * (1 - camB * 0.8);
    const partyBounce = state.celebration
      ? Math.sin(t * (state.celebration.tier === 'ball' ? 8.2 : 7.2)) * 0.022 * (1 - camB)
      : 0;
    wideCamPos.set(CAM_BASE.x + swayX, CAM_BASE.y + swayY + partyBounce, wideZ);
    wideCamTarget.set(CAM_TARGET.x + swayX * 0.18, CAM_TARGET.y, CAM_TARGET.z);

    closeCamPos.set(
      CAM_CLOSE_POS.x + Math.sin(t * 0.55) * 0.035,
      CAM_CLOSE_POS.y + Math.sin(t * 0.8) * 0.025,
      CAM_CLOSE_POS.z - Math.min(0.42, state.talkTime * 0.055),
    );
    closeCamTarget.copy(CAM_CLOSE_TARGET);
    mixCamPos.lerpVectors(wideCamPos, closeCamPos, camB);
    mixCamTarget.lerpVectors(wideCamTarget, closeCamTarget, camB);

    const stageE = smoothstep(clamp(state.stage.blend, 0, 1));
    if (stageE > 0.0001) {
      const beat = t * 8.2;
      stageCamPos.set(
        STAGE_CAM_POS.x + Math.sin(t * 0.5) * 0.05,
        STAGE_CAM_POS.y + Math.sin(t * 0.8) * 0.04 + Math.sin(beat) * 0.03,
        STAGE_CAM_POS.z,
      );
      stageCamTarget.set(STAGE_CAM_TARGET.x, STAGE_CAM_TARGET.y + Math.sin(t * 1.3) * 0.03, STAGE_CAM_TARGET.z);
      mixCamPos.lerp(stageCamPos, stageE);
      mixCamTarget.lerp(stageCamTarget, stageE);
    }

    // Layout portrait HUD-kanan (?hud=right): geser kamera + target ke kanan agar subjek utama
    // muncul di kolom kiri. Mode HUD-atas (default) tidak digeser (3D tampil di lebar penuh).
    if (PORTRAIT && !PORTRAIT_TOP) {
      const focus = Math.max(camB, stageE);
      const shiftFactor = 0.26 + 0.07 * focus;
      const dist = Math.hypot(mixCamTarget.x - mixCamPos.x, mixCamTarget.y - mixCamPos.y, mixCamTarget.z - mixCamPos.z);
      const halfW = Math.tan((CAM_FOV * Math.PI) / 360) * CAM_ASPECT * dist;
      const shift = halfW * shiftFactor;
      mixCamPos.x += shift;
      mixCamTarget.x += shift;
    }

    const shakeAmt = state.shake;
    const sx = (Math.random() - 0.5) * shakeAmt * 0.9;
    const sy = (Math.random() - 0.5) * shakeAmt * 0.65;
    camera.position.set(mixCamPos.x + sx, mixCamPos.y + sy, mixCamPos.z);
    camera.lookAt(mixCamTarget.x + sx * 0.5, mixCamTarget.y + sy * 0.5, mixCamTarget.z);

    renderer.render(scene, camera);
  }
  void lastTime;
  requestAnimationFrame(render);

  // Pastikan semua toad menyimpan skala dasar untuk animasi lompat.
  // (dilakukan setelah objek dibuat, sebelum frame pertama)

  return {
    beginReview,
    beginSpeaking,
    reveal,
    goIdle,
    startCelebration,
    stopCelebration,
    isCelebrationStageActive() {
      return state.stage.target === 1 || state.stage.blend > 0.001;
    },
    isCelebrationActive() {
      return Boolean(state.celebration);
    },
    startDuel,
    stopDuel,
    isDuelActive() {
      return Boolean(state.duel);
    },
    getDuelState() {
      const d = state.duel;
      if (!d) return null;
      return {
        phase: d.phase,
        elapsed: d.elapsed,
        duration: d.duration,
        winnerAt: d.winnerAt,
        winner: d.winner,
        ending: Boolean(d.ending),
      };
    },
    playGiftEffect,
    castPatronus,
    syncCitizens,
    setCitizens(citizens, opts = {}) {
      syncCitizens(citizens, opts);
    },
    /** Ringkasan Piala Asrama untuk aksen emas portal (pemimpin minggu/bulan berjalan). */
    setHouseCup(summary = {}) {
      state.houseCup.weekLeader = TEAM_IDS.includes(summary?.weekLeader) ? summary.weekLeader : null;
      state.houseCup.monthLeader = TEAM_IDS.includes(summary?.monthLeader) ? summary.monthLeader : null;
    },
    /** Ganti tema pagi/siang ↔ malam secara live dari control room (null = otomatis ikut jam). */
    setThemeOverride(mode) {
      return applyThemeOverride(mode);
    },
    probe(nx, ny) {
      const ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(nx, ny), camera);
      return ray.intersectObjects(scene.children, true).slice(0, 6).map((h) => ({
        type: h.object.type,
        geo: h.object.geometry?.type,
        color: h.object.material?.color ? `#${h.object.material.color.getHexString()}` : null,
        pos: h.object.getWorldPosition(new THREE.Vector3()).toArray().map((v) => Number(v.toFixed(2))),
        parentPos: h.object.parent ? h.object.parent.getWorldPosition(new THREE.Vector3()).toArray().map((v) => Number(v.toFixed(2))) : null,
        parentName: h.object.parent?.name || null,
        dist: Number(h.distance.toFixed(2)),
      }));
    },
    setDebugVisible(name, visible) {
      if (name === 'moon') moonGroup.visible = visible;
      else if (name === 'patronus') patronusRoot.visible = visible;
      else if (name === 'clouds') clouds.forEach((c) => { c.visible = visible; });
      else if (name === 'ghouls') {
        ghoulsEnabled = visible;
        ghouls.forEach((g) => { g.group.visible = visible; });
      }
      else if (name === 'broomRiders') {
        broomRidersEnabled = visible;
        broomRiders.forEach((r) => { r.group.visible = visible; });
      }
      else if (name === 'owls') {
        owlDebug.visible = visible;
        owls.forEach((o) => {
          o.group.visible = visible;
          if (!visible) o.zzz.forEach((z) => { z.visible = false; });
        });
      }
      else if (name === 'candles') candleRoot.visible = visible;
      else if (name === 'dais') { daisRuneOuter.visible = visible; daisRuneInner.visible = visible; daisGlow.visible = visible; }
      else if (name === 'castle') castleRoot.visible = visible;
    },
    getTheme() {
      return owlClock.mode === 'day' ? 'pagi' : 'malam';
    },
    debug() {
      const e = state.entrant;
      const party = state.celebration;
      const guest = state.partyGuest;
      const ease = smoothstep(clamp(state.stage.blend, 0, 1));
      const projectPoint = (vector) => {
        const p = vector.clone().project(camera);
        const pw = PORTRAIT ? 1080 : 1920;
        const ph = PORTRAIT ? 1920 : 1080;
        return {
          x: Math.round((p.x * 0.5 + 0.5) * pw),
          y: Math.round((-p.y * 0.5 + 0.5) * ph),
          onScreen: p.x >= -1 && p.x <= 1 && p.y >= -1 && p.y <= 1 && p.z < 1,
        };
      };
      return {
        layout: PORTRAIT ? 'portrait' : 'landscape',
        hudLayout: PORTRAIT_TOP ? 'top' : 'right',
        viewport: { width: PORTRAIT ? 1080 : 1920, height: PORTRAIT ? 1920 : 1080 },
        houseCup: {
          weekLeader: state.houseCup.weekLeader,
          monthLeader: state.houseCup.monthLeader,
          goldPortals: [...new Set([state.houseCup.weekLeader, state.houseCup.monthLeader].filter(Boolean))],
          goldVisible: Boolean(portals.gryffindor?.champion?.group?.visible),
          crowns: 0,
        },
        projected: {
          moon: projectPoint(moonGroup.position),
          sun: projectPoint(sunGroup.position),
          sign: projectPoint(new THREE.Vector3(FACADE.cx, signY, signZ + 0.14)),
          headmasterFace: projectPoint(new THREE.Vector3(headmasterRoot.position.x, 3.78, headmasterRoot.position.z)),
          staffOrb: projectPoint(new THREE.Vector3(headmasterRoot.position.x - 1.42 * HEADMASTER_HOME.scale, 4.37 * HEADMASTER_HOME.scale, headmasterRoot.position.z + 0.32 * HEADMASTER_HOME.scale)),
          dais: projectPoint(new THREE.Vector3(DAIS.x, DAIS.topY, DAIS.z)),
          sortingHatSpot: projectPoint(SORT_HAT_POS.clone()),
          owl: projectPoint(owls[0].group.position.clone()),
          owlPerch: projectPoint(new THREE.Vector3(T_PERCH.x, T_PERCH.topY, T_PERCH.z)),
          portal: projectPoint(portal.center.clone()),
          portalTop: projectPoint(new THREE.Vector3(PX, P_CY + P_AR, PZ + 0.3)),
          portalLabel: projectPoint(new THREE.Vector3(PX, PORTAL_LABEL.y, PORTAL_LABEL.z)),
        },
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        headmaster: {
          mood: state.headmasterMood,
          talking: state.talking,
          camMode: state.camMode,
          camBlend: Number(state.camBlend.toFixed(3)),
          x: Number(headmasterRoot.position.x.toFixed(3)),
          y: Number(headmasterRoot.position.y.toFixed(3)),
          z: Number(headmasterRoot.position.z.toFixed(3)),
          robe: 'putih',
          hat: 'putih',
          hatVisible: Boolean(headmaster.hatGroup.visible),
          staffGlow: Number(headmaster.staffGlow.material.opacity.toFixed(2)),
          leftArmZ: Number(headmaster.leftArm.rotation.z.toFixed(2)),
          rightArmZ: Number(headmaster.rightArm.rotation.z.toFixed(2)),
          activeMouth: headmaster.mouthOpenHappy.visible
            ? 'happy'
            : headmaster.mouthOpenAngry.visible
              ? 'angry'
              : headmaster.mouthTalk.visible
                ? 'talk'
                : headmaster.mouthSmile.visible
                  ? 'smile'
                  : headmaster.mouthFrown.visible
                    ? 'frown'
                    : 'flat',
        },
        activePortal: state.portalActive.life > 0 ? state.portalActive.team : null,
        portalTheme: state.portalTeam,
        portal: {
          label: state.portalTeam === 'neutral' ? 'Portal Hogwarts' : TEAM_SCENE[state.portalTeam]?.label || 'Portal Hogwarts',
          x: PORTAL_HOME.x,
          baseY: PORTAL_HOME.baseY,
          centerY: Number(P_CY.toFixed(2)),
          color: `#${portalColors.portal.getHexString()}`,
          accent: `#${portalColors.accent.getHexString()}`,
          deep: `#${portalColors.deep.getHexString()}`,
          targetColor: TEAM_SCENE[state.portalTeam]?.portal || TEAM_SCENE.neutral.portal,
          texture: portal.swirlMat.map === portalSwirlTextures[state.portalTeam] ? state.portalTeam : 'other',
          labelTexture: portal.labelMesh.material.map === portalLabelTextures[state.portalTeam] ? state.portalTeam : 'other',
          themes: PORTAL_THEME_IDS.length,
          intensity: Number(portal.intensity.toFixed(3)),
          active: state.portalActive.life > 0,
        },
        darkAlarm: Boolean(state.darkAlarm),
        sortingHat: {
          visible: sortingHat.visible,
          mode: state.sortingHat.mode,
          x: Number(sortingHat.position.x.toFixed(2)),
          y: Number(sortingHat.position.y.toFixed(2)),
          z: Number(sortingHat.position.z.toFixed(2)),
          scale: Number(sortingHat.scale.x.toFixed(2)),
          spin: Number(state.sortingHat.phase.toFixed(2)),
        },
        houseBeam: {
          visible: houseBeam.visible,
          life: Number(state.houseBeam.life.toFixed(2)),
          color: `#${state.houseBeam.color.getHexString()}`,
        },
        stars: {
          count: STAR_COUNT,
          sparkles: STAR_SPARKLE_COUNT,
          visible: stars.visible,
          fade: Number(starUniforms.uFade.value.toFixed(3)),
          time: Number(starUniforms.uTime.value.toFixed(2)),
        },
        moon: {
          x: Number(moonGroup.position.x.toFixed(2)),
          y: Number(moonGroup.position.y.toFixed(2)),
          z: Number(moonGroup.position.z.toFixed(2)),
          visible: moonGroup.visible,
        },
        sun: {
          x: Number(sunGroup.position.x.toFixed(2)),
          y: Number(sunGroup.position.y.toFixed(2)),
          z: Number(sunGroup.position.z.toFixed(2)),
          visible: sunGroup.visible,
        },
        ghouls: ghouls.map((g) => ({
          x: Number(g.group.position.x.toFixed(2)),
          y: Number(g.group.position.y.toFixed(2)),
          z: Number(g.group.position.z.toFixed(2)),
          scale: g.baseScale,
          ghost: true,
          broom: false,
          visible: g.group.visible,
        })),
        broomRiders: broomRiders.map((r) => ({
          team: r.path.team,
          x: Number(r.group.position.x.toFixed(2)),
          y: Number(r.group.position.y.toFixed(2)),
          z: Number(r.group.position.z.toFixed(2)),
          scale: Number((r.baseScale * (r.group.visible ? 1 : 0)).toFixed(2)),
          visible: r.group.visible,
          broom: true,
        })),
        timeOfDay: owlClock.mode,
        theme: owlClock.mode === 'day' ? 'pagi' : 'malam',
        themeBlend: Number(smoothstep(clamp(owlClock.blend, 0, 1)).toFixed(3)),
        owlSleep: Number(owlClock.blend.toFixed(3)),
        owlTimeSource: owlClock.override ? 'override' : 'auto',
        zzzVisible: owls.reduce((n, o) => n + o.zzz.filter((z) => z.visible && z.material.opacity > 0.04).length, 0),
        owls: owls.map((o) => ({
          x: Number(o.group.position.x.toFixed(2)),
          y: Number(o.group.position.y.toFixed(2)),
          z: Number(o.group.position.z.toFixed(2)),
          sleeping: o.eyesClosed.visible,
          eyes: o.eyesClosed.visible ? 'closed' : 'open',
          zzz: o.zzz.filter((z) => z.visible && z.material.opacity > 0.04).length,
        })),
        cats: [
          { id: 'wall', x: Number(wallCat.position.x.toFixed(2)), y: Number(wallCat.position.y.toFixed(2)), z: Number(wallCat.position.z.toFixed(2)) },
          { id: 'court', x: Number(courtCat.position.x.toFixed(2)), y: Number(courtCat.position.y.toFixed(2)), z: Number(courtCat.position.z.toFixed(2)) },
        ],
        toads: toads.map((toad) => ({ x: Number(toad.position.x.toFixed(2)), y: Number(toad.position.y.toFixed(2)), z: Number(toad.position.z.toFixed(2)) })),
        patronus: {
          x: Number(patronusRoot.position.x.toFixed(2)),
          y: Number(patronusRoot.position.y.toFixed(2)),
          z: Number(patronusRoot.position.z.toFixed(2)),
          castCount: state.patronusCast.count,
          lastTeam: state.patronusCast.lastTeam,
          lastUsername: state.patronusCast.lastUsername,
        },
        giftFx: {
          count: state.giftFx.count,
          lastKind: state.giftFx.lastKind,
          lastLabel: state.giftFx.lastLabel,
          lastUsername: state.giftFx.lastUsername,
          active: fx.filter((item) => item.kind === 'star' || item.kind === 'meteor' || item.kind === 'lightning').length,
        },
        fxCount: fx.length,
        duel: state.duel
          ? {
              id: state.duel.id,
              active: true,
              phase: state.duel.phase,
              elapsed: Number(state.duel.elapsed.toFixed(2)),
              duration: state.duel.duration,
              winnerAt: state.duel.winnerAt,
              winner: state.duel.winner,
              winnerUsername: state.duel.winnerUsername,
              winnerTeam: state.duel.winnerTeam,
              ending: Boolean(state.duel.ending),
              bolts: fx.filter((item) => item.kind === 'bolt').length,
              challenger: {
                username: state.duel.challenger.username,
                team: state.duel.challenger.teamId,
                x: Number(state.duel.challenger.chibi.group.position.x.toFixed(3)),
                y: Number(state.duel.challenger.chibi.group.position.y.toFixed(3)),
                z: Number(state.duel.challenger.chibi.group.position.z.toFixed(3)),
              },
              opponent: {
                username: state.duel.opponent.username,
                team: state.duel.opponent.teamId,
                x: Number(state.duel.opponent.chibi.group.position.x.toFixed(3)),
                y: Number(state.duel.opponent.chibi.group.position.y.toFixed(3)),
                z: Number(state.duel.opponent.chibi.group.position.z.toFixed(3)),
              },
            }
          : null,
        residents: [...state.residents.values()].map((res) => ({
          id: res.id,
          username: res.username,
          team: res.teamId,
          teamLabel: res.teamLabel,
          vip: Boolean(res.vip),
          crown: Boolean(res.chibi.parts.crown.visible),
          x: Number(res.chibi.group.position.x.toFixed(3)),
          y: Number(res.chibi.group.position.y.toFixed(3)),
          z: Number(res.chibi.group.position.z.toFixed(3)),
          t: Number(res.t.toFixed(3)),
          armZ: Number(res.chibi.parts.armL.rotation.z.toFixed(2)),
        })),
        entrant: e
          ? {
              username: e.decision?.username,
              state: e.state,
              team: e.sortedTeam,
              promoted: Boolean(e.promoted),
              x: Number(e.chibi.group.position.x.toFixed(3)),
              y: Number(e.chibi.group.position.y.toFixed(3)),
              z: Number(e.chibi.group.position.z.toFixed(3)),
            }
          : null,
        celebration: party
          ? {
              id: party.id,
              tier: party.tier,
              elapsed: Number(party.elapsed.toFixed(2)),
              duration: party.duration,
              ending: Boolean(party.ending),
              bursts: party.bursts,
              giverResidentId: party.giverResidentId,
            }
          : null,
        stage: {
          blend: Number(state.stage.blend.toFixed(3)),
          target: state.stage.target,
          visible: stageRoot.visible,
          ease: Number(ease.toFixed(3)),
        },
        partyGuest: guest
          ? {
              username: guest.username,
              kind: guest.kind,
              leaving: Boolean(guest.leaving),
              crown: Boolean(guest.chibi.parts.crown.visible),
              vip: Boolean(guest.chibi.vip),
              x: Number(guest.chibi.group.position.x.toFixed(3)),
              y: Number(guest.chibi.group.position.y.toFixed(3)),
              z: Number(guest.chibi.group.position.z.toFixed(3)),
              scale: Number(guest.chibi.group.scale.x.toFixed(3)),
            }
          : null,
        fx: fx.length,
      };
    },
    dispose() {
      running = false;
      renderer.dispose();
    },
  };
}
