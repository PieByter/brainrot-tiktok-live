// Penyimpanan state ringan (statistik, warga kota, hall of shame) ke data/state.json.

import fs from 'node:fs';
import path from 'node:path';

export const DEFAULT_LIMITS = { citizens: 7, banned: 5, recent: 12 };

function emptyState() {
  return {
    revision: 0,
    stats: { allow: 0, reject: 0, ban: 0 },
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
    vip: Boolean(entry.vip),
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

  /** Tandai warga/riwayat yang sudah ada sebagai VIP (mis. pengirim gift yang kebetulan sudah masuk kota). */
  function markCitizenVip(username, vip = true) {
    const key = String(username ?? '').trim().replace(/^@+/, '').toLowerCase();
    if (!key) return null;
    let changed = false;
    for (const list of [state.citizens, state.recent]) {
      for (const item of list) {
        if (item.username.toLowerCase() !== key) continue;
        if (Boolean(item.vip) === Boolean(vip)) continue;
        item.vip = Boolean(vip);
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
  return { getState, record, markCitizenVip, reset, filePath, limits: effectiveLimits };
}
