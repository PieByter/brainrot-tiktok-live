// Server Hogwarts 3D: Express + WebSocket + antrean live + otak Kepala Hogwarts + Sorting Hat.

import http from 'node:http';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';

import { loadConfig } from './config.js';
import { createStore, giftHouseCupPoints } from './store.js';
import { SequentialQueue } from './queue.js';
import { createTikTokService } from './tiktok.js';
import { createTtsService, MAX_TTS_TEXT_LENGTH } from './tts.js';
import {
  DECISIONS,
  STATIC_REPLIES,
  buildDecision,
  buildSpeechText,
  createJudge,
  manualDecisionReply,
} from './judge.js';
import { initialOf, normalizeComment, sanitizeUsername } from './text.js';
import { TEAMS, TEAM_IDS, getTeamsInfo, normalizeTeamId, sortTeam } from './teams.js';
import { evaluateGiftCelebration, getCelebrationInfo, normalizeCelebrationConfig } from './celebration.js';

const HEARTBEAT_MS = 25000;
const ROYAL_TTL_MS = 15 * 60 * 1000;
const DECISION_ERROR = 'Kepala Hogwarts sedang merapikan jubah. Coba lagi sebentar.';

function parseTeamField(raw) {
  if (raw === undefined || raw === null || raw === '') return { value: null, valid: true };
  const normalized = normalizeTeamId(raw);
  if (!normalized) return { value: null, valid: false };
  return { value: normalized, valid: true };
}

/** Normalisasi override tema dari control room: 'day' (pagi/siang), 'night' (malam), atau null (otomatis). */
function normalizeThemeOverride(raw) {
  const value = String(raw ?? '').trim().toLowerCase();
  if (['day', 'pagi', 'siang', 'terang', 'light'].includes(value)) return 'day';
  if (['night', 'malam', 'gelap', 'dark'].includes(value)) return 'night';
  return null;
}

export function createHogwartsApp(options = {}) {
  const config = options.config ?? loadConfig();
  const logger = options.logger ?? console;
  const fetchImpl = options.fetchImpl ?? fetch;

  const store = createStore({ dataDir: config.dataDir, logger });
  const judge = options.judge ?? createJudge(config, logger, fetchImpl);
  const tts = options.tts ?? createTtsService({ config, logger });
  let lastTtsErrorLog = 0;

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 16 * 1024 });
  /** @type {Map<import('ws').WebSocket, { role: 'overlay' | 'control' | 'unknown', isAlive: boolean }>} */
  const clients = new Map();

  let heartbeatTimer = null;
  let closing = false;

  function countRole(role) {
    let count = 0;
    for (const client of clients.values()) {
      if (client.role === role) count += 1;
    }
    return count;
  }

  function safeSend(ws, payload) {
    if (ws.readyState !== WebSocket.OPEN) return;
    try {
      ws.send(JSON.stringify(payload));
    } catch (error) {
      logger.warn(`[ws] Gagal mengirim pesan: ${error.message}`);
    }
  }

  function broadcast(payload, { role = null } = {}) {
    const serialized = JSON.stringify(payload);
    for (const [ws, client] of clients) {
      if (role && client.role !== role) continue;
      if (ws.readyState !== WebSocket.OPEN) continue;
      try {
        ws.send(serialized);
      } catch (error) {
        logger.warn(`[ws] Gagal broadcast: ${error.message}`);
      }
    }
  }

  // Pengunjung yang mengirim gift di TikTok Live otomatis jadi Royal Champion (VIP) selama 15 menit.
  const royalUsers = new Map();
  // Override tema global dari control room: 'day' (pagi/siang), 'night' (malam), atau null (otomatis).
  let themeOverride = null;

  const celebrationConfig = normalizeCelebrationConfig({
    enabled: config.celebrationEnabled,
    diamondRateIdr: config.giftDiamondRateIdr,
    tier1Idr: config.celebrationTier1Idr,
    tier2Idr: config.celebrationTier2Idr,
    tier1Ms: config.celebrationTier1Ms,
    tier2Ms: config.celebrationTier2Ms,
  });

  function isRoyalActive(username) {
    const key = String(username ?? '').trim().toLowerCase();
    if (!key) return false;
    const entry = royalUsers.get(key);
    if (!entry) return false;
    if (entry.expiresAt <= Date.now()) {
      royalUsers.delete(key);
      return false;
    }
    return true;
  }

  function grantRoyal(username, giftName = 'hadiah') {
    const clean = sanitizeUsername(username);
    if (!clean || clean === 'anonim') return false;
    const safeGift = String(giftName || 'hadiah').trim().slice(0, 32) || 'hadiah';
    const expiresAt = Date.now() + ROYAL_TTL_MS;
    royalUsers.set(clean.toLowerCase(), { username: clean, expiresAt, giftName: safeGift });
    broadcast({ type: 'royal', username: clean, giftName: safeGift, expiresAt }, { role: 'control' });
    return true;
  }

  /**
   * Satu event gift final (dari TikTok Live atau /api/test/gift):
   * - pemberi gift jadi Royal Champion (VIP) 15 menit,
   * - nilai gift dihitung dari diamondCount × repeatCount × kurs → memicu Pesta Sihir / Royal Ball.
   */
  function handleGift(rawGift) {
    const username = sanitizeUsername(rawGift?.username);
    if (!username || username === 'anonim') return null;
    const giftName = normalizeComment(rawGift?.giftName, 32) || 'hadiah';
    const displayName = normalizeComment(rawGift?.displayName, 48) || username;
    const giftId = String(rawGift?.giftId ?? '').trim().slice(0, 48);
    grantRoyal(username, giftName);
    // Kalau pengirim gift sudah jadi penyihir Hogwarts, jubah Royal Champion-nya langsung aktif & tersimpan.
    const updatedState = store.markCitizenRoyal(username);
    if (updatedState) broadcast({ type: 'state', state: updatedState });

    const evaluated = evaluateGiftCelebration(
      { diamondCount: rawGift?.diamondCount, repeatCount: rawGift?.repeatCount },
      celebrationConfig,
    );
    const gift = {
      username,
      displayName,
      giftId,
      giftName,
      diamonds: evaluated.diamonds,
      unitDiamonds: evaluated.unitDiamonds,
      repeatCount: evaluated.repeatCount,
      amountIdr: evaluated.amountIdr,
    };

    // Piala Asrama: setiap gift menambah poin untuk tim Royal Champion (penyawer).
    const cupPoints = giftHouseCupPoints(evaluated.amountIdr);
    const cupState = store.addHouseCupPoints('royal', cupPoints);
    if (cupState) broadcast({ type: 'state', state: cupState });

    let celebration = null;
    if (evaluated.tier) {
      celebration = {
        id: randomUUID(),
        tier: evaluated.tier,
        label: evaluated.label,
        durationMs: evaluated.durationMs,
        username,
        displayName,
        giftName,
        initial: initialOf(username),
        color: TEAMS.royal.color,
        accent: TEAMS.royal.accent,
        diamonds: evaluated.diamonds,
        amountIdr: evaluated.amountIdr,
        cupPoints,
        ts: Date.now(),
      };
      broadcast({ type: 'celebration', celebration });
      logger.log(
        `[celebration] @${username} kirim ${giftName} (${evaluated.diamonds} diamond ≈ Rp ${evaluated.amountIdr.toLocaleString('id-ID')}) → ${celebration.label} ${celebration.durationMs} ms.`,
      );
    }
    logger.log(
      `[royal] @${username} menjadi Royal Champion 15 menit (gift: ${giftName}). Piala Asrama: Royal +${cupPoints} poin.`,
    );
    const finalState = cupState ?? updatedState ?? store.getState();
    return { gift, celebration, houseCup: { team: 'royal', points: cupPoints }, state: finalState };
  }

  const tiktok = createTikTokService({
    config,
    logger,
    onChat: (chat) => {
      liveQueue.enqueue(chat);
    },
    onGift: (gift) => {
      handleGift(gift);
    },
    onStatusChange: () => {
      broadcast({ type: 'status', status: getStatus() }, { role: 'control' });
    },
  });

  const liveQueue = new SequentialQueue({
    intervalMs: config.aiIntervalMs,
    maxSize: config.maxQueueSize,
    logger,
    onProcess: async (item) => {
      const decision = await processWithAI({
        username: item.username,
        comment: item.comment,
        source: 'tiktok',
      });
      const teamText = decision.teamLabel ? ` [${decision.teamLabel}]` : '';
      logger.log(
        `[live] @${decision.username} → ${decision.decision.toUpperCase()}${teamText} (${decision.engine}) | ${decision.reply}`,
      );
    },
    onChange: (queue) => {
      broadcast({ type: 'queue', queue });
    },
  });

  function getStatus() {
    return {
      ok: true,
      ai: judge.getInfo(),
      tts: tts.getInfo(),
      tiktok: tiktok.snapshot(),
      overlay: { connected: countRole('overlay') > 0, clients: countRole('overlay') },
      control: { clients: countRole('control') },
      queue: liveQueue.snapshot(),
      limits: store.limits,
      celebration: getCelebrationInfo(celebrationConfig),
      theme: themeOverride,
      teams: getTeamsInfo(),
      serverTime: Date.now(),
    };
  }

  /**
   * Siapkan audio TTS SEBELUM keputusan diumumkan ke overlay.
   * Dengan begitu, saat Kepala Hogwarts "mengungkap" balasan, suaranya sudah ada di cache server.
   */
  async function prepareTts(decision) {
    if (tts.getInfo().engine !== 'edge') return;
    let timer = null;
    try {
      const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => {
          const error = new Error('TTS melewati batas waktu tunggu.');
          error.code = 'TTS_TIMEOUT';
          reject(error);
        }, config.ttsWaitMs ?? 9000);
        timer.unref?.();
      });
      // Suara yang disiapkan = komentar penonton + balasan Kepala Hogwarts.
      const speechText = decision.speech || buildSpeechText(decision.comment, decision.reply);
      await Promise.race([tts.synthesize(speechText, decision.decision), timeout]);
    } catch (error) {
      const now = Date.now();
      if (now - lastTtsErrorLog > 15000) {
        lastTtsErrorLog = now;
        logger.warn(`[tts] Suara belum siap untuk keputusan ini (${error?.code ?? 'error'}): ${error?.message ?? error}`);
      }
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function publishDecision(payload) {
    const decision = buildDecision(payload);
    await prepareTts(decision);
    const state = store.record(decision);
    broadcast({
      type: 'decision',
      decision,
      state,
      queue: liveQueue.snapshot(),
    });
    return { decision, state };
  }

  async function processWithAI({ username, comment, source = 'test', vip = false, team = null }) {
    const cleanUsername = sanitizeUsername(username);
    const cleanComment = normalizeComment(comment, config.maxCommentLength);
    const requestedTeam = normalizeTeamId(team);
    const vipRequested = Boolean(vip) || requestedTeam === 'royal' || isRoyalActive(cleanUsername);
    const result = await judge.judge({
      username: cleanUsername,
      comment: cleanComment,
      vip: vipRequested,
      requestedTeam,
    });
    const allow = result.decision === 'allow';
    const finalVip = allow && (Boolean(result.vip) || vipRequested);
    const finalTeam = allow ? (finalVip ? 'royal' : normalizeTeamId(result.team) ?? null) : null;
    const { decision } = await publishDecision({
      id: randomUUID(),
      username: result.username ?? cleanUsername,
      comment: result.comment ?? cleanComment,
      decision: result.decision,
      reply: result.reply,
      mood: result.mood,
      engine: result.engine,
      source,
      model: result.model,
      reason: result.reason,
      team: finalTeam,
      vip: finalVip,
      royalDenied: Boolean(result.royalDenied) && finalTeam !== 'royal',
      ts: Date.now(),
    });
    return decision;
  }

  // ── HTTP API ────────────────────────────────────────────────────────────

  app.get('/api/status', (req, res) => {
    res.json({ ...getStatus(), state: store.getState() });
  });

  app.post('/api/test/judge', async (req, res) => {
    const body = req.body ?? {};
    const comment = normalizeComment(body.comment, config.maxCommentLength);
    if (!comment) {
      res.status(400).json({ error: 'Tulis komentar terlebih dahulu.' });
      return;
    }
    const parsedTeam = parseTeamField(body.team);
    if (!parsedTeam.valid) {
      res.status(400).json({ error: `Tim tidak dikenal. Pilih salah satu: ${TEAM_IDS.join(', ')}.` });
      return;
    }
    const username = sanitizeUsername(body.username);
    try {
      const decision = await processWithAI({
        username,
        comment,
        source: 'test',
        vip: Boolean(body.vip),
        team: parsedTeam.value,
      });
      res.json({ ok: true, decision, state: store.getState() });
    } catch (error) {
      logger.warn(`[api] Gagal menilai komentar: ${error?.message ?? error}`);
      res.status(500).json({ error: DECISION_ERROR });
    }
  });

  app.post('/api/test/manual', async (req, res) => {
    const body = req.body ?? {};
    const decisionValue = String(body.decision ?? '').trim().toLowerCase();
    if (!DECISIONS.includes(decisionValue)) {
      res.status(400).json({ error: 'Keputusan harus allow, reject, atau ban.' });
      return;
    }
    const parsedTeam = parseTeamField(body.team);
    if (!parsedTeam.valid) {
      res.status(400).json({ error: `Tim tidak dikenal. Pilih salah satu: ${TEAM_IDS.join(', ')}.` });
      return;
    }
    try {
      const username = sanitizeUsername(body.username);
      const comment = normalizeComment(body.comment, config.maxCommentLength) || '(tidak memberikan alasan)';
      const customReply = normalizeComment(body.reply, 160);
      const requestedTeam = parsedTeam.value;
      const vipRequested = Boolean(body.vip) || requestedTeam === 'royal';

      let team = null;
      let vipFinal = false;
      let royalDenied = false;
      if (decisionValue === 'allow') {
        if (vipRequested) {
          team = 'royal';
          vipFinal = true;
        } else if (requestedTeam) {
          team = requestedTeam;
        } else {
          const sorted = sortTeam({ vip: false, comment, username });
          team = sorted.team;
          royalDenied = sorted.royalDenied;
        }
      }

      const reply =
        customReply ||
        manualDecisionReply(decisionValue, `${username}:${comment}:${Date.now()}`, {
          team,
          vip: vipFinal,
          royalDenied,
        });
      const { decision, state } = await publishDecision({
        id: randomUUID(),
        username,
        comment,
        decision: decisionValue,
        reply,
        mood: decisionValue === 'allow' ? 'happy' : decisionValue === 'reject' ? 'bored' : 'angry',
        engine: 'manual',
        source: 'manual',
        reason: 'manual',
        team,
        vip: vipFinal,
        royalDenied,
        ts: Date.now(),
      });
      res.json({ ok: true, decision, state });
    } catch (error) {
      logger.warn(`[api] Gagal membuat keputusan manual: ${error?.message ?? error}`);
      res.status(500).json({ error: 'Gagal mengirim keputusan manual.' });
    }
  });

  app.post('/api/test/gift', (req, res) => {
    const body = req.body ?? {};
    const diamondCount = Math.floor(Number(body.diamondCount));
    const repeatCount = Math.floor(Number(body.repeatCount ?? 1));
    if (!Number.isFinite(diamondCount) || diamondCount < 1 || diamondCount > 10000000) {
      res.status(400).json({ error: 'diamondCount gift harus angka 1–10.000.000.' });
      return;
    }
    if (!Number.isFinite(repeatCount) || repeatCount < 1 || repeatCount > 9999) {
      res.status(400).json({ error: 'repeatCount gift harus angka 1–9999.' });
      return;
    }
    const result = handleGift({
      username: sanitizeUsername(body.username),
      displayName: sanitizeUsername(body.displayName || body.username),
      giftId: String(body.giftId ?? '').trim().slice(0, 48) || 'test-gift',
      giftName: normalizeComment(body.giftName, 32) || 'Tes Gift',
      diamondCount,
      repeatCount,
    });
    if (!result) {
      res.status(400).json({ error: 'Username pengirim gift tidak valid.' });
      return;
    }
    res.json({ ok: true, ...result, state: store.getState() });
  });

  app.post('/api/reset', (req, res) => {
    const state = store.reset();
    royalUsers.clear();
    liveQueue.clear();
    broadcast({ type: 'state', state });
    res.json({ ok: true, state });
  });

  // Text-to-Speech server-side (Edge Read Aloud). Overlay memakai ini dulu; kalau gagal,
  // otomatis fallback ke Web Speech API di browser.
  app.get('/api/tts', async (req, res) => {
    if (tts.getInfo().engine !== 'edge') {
      res.status(503).json({ error: 'TTS server nonaktif (TTS_ENGINE=browser).' });
      return;
    }
    const text = normalizeComment(req.query.text, MAX_TTS_TEXT_LENGTH);
    if (!text) {
      res.status(400).json({ error: 'Parameter text wajib diisi.' });
      return;
    }
    const decision = ['allow', 'reject', 'ban'].includes(String(req.query.decision))
      ? String(req.query.decision)
      : 'allow';
    try {
      const audio = await tts.synthesize(text, decision);
      res.set('Content-Type', 'audio/mpeg');
      res.set('Cache-Control', 'public, max-age=31536000, immutable');
      res.send(audio);
    } catch (error) {
      const now = Date.now();
      if (now - lastTtsErrorLog > 15000) {
        lastTtsErrorLog = now;
        logger.warn(`[tts] Gagal membuat suara, overlay akan memakai suara browser: ${error?.message ?? error}`);
      }
      res.status(502).json({ error: 'Suara Kepala Hogwarts sedang tidak tersedia.' });
    }
  });

  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'Endpoint tidak ditemukan.' });
  });

  // ── Static files ────────────────────────────────────────────────────────

  const sendOverlay = (req, res) => {
    res.sendFile(path.join(config.publicDir, 'overlay.html'));
  };
  app.get('/overlay', sendOverlay);
  app.get('/scene', sendOverlay);
  app.get('/hud', sendOverlay);
  app.get('/favicon.ico', (req, res) => {
    res.type('image/svg+xml').sendFile(path.join(config.publicDir, 'assets', 'favicon.svg'));
  });
  app.use(
    express.static(config.publicDir, {
      extensions: ['html'],
      index: 'index.html',
      maxAge: 0,
      etag: false,
    }),
  );
  app.use((req, res) => {
    res.status(404).sendFile(path.join(config.publicDir, '404.html'));
  });

  // Error handler (termasuk JSON yang rusak).
  // eslint-disable-next-line no-unused-vars
  app.use((error, req, res, next) => {
    if (error?.type === 'entity.parse.failed') {
      res.status(400).json({ error: 'Format JSON tidak valid.' });
      return;
    }
    if (error?.type === 'entity.too.large') {
      res.status(413).json({ error: 'Data yang dikirim terlalu besar.' });
      return;
    }
    logger.warn(`[http] Error: ${error?.message ?? error}`);
    if (res.headersSent) return;
    res.status(500).json({ error: 'Terjadi kesalahan di server.' });
  });

  // ── WebSocket ───────────────────────────────────────────────────────────

  wss.on('connection', (ws) => {
    const client = { role: 'unknown', isAlive: true };
    clients.set(ws, client);

    ws.on('pong', () => {
      client.isAlive = true;
    });

    ws.on('message', (raw) => {
      let message;
      try {
        message = JSON.parse(String(raw));
      } catch {
        return;
      }
      if (!message || typeof message !== 'object') return;

      if (message.type === 'hello') {
        const nextRole = message.role === 'overlay' ? 'overlay' : message.role === 'control' ? 'control' : 'unknown';
        const previousRole = client.role;
        client.role = nextRole;

        if (nextRole === 'overlay') {
          safeSend(ws, {
            type: 'init',
            state: store.getState(),
            queue: liveQueue.snapshot(),
            limits: store.limits,
            tts: tts.getInfo(),
            teams: getTeamsInfo(),
            celebration: getCelebrationInfo(celebrationConfig),
            theme: themeOverride,
          });
        } else if (nextRole === 'control') {
          safeSend(ws, {
            type: 'init',
            state: store.getState(),
            queue: liveQueue.snapshot(),
            status: getStatus(),
            recent: store.getState().recent,
          });
        }

        if (previousRole !== nextRole) {
          broadcast({ type: 'status', status: getStatus() }, { role: 'control' });
        }
      }

      if (message.type === 'theme') {
        themeOverride = normalizeThemeOverride(message.theme);
        broadcast({ type: 'theme', theme: themeOverride }, { role: 'overlay' });
        broadcast({ type: 'status', status: getStatus() }, { role: 'control' });
        logger.log(`[theme] Tema ${themeOverride === 'day' ? 'pagi/siang' : themeOverride === 'night' ? 'malam' : 'otomatis (jam lokal)'} dipilih dari control room.`);
      }

      if (message.type === 'ping') {
        safeSend(ws, { type: 'pong', t: Date.now() });
      }
    });

    ws.on('close', () => {
      const role = client.role;
      clients.delete(ws);
      if (role !== 'unknown') {
        broadcast({ type: 'status', status: getStatus() }, { role: 'control' });
      }
    });

    ws.on('error', (error) => {
      logger.warn(`[ws] Koneksi error: ${error.message}`);
    });
  });

  function startHeartbeat() {
    heartbeatTimer = setInterval(() => {
      for (const [ws, client] of clients) {
        if (!client.isAlive) {
          ws.terminate();
          clients.delete(ws);
          continue;
        }
        client.isAlive = false;
        try {
          ws.ping();
        } catch {
          // akan dibersihkan oleh event close
        }
      }
    }, HEARTBEAT_MS);
    heartbeatTimer.unref?.();
  }

  async function start() {
    startHeartbeat();
    if (config.tiktokUsername) {
      await tiktok.start();
    }

    // Pemanasan cache TTS untuk balasan statis, tanpa menahan startup server.
    if (options.warmTts !== false && typeof tts.warmup === 'function' && tts.getInfo().engine === 'edge') {
      const timer = setTimeout(() => {
        tts.warmup(STATIC_REPLIES, { concurrency: 2 }).catch(() => {});
      }, 900);
      timer.unref?.();
    }
  }

  async function close() {
    if (closing) return;
    closing = true;
    if (heartbeatTimer) clearInterval(heartbeatTimer);
    liveQueue.stop();
    await tiktok.stop();
    for (const ws of clients.keys()) {
      try {
        ws.terminate();
      } catch {
        // abaikan
      }
    }
    clients.clear();
    await new Promise((resolve) => wss.close(() => resolve()));
    await new Promise((resolve) => {
      if (!server.listening) return resolve();
      server.close(() => resolve());
    });
  }

  return { app, server, wss, config, store, judge, tts, tiktok, liveQueue, start, close, getStatus };
}
