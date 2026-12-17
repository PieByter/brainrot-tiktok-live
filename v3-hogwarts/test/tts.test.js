import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { createTtsService, MAX_TTS_TEXT_LENGTH } from '../src/tts.js';

const silentLogger = { warn() {}, log() {} };
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hogwarts-tts-'));

test('TTS engine browser: server TTS ditandai tidak tersedia', async () => {
  const tts = createTtsService({
    config: { ttsEngine: 'browser', ttsVoice: 'id-ID-ArdiNeural', dataDir },
    logger: silentLogger,
  });
  assert.equal(tts.getInfo().engine, 'browser');
  assert.equal(tts.getInfo().available, false);
  await assert.rejects(
    () => tts.synthesize('Halo Kepala Hogwarts', 'allow'),
    (error) => error.code === 'TTS_DISABLED',
  );
});

test('TTS edge: teks kosong ditolak sebelum memanggil layanan', async () => {
  const tts = createTtsService({
    config: { ttsEngine: 'edge', ttsVoice: 'id-ID-ArdiNeural', dataDir },
    logger: silentLogger,
  });
  assert.equal(tts.getInfo().engine, 'edge');
  assert.equal(tts.getInfo().available, true);
  assert.equal(tts.getInfo().voice, 'id-ID-ArdiNeural');
  assert.ok(MAX_TTS_TEXT_LENGTH >= 140);
  await assert.rejects(
    () => tts.synthesize('   ', 'allow'),
    (error) => error.code === 'TTS_EMPTY',
  );
});
