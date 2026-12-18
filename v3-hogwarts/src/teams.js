// Tim / asrama Hogwarts (6 portal):
// - 4 tim standar: Gryffindor, Hufflepuff, Slytherin, Ravenclaw
// - 2 tim non-standar: Royal Champion (khusus penyawer / VIP) dan Death Eaters
// Modul ini dipakai server (penentuan tim, validasi API, balasan) dan tes.

import { hashString, pickBySeed } from './text.js';

export const STANDARD_TEAMS = ['gryffindor', 'hufflepuff', 'slytherin', 'ravenclaw'];
export const SPECIAL_TEAMS = ['royal', 'death'];
export const TEAM_IDS = ['gryffindor', 'hufflepuff', 'slytherin', 'ravenclaw', 'royal', 'death'];

export const TEAMS = {
  gryffindor: {
    id: 'gryffindor',
    label: 'Gryffindor',
    short: 'Gryffindor',
    kind: 'standard',
    emblem: '🦁',
    animal: 'Singa',
    motto: 'Keberanian',
    color: '#b8202e',
    accent: '#ffc857',
    tagline: 'Tim standar untuk para pemberani.',
  },
  hufflepuff: {
    id: 'hufflepuff',
    label: 'Hufflepuff',
    short: 'Hufflepuff',
    kind: 'standard',
    emblem: '🦡',
    animal: 'Luak',
    motto: 'Loyalitas',
    color: '#d9a514',
    accent: '#ffe27a',
    tagline: 'Tim standar untuk yang setia dan tulus.',
  },
  slytherin: {
    id: 'slytherin',
    label: 'Slytherin',
    short: 'Slytherin',
    kind: 'standard',
    emblem: '🐍',
    animal: 'Ular',
    motto: 'Ambisi',
    color: '#1b8a4b',
    accent: '#d5dee8',
    tagline: 'Tim standar untuk yang cerdik dan ambisius.',
  },
  ravenclaw: {
    id: 'ravenclaw',
    label: 'Ravenclaw',
    short: 'Ravenclaw',
    kind: 'standard',
    emblem: '🦅',
    animal: 'Elang',
    motto: 'Kebijaksanaan',
    color: '#2f62b5',
    accent: '#e2a64b',
    tagline: 'Tim standar untuk yang cerdas dan bijak.',
  },
  royal: {
    id: 'royal',
    label: 'Royal Champion',
    short: 'Royal Champion',
    kind: 'special',
    vip: true,
    emblem: '👑',
    animal: 'Mahkota',
    motto: 'Kemurahan Hati',
    color: '#6d3bd4',
    accent: '#ffd15c',
    tagline: 'Tim non-standar khusus penyawer / pengirim gift TikTok.',
  },
  death: {
    id: 'death',
    label: 'Death Eaters',
    short: 'Death Eaters',
    kind: 'special',
    emblem: '💀',
    animal: 'Topeng Perak',
    motto: 'Sihir Terlarang',
    color: '#3d1a63',
    accent: '#83ff6b',
    tagline: 'Tim non-standar untuk pengikut sihir gelap Death Eaters.',
  },
};

// Alias kata yang dikenali dari komentar penonton (termasuk salah ketik umum).
const TEAM_ALIASES = {
  gryffindor: ['gryffindor', 'gryfindor', 'grifindor', 'grifindorr', 'gryffindorr', 'gryff'],
  hufflepuff: ['hufflepuff', 'huflepuff', 'hufflepuf', 'huflepuf', 'huffle', 'huff'],
  slytherin: ['slytherin', 'slyterin', 'sliterin', 'slitherin', 'slytheryn', 'slyth', 'slytherinn'],
  ravenclaw: ['ravenclaw', 'ravenclaw', 'raven', 'rowena'],
  royal: ['royal champion', 'royalchampion', 'royal', 'champion', 'juara royal', 'tim royal', 'raja sawer'],
  // Death Eaters: nama resmi + alias Indonesia + alias lama (tetap diarahkan ke Death Eaters).
  death: [
    'death eaters', 'death eater', 'deatheater', 'deatheaters', 'death', 'pelahap maut', 'topeng perak',
    'sihir hitam', 'ilmu hitam', 'black magic', 'sihir gelap', 'tim gelap', 'dark magic', 'darkmagic', 'dark',
  ],
};

// Lengkapi alias dengan nama resmi (huruf kecil) supaya "Ravenclaw" dsb. pasti terbaca.
for (const id of TEAM_IDS) {
  const label = TEAMS[id].label.toLowerCase();
  if (!TEAM_ALIASES[id].includes(label)) TEAM_ALIASES[id].unshift(label);
}

function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const ALIAS_TO_TEAM = new Map();
for (const id of TEAM_IDS) {
  for (const alias of TEAM_ALIASES[id]) {
    const key = normalizeText(alias);
    if (key && !ALIAS_TO_TEAM.has(key)) ALIAS_TO_TEAM.set(key, id);
  }
}

/** Normalisasi ID / nama tim dari API atau komentar. Mengembalikan null jika tidak dikenal. */
export function normalizeTeamId(value) {
  if (value === null || value === undefined) return null;
  const raw = String(value).trim();
  if (!raw) return null;
  const lower = raw.toLowerCase();
  if (TEAMS[lower]) return lower;
  return ALIAS_TO_TEAM.get(normalizeText(raw)) ?? null;
}

/**
 * Cari semua tim yang disebut di komentar, urut dari kemunculan paling awal.
 * Contoh: "Gryffindor! Saya berani!" → ['gryffindor'].
 */
export function detectRequestedTeams(comment) {
  const padded = ` ${normalizeText(comment)} `;
  if (padded.trim().length === 0) return [];
  const hits = [];
  for (const id of TEAM_IDS) {
    let bestIndex = -1;
    let bestAlias = '';
    for (const alias of TEAM_ALIASES[id]) {
      const key = normalizeText(alias);
      if (!key) continue;
      const needle = ` ${key} `;
      const index = padded.indexOf(needle);
      if (index === -1) continue;
      if (bestIndex === -1 || index < bestIndex || (index === bestIndex && key.length > bestAlias.length)) {
        bestIndex = index;
        bestAlias = key;
      }
    }
    if (bestIndex !== -1) hits.push({ team: id, index: bestIndex, alias: bestAlias });
  }
  hits.sort((a, b) => a.index - b.index || b.alias.length - a.alias.length);
  return hits.map((hit) => hit.team);
}

/** Tim yang paling awal disebut di komentar (atau null). */
export function detectRequestedTeam(comment) {
  return detectRequestedTeams(comment)[0] ?? null;
}

// Kata kunci sifat untuk Sorting Hat otomatis (tanpa Royal Champion — itu hanya lewat sawer/gift).
const HOUSE_TRAIT_PATTERNS = {
  gryffindor:
    /\b(berani|keberanian|pemberani|gagah|berjiwa|petualang|petualangan|menantang|tantangan|melindungi|lindungi|berkorban|pahlawan|kesatria|duel|quidditch|naga|singa|api|semangat|pantang menyerah|gigih|berani mati)\b/g,
  hufflepuff:
    /\b(setia|kesetiaan|loyal|ramah|sabar|tulus|jujur|baik|kebaikan|membantu|bantu|menolong|tolong|kerja sama|kolaborasi|kebersamaan|berteman|teman|sahabat|memasak|masak|kue|roti|kopi|teh|kebun|berkebun|hewan|merawat|rawat|menyayangi|peduli|dermawan|relawan)\b/g,
  slytherin:
    /\b(ambisi|ambisius|cerdik|kecerdik|licik|strategi|strategis|pemimpin|memimpin|juara|menang|kompetisi|berkompetisi|bisnis|wirausaha|kaya|sukses|berkuasa|kekuasaan|jaringan|relasi|negosiasi|diplomasi|target|prestasi|berprestasi|unggul|terbaik)\b/g,
  ravenclaw:
    /\b(pintar|kepintaran|cerdas|kecerdasan|bijak|kebijaksanaan|buku|membaca|membaca buku|perpustakaan|ilmu|pengetahuan|belajar|pelajar|teliti|riset|meneliti|kreatif|kreativitas|teka teki|teka-teki|teknologi|aplikasi|programmer|kode|desain|seni|menulis|penulis|analisis|logika|ramuan|resep)\b/g,
  death: /\b(death eaters|death eater|pelahap maut|topeng perak|gelap|kegelapan|kutukan|mengutuk|terlarang|sihir hitam|ilmu hitam|black magic|ramuan terlarang|racun|beracun|mayat|kuburan|hantu|iblis|dementor|horcrux|necromancy|bayangan|tengkorak|ular hitam|rahasia gelap|jiwa gelap)\b/g,
};

const SORTING_HOUSE_IDS = ['gryffindor', 'hufflepuff', 'slytherin', 'ravenclaw', 'death'];

function countMatches(text, pattern) {
  pattern.lastIndex = 0;
  let count = 0;
  let match;
  while ((match = pattern.exec(text)) !== null) {
    count += 1;
    if (match.index === pattern.lastIndex) pattern.lastIndex += 1;
  }
  return count;
}

/** Skor sifat tiap tim untuk sebuah komentar (dipakai Sorting Hat lokal). */
export function houseTraitScores(comment) {
  const text = normalizeText(comment);
  const scores = {};
  for (const id of SORTING_HOUSE_IDS) scores[id] = countMatches(text, HOUSE_TRAIT_PATTERNS[id]);
  return scores;
}

/** True kalau komentar menyebut setidaknya satu sifat khas tim. */
export function hasTeamTrait(comment) {
  const scores = houseTraitScores(comment);
  return Object.values(scores).some((score) => score > 0);
}

/**
 * Pilih rumah lewat sifat komentar (aturan lokal / fallback Sorting Hat).
 * Deterministik: komentar tanpa sifat khas memakai hash username+komentar ke salah satu 4 tim standar.
 */
export function pickHouseByTraits(comment, { username = '', standardOnly = false } = {}) {
  const text = normalizeText(comment);
  const seed = `${String(username ?? '').toLowerCase()}:${text}`;
  const candidates = standardOnly ? STANDARD_TEAMS : SORTING_HOUSE_IDS;
  const scores = candidates.map((id) => ({ id, score: countMatches(text, HOUSE_TRAIT_PATTERNS[id]) }));
  const top = Math.max(0, ...scores.map((item) => item.score));
  if (top > 0) {
    const tied = scores.filter((item) => item.score === top).map((item) => item.id);
    return pickBySeed(tied, seed) ?? tied[0];
  }
  return pickBySeed(standardOnly ? STANDARD_TEAMS : SORTING_HOUSE_IDS.slice(0, 4), seed);
}

/**
 * Tentukan tim final untuk penonton yang DITERIMA.
 *
 * Aturan:
 * 1. Royal Champion hanya untuk penyawer (vip = true / gift aktif / Mode Royal Champion).
 *    Kalau VIP, Royal Champion selalu menang atas pilihan lain.
 * 2. Pilihan eksplisit penonton (requestedTeam dari control room atau nama tim di komentar)
 *    dihormati untuk Gryffindor/Hufflepuff/Slytherin/Ravenclaw/Death Eaters.
 * 3. Kalau tidak memilih, pakai saran AI (`suggestedTeam`) atau sifat komentar (Sorting Hat).
 * 4. Minta Royal Champion tanpa sawer → `royalDenied: true`, dialihkan ke tim standar.
 */
export function sortTeam({
  vip = false,
  requestedTeam = null,
  suggestedTeam = null,
  comment = '',
  username = '',
} = {}) {
  const mentioned = detectRequestedTeams(comment);
  const explicit = normalizeTeamId(requestedTeam) ?? mentioned[0] ?? null;

  if (vip) {
    return { team: 'royal', requestedTeam: explicit, royalDenied: false, source: explicit === 'royal' ? 'explicit' : 'vip' };
  }

  if (explicit === 'royal') {
    const alternative = mentioned.find((team) => team !== 'royal') ?? null;
    const team =
      alternative && alternative !== 'royal'
        ? alternative
        : pickHouseByTraits(comment, { username, standardOnly: true });
    return { team, requestedTeam: 'royal', royalDenied: true, source: 'royal-denied' };
  }

  if (explicit && TEAMS[explicit] && explicit !== 'royal') {
    return { team: explicit, requestedTeam: explicit, royalDenied: false, source: 'explicit' };
  }

  const suggested = normalizeTeamId(suggestedTeam);
  if (suggested && suggested !== 'royal') {
    return { team: suggested, requestedTeam: null, royalDenied: false, source: 'sorting' };
  }

  return {
    team: pickHouseByTraits(comment, { username }),
    requestedTeam: null,
    royalDenied: false,
    source: 'sorting',
  };
}

/** Buang semua penyebutan nama tim dari komentar (untuk mendeteksi alasan generik). */
export function stripTeamMentions(comment) {
  let text = normalizeText(comment);
  const aliases = [...ALIAS_TO_TEAM.keys()].sort((a, b) => b.length - a.length);
  for (const alias of aliases) {
    const pattern = new RegExp(`(^| )${alias.replace(/ /g, ' +')}(?= |$)`, 'g');
    text = text.replace(pattern, ' ').replace(/\s+/g, ' ').trim();
  }
  return text;
}

/** Info tim publik (urutan: 4 standar lalu 2 non-standar). */
export function getTeamsInfo() {
  return TEAM_IDS.map((id) => ({ ...TEAMS[id] }));
}

/** Data tim aman untuk payload keputusan/state. */
export function teamMeta(teamId) {
  const team = TEAM_IDS.includes(teamId) ? TEAMS[teamId] : null;
  if (!team) {
    return { team: null, teamLabel: null, teamColor: null, teamAccent: null, teamKind: null, teamEmblem: null };
  }
  return {
    team: team.id,
    teamLabel: team.label,
    teamColor: team.color,
    teamAccent: team.accent,
    teamKind: team.kind,
    teamEmblem: team.emblem,
  };
}

/** Hash tim stabil untuk warna/fase animasi. */
export function teamSeed(teamId, salt = '') {
  return hashString(`${teamId}:${salt}`);
}
