// Overlay OBS Kota Receh 3D — HUD + WebSocket + orkestrasi animasi panggung Three.js.

import { createAudioKit, estimateSpeechMs } from './audio.js';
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
const PARTY_TITLES = { joget: 'PESTA JOGET!', pesta: 'PESTA RAYA!' };
const PARTY_QUEUE_MAX = 3;
const PARTY_GAP_MS = 420;
const PARTY_PESTA_RETURN_MS = 1280;
const REVIEW_MS = 750;
const HOLD_MS = { allow: 3200, reject: 2700, ban: 2900 };
const rupiahFormatter = new Intl.NumberFormat('id-ID');

function formatRupiah(value) {
  return `Rp ${rupiahFormatter.format(Math.max(0, Math.round(Number(value) || 0)))}`;
}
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
const vipChip = $('vipChip');
const cardComment = $('cardComment');
const cardReply = $('cardReply');
const outcomeLabel = $('outcomeLabel');
const outcomeSub = $('outcomeSub');
const offlineNote = $('offlineNote');
const partyBanner = $('partyBanner');
const partyTitle = $('partyTitle');
const partySub = $('partySub');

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
  // `?theme=christmas|off` mengatur tema Natal; tanpa parameter = otomatis (1 Des–6 Jan).
  scene = await createKotaScene({
    canvas,
    preview: isPreview,
    timeOverride: params.get('time'),
    theme: params.get('theme'),
  });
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
      if (item.vip) row.classList.add('is-vip');
      const rank = makeEl('span', 'rank', String(index + 1));
      const badge = makeEl('span', item.vip ? 'row-badge row-badge--vip' : 'row-badge');
      if (item.vip) badge.textContent = 'VIP';
      else badge.innerHTML = SVG_CHECK;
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
  const comment = String(data.comment || '(tidak memberikan alasan)');
  const reply = String(data.reply || fallbackReply);
  const hasRealComment = comment && !/^\(.*\)$/.test(comment);
  const speechFallback = hasRealComment
    ? `${/[.!?…]$/.test(comment) ? comment : `${comment}.`} ${reply}`
    : reply;
  const speech = typeof data.speech === 'string' && data.speech.trim() ? data.speech : speechFallback;

  return {
    id: String(data.id ?? Math.random().toString(36).slice(2)),
    username: String(data.username || 'anonim'),
    initial: Array.from(String(data.initial || '★'))[0] || '★',
    color: /^#[0-9a-f]{6}$/i.test(String(data.color || '')) ? data.color : '#ffd166',
    comment,
    decision,
    reply,
    speech,
    vip: decision === 'allow' && Boolean(data.vip),
    mood,
    engine: String(data.engine || 'rules'),
    source: String(data.source || 'test'),
  };
}

function postToParent(payload) {
  if (!window.parent || window.parent === window) return;
  try {
    window.parent.postMessage(payload, window.location.origin);
  } catch {
    // abaikan
  }
}

// ── Presentasi keputusan ───────────────────────────────────────────────────

const presentationQueue = [];
let presenting = false;
let presentationRun = null;

/** Sinyal pembatalan supaya presentasi/ucapan bisa dipotong seketika saat pesta prioritas datang. */
function createPresentationRun() {
  let cancelResolve = null;
  const cancelPromise = new Promise((resolve) => {
    cancelResolve = resolve;
  });
  const listeners = new Set();
  return {
    cancelled: false,
    cancel() {
      if (this.cancelled) return;
      this.cancelled = true;
      cancelResolve(false);
      for (const fn of listeners) fn();
      listeners.clear();
    },
    wait(ms) {
      if (this.cancelled) return Promise.resolve(false);
      return new Promise((resolve) => {
        let done = false;
        const finish = (ok) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          listeners.delete(onCancel);
          resolve(ok);
        };
        const onCancel = () => finish(false);
        const timer = setTimeout(() => finish(true), ms);
        listeners.add(onCancel);
      });
    },
    race(promise) {
      if (this.cancelled) return Promise.resolve(false);
      return new Promise((resolve) => {
        let done = false;
        const finish = (value) => {
          if (done) return;
          done = true;
          listeners.delete(onCancel);
          resolve(value);
        };
        const onCancel = () => finish(false);
        listeners.add(onCancel);
        Promise.resolve(promise).then(
          (value) => finish(value),
          () => finish(false),
        );
        cancelPromise.then(() => finish(false));
      });
    },
  };
}

// ── Teks ngobrol muncul per kata mengikuti ucapan Pak Mayor ────────────────

let speechWords = null;

function cancelSpeechWords() {
  const state = speechWords;
  speechWords = null;
  if (state?.timer) clearInterval(state.timer);
}

function applySpeechWords(state, progress) {
  const p = Math.max(0, Math.min(1, Number(progress) || 0));
  while (state.shown < state.words.length && state.words[state.shown].at <= p + 1e-6) {
    state.words[state.shown].el.classList.add('is-visible');
    state.shown += 1;
  }
  const currentIndex = p < 0.999 && state.shown > 0 ? state.shown - 1 : -1;
  for (let i = 0; i < state.words.length; i += 1) {
    state.words[i].el.classList.toggle('is-current', i === currentIndex);
  }
}

function finishSpeechWords() {
  const state = speechWords;
  if (!state) return;
  if (state.timer) {
    clearInterval(state.timer);
    state.timer = 0;
  }
  state.active = false;
  for (const word of state.words) {
    word.el.classList.add('is-visible');
    word.el.classList.remove('is-current');
  }
  state.shown = state.words.length;
}

/** Progres dari audio nyata (TTS server / boundary Web Speech). Timer estimasi dipakai bila audio dimatikan. */
function setSpeechProgress(progress) {
  const state = speechWords;
  if (!state || !state.active) return;
  const p = Math.max(0, Math.min(1, Number(progress) || 0));
  state.external = state.external === null ? p : Math.max(state.external, p);
  state.externalSeen = true;
  state.externalAt = performance.now();
  applySpeechWords(state, state.external);
  if (state.external >= 1) {
    state.active = false;
    if (state.timer) {
      clearInterval(state.timer);
      state.timer = 0;
    }
    for (const word of state.words) word.el.classList.remove('is-current');
  }
}

function buildSpeechWordSpans(container, text, startOffset, totalChars, wordsOut) {
  container.textContent = '';
  const tokens = String(text ?? '').split(/(\s+)/).filter((part) => part.length > 0);
  let offset = startOffset;
  for (const token of tokens) {
    if (/^\s+$/.test(token)) {
      container.appendChild(document.createTextNode(token));
      offset += token.length;
      continue;
    }
    const span = document.createElement('span');
    span.className = 'speech-word';
    span.textContent = token;
    container.appendChild(span);
    wordsOut.push({ el: span, at: offset / totalChars });
    offset += token.length;
  }
  return offset;
}

/**
 * Pecah teks komentar + balasan menjadi kata-kata yang tersembunyi lalu muncul satu per satu.
 * Posisi kemunculan tiap kata dihitung dari panjang karakter relatif terhadap total teks ucapan,
 * sehingga sinkron dengan progres audio (atau estimasi durasi saat audio=0).
 */
function startSpeechWords(decision) {
  cancelSpeechWords();
  const comment = String(decision.comment ?? '');
  const reply = String(decision.reply ?? '');
  const hasRealComment = Boolean(comment) && !/^\(.*\)$/.test(comment);
  const commentSpeech = hasRealComment ? (/[.!?…]$/.test(comment) ? comment : `${comment}.`) : '';
  const replyOffset = commentSpeech ? commentSpeech.length + 1 : 0;
  const totalChars = Math.max(1, replyOffset + reply.length);
  const words = [];
  if (hasRealComment) {
    buildSpeechWordSpans(cardComment, comment, 0, totalChars, words);
  } else {
    cardComment.textContent = comment || '—';
  }
  buildSpeechWordSpans(cardReply, reply, replyOffset, totalChars, words);

  const estimatedMs = Math.max(600, estimateSpeechMs(decision.speech || reply));
  const state = {
    words,
    totalChars,
    shown: 0,
    startedAt: performance.now(),
    estimatedMs,
    external: null,
    externalAt: 0,
    externalSeen: false,
    active: true,
    timer: 0,
  };
  speechWords = state;
  const tick = () => {
    if (speechWords !== state || !state.active) return;
    const now = performance.now();
    let progress;
    if (state.externalSeen && now - state.externalAt < 700) {
      progress = state.external;
    } else {
      progress = Math.min(0.995, (now - state.startedAt) / state.estimatedMs);
    }
    applySpeechWords(state, progress);
    if (progress >= 0.995 && state.shown >= state.words.length) {
      state.active = false;
      if (state.timer) {
        clearInterval(state.timer);
        state.timer = 0;
      }
    }
  };
  state.tick = tick;
  tick();
  state.timer = setInterval(tick, 40);
}

function setCardEntrant(decision) {
  cardAvatar.textContent = decision.initial;
  cardAvatar.style.background = decision.color;
  cardName.textContent = `@${decision.username}`;
  cardComment.textContent = decision.comment;

  const source = describeSource(decision);
  sourceChip.textContent = source.label;
  sourceChip.dataset.kind = source.kind;
  if (vipChip) {
    vipChip.hidden = !decision.vip;
    vipChip.classList.toggle('is-visible', decision.vip);
  }
  cardAvatar.classList.toggle('is-vip', decision.vip);
}

function startReview(decision) {
  cancelSpeechWords();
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

  // Siapkan audio TTS (komentar + balasan) selama fase "menilai" supaya siap saat Pak Mayor bicara.
  audio.prefetch(decision.speech, decision.decision);
  scene?.beginReview(decision);
}

function beginSpeaking(decision) {
  stage.dataset.phase = 'speaking';
  cardReply.classList.remove('is-pending');
  cardReply.classList.remove('reply-pop');

  // Teks ngobrol (komentar + balasan) muncul per kata mengikuti ucapan Pak Mayor.
  startSpeechWords(decision);

  // Kamera zoom ke wajah Pak Mayor + animasi mulut berbicara.
  scene?.beginSpeaking(decision);

  // Control room (parent) memutar suara saat Pak Mayor mulai berbicara, bukan saat reveal.
  postToParent({
    type: 'kota-receh:speak',
    decisionId: decision.id,
    decision: decision.decision,
    speech: decision.speech,
    reply: decision.reply,
  });
}

/**
 * Pak Mayor mengucapkan "teks dia" (komentar penonton) + "teks balasannya" sampai selesai.
 * Kalau audio lokal aktif (OBS / overlay standalone), tunggu audio benar-benar selesai.
 * Kalau audio dimatikan (iframe preview / tes visual), pakai estimasi durasi bicara.
 */
async function performSpeech(decision, run) {
  if (run.cancelled) return false;
  const estimated = estimateSpeechMs(decision.speech);
  const startedAt = performance.now();
  const speechTextLength = Math.max(1, String(decision.speech || '').length);
  const localSpeech = audio
    .speakSpeech(decision.speech, decision.decision, {
      onProgress: (progress) => setSpeechProgress(progress),
      onBoundary: (charIndex) => {
        // Web Speech API: posisi karakter kata yang sedang diucapkan → progres kata.
        const total = speechWords?.totalChars || speechTextLength;
        setSpeechProgress(Math.max(0, Math.min(1, Number(charIndex) / total)));
      },
    })
    .catch(() => false);
  const guard = sleep(estimated * 2 + 4000).then(() => false);
  let played = false;
  try {
    played = await run.race(Promise.race([localSpeech, guard]));
  } catch {
    played = false;
  }
  if (run.cancelled) return false;
  if (!played) {
    const remaining = estimated - (performance.now() - startedAt);
    if (remaining > 0) {
      const waited = await run.wait(remaining);
      if (!waited) return false;
    }
  }
  if (run.cancelled) return false;
  finishSpeechWords();
  return true;
}

function revealDecision(decision, stateSnapshot) {
  // Semua kata sudah muncul setelah Pak Mayor selesai bicara; tampilkan teks penuh biasa.
  finishSpeechWords();
  cardComment.textContent = decision.comment;
  cardReply.textContent = decision.reply;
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

  // Efek stempel/fanfare/sirine (TTS sudah selesai diucapkan sebelum titik ini).
  audio.playDecision(decision.decision);

  // Parent control room memutar efek suara reveal (TTS-nya sudah diputar saat fase speaking).
  postToParent({
    type: 'kota-receh:reveal',
    decisionId: decision.id,
    decision: decision.decision,
    reply: decision.reply,
  });
}

function goIdle() {
  cancelSpeechWords();
  gateStamp.classList.remove('show');
  gateStamp.removeAttribute('data-decision');
  stage.dataset.decision = '';
  stage.dataset.phase = 'idle';
  audio.cancelSpeech();
  scene?.goIdle();
  // Pastikan panggung sinkron dengan state terakhir (termasuk setelah reset).
  if (scene && hudState?.citizens) scene.setCitizens(hudState.citizens);
}

async function present(decision, stateSnapshot, run) {
  if (run.cancelled) return;
  startReview(decision);
  audio.whoosh();

  // 1. Pengunjung berlari ke gerbang + pintu menutup + Pak Mayor bersiap.
  if (!(await run.wait(REVIEW_MS))) return;
  if (run.cancelled) return;

  // 2. Pak Mayor berbicara (zoom ke wajah, mulut bergerak) membaca komentar lalu balasannya.
  beginSpeaking(decision);
  const spoke = await performSpeech(decision, run);
  if (!spoke || run.cancelled) return;

  // 3. Baru setelah selesai bicara: putusan diumumkan & gerbang terbuka (jika allow).
  revealDecision(decision, stateSnapshot);

  // 4. Tahan adegan hasil putusan sebelum idle / keputusan berikutnya.
  await run.wait(HOLD_MS[decision.decision] ?? 2800);
}

/** Pesta selalu prioritas: selama pesta/antreannya ada, presentasi keputusan ditahan dulu. */
function isPartyBlockingPresentations() {
  return Boolean(activeParty || partyGapTimer || partyQueue.length > 0);
}

/** Potong presentasi & ucapan yang sedang berjalan seketika (dipakai saat pesta datang / reset). */
function cutPresentation({ notifyParent = true } = {}) {
  const run = presentationRun;
  presentationRun = null;
  presenting = false;
  if (run) run.cancel();
  presentationQueue.length = 0;
  audio.cancelSpeech();
  if (notifyParent) postToParent({ type: 'kota-receh:cut', reason: 'party' });
}

async function drainPresentations() {
  if (presenting) return;
  if (isPartyBlockingPresentations()) return;
  presenting = true;
  const run = createPresentationRun();
  presentationRun = run;
  try {
    while (!run.cancelled && presentationQueue.length > 0) {
      const next = presentationQueue.shift();
      await present(next.decision, next.state, run);
    }
  } catch (error) {
    console.error('[overlay] Gagal memutar animasi:', error);
  } finally {
    if (presentationRun === run) {
      presentationRun = null;
      presenting = false;
      if (!run.cancelled) goIdle();
    }
  }
}

function enqueuePresentation(rawDecision, state) {
  const decision = normalizeDecision(rawDecision);
  // Mulai siapkan TTS (komentar + balasan) sejak event diterima, supaya audio siap saat giliran bicara tiba.
  audio.prefetch(decision.speech, decision.decision);
  // Kalau antrean terlalu panjang, buang yang paling lama supaya tetap relevan dengan live.
  if (presentationQueue.length >= 5) presentationQueue.shift();
  presentationQueue.push({ decision, state });
  if (!isPartyBlockingPresentations()) drainPresentations();
}

// ── Pesta Joget (gift TikTok ≥ ambang) ─────────────────────────────────────

const partyQueue = [];
let activeParty = null;
let partyHideTimer = null;
let partyGapTimer = null;

function normalizeParty(raw) {
  const data = raw && typeof raw === 'object' ? raw : {};
  const tier = data.tier === 'pesta' ? 'pesta' : 'joget';
  const fallbackMs = tier === 'pesta' ? 14000 : 9000;
  const durationMs = Math.min(60000, Math.max(2000, Number(data.durationMs) || fallbackMs));
  return {
    id: String(data.id || `party-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`),
    tier,
    username: String(data.username || 'tamu').slice(0, 24),
    giftName: String(data.giftName || 'hadiah').slice(0, 32),
    color: /^#[0-9a-f]{6}$/i.test(String(data.color || '')) ? data.color : '#ffd166',
    initial: Array.from(String(data.initial || data.username || '★'))[0] || '★',
    amountIdr: Math.max(0, Math.round(Number(data.amountIdr) || 0)),
    diamonds: Math.max(0, Math.round(Number(data.diamonds) || 0)),
    durationMs,
    ts: Number(data.ts) || Date.now(),
  };
}

function clearPartyTimers() {
  if (partyHideTimer) {
    clearTimeout(partyHideTimer);
    partyHideTimer = null;
  }
  if (partyGapTimer) {
    clearTimeout(partyGapTimer);
    partyGapTimer = null;
  }
}

/** Pamflet/banner pesta langsung dihilangkan setelah pesta selesai. */
function hidePartyBanner() {
  // Hapus atribut data-party sepenuhnya (bukan diisi '') supaya CSS .stage[data-party] tidak nyangkut.
  stage.removeAttribute('data-party');
  partyBanner.classList.remove('is-playing');
  delete partyBanner.dataset.tier;
  partyBanner.hidden = true;
  partyBanner.setAttribute('aria-hidden', 'true');
}

function startNextParty() {
  if (activeParty || partyQueue.length === 0) return;
  // Kalau masih ada presentasi berjalan, potong dulu — pesta selalu prioritas.
  if (presenting || presentationRun || stage.dataset.phase !== 'idle') {
    cutPresentation();
    goIdle();
  }
  const party = partyQueue.shift();
  activeParty = party;

  partyBanner.hidden = false;
  partyBanner.setAttribute('aria-hidden', 'false');
  partyTitle.textContent = PARTY_TITLES[party.tier];
  partySub.textContent = `★ @${party.username} • ${party.giftName} • ${formatRupiah(party.amountIdr)}`;
  partyBanner.style.setProperty('--party-ms', `${party.durationMs}ms`);
  partyBanner.dataset.tier = party.tier;
  stage.dataset.party = party.tier;
  partyBanner.classList.remove('is-playing');
  void partyBanner.offsetWidth;
  partyBanner.classList.add('is-playing');

  scene?.startParty?.(party);
  audio.playParty(party.tier, party.durationMs);
  // Control room dengan Suara: On memutar musik pesta lewat pesan ini.
  postToParent({
    type: 'kota-receh:party',
    partyId: party.id,
    tier: party.tier,
    durationMs: party.durationMs,
  });

  partyHideTimer = setTimeout(finishParty, party.durationMs);
}

function finishParty() {
  const endedTier = activeParty?.tier || null;
  if (partyHideTimer) {
    clearTimeout(partyHideTimer);
    partyHideTimer = null;
  }
  if (!activeParty) return;
  activeParty = null;
  // Banner/pamflet langsung hilang; scene pesta keluar perlahan (khusus Pesta Raya).
  hidePartyBanner();
  scene?.stopParty?.(false);
  const gap = endedTier === 'pesta' ? PARTY_PESTA_RETURN_MS : PARTY_GAP_MS;
  if (partyGapTimer) clearTimeout(partyGapTimer);
  partyGapTimer = setTimeout(() => {
    partyGapTimer = null;
    const proceed = () => {
      if (partyQueue.length > 0) startNextParty();
      else drainPresentations();
    };
    // Pastikan panggung Pesta Raya sudah benar-benar kembali ke gerbang (animasi kembali halus).
    if (endedTier === 'pesta' && scene?.isPartyStageActive?.()) {
      const startedAt = performance.now();
      const tick = () => {
        if (!scene?.isPartyStageActive?.() || performance.now() - startedAt > 4500) {
          partyGapTimer = null;
          proceed();
          return;
        }
        partyGapTimer = setTimeout(tick, 80);
      };
      tick();
    } else {
      proceed();
    }
  }, gap);
}

function enqueueParty(rawParty) {
  const party = normalizeParty(rawParty);
  if (partyQueue.length >= PARTY_QUEUE_MAX) partyQueue.shift();
  partyQueue.push(party);
  if (!activeParty && !partyGapTimer) startNextParty();
}

/** Dipanggil saat event party masuk: potong ucapan/presentasi yang sedang berjalan lalu mulai pesta. */
function prioritizeParty(rawParty) {
  const busyPresenting =
    presenting ||
    Boolean(presentationRun) ||
    presentationQueue.length > 0 ||
    stage.dataset.phase !== 'idle';
  if (busyPresenting) {
    cutPresentation();
    goIdle();
  }
  enqueueParty(rawParty);
}

function cancelParties() {
  partyQueue.length = 0;
  clearPartyTimers();
  activeParty = null;
  hidePartyBanner();
  scene?.stopParty?.(true);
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
        cutPresentation({ notifyParent: false });
        cancelParties();
        goIdle();
      }
    }
    return;
  }

  if (message.type === 'decision') {
    enqueuePresentation(message.decision, message.state);
    return;
  }

  if (message.type === 'party') {
    prioritizeParty(message.party);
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
