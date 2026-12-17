// Overlay OBS Kota Receh 3D — HUD + WebSocket + orkestrasi animasi panggung Three.js.

import { createAudioKit } from './audio.js';
import { createKotaScene } from './scene3d.js';

const params = new URLSearchParams(window.location.search);
const isPreview = params.get('preview') === '1';
const audioDisabled = params.get('audio') === '0';
const ttsAllowed = params.get('tts') !== '0';
const audio = createAudioKit({
  sfx: !audioDisabled && params.get('sfx') !== '0',
  tts: !audioDisabled && ttsAllowed,
  // Iframe preview (audio=0) tetap memanaskan cache TTS server agar control room bisa memutar suara saat reveal.
  ttsPrefetch: ttsAllowed,
});

const OUTCOME_LABELS = { allow: 'DITERIMA!', reject: 'DITOLAK!', ban: 'DIBANNED!' };
const GATE_STAMP_LABELS = { allow: 'DITERIMA!', reject: 'DITOLAK!', ban: 'DIBANNED!' };
const OUTCOME_SUBS = { allow: 'selamat datang, warga!', reject: 'coba lagi nanti, ya', ban: 'diusir dari gerbang' };
const REVIEW_MS = 900;
const HOLD_MS = { allow: 3250, reject: 2800, ban: 3000 };
const SVG_CHECK =
  '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const $ = (id) => document.getElementById(id);

// ── Elemen HUD ──────────────────────────────────────────────────────────────

const stageScale = $('stageScale');
const stage = $('stage');
const canvas = $('scene3d');
const sceneLoading = $('sceneLoading');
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

// ── Skala panggung 1920×1080 ────────────────────────────────────────────────

function fitStage() {
  const scale = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
  stageScale.style.transform = `scale(${scale})`;
}
window.addEventListener('resize', fitStage);
fitStage();

// ── Panggung 3D ─────────────────────────────────────────────────────────────

let scene = null;
try {
  // `?time=HH:MM` mengunci suasana (mis. 05:00 subuh); tanpa parameter = waktu asli komputer.
  scene = await createKotaScene({ canvas, preview: isPreview, timeOverride: params.get('time') });
  sceneLoading.classList.add('is-hidden');
  window.__kota3d = { debug: () => scene?.debug?.() };
} catch (error) {
  console.error('[overlay] Gagal membuat panggung 3D:', error);
  sceneLoading.innerHTML = '<span>Panggung 3D tidak tersedia (WebGL gagal dimuat).</span>';
}

// ── State & papan skor ──────────────────────────────────────────────────────

let stateRevision = -1;
let limits = { citizens: 7, banned: 5 };
let currentStats = { allow: 0, reject: 0, ban: 0 };
let hudState = { citizens: [], banned: [], recent: [] };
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

    const initial = Array.from(String(item.initial || '★'))[0] || '★';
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
    if (showHint) slot.textContent = type === 'citizen' ? 'Belum ada warga — jadilah yang pertama!' : 'Masih bersih… untuk sekarang.';
    fragment.appendChild(slot);
  }

  container.replaceChildren(fragment);
  return rendered;
}

function applyState(state, { animate = true, syncScene = true } = {}) {
  if (!state || typeof state !== 'object') return false;
  const revision = Number.isFinite(Number(state.revision)) ? Number(state.revision) : 0;
  if (revision < stateRevision) return false;
  stateRevision = revision;
  hudState = state;

  const citizens = Array.isArray(state.citizens) ? state.citizens : [];
  const banned = Array.isArray(state.banned) ? state.banned : [];
  const isReset = state.updatedAt === null || state.updatedAt === undefined;

  const nextStats = {
    allow: Math.max(0, Number(state.stats?.allow) || 0),
    reject: Math.max(0, Number(state.stats?.reject) || 0),
    ban: Math.max(0, Number(state.stats?.ban) || 0),
  };
  updateStat(statAllow, currentStats.allow, nextStats.allow, animate);
  updateStat(statReject, currentStats.reject, nextStats.reject, animate);
  updateStat(statBan, currentStats.ban, nextStats.ban, animate);
  currentStats = nextStats;

  if (isReset) {
    knownCitizenIds.clear();
    knownBannedIds.clear();
  }

  const shownCitizens = renderBoardList({ container: citizenList, items: citizens, max: limits.citizens, type: 'citizen', known: knownCitizenIds, animate });
  const shownBanned = renderBoardList({ container: shameList, items: banned, max: limits.banned, type: 'shame', known: knownBannedIds, animate });
  citizenCount.textContent = `${shownCitizens}/${limits.citizens}`;
  shameCount.textContent = `${shownBanned}/${limits.banned}`;

  if (syncScene && scene) {
    scene.setCitizens(citizens, { reset: isReset });
  }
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

// ── Presentasi keputusan ───────────────────────────────────────────────────

const presentationQueue = [];
let presenting = false;

function setCardEntrant(decision) {
  cardAvatar.textContent = decision.initial;
  cardAvatar.style.background = decision.color;
  cardName.textContent = `@${decision.username}`;
  cardComment.textContent = decision.comment;

  const source = describeSource(decision);
  sourceChip.textContent = source.label;
  sourceChip.dataset.kind = source.kind;
}

function startReview(decision) {
  gateStamp.classList.remove('show');
  gateStamp.removeAttribute('data-decision');
  audio.cancelSpeech();

  stage.dataset.decision = '';
  stage.dataset.phase = 'review';

  setCardEntrant(decision);
  cardReply.textContent = 'Sedang menimbang alasanmu…';
  cardReply.classList.add('is-pending');
  cardReply.classList.remove('reply-pop');
  outcomeLabel.textContent = OUTCOME_LABELS[decision.decision];
  outcomeSub.textContent = OUTCOME_SUBS[decision.decision];

  // Siapkan audio TTS selama fase "menilai" supaya siap saat balasan diungkapkan.
  audio.prefetch(decision.reply, decision.decision);
  scene?.beginReview(decision);
}

function revealDecision(decision, stateSnapshot) {
  // Panggung 3D menerima snapshot yang sama dan menyinkronkan warga (skip entrant yang baru masuk).
  scene?.reveal(decision, stateSnapshot ?? { citizens: hudState.citizens });
  if (stateSnapshot) applyState(stateSnapshot, { animate: true, syncScene: false });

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
  gateStamp.classList.remove('show');
  gateStamp.removeAttribute('data-decision');
  stage.dataset.decision = '';
  stage.dataset.phase = 'idle';
  scene?.goIdle();
  // Pastikan panggung sinkron dengan state terakhir (termasuk setelah reset).
  if (scene && hudState?.citizens) scene.setCitizens(hudState.citizens);
}

async function present(decision, stateSnapshot) {
  startReview(decision);
  audio.whoosh();

  await sleep(REVIEW_MS);
  revealDecision(decision, stateSnapshot);

  await sleep(HOLD_MS[decision.decision] ?? 2800);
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
    if (message.type === 'init' && message.tts) {
      audio.setServerTts(message.tts.available === true);
    }
    if (message.limits && typeof message.limits === 'object') {
      limits = {
        citizens: Math.max(1, Number(message.limits.citizens) || limits.citizens),
        banned: Math.max(1, Number(message.limits.banned) || limits.banned),
      };
    }
    const applied = applyState(message.state, { animate: message.type === 'state', syncScene: true });
    if (message.type === 'state' && applied) {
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

// ── Audio unlock ───────────────────────────────────────────────────────────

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
  { animate: false, syncScene: true },
);
connect();
