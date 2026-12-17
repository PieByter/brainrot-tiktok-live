import test from 'node:test';
import assert from 'node:assert/strict';

import { SequentialQueue } from '../src/queue.js';

const silentLogger = { warn() {}, log() {} };

test('SequentialQueue memproses item satu per satu secara berurutan', async () => {
  const processed = [];
  const startedAt = Date.now();
  const timestamps = [];
  let resolveAll;
  const allDone = new Promise((resolve) => {
    resolveAll = resolve;
  });

  const queue = new SequentialQueue({
    intervalMs: 30,
    maxSize: 10,
    logger: silentLogger,
    onProcess: async (item) => {
      timestamps.push(Date.now() - startedAt);
      await new Promise((resolve) => setTimeout(resolve, 5));
      processed.push(item.id);
      if (processed.length === 3) resolveAll();
    },
  });

  queue.enqueue({ id: 1, username: 'a', comment: 'satu' });
  queue.enqueue({ id: 2, username: 'b', comment: 'dua' });
  queue.enqueue({ id: 3, username: 'c', comment: 'tiga' });

  await allDone;
  assert.deepEqual(processed, [1, 2, 3]);
  assert.ok(timestamps[1] - timestamps[0] >= 25, `Jeda item 1→2 terlalu cepat: ${timestamps[1] - timestamps[0]}ms`);
  assert.ok(timestamps[2] - timestamps[1] >= 25, `Jeda item 2→3 terlalu cepat: ${timestamps[2] - timestamps[1]}ms`);

  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(queue.snapshot().pending, 0);
  assert.equal(queue.snapshot().processing, false);
});

test('SequentialQueue membuang item tertua saat antrean penuh', async () => {
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  const processed = [];

  const queue = new SequentialQueue({
    intervalMs: 0,
    maxSize: 2,
    logger: silentLogger,
    onProcess: async (item) => {
      processed.push(item.id);
      await gate;
    },
  });

  queue.enqueue({ id: 1, username: 'a', comment: 'satu' });
  await new Promise((resolve) => setTimeout(resolve, 5));
  queue.enqueue({ id: 2, username: 'b', comment: 'dua' });
  queue.enqueue({ id: 3, username: 'c', comment: 'tiga' });
  queue.enqueue({ id: 4, username: 'd', comment: 'empat' }); // membuang id 2

  assert.equal(queue.snapshot().pending, 2);
  assert.deepEqual(queue.snapshot().current, { username: 'a', comment: 'satu' });

  release();
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.deepEqual(processed, [1, 3, 4]);
  assert.equal(queue.snapshot().pending, 0);
});

test('SequentialQueue tetap jalan walau onProcess melempar error', async () => {
  const processed = [];
  let resolveAll;
  const allDone = new Promise((resolve) => {
    resolveAll = resolve;
  });

  const queue = new SequentialQueue({
    intervalMs: 0,
    maxSize: 5,
    logger: silentLogger,
    onProcess: async (item) => {
      processed.push(item.id);
      if (item.id === 1) throw new Error('boom');
      if (processed.length === 2) resolveAll();
    },
  });

  queue.enqueue({ id: 1, username: 'a', comment: 'error' });
  queue.enqueue({ id: 2, username: 'b', comment: 'aman' });
  await allDone;
  assert.deepEqual(processed, [1, 2]);
});
