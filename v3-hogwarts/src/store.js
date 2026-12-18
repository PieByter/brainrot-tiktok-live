// Penyimpanan state ringan (statistik, penyihir Hogwarts per tim, hall of shame, Piala Asrama) ke data/state.json.

import fs from 'node:fs';
import path from 'node:path';
import { TEAM_IDS, teamMeta } from './teams.js';

export const DEFAULT_LIMITS = { citizens: 9, banned: 5, recent: 14 };
export const HOUSE_CUP_POINTS = { allow: 10, giftPerIdr: 5000, giftMin: 5, giftMax: 250 };

function emptyHouses() {
  return Object.fromEntries(TEAM_IDS.map((id) => [id, 0]));
}

function emptyPoints() {
  return Object.fromEntries(TEAM_IDS.map((id) => [id, 0]));
}

function pad2(value) {
  return String(value).padStart(2, '0');
}

/** Kunci minggu Piala Asrama: tanggal Senin (waktu lokal) dalam format YYYY-MM-DD. */
export function houseCupWeekKey(nowMs = Date.now()) {
  const d = new Date(nowMs);
  const day = (d.getDay() + 6) % 7; // Senin = 0, Minggu = 6
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - day);
  return `${monday.getFullYear()}-${pad2(monday.getMonth() + 1)}-${pad2(monday.getDate())}`;
}

/** Kunci bulan Piala Asrama: YYYY-MM (waktu lokal). */
export function houseCupMonthKey(nowMs = Date.now()) {
  const d = new Date(nowMs);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
}

/** Poin Piala Asrama untuk satu gift: Rp 5.000 = 1 poin, min 5, maks 250. */
export function giftHouseCupPoints(amountIdr) {
  const value = Number(amountIdr);
  if (!Number.isFinite(value) || value <= 0) return HOUSE_CUP_POINTS.giftMin;
  return Math.min(
    HOUSE_CUP_POINTS.giftMax,
    Math.max(HOUSE_CUP_POINTS.giftMin, Math.round(value / HOUSE_CUP_POINTS.giftPerIdr)),
  );
}

function emptyCupBucket(key) {
  return { key, points: emptyPoints(), lastChampion: null };
}

function emptyHouseCup(nowMs = Date.now()) {
  return {
    week: emptyCupBucket(houseCupWeekKey(nowMs)),
    month: emptyCupBucket(houseCupMonthKey(nowMs)),
    lifetime: emptyPoints(),
    updatedAt: null,
  };
}

function normalizePoints(raw) {
  const out = emptyPoints();
  for (const team of TEAM_IDS) {
    const value = Number(raw?.[team]);
    out[team] = Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  }
  return out;
}

function normalizeChampion(raw, fallbackKey) {
  if (!raw || typeof raw !== 'object') return null;
  if (!TEAM_IDS.includes(raw.team)) return null;
  const points = Number(raw.points);
  const endedAt = Number(raw.endedAt);
  return {
    team: raw.team,
    points: Number.isFinite(points) && points > 0 ? Math.floor(points) : 0,
    key: typeof raw.key === 'string' && raw.key ? raw.key : fallbackKey,
    endedAt: Number.isFinite(endedAt) ? endedAt : null,
  };
}

function normalizeCupBucket(raw, nowMs, keyFn) {
  const key = keyFn(nowMs);
  if (!raw || typeof raw !== 'object' || typeof raw.key !== 'string' || !raw.key) {
    return emptyCupBucket(key);
  }
  return {
    key: raw.key,
    points: normalizePoints(raw.points),
    lastChampion: normalizeChampion(raw.lastChampion, raw.key),
  };
}

/** Pemenang bucket poin (poin tertinggi; seri dimenangkan tim yang lebih awal di TEAM_IDS). */
export function pickHouseCupLeader(points) {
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

function emptyState(nowMs = Date.now()) {
  return {
    revision: 0,
    stats: { allow: 0, reject: 0, ban: 0, houses: emptyHouses() },
    citizens: [],
    banned: [],
    recent: [],
    houseCup: emptyHouseCup(nowMs),
    updatedAt: null,
  };
}

function normalizeEntry(entry) {
  if (!entry || typeof entry !== 'object') return null;
  if (typeof entry.id !== 'string' || typeof entry.username !== 'string') return null;
  return entry;
}

function normalizeLoadedState(raw, nowMs = Date.now()) {
  const base = emptyState(nowMs);
  if (!raw || typeof raw !== 'object') return base;

  for (const key of ['allow', 'reject', 'ban']) {
    const value = Number(raw?.stats?.[key]);
    base.stats[key] = Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0;
  }
  for (const team of TEAM_IDS) {
    const value = Number(raw?.stats?.houses?.[team]);
    base.stats.houses[team] = Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0;
  }
  base.citizens = Array.isArray(raw.citizens) ? raw.citizens.map(normalizeEntry).filter(Boolean) : [];
  base.banned = Array.isArray(raw.banned) ? raw.banned.map(normalizeEntry).filter(Boolean) : [];
  base.recent = Array.isArray(raw.recent) ? raw.recent.map(normalizeEntry).filter(Boolean) : [];
  if (raw.houseCup && typeof raw.houseCup === 'object') {
    base.houseCup = {
      week: normalizeCupBucket(raw.houseCup.week, nowMs, houseCupWeekKey),
      month: normalizeCupBucket(raw.houseCup.month, nowMs, houseCupMonthKey),
      lifetime: normalizePoints(raw.houseCup.lifetime),
      updatedAt: typeof raw.houseCup.updatedAt === 'number' ? raw.houseCup.updatedAt : null,
    };
  }
  base.updatedAt = typeof raw.updatedAt === 'number' ? raw.updatedAt : null;
  const revision = Number(raw.revision);
  base.revision = Number.isFinite(revision) && revision >= 0 ? Math.floor(revision) : 0;
  return base;
}

function publicEntry(entry) {
  return {
    id: entry.id,
    username: entry.username,
    initial: entry.initial,
    color: entry.color,
    comment: entry.comment,
    reply: entry.reply,
    decision: entry.decision,
    team: entry.team ?? null,
    teamLabel: entry.teamLabel ?? null,
    teamColor: entry.teamColor ?? null,
    teamAccent: entry.teamAccent ?? null,
    teamKind: entry.teamKind ?? null,
    teamEmblem: entry.teamEmblem ?? null,
    vip: Boolean(entry.vip),
    royalDenied: Boolean(entry.royalDenied),
    engine: entry.engine,
    source: entry.source,
    reason: entry.reason,
    ts: entry.ts,
  };
}

export function createStore({ dataDir, limits = DEFAULT_LIMITS, logger = console, now = () => Date.now() }) {
  const effectiveLimits = { ...DEFAULT_LIMITS, ...limits };
  const filePath = path.join(dataDir, 'state.json');
  const nowMs = () => {
    const value = Number(typeof now === 'function' ? now() : Date.now());
    return Number.isFinite(value) ? value : Date.now();
  };
  let state = emptyState(nowMs());

  function load() {
    const ms = nowMs();
    try {
      if (!fs.existsSync(filePath)) {
        state = emptyState(ms);
        return;
      }
      const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      state = normalizeLoadedState(raw, ms);
      state.citizens = state.citizens.slice(0, effectiveLimits.citizens);
      state.banned = state.banned.slice(0, effectiveLimits.banned);
      state.recent = state.recent.slice(0, effectiveLimits.recent);
      // Kalau file lama belum punya houseCup, lengkapi & simpan; rollover periode juga ditangani di sini.
      if (!raw || typeof raw !== 'object' || typeof raw.houseCup !== 'object') save();
      else syncHouseCup(ms);
    } catch (error) {
      logger.warn(`[store] Gagal membaca state.json, mulai dari state kosong: ${error.message}`);
      state = emptyState(ms);
    }
  }

  function save() {
    try {
      fs.mkdirSync(dataDir, { recursive: true });
      const tmpPath = `${filePath}.${process.pid}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf8');
      fs.renameSync(tmpPath, filePath);
    } catch (error) {
      logger.warn(`[store] Gagal menyimpan state.json: ${error.message}`);
    }
  }

  function rollBucket(bucket, nextKey, ms) {
    if (bucket.key === nextKey) return false;
    const leader = pickHouseCupLeader(bucket.points);
    if (leader) {
      bucket.lastChampion = { team: leader.team, points: leader.points, key: bucket.key, endedAt: ms };
    }
    bucket.key = nextKey;
    bucket.points = emptyPoints();
    return true;
  }

  /**
   * Rollover otomatis Piala Asrama: arsipkan juara minggu/bulan lama lalu reset poinnya.
   * Dipanggil saat load, getState, record, & penambahan poin gift.
   */
  function syncHouseCup(ms = nowMs(), { persist = true } = {}) {
    if (!state.houseCup) {
      state.houseCup = emptyHouseCup(ms);
      return false;
    }
    const cup = state.houseCup;
    const weekChanged = rollBucket(cup.week, houseCupWeekKey(ms), ms);
    const monthChanged = rollBucket(cup.month, houseCupMonthKey(ms), ms);
    if (!weekChanged && !monthChanged) return false;
    cup.updatedAt = ms;
    state.updatedAt = ms;
    state.revision = (state.revision ?? 0) + 1;
    if (persist) save();
    return true;
  }

  function applyCupPoints(team, points) {
    if (!TEAM_IDS.includes(team)) return 0;
    const value = Math.floor(Number(points) || 0);
    if (value <= 0) return 0;
    const cup = state.houseCup;
    for (const bucket of [cup.week.points, cup.month.points, cup.lifetime]) {
      bucket[team] = (bucket[team] ?? 0) + value;
    }
    cup.updatedAt = nowMs();
    return value;
  }

  function getState() {
    syncHouseCup(nowMs());
    return structuredClone(state);
  }

  function record(decision) {
    const entry = publicEntry(decision);
    const key = entry.username.toLowerCase();
    const ms = nowMs();

    syncHouseCup(ms, { persist: false });

    state.stats[entry.decision] = (state.stats[entry.decision] ?? 0) + 1;
    state.recent = [entry, ...state.recent.filter((item) => item.id !== entry.id)].slice(0, effectiveLimits.recent);

    if (entry.decision === 'allow') {
      if (entry.vip && entry.team !== 'royal') {
        Object.assign(entry, teamMeta('royal'), { vip: true });
      }
      if (TEAM_IDS.includes(entry.team)) {
        state.stats.houses[entry.team] = (state.stats.houses[entry.team] ?? 0) + 1;
        applyCupPoints(entry.team, HOUSE_CUP_POINTS.allow);
      }
      state.banned = state.banned.filter((item) => item.username.toLowerCase() !== key);
      state.citizens = [entry, ...state.citizens.filter((item) => item.username.toLowerCase() !== key)].slice(
        0,
        effectiveLimits.citizens,
      );
    } else if (entry.decision === 'ban') {
      state.citizens = state.citizens.filter((item) => item.username.toLowerCase() !== key);
      state.banned = [entry, ...state.banned.filter((item) => item.username.toLowerCase() !== key)].slice(
        0,
        effectiveLimits.banned,
      );
    }

    state.updatedAt = ms;
    state.revision = (state.revision ?? 0) + 1;
    save();
    return getState();
  }

  /** Tambah poin Piala Asrama (mis. dari gift untuk tim Royal Champion). */
  function addHouseCupPoints(team, points) {
    const ms = nowMs();
    const rolled = syncHouseCup(ms, { persist: false });
    const added = applyCupPoints(team, points);
    if (!added && !rolled) return null;
    state.updatedAt = ms;
    state.revision = (state.revision ?? 0) + 1;
    save();
    return getState();
  }

  /**
   * Tandai penyihir/riwayat yang sudah ada sebagai Royal Champion (VIP penyawer).
   * Dipakai saat pengirim gift ternyata sudah menjadi penyihir Hogwarts: jubah & mahkotanya langsung naik kelas.
   */
  function markCitizenRoyal(username) {
    const key = String(username ?? '').trim().replace(/^@+/, '').toLowerCase();
    if (!key) return null;
    let changed = false;
    for (const list of [state.citizens, state.recent]) {
      for (const item of list) {
        if (String(item.username ?? '').toLowerCase() !== key) continue;
        if (item.decision !== 'allow') continue;
        if (item.team === 'royal' && item.vip === true) continue;
        Object.assign(item, teamMeta('royal'), { vip: true, royalDenied: false });
        changed = true;
      }
    }
    if (!changed) return null;
    state.updatedAt = Date.now();
    state.revision = (state.revision ?? 0) + 1;
    save();
    return getState();
  }

  function reset() {
    // Revision terus naik (tidak kembali ke 0) supaya overlay bisa mengabaikan snapshot lama.
    const nextRevision = (state.revision ?? 0) + 1;
    state = emptyState(nowMs());
    state.revision = nextRevision;
    save();
    return getState();
  }

  load();
  return { getState, record, addHouseCupPoints, syncHouseCup, markCitizenRoyal, reset, filePath, limits: effectiveLimits };
}
