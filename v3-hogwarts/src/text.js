// Utilitas teks & identitas yang dipakai bersama oleh server, AI, dan store.

export const MAX_USERNAME_LENGTH = 24;
export const MAX_REPLY_WORDS = 15;

export const AVATAR_COLORS = [
  '#ff7b72',
  '#ffa94d',
  '#ffd43b',
  '#69db7c',
  '#38d9a9',
  '#4dabf7',
  '#748ffc',
  '#b197fc',
  '#f783ac',
  '#ff922b',
];

/** Hash FNV-1a sederhana dan stabil untuk memilih warna / variasi balasan. */
export function hashString(value) {
  const text = String(value ?? '');
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function pickBySeed(list, seed) {
  if (!Array.isArray(list) || list.length === 0) return undefined;
  return list[hashString(seed) % list.length];
}

export function normalizeComment(raw, maxLength = 280) {
  const cleaned = String(raw ?? '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const chars = Array.from(cleaned);
  if (chars.length <= maxLength) return cleaned;
  return chars.slice(0, maxLength).join('').trim();
}

export function sanitizeUsername(raw) {
  const cleaned = String(raw ?? '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^@+/, '')
    .trim();
  const chars = Array.from(cleaned);
  const sliced = chars.slice(0, MAX_USERNAME_LENGTH).join('').trim();
  return sliced || 'anonim';
}

export function displayUsername(username) {
  const clean = sanitizeUsername(username);
  return `@${clean}`;
}

export function initialOf(username) {
  const clean = String(username ?? '').trim().replace(/^@+/, '');
  for (const char of clean) {
    if (/[\p{L}\p{N}]/u.test(char)) return char.toLocaleUpperCase('id-ID');
  }
  return '★';
}

export function avatarColorFor(username) {
  return AVATAR_COLORS[hashString(String(username ?? '').toLowerCase()) % AVATAR_COLORS.length];
}

export function countWords(text) {
  const trimmed = String(text ?? '').trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}
