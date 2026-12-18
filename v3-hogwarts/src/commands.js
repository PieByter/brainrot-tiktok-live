// Perintah chat TikTok Live: !vote, !predict/!tebak, !duel, !patronus, !cup.

export const CHAT_COMMAND_COOLDOWNS = {
  vote: 0,
  predict: 0,
  duel: 30000,
  patronus: 15000,
  cup: 8000,
};

export const CHAT_COMMAND_ALIASES = {
  vote: 'vote',
  voting: 'vote',
  pilih: 'vote',
  v: 'vote',
  predict: 'predict',
  prediction: 'predict',
  tebak: 'predict',
  prediksi: 'predict',
  duel: 'duel',
  tarung: 'duel',
  patronus: 'patronus',
  expecto: 'patronus',
  cup: 'cup',
  piala: 'cup',
  housecup: 'cup',
};

export const CHAT_COMMAND_HELP = [
  '!vote <tim> — pilih tim di polling HUD & tim untuk komentar berikutnya',
  '!predict <tim> — prediksi tim yang akan dipilih Sorting Hat untuk komentar berikutnya (+3 poin Piala Asrama bila benar)',
  '!duel — tantang duel penyihir (±6 detik)',
  '!patronus — panggil rusa patronus',
  '!cup — lihat juara Piala Asrama minggu/bulan ini',
].join(' · ');

/**
 * Uraikan komentar perintah chat. Mengembalikan null kalau komentar bukan perintah.
 * Contoh: "!vote Ravenclaw" → { command: 'vote', alias: 'vote', args: ['Ravenclaw'], argText: 'Ravenclaw' }
 * Perintah tak dikenal → { command: 'unknown', alias: '<kata>', ... }.
 */
export function parseChatCommand(comment) {
  const text = String(comment ?? '').trim();
  if (!text.startsWith('!')) return null;
  const match = text.match(/^!([a-zA-Z0-9_]+)(?:\s+([\s\S]*))?$/);
  if (!match) return null;
  const alias = match[1].toLowerCase();
  const argText = String(match[2] ?? '').trim().slice(0, 120);
  const args = argText ? argText.split(/\s+/).filter(Boolean) : [];
  const command = CHAT_COMMAND_ALIASES[alias] || 'unknown';
  return { command, alias, args, argText };
}

/** Cooldown per pengguna per perintah (ms). */
export function createCommandCooldowns({ now = () => Date.now(), cooldowns = CHAT_COMMAND_COOLDOWNS } = {}) {
  const lastAt = new Map();

  function key(command, username) {
    return `${command}:${String(username ?? '').trim().replace(/^@+/, '').toLowerCase()}`;
  }

  function remaining(command, username) {
    const interval = Math.max(0, Math.floor(Number(cooldowns[command] ?? 0) || 0));
    const previous = lastAt.get(key(command, username));
    if (previous === undefined) return 0;
    return Math.max(0, interval - (now() - previous));
  }

  function allow(command, username) {
    const left = remaining(command, username);
    if (left > 0) return { allowed: false, remainingMs: left };
    lastAt.set(key(command, username), now());
    if (lastAt.size > 500) {
      for (const [entryKey, timestamp] of lastAt) {
        if (now() - timestamp > 120000) lastAt.delete(entryKey);
      }
    }
    return { allowed: true, remainingMs: 0 };
  }

  function reset() {
    lastAt.clear();
  }

  return { allow, remaining, reset, cooldowns: { ...cooldowns } };
}
