// Duel Penyihir: dua karakter bertarung sihir ±6 detik. Pemenang ditentukan nilai gift + poin Piala Asrama tim.

import { TEAMS, TEAM_IDS, STANDARD_TEAMS, normalizeTeamId } from './teams.js';
import { hashString, pickBySeed, sanitizeUsername } from './text.js';

export const DUEL_DURATION_MS = 6000;
export const DUEL_WINNER_AT = 0.72;

// Gift yang memicu duel otomatis (nama item TikTok, tidak peka huruf besar/kecil).
export const DUEL_GIFT_PATTERN = /(duel|tinju|boxing|sarung tangan|glove|pedang|sword|perisai|shield|tarung|battle)/i;

export function isDuelGiftName(giftName) {
  return DUEL_GIFT_PATTERN.test(String(giftName ?? ''));
}

/** Skor duelis = poin Piala Asrama minggu berjalan tim + bonus gift (Rp 5.000 = 1 poin). */
export function computeDuelScore({ teamPoints = 0, giftIdr = 0 } = {}) {
  const points = Math.max(0, Math.floor(Number(teamPoints) || 0));
  const bonus = Math.max(0, Math.round((Number(giftIdr) || 0) / 5000));
  return points + bonus;
}

/** Nama penantang bawaan (deterministik) bila tidak diberikan. */
export function defaultOpponentUsername(challenger, teamB) {
  const seed = hashString(`opponent:${String(challenger ?? '').toLowerCase()}:${teamB}`);
  const prefixes = ['juara', 'kapten', 'prefect', 'penjaga'];
  return `${prefixes[seed % prefixes.length]}_${String(teamB).toLowerCase()}`;
}

/** Pilih tim lawan standar yang berbeda dari tim penantang. */
export function pickRivalTeam(teamA, seed = '') {
  const pool = STANDARD_TEAMS.filter((team) => team !== teamA);
  return pickBySeed(pool.length ? pool : STANDARD_TEAMS, `rival:${teamA}:${seed}`) || 'slytherin';
}

function cleanName(username) {
  const clean = sanitizeUsername(username);
  return clean && clean !== 'anonim' ? clean : '';
}

function duelistMeta({ username, team, score, role }) {
  const meta = TEAMS[team] || TEAMS.gryffindor;
  const clean = cleanName(username) || `${role}_${team}`;
  return {
    username: clean,
    initial: Array.from(clean)[0]?.toUpperCase() || '★',
    team: meta.id,
    teamLabel: meta.label,
    color: meta.color,
    accent: meta.accent,
    emblem: meta.emblem,
    kind: meta.kind,
    vip: meta.id === 'royal',
    score,
  };
}

/**
 * Hitung & susun satu duel lengkap (dipakai server, kontrol, dan tes).
 * `weekPoints` = poin Piala Asrama minggu berjalan per tim; `giftIdrA/B` = nilai gift pemicu duel (opsional).
 */
export function resolveDuel({
  id,
  challenger,
  opponent,
  teamA,
  teamB,
  weekPoints = {},
  giftIdrA = 0,
  giftIdrB = 0,
  reason = 'control',
  durationMs = DUEL_DURATION_MS,
  ts = Date.now(),
} = {}) {
  const challengerName = cleanName(challenger) || 'penantang';
  const explicitTeamA = normalizeTeamId(teamA);
  const resolvedTeamA =
    explicitTeamA || pickBySeed(TEAM_IDS, `duel-a:${challengerName.toLowerCase()}`) || 'gryffindor';
  let resolvedTeamB = normalizeTeamId(teamB);
  if (!resolvedTeamB) {
    resolvedTeamB =
      resolvedTeamA === 'royal' || resolvedTeamA === 'death'
        ? pickBySeed(STANDARD_TEAMS, `duel-b:${challengerName.toLowerCase()}`) || 'slytherin'
        : pickRivalTeam(resolvedTeamA, challengerName.toLowerCase());
  }
  if (resolvedTeamB === resolvedTeamA) {
    resolvedTeamB = pickRivalTeam(resolvedTeamA, challengerName.toLowerCase());
  }
  const opponentName = cleanName(opponent) || defaultOpponentUsername(challengerName, resolvedTeamB);

  const scoreA = computeDuelScore({ teamPoints: weekPoints?.[resolvedTeamA], giftIdr: giftIdrA });
  const scoreB = computeDuelScore({ teamPoints: weekPoints?.[resolvedTeamB], giftIdr: giftIdrB });
  let winner;
  if (scoreA > scoreB) winner = 'challenger';
  else if (scoreB > scoreA) winner = 'opponent';
  else {
    winner =
      pickBySeed(['challenger', 'opponent'], `duel-tie:${challengerName.toLowerCase()}:${opponentName.toLowerCase()}:${resolvedTeamA}:${resolvedTeamB}`) ||
      'challenger';
  }

  const a = duelistMeta({ username: challengerName, team: resolvedTeamA, score: scoreA, role: 'penantang' });
  const b = duelistMeta({ username: opponentName, team: resolvedTeamB, score: scoreB, role: 'lawan' });
  const safeDuration = Math.min(20000, Math.max(2000, Math.round(Number(durationMs) || DUEL_DURATION_MS)));
  const winnerDuelist = winner === 'challenger' ? a : b;
  const loserDuelist = winner === 'challenger' ? b : a;

  return {
    id: String(id || `duel-${ts}`),
    reason: String(reason || 'control').slice(0, 40),
    durationMs: safeDuration,
    winnerAtMs: Math.round(safeDuration * DUEL_WINNER_AT),
    winner,
    winnerUsername: winnerDuelist.username,
    winnerTeam: winnerDuelist.team,
    winnerTeamLabel: winnerDuelist.teamLabel,
    winnerColor: winnerDuelist.color,
    winnerAccent: winnerDuelist.accent,
    winnerScore: winnerDuelist.score,
    loserUsername: loserDuelist.username,
    loserTeam: loserDuelist.team,
    scores: { challenger: scoreA, opponent: scoreB },
    challenger: a,
    opponent: b,
    ts,
  };
}
