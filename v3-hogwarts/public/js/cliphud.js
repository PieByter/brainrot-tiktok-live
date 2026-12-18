// Komposisi HUD di atas kanvas 3D untuk klip 15 detik (WebM dengan HUD + audio).
// Digambar ulang tiap frame ke kanvas kedua; tidak bergantung pada DOM overlay.

const CUP_TEAMS = [
  { id: 'gryffindor', label: 'Gryffindor', short: 'Gryffindor', color: '#b8202e', accent: '#ffc857', emblem: '🦁' },
  { id: 'hufflepuff', label: 'Hufflepuff', short: 'Hufflepuff', color: '#d9a514', accent: '#ffe27a', emblem: '🦡' },
  { id: 'slytherin', label: 'Slytherin', short: 'Slytherin', color: '#1b8a4b', accent: '#d5dee8', emblem: '🐍' },
  { id: 'ravenclaw', label: 'Ravenclaw', short: 'Ravenclaw', color: '#2f62b5', accent: '#e2a64b', emblem: '🦅' },
  { id: 'royal', label: 'Royal Champion', short: 'Royal', color: '#6d3bd4', accent: '#ffd15c', emblem: '👑' },
  { id: 'death', label: 'Death Eaters', short: 'Death', color: '#3d1a63', accent: '#83ff6b', emblem: '💀' },
];
const TEAM_BY_ID = Object.fromEntries(CUP_TEAMS.map((team) => [team.id, team]));
const rupiah = new Intl.NumberFormat('id-ID');

function formatRupiah(value) {
  return `Rp ${rupiah.format(Math.max(0, Math.round(Number(value) || 0)))}`;
}

function rr(c, x, y, w, h, r) {
  const radius = Math.min(r, Math.max(0, w / 2), Math.max(0, h / 2));
  c.beginPath();
  c.moveTo(x + radius, y);
  c.arcTo(x + w, y, x + w, y + h, radius);
  c.arcTo(x + w, y + h, x, y + h, radius);
  c.arcTo(x, y + h, x, y, radius);
  c.arcTo(x, y, x + w, y, radius);
  c.closePath();
}

function fillRR(c, x, y, w, h, r, fill, stroke = null, lineWidth = 2) {
  rr(c, x, y, w, h, r);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = lineWidth;
    c.stroke();
  }
}

function clipText(c, text, maxWidth) {
  const raw = String(text ?? '');
  if (c.measureText(raw).width <= maxWidth) return raw;
  let out = raw;
  while (out.length > 1 && c.measureText(`${out}…`).width > maxWidth) out = out.slice(0, -1);
  return `${out.trimEnd()}…`;
}

function wrapText(c, text, maxWidth, maxLines = 2) {
  const words = String(text ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
  if (words.length === 0) return [];
  const lines = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (c.measureText(candidate).width <= maxWidth) {
      current = candidate;
      continue;
    }
    if (current) lines.push(current);
    current = word;
    if (lines.length === maxLines - 1) break;
  }
  if (lines.length < maxLines && current) lines.push(current);
  if (lines.length === 0) lines.push(words[0]);
  const last = lines[lines.length - 1];
  if (c.measureText(last).width > maxWidth) lines[lines.length - 1] = clipText(c, last, maxWidth);
  return lines.slice(0, maxLines);
}

function pickTextColor(hex) {
  const raw = String(hex || '').replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(raw)) return '#ffffff';
  const r = parseInt(raw.slice(0, 2), 16) / 255;
  const g = parseInt(raw.slice(2, 4), 16) / 255;
  const b = parseInt(raw.slice(4, 6), 16) / 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 0.58 ? '#171a35' : '#ffffff';
}

function rgba(hex, alpha) {
  const raw = String(hex || '').replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(raw)) return `rgba(255,255,255,${alpha})`;
  return `rgba(${parseInt(raw.slice(0, 2), 16)},${parseInt(raw.slice(2, 4), 16)},${parseInt(raw.slice(4, 6), 16)},${alpha})`;
}

function drawGradients(c, W, H) {
  const top = c.createLinearGradient(0, 0, 0, 250);
  top.addColorStop(0, 'rgba(4,7,22,0.74)');
  top.addColorStop(1, 'rgba(4,7,22,0)');
  c.fillStyle = top;
  c.fillRect(0, 0, W, 250);
  const bottom = c.createLinearGradient(0, H - 300, 0, H);
  bottom.addColorStop(0, 'rgba(4,7,22,0)');
  bottom.addColorStop(1, 'rgba(4,7,22,0.84)');
  c.fillStyle = bottom;
  c.fillRect(0, H - 300, W, 300);
}

function drawBrand(c, x, y, scale = 1) {
  fillRR(c, x, y, 372 * scale, 76 * scale, 22 * scale, 'rgba(10,15,40,0.86)', 'rgba(245,199,107,0.38)', 2 * scale);
  // Perisai kecil "H"
  fillRR(c, x + 14 * scale, y + 12 * scale, 50 * scale, 52 * scale, 12 * scale, '#18204c', '#f5c76b', 2.4 * scale);
  c.font = `900 ${26 * scale}px 'Cinzel Decorative', Georgia, serif`;
  c.fillStyle = '#ffe2a0';
  c.textAlign = 'center';
  c.fillText('H', x + 39 * scale, y + 39 * scale);
  c.textAlign = 'left';
  c.font = `900 ${27 * scale}px 'Cinzel Decorative', Georgia, serif`;
  c.fillStyle = '#ffe2a0';
  c.fillText('HOGWARTS', x + 76 * scale, y + 33 * scale);
  const titleW = c.measureText('HOGWARTS').width;
  const bx = x + 76 * scale + titleW + 9 * scale;
  fillRR(c, bx, y + 19 * scale, 38 * scale, 24 * scale, 7 * scale, '#f5c76b');
  c.font = `400 ${11.5 * scale}px Bungee, sans-serif`;
  c.fillStyle = '#121736';
  c.textAlign = 'center';
  c.fillText('3D', bx + 19 * scale, y + 32 * scale);
  c.textAlign = 'left';
  c.font = `800 ${11 * scale}px Nunito, sans-serif`;
  c.fillStyle = 'rgba(248,236,210,0.68)';
  c.fillText('KEPALA HOGWARTS  •  PENJAGA PORTAL', x + 76 * scale, y + 56 * scale);
}

function drawStats(c, rightX, y, scale = 1) {
  const items = [
    { key: 'allow', label: 'DITERIMA', color: '#f5c76b', mark: '✓' },
    { key: 'reject', label: 'DITOLAK', color: '#ffa94d', mark: '✕' },
    { key: 'ban', label: 'DIBANNED', color: '#ff5c6c', mark: '⊘' },
  ];
  const w = 156 * scale;
  const h = 50 * scale;
  const gap = 8 * scale;
  const startX = rightX - (w * 3 + gap * 2);
  items.forEach((item, index) => {
    const x = startX + index * (w + gap);
    fillRR(c, x, y, w, h, 14 * scale, 'rgba(10,15,40,0.86)', 'rgba(255,255,255,0.1)', 1.5 * scale);
    fillRR(c, x + 9 * scale, y + 9 * scale, 32 * scale, 32 * scale, 10 * scale, rgba(item.color, 0.2));
    c.font = `900 ${17 * scale}px Nunito, sans-serif`;
    c.fillStyle = item.color;
    c.textAlign = 'center';
    c.fillText(item.mark, x + 25 * scale, y + 26 * scale);
    c.textAlign = 'left';
    c.font = `400 ${21 * scale}px Bungee, sans-serif`;
    c.fillStyle = '#fff6e2';
    c.fillText(String(statsCount(item.key)), x + 47 * scale, y + 20 * scale);
    c.font = `900 ${8.6 * scale}px Nunito, sans-serif`;
    c.fillStyle = rgba(item.color, 0.9);
    c.fillText(item.label, x + 47 * scale, y + 37 * scale);
  });
}

let statsSource = { allow: 0, reject: 0, ban: 0 };
function statsCount(key) {
  return Math.max(0, Number(statsSource?.[key]) || 0);
}

function drawHouseCup(c, x, y, w, h, cup, scale = 1) {
  fillRR(c, x, y, w, h, 16 * scale, 'rgba(8,12,34,0.86)', 'rgba(245,199,107,0.32)', 1.5 * scale);
  const weekPoints = cup?.weekPoints || {};
  const weekLeader = cup?.weekLeader || null;
  const monthLeader = cup?.monthLeader || null;
  const pad = 14 * scale;
  c.textAlign = 'left';
  c.font = `400 ${12.5 * scale}px Bungee, sans-serif`;
  c.fillStyle = '#ffe4a3';
  c.fillText('🏆 PIALA ASRAMA', x + pad, y + 15 * scale);
  const titleW = c.measureText('🏆 PIALA ASRAMA').width;
  c.font = `800 ${9.5 * scale}px Nunito, sans-serif`;
  c.fillStyle = 'rgba(255,244,221,0.48)';
  c.fillText('POIN MINGGU INI', x + pad + titleW + 8 * scale, y + 15 * scale);

  const leaderLabel = (leader) =>
    leader ? `${TEAM_BY_ID[leader.team]?.emblem || ''} ${TEAM_BY_ID[leader.team]?.label || leader.team} · ${leader.points}` : 'belum ada poin';
  const weekText = `👑 Minggu ini: ${leaderLabel(weekLeader)}`;
  const monthText = `🏆 Bulan ini: ${leaderLabel(monthLeader)}`;
  c.textAlign = 'right';
  c.font = `800 ${11.5 * scale}px Nunito, sans-serif`;
  c.fillStyle = '#ffe3a1';
  c.fillText(clipText(c, monthText, w * 0.36), x + w - pad, y + 15 * scale);
  const monthW = c.measureText(clipText(c, monthText, w * 0.36)).width;
  c.fillStyle = '#ffe3a1';
  c.fillText(clipText(c, weekText, w * 0.34), x + w - pad - monthW - 10 * scale, y + 15 * scale);
  c.textAlign = 'left';

  const gap = 7 * scale;
  const cellW = (w - pad * 2 - gap * 5) / 6;
  const cellY = y + 27 * scale;
  const cellH = Math.max(24 * scale, h - (27 + 8) * scale);
  const maxWeek = Math.max(0, ...CUP_TEAMS.map((team) => Number(weekPoints[team.id]) || 0));
  CUP_TEAMS.forEach((team, index) => {
    const cx = x + pad + index * (cellW + gap);
    const points = Math.max(0, Number(weekPoints[team.id]) || 0);
    const isWeek = weekLeader?.team === team.id;
    const isMonth = monthLeader?.team === team.id;
    fillRR(
      c,
      cx,
      cellY,
      cellW,
      cellH,
      9 * scale,
      isWeek ? rgba('#ffc857', 0.16) : 'rgba(255,255,255,0.045)',
      isWeek ? 'rgba(255,205,95,0.75)' : 'rgba(255,255,255,0.08)',
      1.2 * scale,
    );
    c.font = `800 ${10.5 * scale}px Nunito, sans-serif`;
    c.fillStyle = 'rgba(255,244,221,0.88)';
    const nameMax = cellW - 14 * scale - 26 * scale;
    c.fillText(clipText(c, `${team.emblem} ${team.short}`, nameMax), cx + 6 * scale, cellY + 10 * scale);
    c.textAlign = 'right';
    c.font = `400 ${12 * scale}px Bungee, sans-serif`;
    c.fillStyle = isMonth ? '#e9dcff' : '#fff6e2';
    c.fillText(String(points), cx + cellW - 6 * scale, cellY + 10 * scale);
    c.textAlign = 'left';
    const barW = cellW - 12 * scale;
    const barY = cellY + cellH - 8 * scale;
    fillRR(c, cx + 6 * scale, barY, barW, 5 * scale, 3 * scale, 'rgba(255,255,255,0.1)');
    const ratio = maxWeek > 0 ? points / maxWeek : 0;
    if (ratio > 0) {
      fillRR(c, cx + 6 * scale, barY, Math.max(4 * scale, barW * ratio), 5 * scale, 3 * scale, team.color);
    }
  });
}

function drawPoll(c, x, y, w, h, poll, scale = 1, compact = false) {
  fillRR(c, x, y, w, h, 12 * scale, 'rgba(8,12,34,0.84)', 'rgba(245,199,107,0.22)', 1.4 * scale);
  const pad = 11 * scale;
  const counts = poll?.counts || {};
  const total = Math.max(0, Number(poll?.total) || 0);
  let cursor = x + pad;
  c.font = `900 ${11.5 * scale}px Nunito, sans-serif`;
  c.fillStyle = '#ffe4a3';
  const qText = `🗳️ ${poll?.question || 'Tim mana yang menang malam ini?'}`;
  const maxQ = compact ? w * 0.26 : 250 * scale;
  c.fillText(clipText(c, qText, maxQ), cursor, y + h / 2);
  cursor += Math.min(c.measureText(qText).width, maxQ) + 8 * scale;
  if (!compact) {
    c.font = `700 ${9.5 * scale}px Nunito, sans-serif`;
    c.fillStyle = 'rgba(255,244,221,0.48)';
    const hint = 'ketik !vote <tim> di chat';
    c.fillText(hint, cursor, y + h / 2);
    cursor += c.measureText(hint).width + 10 * scale;
  }
  const totalText = `${total} suara`;
  c.textAlign = 'right';
  c.font = `800 ${10 * scale}px Nunito, sans-serif`;
  c.fillStyle = 'rgba(255,244,221,0.62)';
  c.fillText(totalText, x + w - pad, y + h / 2);
  c.textAlign = 'left';
  const totalW = c.measureText(totalText).width + 8 * scale;
  const chipsW = x + w - pad - totalW - cursor;
  const maxCount = Math.max(0, ...CUP_TEAMS.map((team) => Number(counts[team.id]) || 0));
  const gap = 5 * scale;
  const chipW = (chipsW - gap * 5) / 6;
  CUP_TEAMS.forEach((team, index) => {
    const cx = cursor + index * (chipW + gap);
    const count = Math.max(0, Number(counts[team.id]) || 0);
    const leading = maxCount > 0 && count === maxCount;
    fillRR(
      c,
      cx,
      y + 5 * scale,
      chipW,
      h - 10 * scale,
      (h - 10 * scale) / 2,
      leading ? rgba('#ffcd5f', 0.18) : 'rgba(255,255,255,0.045)',
      leading ? 'rgba(255,205,95,0.7)' : 'rgba(255,255,255,0.1)',
      1 * scale,
    );
    c.font = `800 ${10 * scale}px Nunito, sans-serif`;
    c.fillStyle = leading ? '#fff6e2' : 'rgba(255,244,221,0.74)';
    const label = compact ? `${team.emblem}` : `${team.emblem} ${team.short}`;
    const countText = String(count);
    c.textAlign = 'right';
    c.font = `400 ${10.5 * scale}px Bungee, sans-serif`;
    c.fillStyle = leading ? '#ffe08a' : '#fff6e2';
    c.fillText(countText, cx + chipW - 6 * scale, y + h / 2);
    c.textAlign = 'center';
    c.font = `800 ${10 * scale}px Nunito, sans-serif`;
    c.fillStyle = leading ? '#fff6e2' : 'rgba(255,244,221,0.74)';
    c.fillText(clipText(c, label, chipW - 26 * scale), cx + (chipW - 16 * scale) / 2, y + h / 2);
  });
  c.textAlign = 'left';
}

function drawBanner(c, W, x, y, w, h, banner, scale = 1) {
  // banner: { type:'celebration'|'duel', win, title, sub }
  const isWin = banner.type === 'duel' && banner.win;
  const grad = c.createLinearGradient(x, y, x + w, y);
  if (banner.type === 'duel') {
    if (isWin) {
      grad.addColorStop(0, '#ffe45c');
      grad.addColorStop(0.3, '#ffb347');
      grad.addColorStop(0.62, '#ffd15c');
      grad.addColorStop(1, '#ff9d4d');
    } else {
      grad.addColorStop(0, '#3d1a63');
      grad.addColorStop(0.26, '#8d2f6f');
      grad.addColorStop(0.5, '#d94b4b');
      grad.addColorStop(0.74, '#ffb347');
      grad.addColorStop(1, '#6d3bd4');
    }
  } else {
    grad.addColorStop(0, '#ff4d8d');
    grad.addColorStop(0.2, '#ff9a3c');
    grad.addColorStop(0.38, '#ffe45c');
    grad.addColorStop(0.56, '#4ee6a8');
    grad.addColorStop(0.74, '#4db8ff');
    grad.addColorStop(0.9, '#b07cff');
    grad.addColorStop(1, '#ff4d8d');
  }
  c.save();
  c.shadowColor = 'rgba(255,170,210,0.45)';
  c.shadowBlur = 28 * scale;
  fillRR(c, x, y, w, h, 28 * scale, grad, 'rgba(255,255,255,0.78)', 3 * scale);
  c.restore();
  c.textAlign = 'center';
  c.font = `400 ${33 * scale}px Bungee, sans-serif`;
  const titleY = y + h * 0.4;
  c.lineWidth = 5 * scale;
  c.strokeStyle = 'rgba(28,12,76,0.85)';
  c.strokeText(clipText(c, banner.title, w - 120 * scale), x + w / 2, titleY);
  c.fillStyle = '#fffdf5';
  c.fillText(clipText(c, banner.title, w - 120 * scale), x + w / 2, titleY);

  const subText = clipText(c, banner.sub, w - 140 * scale);
  c.font = `900 ${13.5 * scale}px Nunito, sans-serif`;
  const subW = Math.min(w - 120 * scale, c.measureText(subText).width + 30 * scale);
  const subY = y + h * 0.68;
  fillRR(c, x + w / 2 - subW / 2, subY, subW, 24 * scale, 12 * scale, 'rgba(15,9,46,0.88)');
  c.fillStyle = '#ffeab5';
  c.fillText(subText, x + w / 2, subY + 12 * scale);
  c.textAlign = 'left';

  c.font = `${28 * scale}px 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif`;
  c.fillText('⚔️', x + 30 * scale, y + h * 0.46);
  c.fillText(banner.type === 'duel' ? '🪄' : '🪄', x + w - 58 * scale, y + h * 0.46);
}

function drawToast(c, W, y, toast, scale = 1) {
  if (!toast?.text) return;
  c.font = `900 ${19 * scale}px Nunito, sans-serif`;
  const text = clipText(c, toast.text, W - 120 * scale);
  const w = Math.min(W - 60 * scale, c.measureText(text).width + 46 * scale);
  const h = 42 * scale;
  const x = (W - w) / 2;
  const toneColor =
    toast.tone === 'vote'
      ? 'rgba(139,200,255,0.6)'
      : toast.tone === 'predict'
        ? 'rgba(190,150,255,0.65)'
        : toast.tone === 'patronus'
          ? 'rgba(170,215,255,0.7)'
          : 'rgba(255,190,120,0.65)';
  fillRR(c, x, y, w, h, h / 2, 'rgba(8,12,34,0.94)', toneColor, 2 * scale);
  c.textAlign = 'center';
  c.fillStyle = '#fff3d6';
  c.fillText(text, W / 2, y + h / 2);
  c.textAlign = 'left';
}

function drawDecisionCard(c, card, v, scale = 1) {
  const { x, y, w, h } = card;
  const decision = v.decision;
  const revealed = v.revealedTeam;
  const accent =
    revealed?.color ||
    (decision?.decision === 'ban' ? '#ff5c6c' : decision?.decision === 'reject' ? '#ffa94d' : '#f5c76b');
  const bg = c.createLinearGradient(0, y, 0, y + h);
  bg.addColorStop(0, 'rgba(13,19,49,0.95)');
  bg.addColorStop(1, 'rgba(5,9,27,0.96)');
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.5)';
  c.shadowBlur = 32 * scale;
  c.shadowOffsetY = 16 * scale;
  fillRR(c, x, y, w, h, 26 * scale, bg, rgba(accent, 0.45), 2 * scale);
  c.restore();

  // Gradient aksen di kanan (meniru ::before)
  c.save();
  rr(c, x, y, w, h, 26 * scale);
  c.clip();
  const glow = c.createRadialGradient(x + w * 0.88, y, 10, x + w * 0.88, y, w * 0.34);
  glow.addColorStop(0, rgba(accent, 0.22));
  glow.addColorStop(1, rgba(accent, 0));
  c.fillStyle = glow;
  c.fillRect(x + w * 0.55, y, w * 0.45, h);
  c.restore();

  if (!decision || v.phase === 'idle') {
    const padX = 30 * scale;
    const iconSize = 64 * scale;
    const iconY = y + (h - iconSize) / 2;
    fillRR(c, x + padX, iconY, iconSize, iconSize, 18 * scale, 'rgba(255,255,255,0.06)', 'rgba(245,199,107,0.32)', 1.5 * scale);
    c.font = `${30 * scale}px 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif`;
    c.textAlign = 'center';
    c.fillText('🎩', x + padX + iconSize / 2, iconY + iconSize / 2);
    c.textAlign = 'left';
    const tx = x + padX + iconSize + 20 * scale;
    const badgeW = 128 * scale;
    const maxTextW = w - (tx - x) - badgeW - 60 * scale;
    c.font = `800 ${(v.portrait ? 18 : 21) * scale}px Cinzel, Georgia, serif`;
    c.fillStyle = '#fff3dc';
    c.fillText(clipText(c, v.idleTitle || 'Portal ajaib menanti keputusan…', maxTextW), tx, y + h * 0.38);
    c.font = `700 ${(v.portrait ? 12.5 : 14.5) * scale}px Nunito, sans-serif`;
    c.fillStyle = 'rgba(248,236,210,0.64)';
    const sub = 'Tulis alasan + pilih tim di komentar — penyawer otomatis Royal Champion!';
    c.fillText(clipText(c, sub, maxTextW), tx, y + h * 0.6);
    const bw = 142 * scale;
    const bh = 36 * scale;
    fillRR(c, x + w - bw - 28 * scale, y + (h - bh) / 2, bw, bh, 12 * scale, 'rgba(255,200,87,0.16)', 'rgba(245,199,107,0.45)', 1.5 * scale);
    c.font = `400 ${11 * scale}px Bungee, sans-serif`;
    c.fillStyle = '#ffe3a6';
    c.textAlign = 'center';
    c.fillText('SIAP MENILAI', x + w - bw / 2 - 28 * scale, y + h / 2);
    c.textAlign = 'left';
    return;
  }

  const portrait = Boolean(v.portrait);
  const leftW = (portrait ? 250 : 306) * scale;
  const outcomeW = (portrait ? 200 : 252) * scale;
  const padX = 26 * scale;
  const avatarR = (portrait ? 29 : 33) * scale;
  const avatarX = x + padX + avatarR;
  const avatarY = y + (portrait ? 44 : 58) * scale;
  const revealedColor = revealed?.color || null;
  const avatarColor = revealedColor || '#4f86c6';
  c.beginPath();
  c.arc(avatarX, avatarY, avatarR, 0, Math.PI * 2);
  c.fillStyle = avatarColor;
  c.fill();
  c.lineWidth = 3 * scale;
  c.strokeStyle = 'rgba(255,255,255,0.28)';
  c.stroke();
  c.font = `400 ${(portrait ? 25 : 28) * scale}px Bungee, sans-serif`;
  c.fillStyle = pickTextColor(avatarColor);
  c.textAlign = 'center';
  c.fillText(Array.from(String(decision.initial || '★'))[0] || '★', avatarX, avatarY + 1 * scale);
  c.textAlign = 'left';

  const nameX = avatarX + avatarR + 14 * scale;
  c.font = `900 ${(portrait ? 19 : 22) * scale}px Nunito, sans-serif`;
  c.fillStyle = '#fff6e2';
  c.fillText(clipText(c, `@${decision.username}`, leftW - (nameX - x) - 12 * scale), nameX, y + (portrait ? 34 : 40) * scale);

  // Chip sumber + chip tim
  let chipX = nameX;
  const chipY = y + (portrait ? 58 : 72) * scale;
  const chipH = 20 * scale;
  if (decision.sourceLabel) {
    c.font = `900 ${9 * scale}px Nunito, sans-serif`;
    const sw = c.measureText(decision.sourceLabel).width + 14 * scale;
    fillRR(c, chipX, chipY, sw, chipH, 999, 'rgba(255,255,255,0.08)', 'rgba(255,255,255,0.14)', 1 * scale);
    c.fillStyle = 'rgba(255,244,221,0.75)';
    c.fillText(decision.sourceLabel, chipX + 7 * scale, chipY + chipH / 2);
    chipX += sw + 5 * scale;
  }
  if (revealed) {
    c.font = `900 ${9 * scale}px Nunito, sans-serif`;
    const label = `${revealed.emblem || ''} ${revealed.label}`.trim();
    const tw = c.measureText(label).width + 16 * scale;
    fillRR(c, chipX, chipY, tw, chipH, 999, revealed.color, null, 0);
    c.fillStyle = pickTextColor(revealed.color);
    c.fillText(label, chipX + 8 * scale, chipY + chipH / 2);
  }

  // Divider
  const divX = x + leftW + 20 * scale;
  const dv = c.createLinearGradient(0, y + 18 * scale, 0, y + h - 18 * scale);
  dv.addColorStop(0, 'rgba(245,199,107,0)');
  dv.addColorStop(0.25, 'rgba(245,199,107,0.24)');
  dv.addColorStop(0.75, 'rgba(245,199,107,0.24)');
  dv.addColorStop(1, 'rgba(245,199,107,0)');
  c.fillStyle = dv;
  c.fillRect(divX, y + 18 * scale, 1.5 * scale, h - 36 * scale);

  const msgX = divX + 18 * scale;
  const msgW = x + w - outcomeW - 36 * scale - msgX;
  const labelSize = (portrait ? 9.5 : 10.5) * scale;
  const commentSize = (portrait ? 15.5 : 18) * scale;
  const replySize = (portrait ? 16.5 : 19) * scale;
  const topPad = portrait ? 24 : 22;
  c.font = `800 ${labelSize}px Cinzel, Georgia, serif`;
  c.fillStyle = 'rgba(245,199,107,0.85)';
  c.fillText('ALASAN', msgX, y + topPad * scale);
  const commentLines = wrapText(c, decision.comment, msgW, 2);
  c.font = `700 ${commentSize}px Nunito, sans-serif`;
  c.fillStyle = 'rgba(255,244,221,0.92)';
  commentLines.forEach((line, i) => {
    c.fillText(line, msgX, y + (topPad + 20 + i * (portrait ? 20 : 22)) * scale);
  });
  const replyTop = portrait ? 96 : 96;
  c.font = `800 ${labelSize}px Cinzel, Georgia, serif`;
  c.fillStyle = accent;
  c.fillText('KATA KEPALA HOGWARTS', msgX, y + replyTop * scale);
  const replyText =
    v.phase === 'review' ? 'Sedang menimbang alasanmu…' : decision.reply || '';
  const replyLines = wrapText(c, replyText, msgW, 2);
  c.font = `800 ${replySize}px Nunito, sans-serif`;
  c.fillStyle = '#fff6e2';
  replyLines.forEach((line, i) => {
    c.fillText(line, msgX, y + (replyTop + 22 + i * (portrait ? 21 : 23)) * scale);
  });

  // Kotak outcome
  const ow = outcomeW - 24 * scale;
  const oh = Math.min(h - 32 * scale, (portrait ? 100 : 116) * scale);
  const ox = x + w - outcomeW - 4 * scale;
  const oy = y + (h - oh) / 2;
  fillRR(c, ox, oy, ow, oh, 18 * scale, rgba(accent, 0.13), accent, 3 * scale);
  rr(c, ox + 5 * scale, oy + 5 * scale, ow - 10 * scale, oh - 10 * scale, 14 * scale);
  c.strokeStyle = rgba(accent, 0.5);
  c.lineWidth = 1.2 * scale;
  c.stroke();
  c.textAlign = 'center';
  c.font = `800 ${9.5 * scale}px Cinzel, Georgia, serif`;
  c.fillStyle = 'rgba(245,199,107,0.8)';
  c.fillText(clipText(c, v.outcome?.kicker || 'PUTUSAN KEPALA HOGWARTS', ow - 16 * scale), ox + ow / 2, oy + 17 * scale);
  if (v.phase === 'review') {
    c.font = `400 ${(portrait ? 20 : 24) * scale}px Bungee, sans-serif`;
    c.fillStyle = '#ffe08a';
    c.fillText('MENILAI…', ox + ow / 2, oy + oh * 0.54);
  } else if (v.phase === 'speaking') {
    c.font = `400 ${(portrait ? 15 : 18) * scale}px Bungee, sans-serif`;
    c.fillStyle = accent;
    c.fillText('BERBICARA…', ox + ow / 2, oy + oh * 0.48);
    c.font = `800 ${9.5 * scale}px Nunito, sans-serif`;
    c.fillStyle = 'rgba(255,244,221,0.66)';
    c.fillText('KEPALA HOGWARTS', ox + ow / 2, oy + oh * 0.66);
  } else {
    const main = String(v.outcome?.main || '');
    const maxMain = ow - 22 * scale;
    let fs = (portrait ? 25 : 30) * scale;
    c.font = `400 ${fs}px Bungee, sans-serif`;
    while (fs > 14 * scale && c.measureText(main).width > maxMain) {
      fs -= 2 * scale;
      c.font = `400 ${fs}px Bungee, sans-serif`;
    }
    c.fillStyle = '#ffe08a';
    c.shadowColor = rgba(accent, 0.5);
    c.shadowBlur = 16 * scale;
    c.fillText(clipText(c, main, maxMain), ox + ow / 2, oy + oh * 0.48);
    c.shadowBlur = 0;
    c.font = `800 ${9 * scale}px Nunito, sans-serif`;
    c.fillStyle = 'rgba(255,244,221,0.74)';
    c.fillText(clipText(c, v.outcome?.sub || '', ow - 16 * scale), ox + ow / 2, oy + oh - 20 * scale);
  }
  c.textAlign = 'left';
}

function drawWatermark(c, W, H, portrait) {
  c.textAlign = 'right';
  c.font = `800 ${portrait ? 11 : 12}px Nunito, sans-serif`;
  c.fillStyle = 'rgba(255,244,221,0.55)';
  c.fillText('HOGWARTS 3D  •  LIVE', W - 42, H - (portrait ? 18 : 20));
  c.textAlign = 'left';
}

/**
 * Gambar HUD lengkap di atas kanvas komposisi.
 * `view` = snapshot data dari overlay.js (lihat buildClipView).
 */
export function drawClipHud(c, W, H, view) {
  const v = view || {};
  const portrait = Boolean(v.portrait);
  statsSource = v.stats || statsSource;
  c.save();
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  drawGradients(c, W, H);

  if (!portrait) {
    drawBrand(c, 42, 24, 1);
    drawStats(c, W - 42, 30, 1);
    drawHouseCup(c, 42, 112, 1396, 72, v.cup, 1);
    drawPoll(c, 42, 192, 1396, 36, v.poll, 1, false);
    if (v.celebration || v.duel) {
      const banner = v.duel ? v.duel : v.celebration;
      drawBanner(c, W, 540, 108, 840, 104, banner, 1);
    } else {
      drawDecisionCard(c, { x: 42, y: 868, w: 1394, h: 168 }, v, 1);
    }
    if (v.toast) drawToast(c, W, 246, v.toast, 1);
  } else {
    drawBrand(c, 24, 20, 0.82);
    drawStats(c, W - 24, 22, 0.92);
    drawHouseCup(c, 24, 546, 1032, 92, v.cup, 0.96);
    drawPoll(c, 24, 646, 1032, 38, v.poll, 0.92, false);
    if (v.celebration || v.duel) {
      const banner = v.duel ? v.duel : v.celebration;
      drawBanner(c, W, 24, 660, 1032, 108, banner, 1);
    } else {
      drawDecisionCard(c, { x: 24, y: 1648, w: 1032, h: 250 }, v, 0.9);
    }
    if (v.toast) drawToast(c, W, 704, v.toast, 1);
  }
  drawWatermark(c, W, H, portrait);
  c.restore();
}
