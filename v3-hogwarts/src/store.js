// Penyimpanan state ringan (statistik, penyihir Hogwarts per tim, hall of shame) ke data/state.json.

import fs from 'node:fs';
import path from 'node:path';
import { TEAM_IDS, teamMeta } from './teams.js';

export const DEFAULT_LIMITS = { citizens: 9, banned: 5, recent: 14 };

function emptyHouses() {
  return Object.fromEntries(TEAM_IDS.map((id) => [id, 0]));
}

function emptyState() {
  return {
    revision: 0,
    stats: { allow: 0, reject: 0, ban: 0, houses: emptyHouses() },
    citizens: [],
    banned: [],
    recent: [],
    updatedAt: null,
  };
}

function normalizeEntry(entry) {
  if (!entry || typeof entry !== 'object') return null;
  if (typeof entry.id !== 'string' || typeof entry.username !== 'string') return null;
  return entry;
}

function normalizeLoadedState(raw) {
  const base = emptyState();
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

export function createStore({ dataDir, limits = DEFAULT_LIMITS, logger = console }) {
  const effectiveLimits = { ...DEFAULT_LIMITS, ...limits };
  const filePath = path.join(dataDir, 'state.json');
  let state = emptyState();

  function load() {
    try {
      if (!fs.existsSync(filePath)) return;
      const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      state = normalizeLoadedState(raw);
      state.citizens = state.citizens.slice(0, effectiveLimits.citizens);
      state.banned = state.banned.slice(0, effectiveLimits.banned);
      state.recent = state.recent.slice(0, effectiveLimits.recent);
    } catch (error) {
      logger.warn(`[store] Gagal membaca state.json, mulai dari state kosong: ${error.message}`);
      state = emptyState();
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

  function getState() {
    return structuredClone(state);
  }

  function record(decision) {
    const entry = publicEntry(decision);
    const key = entry.username.toLowerCase();

    state.stats[entry.decision] = (state.stats[entry.decision] ?? 0) + 1;
    state.recent = [entry, ...state.recent.filter((item) => item.id !== entry.id)].slice(0, effectiveLimits.recent);

    if (entry.decision === 'allow') {
      if (entry.vip && entry.team !== 'royal') {
        Object.assign(entry, teamMeta('royal'), { vip: true });
      }
      if (TEAM_IDS.includes(entry.team)) {
        state.stats.houses[entry.team] = (state.stats.houses[entry.team] ?? 0) + 1;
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

    state.updatedAt = Date.now();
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
    state = emptyState();
    state.revision = nextRevision;
    save();
    return getState();
  }

  load();
  return { getState, record, markCitizenRoyal, reset, filePath, limits: effectiveLimits };
}
