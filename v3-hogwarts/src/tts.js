// Text-to-Speech server-side memakai Edge Read Aloud (msedge-tts).
// Hasil MP3 di-cache di memori + data/tts-cache supaya balasan yang sama tidak disintesis ulang.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

// Cukup untuk satu kalimat komentar penonton + balasan Kepala Hogwarts (maks. 500 karakter).
export const MAX_TTS_TEXT_LENGTH = 520;

const PROSODY_BY_DECISION = {
  allow: { rate: '+6%', pitch: '+4Hz' },
  reject: { rate: '-2%', pitch: '-8Hz' },
  ban: { rate: '+8%', pitch: '+18Hz' },
};

function escapeXml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function streamToBuffer(stream, { maxBytes = 2_500_000, timeoutMs = 20_000 } = {}) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    let settled = false;
    const timer = setTimeout(() => finish(new Error('Edge TTS timeout')), timeoutMs);

    function finish(error, value) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (error) reject(error);
      else resolve(value);
    }

    stream.on('data', (chunk) => {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buffer.length;
      if (total > maxBytes) {
        try {
          stream.destroy?.();
        } catch {
          // abaikan
        }
        finish(new Error('Audio TTS terlalu besar.'));
        return;
      }
      chunks.push(buffer);
    });
    stream.on('end', () => finish(null, Buffer.concat(chunks)));
    stream.on('close', () => finish(null, Buffer.concat(chunks)));
    stream.on('error', (error) => finish(error));
  });
}

export function createTtsService({ config, logger = console }) {
  const engine = String(config.ttsEngine || 'edge').toLowerCase() === 'browser' ? 'browser' : 'edge';
  const voice = String(config.ttsVoice || '').trim() || 'id-ID-ArdiNeural';
  const cacheDir = path.join(config.dataDir, 'tts-cache');
  const memoryCache = new Map();
  const pending = new Map();
  const maxMemoryEntries = 80;
  const COOLDOWN_MS = 60_000;
  let consecutiveFailures = 0;
  let cooldownUntil = 0;

  function remember(key, buffer) {
    memoryCache.set(key, buffer);
    if (memoryCache.size > maxMemoryEntries) {
      const oldest = memoryCache.keys().next().value;
      memoryCache.delete(oldest);
    }
  }

  function cacheKeyFor(escapedText, prosody) {
    return crypto
      .createHash('sha256')
      .update(`${voice}|${prosody.rate}|${prosody.pitch}|${escapedText}`)
      .digest('hex');
  }

  async function synthesize(text, decision = 'allow') {
    if (engine !== 'edge') {
      const error = new Error('TTS server dinonaktifkan (TTS_ENGINE=browser).');
      error.code = 'TTS_DISABLED';
      throw error;
    }

    const clean = String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_TTS_TEXT_LENGTH);
    if (!clean) {
      const error = new Error('Teks TTS kosong.');
      error.code = 'TTS_EMPTY';
      throw error;
    }

    const prosody = PROSODY_BY_DECISION[decision] ?? PROSODY_BY_DECISION.allow;
    const xmlText = escapeXml(clean);
    const key = cacheKeyFor(xmlText, prosody);

    if (memoryCache.has(key)) return memoryCache.get(key);
    if (pending.has(key)) return pending.get(key);

    // Circuit breaker: kalau layanan Edge sedang mati, jangan bikin setiap keputusan menunggu lama.
    if (Date.now() < cooldownUntil) {
      const error = new Error('Edge TTS sedang cooldown setelah gagal berulang.');
      error.code = 'TTS_COOLDOWN';
      throw error;
    }

    const filePath = path.join(cacheDir, `${key}.mp3`);

    // Coba cache disk terlebih dahulu (bertahan setelah restart).
    try {
      if (fs.existsSync(filePath)) {
        const buffer = fs.readFileSync(filePath);
        if (buffer.length > 400) {
          remember(key, buffer);
          return buffer;
        }
      }
    } catch {
      // cache disk rusak/tidak bisa dibaca — lanjut sintesis ulang
    }

    const job = (async () => {
      const mod = await import('msedge-tts');
      const { MsEdgeTTS, OUTPUT_FORMAT } = mod;
      const tts = new MsEdgeTTS({ connectionTimeoutMs: 9000, synthesisTimeoutMs: 20000 });
      await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
      const { audioStream } = await tts.toStream(xmlText, prosody);
      const buffer = await streamToBuffer(audioStream);
      if (!buffer || buffer.length === 0) throw new Error('Edge TTS mengembalikan audio kosong.');

      try {
        fs.mkdirSync(cacheDir, { recursive: true });
        fs.writeFileSync(filePath, buffer);
      } catch (error) {
        logger.warn?.(`[tts] Gagal menulis cache disk: ${error.message}`);
      }

      remember(key, buffer);
      return buffer;
    })();

    pending.set(key, job);
    try {
      const buffer = await job;
      consecutiveFailures = 0;
      cooldownUntil = 0;
      return buffer;
    } catch (error) {
      consecutiveFailures += 1;
      if (consecutiveFailures >= 2) cooldownUntil = Date.now() + COOLDOWN_MS;
      throw error;
    } finally {
      pending.delete(key);
    }
  }

  /**
   * Isi cache TTS di background untuk balasan-balasan statis (manual, aturan lokal, filter).
   * Berhenti otomatis setelah dua kegagalan berturut-turut (mis. sedang offline).
   */
  async function warmup(items, { concurrency = 2 } = {}) {
    if (engine !== 'edge' || !Array.isArray(items) || items.length === 0) return;
    const queue = items.filter((item) => item && item.text);
    let failures = 0;

    async function worker() {
      while (queue.length > 0 && failures < 2) {
        const item = queue.shift();
        try {
          await synthesize(item.text, item.decision);
        } catch {
          failures += 1;
        }
      }
    }

    const workers = Array.from({ length: Math.min(concurrency, queue.length) }, () => worker());
    await Promise.all(workers);
  }

  function getInfo() {
    return {
      engine,
      voice,
      available: engine === 'edge',
      cacheEntries: memoryCache.size,
    };
  }

  return { synthesize, getInfo, warmup };
}
