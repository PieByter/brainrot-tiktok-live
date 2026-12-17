import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

export const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Muat .env dari root project, bukan dari cwd, supaya `node src/server.js` tetap konsisten.
dotenv.config({ path: path.join(ROOT_DIR, '.env'), quiet: true });

function readInt(value, fallback, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) {
  const parsed = Number.parseInt(String(value ?? ''), 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function normalizeTikTokUsername(raw) {
  let value = String(raw ?? '').trim();
  if (!value) return '';
  // Terima bentuk "nama", "@nama", atau URL live TikTok.
  const urlMatch = value.match(/tiktok\.com\/@([^/?#\s]+)/i);
  if (urlMatch) value = urlMatch[1];
  return value.replace(/^@+/, '').replace(/[^a-zA-Z0-9._]/g, '').slice(0, 48);
}

export function loadConfig(env = process.env) {
  const anthropicApiKey = String(env.ANTHROPIC_API_KEY ?? '').trim();
  const anthropicModel = String(env.ANTHROPIC_MODEL ?? '').trim() || 'claude-haiku-5-5';
  const dataDirRaw = String(env.DATA_DIR ?? '').trim();
  const ttsEngine = String(env.TTS_ENGINE ?? '').trim().toLowerCase() === 'browser' ? 'browser' : 'edge';
  const ttsVoice = String(env.TTS_VOICE ?? '').trim() || 'id-ID-ArdiNeural';

  return {
    port: readInt(env.PORT, 3100, { min: 1, max: 65535 }),
    host: String(env.HOST ?? '').trim() || '127.0.0.1',
    publicDir: path.join(ROOT_DIR, 'public'),
    dataDir: dataDirRaw ? path.resolve(ROOT_DIR, dataDirRaw) : path.join(ROOT_DIR, 'data'),
    anthropicApiKey,
    anthropicModel,
    aiTimeoutMs: readInt(env.AI_TIMEOUT_MS, 12000, { min: 1000, max: 60000 }),
    aiIntervalMs: readInt(env.AI_INTERVAL_MS, 3500, { min: 0, max: 60000 }),
    maxCommentLength: readInt(env.MAX_COMMENT_LENGTH, 280, { min: 20, max: 500 }),
    ttsEngine,
    ttsVoice,
    ttsWaitMs: readInt(env.TTS_WAIT_MS, 9000, { min: 500, max: 30000 }),
    tiktokUsername: normalizeTikTokUsername(env.TIKTOK_USERNAME),
    tiktokRetryMs: readInt(env.TIKTOK_RETRY_MS, 20000, { min: 5000, max: 300000 }),
    maxQueueSize: readInt(env.MAX_QUEUE_SIZE, 20, { min: 1, max: 200 }),
  };
}
