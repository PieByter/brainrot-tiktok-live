// Overlay OBS Hogwarts 3D — HUD + WebSocket + orkestrasi presentasi & pesta sihir.

import { createAudioKit, estimateSpeechMs } from './audio.js';
import { createHogwartsScene } from './scene3d.js';
import { drawClipHud } from './cliphud.js';

const params = new URLSearchParams(window.location.search);
const isPreview = params.get('preview') === '1';
const VIEW = document.documentElement.dataset.view || 'overlay';
const IS_PORTRAIT = document.documentElement.dataset.layout === 'portrait';
const HUD_LAYOUT = document.documentElement.dataset.hud === 'right' ? 'right' : 'top';
const STAGE_W = IS_PORTRAIT ? 1080 : 1920;
const STAGE_H = IS_PORTRAIT ? 1920 : 1080;
const audioDisabled = params.get('audio') === '0';
const ttsAllowed = params.get('tts') !== '0';
// Perekam klip (bukan /hud): audio SFX/TTS tetap dibuat ke bus rekaman walau monitor dimatikan
// (iframe preview memakai audio=0 agar tidak dobel suara dengan control room, tapi klipnya tetap bersuara).
const recordAudio = VIEW !== 'hud' && params.get('record') !== '0';
const previewSilent = isPreview && audioDisabled;
const audio = createAudioKit({
  sfx: !audioDisabled && params.get('sfx') !== '0',
  tts: audioDisabled ? previewSilent && ttsAllowed : ttsAllowed,
  // Iframe preview (audio=0) tetap memanaskan cache TTS server agar control room bisa memutar suara saat reveal.
  ttsPrefetch: ttsAllowed,
  record: recordAudio,
  monitor: !audioDisabled,
  browserTts: !previewSilent,
});

const TEAM_META = {
  gryffindor: { id: 'gryffindor', label: 'Gryffindor', color: '#b8202e', accent: '#ffc857', emblem: '🦁', kind: 'standard' },
  hufflepuff: { id: 'hufflepuff', label: 'Hufflepuff', color: '#d9a514', accent: '#ffe27a', emblem: '🦡', kind: 'standard' },
  slytherin: { id: 'slytherin', label: 'Slytherin', color: '#1b8a4b', accent: '#d5dee8', emblem: '🐍', kind: 'standard' },
  ravenclaw: { id: 'ravenclaw', label: 'Ravenclaw', color: '#2f62b5', accent: '#e2a64b', emblem: '🦅', kind: 'standard' },
  royal: { id: 'royal', label: 'Royal Champion', color: '#6d3bd4', accent: '#ffd15c', emblem: '👑', kind: 'special' },
  death: { id: 'death', label: 'Death Eaters', color: '#3d1a63', accent: '#83ff6b', emblem: '💀', kind: 'special' },
  neutral: { id: 'neutral', label: 'Belum Disortir', color: '#4a5578', accent: '#cbd5f5', emblem: '🎩', kind: 'neutral' },
};
const TEAM_IDS = ['gryffindor', 'hufflepuff', 'slytherin', 'ravenclaw', 'royal', 'death'];
const NEUTRAL_COLORS = ['#4f86c6', '#c7654f', '#4fa58a', '#9a6bd1', '#c99a3f', '#5a8f5f', '#b85f88', '#6178a8'];
const ROW_TEAM_LABEL = { gryffindor: 'Gryffindor', hufflepuff: 'Hufflepuff', slytherin: 'Slytherin', ravenclaw: 'Ravenclaw', royal: 'Royal', death: 'Death Eaters' };

const DEFAULT_ACCENT = { rgb: '245, 199, 107', soft: '#ffe6ae' };
const DECISION_ACCENT = {
  reject: { rgb: '255, 169, 77', soft: '#ffc57e' },
  ban: { rgb: '255, 92, 108', soft: '#ff98a3' },
};

const DECISION_STAMPS = {
  reject: { main: 'DITOLAK!', sub: 'PORTAL HOGWARTS TERTUTUP', kicker: 'KEPUTUSAN KEPALA HOGWARTS', outcomeSub: 'coba lagi nanti, ya' },
  ban: { main: 'DIBANNED!', sub: 'KUTUKAN DEATH EATERS', kicker: 'KEPUTUSAN KEPALA HOGWARTS', outcomeSub: 'diusir dari portal' },
};

const SPELL_TITLES = { spell: 'PESTA SIHIR!', ball: 'ROYAL BALL!' };
const CELEBRATION_QUEUE_MAX = 3;
const CELEBRATION_GAP_MS = 420;
const CELEBRATION_BALL_RETURN_MS = 1280;
const REVIEW_MS = 1500;
const HOLD_MS = { allow: 3300, reject: 2700, ban: 3000 };
const rupiahFormatter = new Intl.NumberFormat('id-ID');

function formatRupiah(value) {
  return `Rp ${rupiahFormatter.format(Math.max(0, Math.round(Number(value) || 0)))}`;
}

function hashString(value) {
  const text = String(value ?? '');
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function hexToRgbString(hex) {
  const raw = String(hex || '').replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(raw)) return '245, 199, 107';
  return `${parseInt(raw.slice(0, 2), 16)}, ${parseInt(raw.slice(2, 4), 16)}, ${parseInt(raw.slice(4, 6), 16)}`;
}

function pickTextColor(hex) {
  const raw = String(hex || '').replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(raw)) return '#ffffff';
  const r = parseInt(raw.slice(0, 2), 16) / 255;
  const g = parseInt(raw.slice(2, 4), 16) / 255;
  const b = parseInt(raw.slice(4, 6), 16) / 255;
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  return lum > 0.58 ? '#171a35' : '#ffffff';
}

function neutralColorFor(username) {
  return NEUTRAL_COLORS[hashString(String(username || '').toLowerCase()) % NEUTRAL_COLORS.length];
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
const gateStampKicker = $('gateStampKicker');
const gateStampText = $('gateStampText');
const gateStampSub = $('gateStampSub');
const statAllow = $('statAllow');
const statReject = $('statReject');
const statBan = $('statBan');
const citizenCount = $('citizenCount');
const shameCount = $('shameCount');
const teamGrid = $('teamGrid');
const citizenList = $('citizenList');
const shameList = $('shameList');
const cardAvatar = $('cardAvatar');
const cardName = $('cardName');
const sourceChip = $('sourceChip');
const vipChip = $('vipChip');
const teamChip = $('teamChip');
const cardComment = $('cardComment');
const cardReply = $('cardReply');
const outcomeLabel = $('outcomeLabel');
const outcomeSub = $('outcomeSub');
const offlineNote = $('offlineNote');
const celebrationBanner = $('celebrationBanner');
const celebrationTitle = $('celebrationTitle');
const celebrationSub = $('celebrationSub');
const celebrationEmojiLeft = $('celebrationEmojiLeft');
const celebrationEmojiRight = $('celebrationEmojiRight');
const houseCupEl = $('houseCup');
const cupBars = $('cupBars');
const cupWeekChamp = $('cupWeekChamp');
const cupMonthChamp = $('cupMonthChamp');
const pollQuestionEl = $('pollQuestion');
const pollChipsEl = $('pollChips');
const pollTotalEl = $('pollTotal');
const duelBanner = $('duelBanner');
const duelTitle = $('duelTitle');
const duelSub = $('duelSub');
const eventToast = $('eventToast');

// ── Skala panggung: 1920×1080 (landscape) atau 1080×1920 (portrait 9:16) ────

function fitStage() {
  const scale = Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H);
  stageScale.style.transform = `scale(${scale})`;
}
window.addEventListener('resize', fitStage);
fitStage();

// ── Panggung 3D ─────────────────────────────────────────────────────────────

let scene = null;
if (VIEW !== 'hud') {
  try {
    scene = await createHogwartsScene({ canvas, preview: isPreview, layout: IS_PORTRAIT ? 'portrait' : 'landscape', hudLayout: HUD_LAYOUT });
    sceneLoading.classList.add('is-hidden');
    window.__hogwarts3d = {
      debug: () => scene?.debug?.(),
      setVisible: (name, visible) => scene?.setDebugVisible?.(name, visible),
      probe: (nx, ny) => scene?.probe?.(nx, ny) ?? [],
      setThemeOverride: (mode) => scene?.setThemeOverride?.(mode),
    };
  } catch (error) {
    console.error('[overlay] Gagal membuat panggung 3D:', error);
    sceneLoading.innerHTML = '<span>Panggung 3D tidak tersedia (WebGL gagal dimuat).</span>';
  }
} else {
  // Mode HUD saja: tidak membuat WebGL; latar transparan untuk ditumpuk di atas /scene.
  sceneLoading.classList.add('is-hidden');
}

// ── Tema pagi/malam: sinkronkan copy kartu idle + atribut tema di #stage ────
const idleTitle = $('idleTitle');
const IDLE_TITLES = {
  pagi: 'Portal ajaib bersinar di pagi Hogwarts — tim mana yang memanggilmu?',
  malam: 'Portal ajaib menyala di malam Hogwarts — tim mana yang memanggilmu?',
};
let appliedTheme = '';
function syncThemeChrome() {
  const theme = scene?.getTheme?.() ?? 'malam';
  if (theme === appliedTheme) return;
  appliedTheme = theme;
  stage.dataset.theme = theme;
  if (idleTitle) idleTitle.textContent = IDLE_TITLES[theme] || IDLE_TITLES.malam;
}
syncThemeChrome();
setInterval(syncThemeChrome, 700);

// ── Perekam klip 15 detik terakhir (3D + HUD + audio → WebM) ───────────────

/** Snapshot data untuk menggambar HUD klip di kanvas komposisi. */
function buildClipView() {
  const d = currentClipDecision;
  const phase = stage?.dataset?.phase || 'idle';
  let revealedTeam = null;
  if (d && phase === 'reveal' && d.decision === 'allow' && TEAM_META[d.team]) {
    const meta = TEAM_META[d.team];
    revealedTeam = { label: meta.label, color: meta.color, emblem: meta.emblem };
  }
  let outcome = null;
  if (d) {
    const stamp = stampContentFor(d);
    outcome = {
      main: outcomeLabel?.textContent || stamp.main,
      sub: gateStampSub?.textContent || stamp.sub,
      kicker: gateStampKicker?.textContent || stamp.kicker,
    };
  }
  const source = d ? describeSource(d) : null;
  const stats = {
    allow: Math.max(0, Number(currentStats?.allow) || 0),
    reject: Math.max(0, Number(currentStats?.reject) || 0),
    ban: Math.max(0, Number(currentStats?.ban) || 0),
  };
  let celebration = null;
  if (activeCelebration) {
    celebration = {
      type: 'celebration',
      title: SPELL_TITLES[activeCelebration.tier] || 'PESTA SIHIR!',
      sub: `★ @${activeCelebration.username} • ${activeCelebration.giftName} • ${formatRupiah(activeCelebration.amountIdr)}`,
    };
  }
  let duel = null;
  if (activeDuel) {
    const c = activeDuel.challenger;
    const o = activeDuel.opponent;
    if (activeDuel.winnerAnnounced && activeDuel.winner) {
      const w = activeDuel.winner;
      duel = {
        type: 'duel',
        win: true,
        title: `🏆 @${w.username} MENANG!`,
        sub: `⚔️ ${w.emblem} ${w.teamLabel} · skor ${w.score} — @${c.username} vs @${o.username}`,
      };
    } else {
      duel = {
        type: 'duel',
        win: false,
        title: '⚔️ DUEL PENYIHIR!',
        sub: `@${c.username} ${c.emblem} ${c.teamLabel} vs @${o.username} ${o.emblem} ${o.teamLabel}`,
      };
    }
  }
  const toast = overlayToast && performance.now() < overlayToast.until ? { text: overlayToast.text, tone: overlayToast.tone } : null;
  return {
    portrait: IS_PORTRAIT,
    width: STAGE_W,
    height: STAGE_H,
    stats,
    cup: {
      weekPoints: cupSummary.weekPoints,
      weekLeader: cupSummary.weekLeader,
      monthLeader: cupSummary.monthLeader,
      lastWeekChampion: cupSummary.lastWeekChampion,
      lastMonthChampion: cupSummary.lastMonthChampion,
    },
    poll: pollState,
    phase,
    decision: d
      ? {
          username: d.username,
          initial: d.initial,
          comment: d.comment,
          reply: d.reply,
          decision: d.decision,
          team: d.team,
          sourceLabel: source?.label || '',
        }
      : null,
    revealedTeam,
    outcome,
    idleTitle: idleTitle?.textContent || '',
    celebration,
    duel,
    toast,
  };
}

function createClipRecorder() {
  if (VIEW === 'hud' || params.get('record') === '0') return null;
  if (typeof MediaRecorder === 'undefined' || typeof canvas.captureStream !== 'function') return null;
  const rawSeconds = Number(params.get('clip'));
  const seconds = Math.min(30, Math.max(3, Number.isFinite(rawSeconds) && rawSeconds > 0 ? rawSeconds : 15));

  // Kanvas komposisi: 3D (canvas WebGL) + HUD (digambar ulang) → satu video stream.
  const comp = document.createElement('canvas');
  comp.width = STAGE_W;
  comp.height = STAGE_H;
  const cctx = comp.getContext('2d', { alpha: false });
  let videoStream;
  try {
    videoStream = comp.captureStream(30);
  } catch {
    try {
      videoStream = canvas.captureStream(30);
    } catch {
      return null;
    }
  }
  let audioStream = null;
  try {
    audioStream = audio.getRecordStream?.() || null;
  } catch {
    audioStream = null;
  }
  let stream = videoStream;
  try {
    const tracks = [...videoStream.getVideoTracks()];
    if (audioStream) tracks.push(...audioStream.getAudioTracks());
    stream = new MediaStream(tracks);
  } catch {
    stream = videoStream;
  }
  const audioTracks = stream.getAudioTracks?.().length || 0;

  let drawWarned = false;
  function renderComposite() {
    try {
      if (canvas.width > 0 && canvas.height > 0) cctx.drawImage(canvas, 0, 0, STAGE_W, STAGE_H);
    } catch {
      // kanvas WebGL belum siap
    }
    try {
      drawClipHud(cctx, STAGE_W, STAGE_H, buildClipView());
    } catch (error) {
      if (!drawWarned) {
        drawWarned = true;
        console.warn('[overlay] Gagal menggambar HUD klip:', error);
      }
    }
  }
  let drawing = false;
  function startDrawLoop() {
    if (drawing) return;
    drawing = true;
    const tick = () => {
      if (!drawing) return;
      renderComposite();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  let mimeType = '';
  for (const candidate of ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']) {
    try {
      if (!MediaRecorder.isTypeSupported || MediaRecorder.isTypeSupported(candidate)) {
        mimeType = candidate;
        break;
      }
    } catch {
      // coba kandidat berikutnya
    }
  }
  let recorder = null;
  let chunks = [];
  let segmentStartedAt = 0;
  let rotateTimer = null;
  let lastSegment = null;
  let pendingStop = null;
  let started = false;

  function createRecorder() {
    const attempts = [];
    const base = { videoBitsPerSecond: 6000000 };
    if (mimeType) base.mimeType = mimeType;
    if (audioTracks > 0) attempts.push({ ...base, audioBitsPerSecond: 128000 });
    attempts.push(base);
    for (const options of attempts) {
      try {
        return new MediaRecorder(stream, options);
      } catch {
        // coba opsi berikutnya
      }
    }
    return null;
  }

  function beginSegment() {
    if (!started) return;
    chunks = [];
    segmentStartedAt = performance.now();
    recorder = createRecorder();
    if (!recorder) return;
    recorder.addEventListener('dataavailable', (event) => {
      if (event.data && event.data.size > 0) chunks.push(event.data);
    });
    recorder.addEventListener('stop', () => {
      const endedAt = performance.now();
      const type = recorder?.mimeType || mimeType || 'video/webm';
      const blob = new Blob(chunks, { type });
      chunks = [];
      const startedAt = segmentStartedAt;
      if (blob.size > 0) lastSegment = { blob, durationMs: endedAt - startedAt, endedAt, startedAt };
      recorder = null;
      if (rotateTimer) {
        clearTimeout(rotateTimer);
        rotateTimer = null;
      }
      const resolve = pendingStop;
      pendingStop = null;
      beginSegment();
      if (resolve) resolve(lastSegment);
    });
    try {
      recorder.start();
    } catch {
      recorder = null;
      return;
    }
    if (rotateTimer) clearTimeout(rotateTimer);
    rotateTimer = setTimeout(() => {
      rotateTimer = null;
      if (recorder && recorder.state === 'recording') {
        try {
          recorder.stop();
        } catch {
          // abaikan
        }
      }
    }, seconds * 1000);
  }

  function stopCurrent() {
    return new Promise((resolve) => {
      if (!recorder || recorder.state !== 'recording') {
        resolve(lastSegment);
        return;
      }
      pendingStop = resolve;
      try {
        recorder.stop();
      } catch {
        pendingStop = null;
        resolve(lastSegment);
      }
    });
  }

  function start() {
    if (started) return;
    started = true;
    startDrawLoop();
    beginSegment();
  }

  async function requestClip() {
    if (!started) start();
    renderComposite();
    if (!recorder) return lastSegment;
    const elapsed = performance.now() - segmentStartedAt;
    // Segmen berjalan sudah ≥ separuh durasi (atau belum ada segmen lengkap) → finalisasi sekarang.
    if (elapsed >= (seconds * 1000) / 2 || !lastSegment) return stopCurrent();
    return lastSegment;
  }

  function state() {
    return {
      supported: true,
      started,
      seconds,
      recording: recorder?.state === 'recording',
      segmentMs: started ? Math.round(performance.now() - segmentStartedAt) : 0,
      lastDurationMs: lastSegment ? Math.round(lastSegment.durationMs) : 0,
      lastSize: lastSegment?.blob?.size || 0,
      composited: true,
      hud: true,
      audio: audioTracks > 0,
      audioTracks,
      width: STAGE_W,
      height: STAGE_H,
      mimeType: recorder?.mimeType || mimeType || '',
    };
  }

  function snapshot() {
    renderComposite();
    try {
      return comp.toDataURL('image/png');
    } catch {
      return null;
    }
  }

  return { start, requestClip, state, snapshot, seconds };
}

const clipRecorder = createClipRecorder();
if (clipRecorder) clipRecorder.start();

window.__hogwartsClip = {
  supported: Boolean(clipRecorder),
  seconds: clipRecorder?.seconds ?? 0,
  state: () => (clipRecorder ? clipRecorder.state() : { supported: false }),
  snapshot: () => clipRecorder?.snapshot?.() || null,
  requestClip: async () => {
    if (!clipRecorder) return null;
    audio.unlock();
    const segment = await clipRecorder.requestClip();
    if (!segment?.blob) return null;
    return {
      blob: segment.blob,
      durationMs: Math.round(segment.durationMs),
      size: segment.blob.size,
      type: segment.blob.type,
    };
  },
};

function downloadBlobFile(blob, filename) {
  try {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  } catch {
    // abaikan
  }
}

window.addEventListener('message', async (event) => {
  if (event.origin !== window.location.origin) return;
  const data = event.data;
  if (!data || typeof data !== 'object') return;
  if (data.type === 'hogwarts:unlock-audio') {
    audio.unlock();
    return;
  }
  if (data.type !== 'hogwarts:clip-request') return;
  const requestId = String(data.requestId || '');
  try {
    audio.unlock();
    if (!clipRecorder) {
      postToParent({
        type: 'hogwarts:clip-ready',
        requestId,
        ok: false,
        error: 'Perekam klip tidak tersedia di tampilan HUD saja. Gunakan /overlay atau /scene.',
      });
      return;
    }
    const clip = await window.__hogwartsClip.requestClip();
    if (!clip?.blob) {
      postToParent({
        type: 'hogwarts:clip-ready',
        requestId,
        ok: false,
        error: 'Klip belum siap — tunggu beberapa detik setelah overlay dimuat.',
      });
      return;
    }
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const filename = `hogwarts-${stamp}.webm`;
    postToParent({
      type: 'hogwarts:clip-ready',
      requestId,
      ok: true,
      blob: clip.blob,
      filename,
      durationMs: clip.durationMs,
      size: clip.size,
    });
    if (window.parent === window) downloadBlobFile(clip.blob, filename);
  } catch {
    postToParent({ type: 'hogwarts:clip-ready', requestId, ok: false, error: 'Gagal membuat klip.' });
  }
});

window.__hogwartsHud = {
  view: VIEW,
  layout: IS_PORTRAIT ? 'portrait' : 'landscape',
  hud: HUD_LAYOUT,
  houseCup: () => cupSummary,
  poll: () => pollState,
  clip: () => (clipRecorder ? clipRecorder.state() : { supported: false }),
  duel: () => (activeDuel ? { id: activeDuel.id, winner: activeDuel.winner, winnerUsername: activeDuel.winnerSide.username, winnerAtMs: activeDuel.winnerAtMs, durationMs: activeDuel.durationMs, announced: activeDuel.winnerAnnounced } : null),
  toast: () => overlayToast,
};

// ── State & papan skor ──────────────────────────────────────────────────────

let stateRevision = -1;
let limits = { citizens: 9, banned: 5 };
let currentStats = { allow: 0, reject: 0, ban: 0 };
let hudState = { citizens: [], banned: [], recent: [] };
const knownCitizenIds = new Set();
const knownBannedIds = new Set();
const teamCountEls = new Map();

function makeEl(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function buildTeamGrid() {
  const fragment = document.createDocumentFragment();
  for (const teamId of TEAM_IDS) {
    const team = TEAM_META[teamId];
    const pill = makeEl('div', `team-pill${team.kind === 'special' ? ' is-special' : ''}`);
    pill.dataset.team = teamId;
    pill.style.setProperty('--team-color', team.color);
    pill.style.setProperty('--team-accent', team.accent);
    const icon = makeEl('span', 'team-pill-ic', team.emblem);
    const name = makeEl('span', 'team-pill-name', team.label);
    const count = makeEl('span', 'team-pill-count', team.kind === 'special' && teamId === 'royal' ? '★0' : '0');
    pill.append(icon, name, count);
    fragment.appendChild(pill);
    teamCountEls.set(teamId, count);
  }
  teamGrid.replaceChildren(fragment);
}

function updateTeamCounts(citizens) {
  const counts = Object.fromEntries(TEAM_IDS.map((id) => [id, 0]));
  for (const citizen of citizens) {
    if (citizen && counts[citizen.team] !== undefined) counts[citizen.team] += 1;
  }
  for (const teamId of TEAM_IDS) {
    const el = teamCountEls.get(teamId);
    if (!el) continue;
    el.textContent = teamId === 'royal' ? `★${counts[teamId]}` : String(counts[teamId]);
  }
}

// ── Piala Asrama (House Cup): bar skor 6 tim, juara mingguan & bulanan ──────

const cupBarsEls = new Map();
let cupPrevWeekPoints = null;
let cupSummary = {
  weekLeader: null,
  monthLeader: null,
  weekPoints: {},
  monthPoints: {},
  lifetime: {},
  weekKey: null,
  monthKey: null,
  lastWeekChampion: null,
  lastMonthChampion: null,
};

function leaderOfPoints(points) {
  let team = null;
  let best = 0;
  for (const id of TEAM_IDS) {
    const value = Number(points?.[id]) || 0;
    if (value > best) {
      best = value;
      team = id;
    }
  }
  return team ? { team, points: best } : null;
}

function buildHouseCup() {
  if (!cupBars) return;
  const fragment = document.createDocumentFragment();
  for (const teamId of TEAM_IDS) {
    const meta = TEAM_META[teamId];
    const cell = makeEl('div', 'cup-team');
    cell.dataset.team = teamId;
    cell.style.setProperty('--team-color', meta.color);
    cell.style.setProperty('--team-accent', meta.accent);
    const top = makeEl('div', 'cup-team-top');
    const emblem = makeEl('span', 'cup-emblem', meta.emblem);
    const name = makeEl('span', 'cup-name', meta.label);
    const delta = makeEl('span', 'cup-delta', '');
    const pts = makeEl('span', 'cup-pts', '0');
    top.append(emblem, name, delta, pts);
    const bar = makeEl('div', 'cup-bar');
    const fill = makeEl('i', 'cup-fill');
    bar.appendChild(fill);
    cell.append(top, bar);
    fragment.appendChild(cell);
    cupBarsEls.set(teamId, { cell, pts, fill, delta, deltaTimer: 0 });
  }
  cupBars.replaceChildren(fragment);
}

function renderHouseCup(rawCup, { animate = true } = {}) {
  const cup = rawCup && typeof rawCup === 'object' ? rawCup : null;
  const readPoints = (raw) => {
    const out = {};
    for (const id of TEAM_IDS) out[id] = Math.max(0, Math.floor(Number(raw?.[id]) || 0));
    return out;
  };
  const weekPoints = readPoints(cup?.week?.points);
  const monthPoints = readPoints(cup?.month?.points);
  const lifetime = readPoints(cup?.lifetime);
  const weekLeader = leaderOfPoints(weekPoints);
  const monthLeader = leaderOfPoints(monthPoints);
  cupSummary = {
    weekLeader,
    monthLeader,
    weekPoints,
    monthPoints,
    lifetime,
    weekKey: typeof cup?.week?.key === 'string' ? cup.week.key : null,
    monthKey: typeof cup?.month?.key === 'string' ? cup.month.key : null,
    lastWeekChampion: cup?.week?.lastChampion ?? null,
    lastMonthChampion: cup?.month?.lastChampion ?? null,
  };

  const maxWeek = weekLeader?.points || 0;
  cupBarsEls.forEach((els, teamId) => {
    const points = weekPoints[teamId] || 0;
    els.pts.textContent = String(points);
    const pct = maxWeek > 0 ? Math.max(points > 0 ? 7 : 0, Math.round((points / maxWeek) * 100)) : 0;
    els.fill.style.width = `${pct}%`;
    els.cell.classList.toggle('is-week-leader', weekLeader?.team === teamId);
    els.cell.classList.toggle('is-month-leader', monthLeader?.team === teamId);
    if (animate && cupPrevWeekPoints) {
      const previous = cupPrevWeekPoints[teamId] || 0;
      if (points > previous) {
        els.delta.textContent = `+${points - previous}`;
        els.cell.classList.remove('is-bumped');
        els.delta.classList.remove('is-show');
        void els.cell.offsetWidth;
        els.cell.classList.add('is-bumped');
        els.delta.classList.add('is-show');
        clearTimeout(els.deltaTimer);
        els.deltaTimer = setTimeout(() => {
          els.cell.classList.remove('is-bumped');
          els.delta.classList.remove('is-show');
        }, 1700);
      }
    }
  });
  cupPrevWeekPoints = { ...weekPoints };

  if (houseCupEl) {
    houseCupEl.dataset.weekLeader = weekLeader?.team || '';
    houseCupEl.dataset.monthLeader = monthLeader?.team || '';
  }
  const label = (leader) =>
    leader
      ? `${TEAM_META[leader.team]?.emblem || ''} ${TEAM_META[leader.team]?.label || leader.team} · ${leader.points}`
      : 'belum ada poin';
  if (cupWeekChamp) cupWeekChamp.textContent = `👑 Minggu ini: ${label(weekLeader)}`;
  if (cupMonthChamp) cupMonthChamp.textContent = `🏆 Bulan ini: ${label(monthLeader)}`;

  scene?.setHouseCup?.({
    weekLeader: weekLeader?.team || null,
    monthLeader: monthLeader?.team || null,
  });
  return cupSummary;
}

// ── Polling tim (!vote) & toast event (gift kecil, perintah chat, patronus) ──

const POLL_QUESTION = 'Tim mana yang menang malam ini?';
const POLL_TEAM_SHORT = { gryffindor: 'Gryffindor', hufflepuff: 'Hufflepuff', slytherin: 'Slytherin', ravenclaw: 'Ravenclaw', royal: 'Royal', death: 'Death Eaters' };
const pollChipEls = new Map();
let pollPrevCounts = null;
let pollState = { question: POLL_QUESTION, total: 0, counts: {}, updatedAt: null };
let currentClipDecision = null;

function buildPoll() {
  if (!pollChipsEl) return;
  const fragment = document.createDocumentFragment();
  for (const teamId of TEAM_IDS) {
    const meta = TEAM_META[teamId];
    const chip = makeEl('span', 'poll-chip');
    chip.dataset.team = teamId;
    chip.style.setProperty('--team-accent', meta.accent);
    const icon = makeEl('span', 'poll-chip-ic', meta.emblem);
    const name = makeEl('span', 'poll-chip-name', POLL_TEAM_SHORT[teamId] || meta.label);
    const count = makeEl('span', 'poll-chip-count', '0');
    chip.append(icon, name, count);
    fragment.appendChild(chip);
    pollChipEls.set(teamId, { chip, count, timer: 0 });
  }
  pollChipsEl.replaceChildren(fragment);
}

function renderPoll(rawPoll) {
  const data = rawPoll && typeof rawPoll === 'object' ? rawPoll : {};
  const counts = {};
  for (const teamId of TEAM_IDS) counts[teamId] = Math.max(0, Math.floor(Number(data.counts?.[teamId]) || 0));
  const total = Math.max(0, Math.floor(Number(data.total) || 0));
  pollState = {
    question: String(data.question || POLL_QUESTION),
    total,
    counts,
    updatedAt: Number.isFinite(Number(data.updatedAt)) ? Number(data.updatedAt) : null,
  };
  if (pollQuestionEl) pollQuestionEl.textContent = pollState.question;
  if (pollTotalEl) pollTotalEl.textContent = `${total} suara`;
  let max = 0;
  for (const teamId of TEAM_IDS) max = Math.max(max, counts[teamId]);
  pollChipEls.forEach((els, teamId) => {
    const value = counts[teamId];
    els.count.textContent = String(value);
    els.chip.classList.toggle('is-leading', max > 0 && value === max);
    if (pollPrevCounts && value > (pollPrevCounts[teamId] || 0)) {
      els.chip.classList.remove('is-bumped');
      void els.chip.offsetWidth;
      els.chip.classList.add('is-bumped');
      clearTimeout(els.timer);
      els.timer = setTimeout(() => els.chip.classList.remove('is-bumped'), 600);
    }
  });
  pollPrevCounts = { ...counts };
  return pollState;
}

let overlayToast = null;
let overlayToastTimer = 0;

function hideEventToast() {
  if (!eventToast) return;
  eventToast.classList.remove('is-visible');
  eventToast.hidden = true;
  eventToast.setAttribute('aria-hidden', 'true');
}

function showEventToast(text, tone = 'info', ms = 2800) {
  const message = String(text || '').trim();
  if (!message) return;
  const duration = Math.min(8000, Math.max(1200, Number(ms) || 2800));
  overlayToast = { text: message, tone, until: performance.now() + duration };
  if (overlayToastTimer) clearTimeout(overlayToastTimer);
  if (!eventToast) return;
  eventToast.textContent = message;
  eventToast.dataset.tone = tone;
  eventToast.hidden = false;
  eventToast.setAttribute('aria-hidden', 'false');
  eventToast.classList.remove('is-visible');
  void eventToast.offsetWidth;
  eventToast.classList.add('is-visible');
  overlayToastTimer = setTimeout(() => {
    hideEventToast();
    overlayToast = null;
  }, duration);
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
    const fallbackColor = /^#[0-9a-f]{6}$/i.test(String(item.color || '')) ? item.color : '#f5c76b';
    const avatar = makeEl('span', 'row-avatar', initial);
    const name = makeEl('span', 'row-name', `@${String(item.username || 'anonim')}`);

    if (type === 'citizen') {
      const team = TEAM_META[item.team] || TEAM_META.neutral;
      const isRoyal = item.team === 'royal' || item.vip;
      row.style.setProperty('--team-color', team.color);
      row.style.setProperty('--row-rgb', hexToRgbString(team.color));
      if (isRoyal) row.classList.add('is-vip');
      if (item.team === 'death') row.classList.add('is-death');
      avatar.style.backgroundColor = team.color;
      avatar.style.color = pickTextColor(team.color);
      if (!TEAM_META[item.team]) avatar.style.backgroundColor = fallbackColor;

      const rank = makeEl('span', 'rank', String(index + 1));
      const badge = makeEl('span', 'row-team', ROW_TEAM_LABEL[item.team] || 'Hogwarts');
      badge.dataset.team = item.team || 'neutral';
      row.append(rank, avatar, name, badge);
      if (isRoyal) {
        const crown = makeEl('span', 'row-crown', '♛');
        row.append(crown);
      }
    } else {
      avatar.style.backgroundColor = fallbackColor;
      avatar.style.color = pickTextColor(fallbackColor);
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
      slot.textContent =
        type === 'citizen'
          ? 'Belum ada penyihir — jadilah yang pertama disortir!'
          : 'Masih bersih… untuk sekarang.';
    }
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

  updateTeamCounts(citizens);
  renderHouseCup(state.houseCup, { animate });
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
    allow: 'Diterima! Selamat datang di Hogwarts.',
    reject: 'Ditolak! Coba lagi dengan alasan lebih kreatif.',
    ban: 'DIBANNED! Kepala Hogwarts tidak menerima aksi nakal.',
  }[decision];
  const comment = String(data.comment || '(tidak memberikan alasan)');
  const reply = String(data.reply || fallbackReply);
  const hasRealComment = comment && !/^\(.*\)$/.test(comment);
  const speechFallback = hasRealComment
    ? `${/[.!?…]$/.test(comment) ? comment : `${comment}.`} ${reply}`
    : reply;
  const speech = typeof data.speech === 'string' && data.speech.trim() ? data.speech : speechFallback;
  const vip = decision === 'allow' && Boolean(data.vip);
  let team = decision === 'allow' ? (TEAM_META[data.team] ? data.team : null) : null;
  if (decision === 'allow' && !team) team = vip ? 'royal' : 'gryffindor';
  const meta = team ? TEAM_META[team] : null;

  return {
    id: String(data.id ?? Math.random().toString(36).slice(2)),
    username: String(data.username || 'anonim'),
    initial: Array.from(String(data.initial || '★'))[0] || '★',
    color: /^#[0-9a-f]{6}$/i.test(String(data.color || '')) ? data.color : '#f5c76b',
    comment,
    decision,
    reply,
    speech,
    vip,
    royalDenied: Boolean(data.royalDenied) && decision === 'allow' && team !== 'royal',
    team,
    teamLabel: meta?.label || null,
    teamColor: meta?.color || null,
    teamAccent: meta?.accent || null,
    teamKind: meta?.kind || null,
    teamEmblem: meta?.emblem || null,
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
let activePresentationState = null;

function setStageAccent(accent) {
  stage.style.setProperty('--accent-rgb', accent.rgb);
  stage.style.setProperty('--accent-soft', accent.soft);
}

function resetDecisionAccent() {
  setStageAccent(DEFAULT_ACCENT);
  gateStamp.style.removeProperty('--accent-rgb');
  gateStamp.style.removeProperty('--accent-soft');
}

function accentForDecision(decision) {
  if (decision.decision === 'allow') {
    const team = TEAM_META[decision.team] || TEAM_META.gryffindor;
    return { rgb: hexToRgbString(team.color), soft: team.accent };
  }
  return DECISION_ACCENT[decision.decision] || DEFAULT_ACCENT;
}

function stampContentFor(decision) {
  if (decision.decision === 'allow') {
    const team = TEAM_META[decision.team] || TEAM_META.gryffindor;
    return {
      main: `${team.label.toUpperCase()}!`,
      sub: 'MASUK HOGWARTS • SORTING HAT',
      kicker: 'KEPUTUSAN KEPALA HOGWARTS',
      outcomeSub: `${team.emblem} ${team.kind === 'special' ? 'Tim non-standar' : 'Tim standar'} • selamat datang!`,
    };
  }
  return DECISION_STAMPS[decision.decision] || DECISION_STAMPS.reject;
}

function sizeOutcomeLabel(text) {
  const len = Array.from(String(text || '')).length;
  if (len >= 15) return '17px';
  if (len >= 12) return '19.5px';
  if (len >= 10) return '22px';
  return '24px';
}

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

// ── Teks ngobrol muncul per kata mengikuti ucapan Kepala Hogwarts ───────────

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

/** Pecah komentar + balasan menjadi kata-kata yang muncul satu per satu mengikuti suara. */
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
  // Selama menilai/berbicara, identitas tim masih rahasia: avatar memakai warna netral.
  const neutralColor = neutralColorFor(decision.username);
  cardAvatar.textContent = decision.initial;
  cardAvatar.style.background = neutralColor;
  cardAvatar.style.color = pickTextColor(neutralColor);
  cardAvatar.classList.remove('is-vip');
  cardName.textContent = `@${decision.username}`;
  cardComment.textContent = decision.comment;

  const source = describeSource(decision);
  sourceChip.textContent = source.label;
  sourceChip.dataset.kind = source.kind;
  vipChip.hidden = true;
  vipChip.classList.remove('is-visible');
  teamChip.hidden = true;
  teamChip.textContent = '';
}

function startReview(decision) {
  cancelSpeechWords();
  gateStamp.classList.remove('show');
  gateStamp.removeAttribute('data-decision');
  resetDecisionAccent();
  audio.cancelSpeech();

  stage.dataset.decision = '';
  stage.dataset.phase = 'review';
  currentClipDecision = decision;

  setCardEntrant(decision);
  cardReply.textContent = 'Sedang menimbang alasanmu…';
  cardReply.classList.add('is-pending');
  cardReply.classList.remove('reply-pop');

  const stamp = stampContentFor(decision);
  gateStampKicker.textContent = stamp.kicker;
  gateStampText.textContent = stamp.main;
  gateStampText.style.fontSize = decision.decision === 'allow' && stamp.main.length >= 14 ? '40px' : '';
  gateStampSub.textContent = stamp.sub;
  outcomeLabel.textContent = stamp.main;
  outcomeLabel.style.fontSize = sizeOutcomeLabel(stamp.main);
  outcomeSub.textContent = stamp.outcomeSub;

  // Siapkan audio TTS (komentar + balasan) selama fase "menilai" supaya siap saat Kepala Hogwarts bicara.
  audio.prefetch(decision.speech, decision.decision);
  scene?.beginReview(decision);
}

function beginSpeaking(decision) {
  stage.dataset.phase = 'speaking';
  cardReply.classList.remove('is-pending');
  cardReply.classList.remove('reply-pop');

  startSpeechWords(decision);
  scene?.beginSpeaking(decision);

  postToParent({
    type: 'hogwarts:speak',
    decisionId: decision.id,
    decision: decision.decision,
    team: decision.team,
    speech: decision.speech,
    reply: decision.reply,
  });
}

async function performSpeech(decision, run) {
  if (run.cancelled) return false;
  const estimated = estimateSpeechMs(decision.speech);
  const startedAt = performance.now();
  const speechTextLength = Math.max(1, String(decision.speech || '').length);
  const localSpeech = audio
    .speakSpeech(decision.speech, decision.decision, {
      onProgress: (progress) => setSpeechProgress(progress),
      onBoundary: (charIndex) => {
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
  finishSpeechWords();
  cardComment.textContent = decision.comment;
  cardReply.textContent = decision.reply;

  const meta = decision.decision === 'allow' ? TEAM_META[decision.team] || TEAM_META.gryffindor : null;

  // Baru sekarang identitas tim diungkap di kartu, stempel, dan panggung 3D.
  const accent = accentForDecision(decision);
  setStageAccent(accent);
  gateStamp.style.setProperty('--accent-rgb', accent.rgb);
  gateStamp.style.setProperty('--accent-soft', accent.soft);
  if (decision.decision === 'allow' && meta) {
    vipChip.hidden = !decision.vip;
    vipChip.classList.toggle('is-visible', decision.vip);
    teamChip.hidden = false;
    teamChip.textContent = `${meta.emblem} ${meta.label}`;
    teamChip.style.setProperty('--chip-color', meta.color);
    teamChip.style.setProperty('--chip-text', pickTextColor(meta.color));
    cardAvatar.style.background = meta.color;
    cardAvatar.style.color = pickTextColor(meta.color);
    cardAvatar.classList.toggle('is-vip', decision.vip);
  }

  currentClipDecision = decision;
  scene?.reveal(decision, stateSnapshot ?? { citizens: hudState.citizens });
  if (stateSnapshot) applyState(stateSnapshot, { animate: true, syncScene: false });

  stage.dataset.decision = decision.decision;
  stage.dataset.phase = 'reveal';

  cardReply.textContent = decision.reply;
  cardReply.classList.remove('is-pending');
  cardReply.classList.remove('reply-pop');
  void cardReply.offsetWidth;
  cardReply.classList.add('reply-pop');

  const stamp = stampContentFor(decision);
  gateStampKicker.textContent = stamp.kicker;
  gateStampText.textContent = stamp.main;
  gateStampText.style.fontSize = decision.decision === 'allow' && stamp.main.length >= 14 ? '40px' : '';
  gateStampSub.textContent = stamp.sub;
  gateStamp.dataset.decision = decision.decision;
  gateStamp.dataset.team = decision.team || '';
  gateStamp.classList.remove('show');
  void gateStamp.offsetWidth;
  gateStamp.classList.add('show');

  // Efek stempel/fanfare/guntur (TTS sudah selesai diucapkan sebelum titik ini).
  audio.playDecision(decision.decision, decision.team);

  postToParent({
    type: 'hogwarts:reveal',
    decisionId: decision.id,
    decision: decision.decision,
    team: decision.team,
    reply: decision.reply,
  });
}

function goIdle() {
  cancelSpeechWords();
  gateStamp.classList.remove('show');
  gateStamp.removeAttribute('data-decision');
  gateStamp.removeAttribute('data-team');
  resetDecisionAccent();
  stage.dataset.decision = '';
  stage.dataset.phase = 'idle';
  currentClipDecision = null;
  audio.cancelSpeech();
  scene?.goIdle();
  if (scene && hudState?.citizens) scene.setCitizens(hudState.citizens);
}

async function present(decision, stateSnapshot, run) {
  if (run.cancelled) return;
  startReview(decision);
  audio.whoosh();

  // 1. Pengunjung berlari ke panggung Sortir, Sorting Hat melayang berputar di atasnya.
  if (!(await run.wait(REVIEW_MS))) return;
  if (run.cancelled) return;

  // 2. Kepala Hogwarts berbicara (kamera zoom, mulut bergerak) membaca komentar lalu balasannya.
  beginSpeaking(decision);
  const spoke = await performSpeech(decision, run);
  if (!spoke || run.cancelled) return;

  // 3. Setelah selesai bicara: putusan diumumkan, tim diungkap, portal berubah warna sesuai tim (jika allow).
  revealDecision(decision, stateSnapshot);

  // 4. Tahan adegan hasil putusan sebelum idle / keputusan berikutnya.
  await run.wait(HOLD_MS[decision.decision] ?? 2900);
}

/** Pesta sihir & Duel Penyihir selalu prioritas: selama pesta/duel/antreannya ada, presentasi keputusan ditahan dulu. */
function isCelebrationBlockingPresentations() {
  return Boolean(
    activeCelebration ||
      celebrationGapTimer ||
      celebrationQueue.length > 0 ||
      activeDuel ||
      duelGapTimer ||
      duelQueue.length > 0,
  );
}

/** Potong presentasi & ucapan yang sedang berjalan seketika (dipakai saat pesta datang / reset). */
function cutPresentation({ notifyParent = true } = {}) {
  // Simpan state terbaru dari presentasi yang dipotong supaya papan & statistik HUD tidak tertinggal.
  const pendingState = presentationQueue.length > 0 ? presentationQueue[presentationQueue.length - 1].state : activePresentationState;
  const run = presentationRun;
  presentationRun = null;
  activePresentationState = null;
  presenting = false;
  if (run) run.cancel();
  presentationQueue.length = 0;
  audio.cancelSpeech();
  if (notifyParent) postToParent({ type: 'hogwarts:cut', reason: 'celebration' });
  if (pendingState) {
    const revision = Number(pendingState.revision);
    if (Number.isFinite(revision) && revision >= stateRevision) {
      applyState(pendingState, { animate: false, syncScene: true });
    }
  }
}

async function drainPresentations() {
  if (presenting) return;
  if (isCelebrationBlockingPresentations()) return;
  presenting = true;
  const run = createPresentationRun();
  presentationRun = run;
  try {
    while (!run.cancelled && presentationQueue.length > 0) {
      const next = presentationQueue.shift();
      activePresentationState = next.state;
      await present(next.decision, next.state, run);
      activePresentationState = null;
    }
  } catch (error) {
    console.error('[overlay] Gagal memutar animasi:', error);
  } finally {
    activePresentationState = null;
    if (presentationRun === run) {
      presentationRun = null;
      presenting = false;
      if (!run.cancelled) goIdle();
    }
  }
}

function enqueuePresentation(rawDecision, state) {
  const decision = normalizeDecision(rawDecision);
  audio.prefetch(decision.speech, decision.decision);
  if (presentationQueue.length >= 5) presentationQueue.shift();
  presentationQueue.push({ decision, state });
  if (!isCelebrationBlockingPresentations()) drainPresentations();
}

// ── Pesta Sihir & Royal Ball (gift TikTok ≥ ambang) ─────────────────────────

const celebrationQueue = [];
let activeCelebration = null;
let celebrationHideTimer = null;
let celebrationGapTimer = null;

function normalizeCelebration(raw) {
  const data = raw && typeof raw === 'object' ? raw : {};
  const tier = data.tier === 'ball' ? 'ball' : 'spell';
  const fallbackMs = tier === 'ball' ? 14000 : 9000;
  const durationMs = Math.min(60000, Math.max(2000, Number(data.durationMs) || fallbackMs));
  return {
    id: String(data.id || `celebration-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`),
    tier,
    username: String(data.username || 'tamu').slice(0, 24),
    giftName: String(data.giftName || 'hadiah').slice(0, 32),
    color: /^#[0-9a-f]{6}$/i.test(String(data.color || '')) ? data.color : '#6d3bd4',
    initial: Array.from(String(data.initial || data.username || '★'))[0] || '★',
    amountIdr: Math.max(0, Math.round(Number(data.amountIdr) || 0)),
    diamonds: Math.max(0, Math.round(Number(data.diamonds) || 0)),
    durationMs,
    ts: Number(data.ts) || Date.now(),
  };
}

function clearCelebrationTimers() {
  if (celebrationHideTimer) {
    clearTimeout(celebrationHideTimer);
    celebrationHideTimer = null;
  }
  if (celebrationGapTimer) {
    clearTimeout(celebrationGapTimer);
    celebrationGapTimer = null;
  }
}

/** Pamflet/banner pesta langsung dihilangkan setelah pesta selesai. */
function hideCelebrationBanner() {
  stage.removeAttribute('data-celebration');
  celebrationBanner.classList.remove('is-playing');
  delete celebrationBanner.dataset.tier;
  celebrationBanner.hidden = true;
  celebrationBanner.setAttribute('aria-hidden', 'true');
}

function startNextCelebration() {
  if (activeCelebration || celebrationQueue.length === 0) return;
  // Kalau masih ada presentasi berjalan, potong dulu — pesta selalu prioritas.
  if (presenting || presentationRun || stage.dataset.phase !== 'idle') {
    cutPresentation();
    goIdle();
  }
  const celebration = celebrationQueue.shift();
  activeCelebration = celebration;

  celebrationBanner.hidden = false;
  celebrationBanner.setAttribute('aria-hidden', 'false');
  celebrationTitle.textContent = SPELL_TITLES[celebration.tier];
  celebrationSub.textContent = `★ @${celebration.username} • ${celebration.giftName} • ${formatRupiah(celebration.amountIdr)}`;
  celebrationEmojiLeft.textContent = celebration.tier === 'ball' ? '👑' : '🪄';
  celebrationEmojiRight.textContent = celebration.tier === 'ball' ? '🪄' : '✨';
  celebrationBanner.style.setProperty('--celebration-ms', `${celebration.durationMs}ms`);
  celebrationBanner.dataset.tier = celebration.tier;
  stage.dataset.celebration = celebration.tier;
  celebrationBanner.classList.remove('is-playing');
  void celebrationBanner.offsetWidth;
  celebrationBanner.classList.add('is-playing');

  scene?.startCelebration?.(celebration);
  audio.playCelebration(celebration.tier, celebration.durationMs);
  postToParent({
    type: 'hogwarts:celebration',
    celebrationId: celebration.id,
    tier: celebration.tier,
    durationMs: celebration.durationMs,
  });

  celebrationHideTimer = setTimeout(finishCelebration, celebration.durationMs);
}

function finishCelebration() {
  const endedTier = activeCelebration?.tier || null;
  if (celebrationHideTimer) {
    clearTimeout(celebrationHideTimer);
    celebrationHideTimer = null;
  }
  if (!activeCelebration) return;
  activeCelebration = null;
  hideCelebrationBanner();
  scene?.stopCelebration?.(false);
  const gap = endedTier === 'ball' ? CELEBRATION_BALL_RETURN_MS : CELEBRATION_GAP_MS;
  if (celebrationGapTimer) clearTimeout(celebrationGapTimer);
  celebrationGapTimer = setTimeout(() => {
    celebrationGapTimer = null;
    const proceed = () => {
      if (celebrationQueue.length > 0) startNextCelebration();
      else if (duelQueue.length > 0) startNextDuel();
      else drainPresentations();
    };
    if (endedTier === 'ball' && scene?.isCelebrationStageActive?.()) {
      const startedAt = performance.now();
      const tick = () => {
        if (!scene?.isCelebrationStageActive?.() || performance.now() - startedAt > 4500) {
          celebrationGapTimer = null;
          proceed();
          return;
        }
        celebrationGapTimer = setTimeout(tick, 80);
      };
      tick();
    } else {
      proceed();
    }
  }, gap);
}

function enqueueCelebration(rawCelebration) {
  const celebration = normalizeCelebration(rawCelebration);
  if (celebrationQueue.length >= CELEBRATION_QUEUE_MAX) celebrationQueue.shift();
  celebrationQueue.push(celebration);
  if (!activeCelebration && !celebrationGapTimer) startNextCelebration();
}

/** Dipanggil saat event pesta masuk: potong ucapan/presentasi/duel yang sedang berjalan lalu mulai pesta. */
function prioritizeCelebration(rawCelebration) {
  if (activeDuel || duelGapTimer) cancelDuel();
  const busyPresenting =
    presenting ||
    Boolean(presentationRun) ||
    presentationQueue.length > 0 ||
    stage.dataset.phase !== 'idle';
  if (busyPresenting) {
    cutPresentation();
    goIdle();
  }
  enqueueCelebration(rawCelebration);
}

function cancelCelebrations() {
  celebrationQueue.length = 0;
  clearCelebrationTimers();
  activeCelebration = null;
  hideCelebrationBanner();
  scene?.stopCelebration?.(true);
}

// ── Duel Penyihir (gift duel / !duel / tombol control room) ────────────────

const duelQueue = [];
const DUEL_QUEUE_MAX = 2;
const DUEL_GAP_MS = 420;
let activeDuel = null;
let duelTickTimer = null;
let duelGapTimer = null;

function normalizeDuel(raw) {
  const data = raw && typeof raw === 'object' ? raw : {};
  const metaFor = (team, fallback) => {
    const meta = TEAM_META[team] || TEAM_META[fallback];
    return { team: meta.id, teamLabel: meta.label, color: meta.color, accent: meta.accent, emblem: meta.emblem, kind: meta.kind };
  };
  const makeSide = (side, fallbackTeam, fallbackUsername) => {
    const s = side && typeof side === 'object' ? side : {};
    const meta = metaFor(s.team, fallbackTeam);
    const username = String(s.username || fallbackUsername).slice(0, 24) || fallbackUsername;
    return {
      ...meta,
      username,
      initial: Array.from(String(s.initial || username || '★'))[0] || '★',
      score: Math.max(0, Math.floor(Number(s.score) || 0)),
      vip: Boolean(s.vip) || meta.id === 'royal',
    };
  };
  const challenger = makeSide(data.challenger, 'gryffindor', 'penantang');
  let opponent = makeSide(data.opponent, 'slytherin', 'lawan');
  if (!data.opponent?.team && opponent.team === challenger.team) {
    opponent = { ...opponent, ...metaFor(challenger.team === 'slytherin' ? 'gryffindor' : 'slytherin', 'slytherin') };
  }
  const winner = data.winner === 'opponent' ? 'opponent' : 'challenger';
  const durationMs = Math.min(20000, Math.max(2000, Number(data.durationMs) || 6000));
  const winnerAtMs = Math.min(durationMs - 300, Math.max(600, Number(data.winnerAtMs) || Math.round(durationMs * 0.72)));
  const winnerSide = winner === 'opponent' ? opponent : challenger;
  return {
    id: String(data.id || `duel-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`),
    challenger,
    opponent,
    winner,
    winnerSide,
    winnerAtMs,
    durationMs,
    scores: { challenger: challenger.score, opponent: opponent.score },
    winnerAnnounced: false,
    reason: String(data.reason || 'control').slice(0, 40),
  };
}

function clearDuelTimers() {
  if (duelTickTimer) {
    clearTimeout(duelTickTimer);
    duelTickTimer = null;
  }
  if (duelGapTimer) {
    clearTimeout(duelGapTimer);
    duelGapTimer = null;
  }
}

function hideDuelBanner() {
  stage.removeAttribute('data-duel');
  if (!duelBanner) return;
  duelBanner.classList.remove('is-playing', 'is-win');
  duelBanner.hidden = true;
  duelBanner.setAttribute('aria-hidden', 'true');
}

function showDuelBanner(duel) {
  if (!duelBanner) return;
  duelBanner.hidden = false;
  duelBanner.setAttribute('aria-hidden', 'false');
  duelBanner.classList.remove('is-win', 'is-playing');
  duelBanner.style.setProperty('--duel-ms', `${duel.durationMs}ms`);
  duelTitle.textContent = '⚔️ DUEL PENYIHIR!';
  duelSub.textContent = `@${duel.challenger.username} ${duel.challenger.emblem} ${duel.challenger.teamLabel} vs @${duel.opponent.username} ${duel.opponent.emblem} ${duel.opponent.teamLabel}`;
  void duelBanner.offsetWidth;
  duelBanner.classList.add('is-playing');
  stage.dataset.duel = 'active';
}

function showDuelWinner(duel) {
  if (activeDuel !== duel) return;
  duel.winnerAnnounced = true;
  if (!duelBanner) return;
  const w = duel.winnerSide;
  const l = duel.winner === 'challenger' ? duel.opponent : duel.challenger;
  duelBanner.classList.add('is-win');
  duelTitle.textContent = `🏆 @${w.username} MENANG!`;
  duelSub.textContent = `⚔️ ${w.emblem} ${w.teamLabel} ${w.score} — ${l.score} ${l.emblem} ${l.teamLabel} · ${w.username} vs ${l.username}`;
}

function startNextDuel() {
  if (activeDuel || duelQueue.length === 0) return;
  if (activeCelebration || celebrationGapTimer || celebrationQueue.length > 0) return;
  const duel = duelQueue.shift();
  activeDuel = duel;
  if (presenting || presentationRun || stage.dataset.phase !== 'idle') {
    cutPresentation();
    goIdle();
  }
  scene?.startDuel?.(duel);
  audio.playDuelStart();
  showDuelBanner(duel);
  postToParent({ type: 'hogwarts:duel', duelId: duel.id, phase: 'start' });

  // Sinkronkan banner dengan timeline scene (elapsed scene bisa lebih lambat saat FPS drop),
  // dengan fallback waktu nyata untuk mode /hud tanpa scene WebGL atau bila scene tersendat.
  const startedAt = performance.now();
  const tick = () => {
    duelTickTimer = null;
    if (activeDuel !== duel) return;
    const realElapsed = performance.now() - startedAt;
    const info = scene?.getDuelState?.() || null;

    if (!duel.winnerAnnounced) {
      const due = info
        ? info.phase === 'finish' || info.ending || realElapsed >= duel.winnerAtMs + 3000
        : realElapsed >= duel.winnerAtMs;
      if (due) {
        showDuelWinner(duel);
        audio.playDuelWin();
        postToParent({
          type: 'hogwarts:duel',
          duelId: duel.id,
          phase: 'win',
          winnerUsername: duel.winnerSide.username,
          winnerTeam: duel.winnerSide.team,
        });
      }
    }

    if (duel.winnerAnnounced) {
      const done = info
        ? info.ending || info.elapsed >= info.duration - 0.02 || realElapsed >= duel.durationMs + 8000
        : realElapsed >= duel.durationMs;
      if (done) {
        finishDuel(duel);
        return;
      }
    }
    duelTickTimer = setTimeout(tick, 60);
  };
  duelTickTimer = setTimeout(tick, Math.min(500, duel.winnerAtMs));
}

function finishDuel(duel = activeDuel) {
  if (!activeDuel || (duel && activeDuel !== duel)) return;
  clearDuelTimers();
  activeDuel = null;
  hideDuelBanner();
  scene?.stopDuel?.(false);
  duelGapTimer = setTimeout(() => {
    duelGapTimer = null;
    if (celebrationQueue.length > 0) startNextCelebration();
    else if (duelQueue.length > 0) startNextDuel();
    else drainPresentations();
  }, DUEL_GAP_MS);
}

function enqueueDuel(rawDuel) {
  const duel = normalizeDuel(rawDuel);
  if (duelQueue.length >= DUEL_QUEUE_MAX) duelQueue.shift();
  duelQueue.push(duel);
  if (!activeDuel && !duelGapTimer && !activeCelebration && !celebrationGapTimer && celebrationQueue.length === 0) {
    startNextDuel();
  }
}

function prioritizeDuel(rawDuel) {
  // Pesta yang sedang berjalan tidak dipotong; duel menunggu pesta selesai.
  if (activeCelebration || celebrationGapTimer || celebrationQueue.length > 0) {
    enqueueDuel(rawDuel);
    return;
  }
  const busyPresenting =
    presenting ||
    Boolean(presentationRun) ||
    presentationQueue.length > 0 ||
    stage.dataset.phase !== 'idle';
  if (busyPresenting) {
    cutPresentation();
    goIdle();
  }
  enqueueDuel(rawDuel);
}

function cancelDuel() {
  clearDuelTimers();
  duelQueue.length = 0;
  activeDuel = null;
  hideDuelBanner();
  scene?.stopDuel?.(true);
}

function handleGiftEffect(effect) {
  if (!effect || typeof effect !== 'object') return;
  scene?.playGiftEffect?.(effect);
  audio.playGiftEffect(effect.kind);
  if (effect.description) showEventToast(effect.description, 'gift', 3000);
  postToParent({ type: 'hogwarts:gift-effect', kind: effect.kind, username: effect.username });
}

function handlePatronusSpell(spell) {
  if (!spell || typeof spell !== 'object') return;
  scene?.castPatronus?.(spell);
  audio.playPatronus();
  const label = String(spell.text || `🦌 @${spell.username || 'tamu'} memanggil Patronus!`);
  showEventToast(label, 'patronus', 3200);
  postToParent({ type: 'hogwarts:patronus', username: spell.username, team: spell.team });
}

function handleChatCommandMessage(message) {
  const text = String(message.text || '').trim();
  if (!text) return;
  const tone =
    message.command === 'vote'
      ? 'vote'
      : message.command === 'predict'
        ? 'predict'
        : message.command === 'patronus'
          ? 'patronus'
          : message.command === 'cup'
            ? 'info'
            : message.command === 'duel'
              ? 'duel'
              : 'info';
  // Duel sudah punya banner sendiri; cukup toast singkat untuk ack chat.
  showEventToast(text, tone, message.command === 'cup' || message.command === 'predict' ? 3800 : 3000);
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
    if (message.type === 'init' && message.theme) {
      // Override tema tersimpan di server (dipilih dari control room) berlaku juga untuk tab/OBS yang baru dibuka.
      scene?.setThemeOverride?.(message.theme);
    }
    if (message.type === 'init' && message.poll) {
      renderPoll(message.poll);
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
        cancelCelebrations();
        cancelDuel();
        hideEventToast();
        overlayToast = null;
        renderPoll({ question: POLL_QUESTION, total: 0, counts: {}, updatedAt: null });
        goIdle();
      }
    }
    return;
  }

  if (message.type === 'decision') {
    enqueuePresentation(message.decision, message.state);
    return;
  }

  if (message.type === 'celebration') {
    prioritizeCelebration(message.celebration);
    return;
  }

  if (message.type === 'duel' && message.duel) {
    prioritizeDuel(message.duel);
    return;
  }

  if (message.type === 'giftEffect' && message.effect) {
    handleGiftEffect(message.effect);
    return;
  }

  if (message.type === 'spell' && message.spell) {
    if (message.spell.kind === 'patronus') handlePatronusSpell(message.spell);
    return;
  }

  if (message.type === 'chatCommand') {
    handleChatCommandMessage(message);
    return;
  }

  if (message.type === 'poll') {
    renderPoll(message.poll);
    return;
  }

  if (message.type === 'theme') {
    // Ganti tema pagi/siang ↔ malam secara live (dari tombol control room).
    scene?.setThemeOverride?.(message.theme ?? null);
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

buildTeamGrid();
buildHouseCup();
buildPoll();
renderPoll({ question: POLL_QUESTION, total: 0, counts: {}, updatedAt: null });
applyState(
  { revision: 0, stats: { allow: 0, reject: 0, ban: 0 }, citizens: [], banned: [], recent: [], updatedAt: null },
  { animate: false, syncScene: true },
);
connect();
