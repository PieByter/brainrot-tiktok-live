// Server Hogwarts 3D: Express + WebSocket + antrean live + otak Kepala Hogwarts + Sorting Hat.

import http from 'node:http';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';

import { loadConfig } from './config.js';
import { createStore, giftHouseCupPoints, pickHouseCupLeader } from './store.js';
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
import { hashString, initialOf, normalizeComment, sanitizeUsername } from './text.js';
import {
  STANDARD_TEAMS,
  TEAMS,
  TEAM_IDS,
  detectRequestedTeam,
  getTeamsInfo,
  normalizeTeamId,
  sortTeam,
} from './teams.js';
import { evaluateGiftCelebration, getCelebrationInfo, normalizeCelebrationConfig } from './celebration.js';
import { buildGiftEffect, createGiftEffectGate } from './giftfx.js';
import { isDuelGiftName, resolveDuel } from './duel.js';
import {
  CHAT_COMMAND_COOLDOWNS,
  CHAT_COMMAND_HELP,
  createCommandCooldowns,
  parseChatCommand,
} from './commands.js';

const HEARTBEAT_MS = 25000;
const ROYAL_TTL_MS = 15 * 60 * 1000;
const DECISION_ERROR = 'Kepala Hogwarts sedang merapikan jubah. Coba lagi sebentar.';
const PREDICTION_POINTS = 3;
const POLL_QUESTION = 'Tim mana yang menang malam ini?';
const STANDARD_ONLY_HINT = 'Pilih salah satu: Gryffindor, Hufflepuff, Slytherin, Ravenclaw, Royal Champion, atau Death Eaters.';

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

  // ── Gift kecil, polling/chat commands, prediksi & duel (runtime, direset /api/reset) ──
  const giftEffectGate = createGiftEffectGate({ cooldownMs: config.giftEffectCooldownMs });
  const commandCooldowns = createCommandCooldowns({ cooldowns: CHAT_COMMAND_COOLDOWNS });
  /** @type {Map<string, string>} username (lowercase) → team pilihan polling */
  const pollVoters = new Map();
  /** @type {Map<string, { username: string, team: string }>} tim pilihan untuk komentar berikutnya bila belum disebut */
  const pendingVoteTeams = new Map();
  /** @type {Map<string, { username: string, team: string }>} prediksi tim untuk komentar berikutnya */
  const predictions = new Map();
  let pollUpdatedAt = null;

  function pollSnapshot() {
    const counts = Object.fromEntries(TEAM_IDS.map((id) => [id, 0]));
    for (const team of pollVoters.values()) {
      if (counts[team] !== undefined) counts[team] += 1;
    }
    return {
      question: POLL_QUESTION,
      total: pollVoters.size,
      counts,
      updatedAt: pollUpdatedAt,
    };
  }

  function broadcastPoll() {
    broadcast({ type: 'poll', poll: pollSnapshot() });
  }

  function broadcastChatCommand(payload) {
    broadcast({ type: 'chatCommand', ts: Date.now(), ...payload });
  }

  function resetEngagementRuntime() {
    pollVoters.clear();
    pendingVoteTeams.clear();
    predictions.clear();
    pollUpdatedAt = null;
    commandCooldowns.reset();
    giftEffectGate.reset();
  }

  /** Jalankan satu duel penyihir: pemenang dari nilai gift + poin Piala Asrama minggu berjalan tim. */
  function runDuel({ username, opponent, teamA, teamB, giftIdrA = 0, giftIdrB = 0, reason = 'control' } = {}) {
    if (!config.duelEnabled) return null;
    const stateNow = store.getState();
    const weekPoints = stateNow.houseCup?.week?.points || {};
    const duel = resolveDuel({
      id: randomUUID(),
      challenger: username,
      opponent,
      teamA,
      teamB,
      weekPoints,
      giftIdrA,
      giftIdrB,
      reason,
      durationMs: config.duelDurationMs,
    });
    broadcast({ type: 'duel', duel });
    logger.log(
      `[duel] @${duel.challenger.username} (${duel.challenger.teamLabel} ${duel.scores.challenger}) vs @${duel.opponent.username} (${duel.opponent.teamLabel} ${duel.scores.opponent}) → @${duel.winnerUsername} menang (${duel.reason}).`,
    );
    return duel;
  }

  function chatCommandReply({ command, username, ok = true, text, ...extra }) {
    const payload = { command, username, ok, text: normalizeComment(text, 280), ...extra };
    broadcastChatCommand(payload);
    return payload;
  }

  function handleChatCommand(rawUsername, parsed, { source = 'tiktok' } = {}) {
    const username = sanitizeUsername(rawUsername);
    const key = username.toLowerCase();
    const command = parsed.command;

    if (command === 'unknown') {
      return chatCommandReply({
        command: 'unknown',
        username,
        ok: false,
        text: `❓ Perintah !${parsed.alias} tidak dikenal. ${CHAT_COMMAND_HELP}`,
        alias: parsed.alias,
      });
    }

    const gate = commandCooldowns.allow(command, username);
    if (!gate.allowed) {
      const seconds = Math.max(1, Math.ceil(gate.remainingMs / 1000));
      return chatCommandReply({
        command,
        username,
        ok: false,
        cooldownMs: gate.remainingMs,
        text: `⏳ @${username} tunggu ${seconds} dtk sebelum !${command} lagi.`,
      });
    }

    if (command === 'vote' || command === 'predict') {
      const team = normalizeTeamId(parsed.argText);
      if (!team) {
        return chatCommandReply({
          command,
          username,
          ok: false,
          text: `Format: !${command} <tim>. ${STANDARD_ONLY_HINT}`,
        });
      }
      const meta = TEAMS[team];
      if (command === 'vote') {
        pollVoters.set(key, team);
        pollUpdatedAt = Date.now();
        // Pilihan polling juga dipakai untuk komentar berikutnya bila komentarnya belum menyebut tim.
        pendingVoteTeams.set(key, { username, team });
        const poll = pollSnapshot();
        broadcastPoll();
        const reply = chatCommandReply({
          command: 'vote',
          username,
          ok: true,
          team,
          teamLabel: meta.label,
          poll,
          text: `🗳️ @${username} memilih ${meta.emblem} ${meta.label}! (${poll.total} suara · tim ini dipakai untuk komentar berikutnya bila belum disebut)`,
        });
        logger.log(`[chat] @${username} !vote ${team} → ${poll.total} suara.`);
        return reply;
      }
      predictions.set(key, { username, team });
      const reply = chatCommandReply({
        command: 'predict',
        username,
        ok: true,
        team,
        teamLabel: meta.label,
        totalPredictions: predictions.size,
        text: `🔮 @${username} memprediksi ${meta.emblem} ${meta.label} untuk komentar berikutnya! (+${PREDICTION_POINTS} poin Piala Asrama bila benar)`,
      });
      logger.log(`[chat] @${username} !predict ${team} (${predictions.size} prediksi aktif).`);
      return reply;
    }

    if (command === 'duel') {
      if (!config.duelEnabled) {
        return chatCommandReply({ command, username, ok: false, text: '⚔️ Duel Penyihir sedang dinonaktifkan.' });
      }
      const preferred = pendingVoteTeams.get(key)?.team || pollVoters.get(key) || null;
      const duel = runDuel({
        username,
        teamA: preferred && preferred !== 'royal' ? preferred : undefined,
        reason: `chat:${username}`,
      });
      return chatCommandReply({
        command,
        username,
        ok: Boolean(duel),
        duel,
        text: duel
          ? `⚔️ @${username} menantang @${duel.opponent.username} (${duel.opponent.teamLabel}) — duel penyihir dimulai!`
          : '⚔️ Duel gagal dimulai.',
      });
    }

    if (command === 'patronus') {
      const preferred = pendingVoteTeams.get(key)?.team || pollVoters.get(key) || null;
      const fallback = STANDARD_TEAMS[hashString(key) % STANDARD_TEAMS.length];
      const team = preferred || fallback;
      const meta = TEAMS[team] || TEAMS.gryffindor;
      const spell = {
        id: randomUUID(),
        kind: 'patronus',
        username,
        initial: initialOf(username),
        team: meta.id,
        teamLabel: meta.label,
        color: meta.color,
        accent: meta.accent,
        emblem: meta.emblem,
        ts: Date.now(),
      };
      broadcast({ type: 'spell', spell });
      logger.log(`[chat] @${username} !patronus → Patronus ${meta.label}.`);
      return chatCommandReply({
        command,
        username,
        ok: true,
        spell,
        team: meta.id,
        teamLabel: meta.label,
        text: `🦌 @${username} memanggil Patronus ${meta.emblem} ${meta.label}!`,
      });
    }

    if (command === 'cup') {
      const stateNow = store.getState();
      const week = pickHouseCupLeader(stateNow.houseCup?.week?.points);
      const month = pickHouseCupLeader(stateNow.houseCup?.month?.points);
      const describe = (leader) =>
        leader ? `${TEAMS[leader.team]?.emblem || ''} ${TEAMS[leader.team]?.label || leader.team} · ${leader.points}` : 'belum ada poin';
      const text = `🏆 Piala Asrama — 👑 Minggu ini: ${describe(week)} · 🏆 Bulan ini: ${describe(month)}`;
      logger.log(`[chat] @${username} !cup.`);
      return chatCommandReply({
        command,
        username,
        ok: true,
        houseCup: { week, month },
        text,
      });
    }

    return chatCommandReply({ command, username, ok: false, text: 'Perintah tidak dikenal.' });
  }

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
    // Duel Penyihir: gift bertema duel (atau flag duel:true dari /api/test/gift) memicu duel.
    const duelTriggered = Boolean(config.duelEnabled) && (rawGift?.duel === true || isDuelGiftName(giftName));
    let duel = null;
    if (duelTriggered) {
      const stateNow = store.getState();
      const weekPoints = stateNow.houseCup?.week?.points || {};
      // Lawan = pemimpin mingguan standar (bila ada poin); kalau kosong, resolveDuel memilih rival deterministik.
      let opponentTeam;
      const leader = [...STANDARD_TEAMS].sort((a, b) => (weekPoints[b] || 0) - (weekPoints[a] || 0))[0];
      if (leader && (weekPoints[leader] || 0) > 0) opponentTeam = leader;
      duel = runDuel({
        username,
        teamA: 'royal',
        teamB: opponentTeam,
        giftIdrA: evaluated.amountIdr,
        reason: `gift:${giftName}`,
      });
    }

    // Gift kecil (< ambang pesta & bukan pemicu duel): efek 3D singkat sesuai kategori + cooldown per pengirim.
    let giftEffect = null;
    let giftEffectSuppressed = false;
    if (!evaluated.tier && !duelTriggered) {
      if (giftEffectGate.allow(username)) {
        giftEffect = buildGiftEffect({
          id: randomUUID(),
          username,
          giftName,
          repeatCount: evaluated.repeatCount,
          tier: evaluated.tier,
          ts: Date.now(),
        });
        if (giftEffect) {
          giftEffect.amountIdr = evaluated.amountIdr;
          broadcast({ type: 'giftEffect', effect: giftEffect });
          logger.log(`[giftfx] ${giftEffect.description}`);
        }
      } else {
        giftEffectSuppressed = true;
      }
    }

    logger.log(
      `[royal] @${username} menjadi Royal Champion 15 menit (gift: ${giftName}). Piala Asrama: Royal +${cupPoints} poin.`,
    );
    const finalState = cupState ?? updatedState ?? store.getState();
    return {
      gift,
      celebration,
      duel,
      giftEffect,
      giftEffectSuppressed,
      houseCup: { team: 'royal', points: cupPoints },
      state: finalState,
    };
  }

  /** Chat masuk (TikTok Live): perintah !… ditangani langsung; komentar biasa masuk antrean Kepala Hogwarts. */
  function handleIncomingChat(chat, { source = 'tiktok' } = {}) {
    const username = sanitizeUsername(chat?.username);
    const comment = normalizeComment(chat?.comment, config.maxCommentLength);
    if (!comment) return { handled: false };
    const parsed = parseChatCommand(comment);
    if (parsed) {
      const reply = handleChatCommand(username, parsed, { source });
      return { handled: true, command: parsed.command, reply };
    }
    if (source === 'tiktok') {
      liveQueue.enqueue({ ...chat, username, comment });
      return { handled: false, queued: true };
    }
    return { handled: false, queued: false };
  }

  const tiktok = createTikTokService({
    config,
    logger,
    onChat: (chat) => {
      handleIncomingChat(chat, { source: 'tiktok' });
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
      poll: pollSnapshot(),
      giftEffects: { cooldownMs: config.giftEffectCooldownMs },
      duel: { enabled: config.duelEnabled, durationMs: config.duelDurationMs },
      commands: { cooldowns: { ...CHAT_COMMAND_COOLDOWNS }, help: CHAT_COMMAND_HELP },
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
    let state = store.record(decision);
    broadcast({
      type: 'decision',
      decision,
      state,
      queue: liveQueue.snapshot(),
    });
    // Prediksi tim untuk komentar berikutnya: prediksi benar dapat hadiah kecil poin Piala Asrama.
    if (decision.decision === 'allow' && TEAM_IDS.includes(decision.team) && predictions.size > 0) {
      const correct = [];
      for (const entry of predictions.values()) {
        if (entry.team === decision.team) correct.push(entry);
      }
      predictions.clear();
      if (correct.length > 0) {
        const reward = PREDICTION_POINTS * correct.length;
        const nextState = store.addHouseCupPoints(decision.team, reward);
        if (nextState) {
          state = nextState;
          broadcast({ type: 'state', state });
        }
        const meta = TEAMS[decision.team];
        for (const entry of correct) {
          broadcastChatCommand({
            command: 'predict',
            username: entry.username,
            ok: true,
            correct: true,
            team: decision.team,
            teamLabel: meta.label,
            points: PREDICTION_POINTS,
            text: `🎯 Prediksi @${entry.username} benar! ${meta.emblem} ${meta.label} menang → +${PREDICTION_POINTS} poin Piala Asrama!`,
          });
        }
        logger.log(`[predict] ${correct.length} prediksi benar untuk ${decision.team} → +${reward} poin Piala Asrama.`);
      }
    }
    return { decision, state };
  }

  async function processWithAI({ username, comment, source = 'test', vip = false, team = null }) {
    const cleanUsername = sanitizeUsername(username);
    const cleanComment = normalizeComment(comment, config.maxCommentLength);
    let requestedTeam = normalizeTeamId(team);
    // Pilihan !vote pengguna dipakai untuk komentar berikutnya bila komentarnya belum menyebut tim.
    // Royal Champion tetap khusus penyawer: pilihan 'royal' tidak otomatis jadi VIP.
    if (!requestedTeam && !detectRequestedTeam(cleanComment)) {
      const key = cleanUsername.toLowerCase();
      const preferred = pendingVoteTeams.get(key);
      if (preferred) {
        pendingVoteTeams.delete(key);
        if (preferred.team !== 'royal' && normalizeTeamId(preferred.team)) {
          requestedTeam = preferred.team;
        }
      }
    }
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
      duel: Boolean(body.duel),
    });
    if (!result) {
      res.status(400).json({ error: 'Username pengirim gift tidak valid.' });
      return;
    }
    res.json({ ok: true, ...result, state: store.getState() });
  });

  // Simulasi chat TikTok Live: perintah (!vote/!predict/!duel/!patronus/!cup) ditangani langsung;
  // komentar biasa dapat dimasukkan ke antrean live dengan { enqueue: true }.
  app.post('/api/test/chat', (req, res) => {
    const body = req.body ?? {};
    const username = sanitizeUsername(body.username);
    const comment = normalizeComment(body.comment, config.maxCommentLength);
    if (!comment) {
      res.status(400).json({ error: 'Tulis komentar/perintah chat terlebih dahulu.' });
      return;
    }
    const parsed = parseChatCommand(comment);
    if (!parsed) {
      if (body.enqueue === true) {
        liveQueue.enqueue({ username, displayName: username, comment, userId: '' });
        res.json({ ok: true, handled: false, queued: true, queue: liveQueue.snapshot() });
        return;
      }
      res.status(400).json({ error: 'Komentar bukan perintah chat. Awali dengan ! (mis. !vote ravenclaw).' });
      return;
    }
    const reply = handleChatCommand(username, parsed, { source: 'test' });
    res.json({ ...reply, ok: reply.ok !== false, handled: true, source: 'test', commandResult: reply });
  });

  // Mulai Duel Penyihir dari control room (atau tes otomatis).
  app.post('/api/test/duel', (req, res) => {
    const body = req.body ?? {};
    if (!config.duelEnabled) {
      res.status(409).json({ error: 'Duel Penyihir dinonaktifkan (DUEL_ENABLED=false di .env).' });
      return;
    }
    const checkTeam = (raw) => {
      if (raw === undefined || raw === null || raw === '') return { value: undefined, valid: true };
      const normalized = normalizeTeamId(raw);
      if (!normalized) return { value: null, valid: false };
      return { value: normalized, valid: true };
    };
    const teamA = checkTeam(body.teamA);
    const teamB = checkTeam(body.teamB);
    if (!teamA.valid || !teamB.valid) {
      res.status(400).json({ error: `Tim tidak dikenal. Pilih salah satu: ${TEAM_IDS.join(', ')}.` });
      return;
    }
    const giftIdr = Math.max(0, Math.min(100000000, Math.round(Number(body.giftIdr) || 0)));
    const giftIdrB = Math.max(0, Math.min(100000000, Math.round(Number(body.giftIdrB) || 0)));
    const duel = runDuel({
      username: sanitizeUsername(body.username),
      opponent: body.opponent === undefined ? undefined : sanitizeUsername(body.opponent),
      teamA: teamA.value,
      teamB: teamB.value,
      giftIdrA: giftIdr,
      giftIdrB,
      reason: normalizeComment(body.reason, 40) || 'control',
    });
    if (!duel) {
      res.status(409).json({ error: 'Duel tidak dapat dimulai.' });
      return;
    }
    res.json({ ok: true, duel, state: store.getState() });
  });

  app.post('/api/reset', (req, res) => {
    const state = store.reset();
    royalUsers.clear();
    liveQueue.clear();
    resetEngagementRuntime();
    broadcast({ type: 'state', state });
    broadcastPoll();
    res.json({ ok: true, state, poll: pollSnapshot() });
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
            poll: pollSnapshot(),
            giftEffects: { cooldownMs: config.giftEffectCooldownMs },
            duel: { enabled: config.duelEnabled, durationMs: config.duelDurationMs },
            commands: { cooldowns: { ...CHAT_COMMAND_COOLDOWNS }, help: CHAT_COMMAND_HELP },
          });
        } else if (nextRole === 'control') {
          safeSend(ws, {
            type: 'init',
            state: store.getState(),
            queue: liveQueue.snapshot(),
            status: getStatus(),
            recent: store.getState().recent,
            poll: pollSnapshot(),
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
