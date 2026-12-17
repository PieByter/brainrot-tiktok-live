// Overlay OBS Kota Receh — menerima keputusan dari WebSocket lalu memutar animasi Pak Mayor.

import { createAudioKit } from './audio.js';

const params = new URLSearchParams(window.location.search);
const audioDisabled = params.get('audio') === '0';
const ttsAllowed = params.get('tts') !== '0';
const audio = createAudioKit({
  sfx: !audioDisabled && params.get('sfx') !== '0',
  tts: !audioDisabled && ttsAllowed,
  // Iframe preview (audio=0) tetap "memanaskan" cache TTS server agar control room bisa memutar suara tepat saat reveal.
  ttsPrefetch: ttsAllowed,
});

const OUTCOME_LABELS = { allow: 'DITERIMA!', reject: 'DITOLAK!', ban: 'DIBANNED!' };
const GATE_STAMP_LABELS = { allow: 'DITERIMA!', reject: 'DITOLAK!', ban: 'DIBANNED!' };
const OUTCOME_SUBS = { allow: 'selamat datang, warga!', reject: 'coba lagi nanti, ya', ban: 'diusir dari gerbang' };
const SVG_CHECK =
  '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ── Elemen ────────────────────────────────────────────────────────────────

const $ = (id) => document.getElementById(id);
const stageScale = $('stageScale');
const stage = $('stage');
const fxLayer = $('fxLayer');
const gate = $('gate');
const entrant = $('entrant');
const entrantName = $('entrantName');
const entrantInitial = $('entrantInitial');
const mayor = $('mayor');
const gateStamp = $('gateStamp');
const gateStampText = $('gateStampText');
const statAllow = $('statAllow');
const statReject = $('statReject');
const statBan = $('statBan');
const citizenCount = $('citizenCount');
const shameCount = $('shameCount');
const citizenList = $('citizenList');
const shameList = $('shameList');
const cardAvatar = $('cardAvatar');
const cardName = $('cardName');
const sourceChip = $('sourceChip');
const cardComment = $('cardComment');
const cardReply = $('cardReply');
const outcomeLabel = $('outcomeLabel');
const outcomeSub = $('outcomeSub');
const offlineNote = $('offlineNote');

// ── Skala panggung 1920×1080 agar pas di viewport apa pun ──────────────────

function fitStage() {
  const scale = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
  stageScale.style.transform = `scale(${scale})`;
}
window.addEventListener('resize', fitStage);
fitStage();

// ── State & papan skor ─────────────────────────────────────────────────────

let stateRevision = -1;
let limits = { citizens: 7, banned: 5 };
let currentStats = { allow: 0, reject: 0, ban: 0 };
const knownCitizenIds = new Set();
const knownBannedIds = new Set();

function makeEl(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function updateStat(el, previous, next, animate) {
  el.textContent = String(next);
  if (animate && previous !== next) {
    el.classList.remove('is-bumped');
    void el.offsetWidth;
    el.classList.add('is-bumped');
  }
}

function renderBoardList({ container, items, max, type, known, animate }) {
  const fragment = document.createDocumentFragment();
  const shown = items.slice(0, max);
  let rendered = 0;

  shown.forEach((item, index) => {
    if (!item || typeof item !== 'object') return;
    const id = item.id ?? `${type}-${item.username ?? index}`;
    const row = makeEl('div', `board-row ${type === 'citizen' ? 'cit-row' : 'ban-row'}`);
    if (animate && !known.has(id)) row.classList.add('is-new');
    known.add(id);

    const initialChars = Array.from(String(item.initial || '★'));
    const initial = initialChars[0] || '★';
    const color = /^#[0-9a-f]{6}$/i.test(String(item.color || '')) ? item.color : '#ffd166';
    const avatar = makeEl('span', 'row-avatar', initial);
    avatar.style.backgroundColor = color;
    const name = makeEl('span', 'row-name', `@${String(item.username || 'anonim')}`);

    if (type === 'citizen') {
      const rank = makeEl('span', 'rank', String(index + 1));
      const badge = makeEl('span', 'row-badge');
      badge.innerHTML = SVG_CHECK;
      row.append(rank, avatar, name, badge);
    } else {
      const tag = makeEl('span', 'row-tag', 'BANNED');
      row.append(avatar, name, tag);
    }

    fragment.appendChild(row);
    rendered += 1;
  });

  const emptyCount = Math.max(0, max - rendered);
  for (let i = 0; i < emptyCount; i += 1) {
    const showHint = i === 0 && rendered === 0;
    const slot = makeEl('div', showHint ? 'slot-empty' : 'slot-empty slot-empty--blank');
    if (showHint) {
      slot.textContent = type === 'citizen' ? 'Belum ada warga — jadilah yang pertama!' : 'Masih bersih… untuk sekarang.';
    }
    fragment.appendChild(slot);
  }

  container.replaceChildren(fragment);
  return rendered;
}

function applyState(state, { animate = true } = {}) {
  if (!state || typeof state !== 'object') return false;
  const revision = Number.isFinite(Number(state.revision)) ? Number(state.revision) : 0;
  if (revision < stateRevision) return false;
  stateRevision = revision;

  const nextStats = {
    allow: Math.max(0, Number(state.stats?.allow) || 0),
    reject: Math.max(0, Number(state.stats?.reject) || 0),
    ban: Math.max(0, Number(state.stats?.ban) || 0),
  };
  updateStat(statAllow, currentStats.allow, nextStats.allow, animate);
  updateStat(statReject, currentStats.reject, nextStats.reject, animate);
  updateStat(statBan, currentStats.ban, nextStats.ban, animate);
  currentStats = nextStats;

  const citizens = Array.isArray(state.citizens) ? state.citizens : [];
  const banned = Array.isArray(state.banned) ? state.banned : [];

  if (state.updatedAt === null || state.updatedAt === undefined) {
    knownCitizenIds.clear();
    knownBannedIds.clear();
  }

  const shownCitizens = renderBoardList({
    container: citizenList,
    items: citizens,
    max: limits.citizens,
    type: 'citizen',
    known: knownCitizenIds,
    animate,
  });
  const shownBanned = renderBoardList({
    container: shameList,
    items: banned,
    max: limits.banned,
    type: 'shame',
    known: knownBannedIds,
    animate,
  });
  citizenCount.textContent = `${shownCitizens}/${limits.citizens}`;
  shameCount.textContent = `${shownBanned}/${limits.banned}`;
  return true;
}

function describeSource(decision) {
  if (decision.source === 'tiktok') return { label: 'LIVE TIKTOK', kind: 'tiktok' };
  if (decision.source === 'manual') return { label: 'UJI MANUAL', kind: 'manual' };
  if (decision.engine === 'claude') return { label: 'UJI AI • CLAUDE', kind: 'ai' };
  if (decision.engine === 'filter') return { label: 'UJI AI • FILTER', kind: 'ai' };
  return { label: 'UJI AI • LOKAL', kind: 'ai' };
}

function normalizeDecision(raw) {
  const data = raw && typeof raw === 'object' ? raw : {};
  const decision = ['allow', 'reject', 'ban'].includes(data.decision) ? data.decision : 'reject';
  const fallbackMood = decision === 'allow' ? 'happy' : decision === 'ban' ? 'angry' : 'bored';
  const mood = ['happy', 'angry', 'bored'].includes(data.mood) ? data.mood : fallbackMood;
  const fallbackReply = {
    allow: 'Diterima! Selamat datang di Kota Receh.',
    reject: 'Ditolak! Coba lagi dengan alasan lebih kreatif.',
    ban: 'DIBANNED! Pak Mayor tidak menerima aksi nakal.',
  }[decision];

  return {
    id: String(data.id ?? Math.random().toString(36).slice(2)),
    username: String(data.username || 'anonim'),
    initial: Array.from(String(data.initial || '★'))[0] || '★',
    color: /^#[0-9a-f]{6}$/i.test(String(data.color || '')) ? data.color : '#ffd166',
    comment: String(data.comment || '(tidak memberikan alasan)'),
    decision,
    reply: String(data.reply || fallbackReply),
    mood,
    engine: String(data.engine || 'rules'),
    source: String(data.source || 'test'),
  };
}

// ── Efek partikel ──────────────────────────────────────────────────────────

const CONFETTI_COLORS = ['#ffd166', '#ffe9a3', '#8df0c5', '#3ddc97', '#ff8f7a', '#ffffff', '#b197fc'];

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function spawnAllowFx() {
  const fragment = document.createDocumentFragment();

  for (let i = 0; i < 36; i += 1) {
    const piece = makeEl('span', 'fx fx-confetti');
    const x = randomBetween(820, 1420);
    const y = randomBetween(430, 610);
    const dx = (x - 1120) * randomBetween(0.5, 1.3) + randomBetween(-150, 150);
    const dy = -randomBetween(150, 420);
    const rot = randomBetween(-720, 720);
    const w = randomBetween(11, 17);
    const h = randomBetween(15, 28);
    const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    piece.style.cssText =
      `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;` +
      `--dx:${dx.toFixed(1)}px;--dy:${dy.toFixed(1)}px;--rot:${rot.toFixed(0)}deg;` +
      `--delay:${randomBetween(0, 0.28).toFixed(2)}s;--dur:${randomBetween(1.9, 2.6).toFixed(2)}s;` +
      `--color:${color};--w:${w.toFixed(1)}px;--h:${h.toFixed(1)}px;--radius:${Math.random() > 0.5 ? '3px' : '50%'};`;
    fragment.appendChild(piece);
  }

  for (let i = 0; i < 10; i += 1) {
    const coin = makeEl('span', 'fx fx-coin');
    const x = randomBetween(980, 1260);
    const y = randomBetween(440, 540);
    const dx = (x - 1120) * randomBetween(0.6, 1.4) + randomBetween(-90, 90);
    const dy = -randomBetween(190, 420);
    const size = randomBetween(22, 34);
    coin.style.cssText =
      `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;` +
      `--dx:${dx.toFixed(1)}px;--dy:${dy.toFixed(1)}px;--rot:${randomBetween(-480, 480).toFixed(0)}deg;` +
      `--delay:${randomBetween(0.05, 0.34).toFixed(2)}s;--dur:${randomBetween(1.8, 2.4).toFixed(2)}s;` +
      `--size:${size.toFixed(1)}px;`;
    fragment.appendChild(coin);
  }

  fxLayer.appendChild(fragment);
}

function spawnPuffs(originX, originY, count) {
  const fragment = document.createDocumentFragment();
  for (let i = 0; i < count; i += 1) {
    const puff = makeEl('span', 'fx fx-puff');
    const angle = (Math.PI * 2 * i) / count + randomBetween(-0.25, 0.25);
    const distance = randomBetween(55, 120);
    const size = randomBetween(20, 40);
    puff.style.cssText =
      `left:${(originX + randomBetween(-36, 36)).toFixed(1)}px;top:${(originY + randomBetween(-22, 16)).toFixed(1)}px;` +
      `--dx:${(Math.cos(angle) * distance).toFixed(1)}px;--dy:${(Math.sin(angle) * distance * 0.55 - 12).toFixed(1)}px;` +
      `--size:${size.toFixed(1)}px;--delay:${randomBetween(0, 0.1).toFixed(2)}s;`;
    fragment.appendChild(puff);
  }
  fxLayer.appendChild(fragment);
}

function spawnBanFx() {
  spawnPuffs(1120, 780, 10);
  const fragment = document.createDocumentFragment();
  const colors = ['#ff5c6c', '#ff8f7a', '#ffd166', '#ff6b6b', '#ffe9a3'];
  for (let i = 0; i < 16; i += 1) {
    const spark = makeEl('span', 'fx fx-spark');
    const angle = randomBetween(0, Math.PI * 2);
    const distance = randomBetween(150, 420);
    spark.style.cssText =
      `left:${randomBetween(1060, 1180).toFixed(1)}px;top:${randomBetween(690, 800).toFixed(1)}px;` +
      `--dx:${(Math.cos(angle) * distance).toFixed(1)}px;--dy:${(Math.sin(angle) * distance * 0.7 - 40).toFixed(1)}px;` +
      `--color:${colors[i % colors.length]};--delay:${randomBetween(0, 0.12).toFixed(2)}s;`;
    fragment.appendChild(spark);
  }
  fxLayer.appendChild(fragment);
}

function clearFx() {
  fxLayer.replaceChildren();
}

// ── Presentasi keputusan ───────────────────────────────────────────────────

const presentationQueue = [];
let presenting = false;
let rattleTimer = null;
let shakeTimer = null;

function setCardEntrant(decision) {
  cardAvatar.textContent = decision.initial;
  cardAvatar.style.background = decision.color;
  cardName.textContent = `@${decision.username}`;
  cardComment.textContent = decision.comment;

  const source = describeSource(decision);
  sourceChip.textContent = source.label;
  sourceChip.dataset.kind = source.kind;

  entrant.style.setProperty('--person-color', decision.color);
  entrantName.textContent = `@${decision.username}`;
  entrantInitial.textContent = decision.initial;
}

function startReview(decision) {
  // Bersihkan sisa animasi keputusan sebelumnya.
  clearFx();
  if (rattleTimer) { clearTimeout(rattleTimer); rattleTimer = null; }
  if (shakeTimer) { clearTimeout(shakeTimer); shakeTimer = null; }
  stage.classList.remove('shake');
  gate.classList.remove('open', 'rattle');
  gateStamp.classList.remove('show');
  gateStamp.removeAttribute('data-decision');
  audio.cancelSpeech();

  stage.dataset.decision = '';
  stage.dataset.phase = 'review';
  mayor.dataset.mood = 'review';

  setCardEntrant(decision);
  cardReply.textContent = 'Sedang menimbang alasanmu…';
  cardReply.classList.add('is-pending');
  cardReply.classList.remove('reply-pop');
  outcomeLabel.textContent = OUTCOME_LABELS[decision.decision];
  outcomeSub.textContent = OUTCOME_SUBS[decision.decision];

  // Siapkan audio TTS selama fase "menilai" supaya siap saat balasan diungkapkan.
  audio.prefetch(decision.reply, decision.decision);

  entrant.className = 'entrant';
  void entrant.offsetWidth;
  entrant.classList.add('is-active', 'is-coming');
}

function revealDecision(decision, stateSnapshot) {
  if (stateSnapshot) applyState(stateSnapshot, { animate: true });

  mayor.dataset.mood = decision.mood;
  stage.dataset.decision = decision.decision;
  stage.dataset.phase = 'reveal';

  cardReply.textContent = decision.reply;
  cardReply.classList.remove('is-pending');
  cardReply.classList.remove('reply-pop');
  void cardReply.offsetWidth;
  cardReply.classList.add('reply-pop');

  gateStamp.dataset.decision = decision.decision;
  gateStampText.textContent = GATE_STAMP_LABELS[decision.decision];
  gateStamp.classList.remove('show');
  void gateStamp.offsetWidth;
  gateStamp.classList.add('show');

  entrant.classList.remove('is-coming');

  if (decision.decision === 'allow') {
    entrant.classList.add('is-allowed');
    gate.classList.add('open');
    spawnAllowFx();
  } else if (decision.decision === 'reject') {
    entrant.classList.add('is-rejected');
    gate.classList.add('rattle');
    rattleTimer = setTimeout(() => {
      gate.classList.remove('rattle');
      rattleTimer = null;
    }, 540);
    spawnPuffs(1120, 792, 8);
  } else {
    entrant.classList.add('is-banned');
    spawnBanFx();
    stage.classList.remove('shake');
    void stage.offsetWidth;
    stage.classList.add('shake');
    shakeTimer = setTimeout(() => {
      stage.classList.remove('shake');
      shakeTimer = null;
    }, 640);
  }

  audio.reveal(decision.decision, decision.reply);

  // Saat overlay dipasang sebagai iframe preview di control room, parent yang memutar suara
  // (supaya efek & TTS sinkron dengan animasi, bukan saat event masih dalam fase "menilai").
  if (window.parent && window.parent !== window) {
    try {
      window.parent.postMessage(
        {
          type: 'kota-receh:reveal',
          decisionId: decision.id,
          decision: decision.decision,
          reply: decision.reply,
        },
        window.location.origin,
      );
    } catch {
      // abaikan
    }
  }
}

function goIdle() {
  clearFx();
  if (rattleTimer) { clearTimeout(rattleTimer); rattleTimer = null; }
  if (shakeTimer) { clearTimeout(shakeTimer); shakeTimer = null; }
  stage.classList.remove('shake');
  gate.classList.remove('open', 'rattle');
  gateStamp.classList.remove('show');
  gateStamp.removeAttribute('data-decision');
  entrant.className = 'entrant';
  mayor.dataset.mood = 'idle';
  stage.dataset.decision = '';
  stage.dataset.phase = 'idle';
}

async function present(decision, stateSnapshot) {
  startReview(decision);
  audio.whoosh();

  await sleep(820);
  revealDecision(decision, stateSnapshot);

  const hold = decision.decision === 'allow' ? 3150 : decision.decision === 'ban' ? 2900 : 2750;
  await sleep(hold);
}

async function drainPresentations() {
  if (presenting) return;
  presenting = true;
  try {
    while (presentationQueue.length > 0) {
      const next = presentationQueue.shift();
      await present(next.decision, next.state);
    }
  } catch (error) {
    console.error('[overlay] Gagal memutar animasi:', error);
  } finally {
    presenting = false;
    goIdle();
  }
}

function enqueuePresentation(rawDecision, state) {
  const decision = normalizeDecision(rawDecision);
  // Mulai siapkan TTS sejak event diterima, supaya audio siap saat giliran animasi tiba.
  audio.prefetch(decision.reply, decision.decision);
  // Kalau antrean terlalu panjang, buang yang paling lama supaya tetap relevan dengan live.
  if (presentationQueue.length >= 5) presentationQueue.shift();
  presentationQueue.push({ decision, state });
  drainPresentations();
}

// ── WebSocket ──────────────────────────────────────────────────────────────

let socket = null;
let reconnectTimer = null;
let offlineHintTimer = null;

function setOfflineHint(visible) {
  offlineNote.classList.toggle('is-visible', visible);
}

function clearOfflineHintTimer() {
  if (offlineHintTimer) {
    clearTimeout(offlineHintTimer);
    offlineHintTimer = null;
  }
}

function handleMessage(message) {
  if (!message || typeof message !== 'object') return;

  if (message.type === 'init' || message.type === 'state') {
    if (message.limits && typeof message.limits === 'object') {
      limits = {
        citizens: Math.max(1, Number(message.limits.citizens) || limits.citizens),
        banned: Math.max(1, Number(message.limits.banned) || limits.banned),
      };
    }
    const applied = applyState(message.state, { animate: message.type === 'state' });
    if (message.type === 'state' && applied) {
      // Server mengirim `state` (bukan `decision`) saat data di-reset dari control room.
      if (message.state?.updatedAt === null || message.state?.updatedAt === undefined) {
        presentationQueue.length = 0;
      }
    }
    return;
  }

  if (message.type === 'decision') {
    enqueuePresentation(message.decision, message.state);
  }
}

function connect() {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  try {
    socket = new WebSocket(`${protocol}//${window.location.host}/ws`);
  } catch (error) {
    console.warn('[overlay] WebSocket gagal dibuat:', error);
    scheduleReconnect();
    return;
  }

  socket.addEventListener('open', () => {
    clearOfflineHintTimer();
    setOfflineHint(false);
    socket.send(JSON.stringify({ type: 'hello', role: 'overlay' }));
  });

  socket.addEventListener('message', (event) => {
    let message;
    try {
      message = JSON.parse(event.data);
    } catch {
      return;
    }
    handleMessage(message);
  });

  socket.addEventListener('close', () => {
    scheduleReconnect();
  });

  socket.addEventListener('error', () => {
    try {
      socket.close();
    } catch {
      // abaikan
    }
  });
}

function scheduleReconnect() {
  clearOfflineHintTimer();
  offlineHintTimer = setTimeout(() => setOfflineHint(true), 1800);
  if (reconnectTimer) clearTimeout(reconnectTimer);
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connect();
  }, 1200);
}

// ── Audio unlock (autoplay browser butuh interaksi pengguna) ────────────────

function unlockAudio() {
  audio.unlock();
}

window.addEventListener('pointerdown', unlockAudio, { passive: true });
window.addEventListener('keydown', unlockAudio);
window.addEventListener('touchstart', unlockAudio, { passive: true });
setTimeout(unlockAudio, 500);

// ── Boot ───────────────────────────────────────────────────────────────────

applyState(
  { revision: 0, stats: { allow: 0, reject: 0, ban: 0 }, citizens: [], banned: [], recent: [], updatedAt: null },
  { animate: false },
);
connect();
