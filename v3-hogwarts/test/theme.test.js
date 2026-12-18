import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { WebSocket } from 'ws';

import { loadConfig } from '../src/config.js';
import { createHogwartsApp } from '../src/app.js';

const silentLogger = { warn() {}, log() {}, error() {} };

function listen(server) {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server.address().port));
  });
}

function connectWs(base, role) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`${base.replace('http', 'ws')}/ws`);
    const messages = [];
    const waiters = [];
    const waitFor = (predicate, timeout = 4000) => {
      const existing = messages.find(predicate);
      if (existing) return Promise.resolve(existing);
      return new Promise((resolveWait, rejectWait) => {
        const waiter = { predicate, resolve: resolveWait };
        waiters.push(waiter);
        const timer = setTimeout(() => {
          const index = waiters.indexOf(waiter);
          if (index >= 0) waiters.splice(index, 1);
          rejectWait(new Error('Timeout menunggu pesan WebSocket'));
        }, timeout);
        waiter.resolve = (message) => {
          clearTimeout(timer);
          resolveWait(message);
        };
      });
    };
    ws.on('message', (raw) => {
      let message;
      try {
        message = JSON.parse(raw.toString());
      } catch {
        return;
      }
      messages.push(message);
      for (const waiter of [...waiters]) {
        if (waiter.predicate(message)) {
          waiters.splice(waiters.indexOf(waiter), 1);
          waiter.resolve(message);
        }
      }
    });
    ws.on('error', reject);
    ws.on('open', () => ws.send(JSON.stringify({ type: 'hello', role })));
    waitFor((message) => message.type === 'init')
      .then((init) => resolve({ ws, messages, waitFor, init }))
      .catch(reject);
  });
}

test('tema pagi/siang ↔ malam: broadcast WebSocket ke overlay & status control room', async (t) => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hogwarts-theme-'));
  const config = loadConfig({
    ...process.env,
    PORT: '0',
    HOST: '127.0.0.1',
    DATA_DIR: dataDir,
    ANTHROPIC_API_KEY: '',
    TIKTOK_USERNAME: '',
    AI_INTERVAL_MS: '0',
  });
  const fakeTts = {
    getInfo: () => ({ engine: 'browser', voice: 'browser', available: false, cacheEntries: 0 }),
    synthesize: async () => Buffer.from(''),
  };
  const instance = createHogwartsApp({ config, logger: silentLogger, tts: fakeTts });
  await instance.start();
  await listen(instance.server);
  const base = `http://127.0.0.1:${instance.server.address().port}`;
  const clients = [];
  t.after(async () => {
    for (const client of clients) {
      try {
        client.ws.terminate();
      } catch {
        // abaikan
      }
    }
    await instance.close();
    fs.rmSync(dataDir, { recursive: true, force: true });
  });

  const control = await connectWs(base, 'control');
  const overlay = await connectWs(base, 'overlay');
  clients.push(control, overlay);

  // Awal: otomatis (null).
  let status = await (await fetch(`${base}/api/status`)).json();
  assert.equal(status.theme, null);
  assert.equal(overlay.init.theme, null);

  // Control room memilih pagi/siang → server menormalkan ke 'day' & broadcast ke overlay.
  const overlayDay = overlay.waitFor((message) => message.type === 'theme' && message.theme === 'day');
  const controlStatusDay = control.waitFor(
    (message) => message.type === 'status' && message.status?.theme === 'day',
  );
  control.ws.send(JSON.stringify({ type: 'theme', theme: 'siang' }));
  await Promise.all([overlayDay, controlStatusDay]);
  status = await (await fetch(`${base}/api/status`)).json();
  assert.equal(status.theme, 'day');

  // Overlay yang baru dibuka setelah tema dipilih langsung menerima override di init.
  const overlayLate = await connectWs(base, 'overlay');
  clients.push(overlayLate);
  assert.equal(overlayLate.init.theme, 'day');

  // Ganti ke malam → 'night'.
  const overlayNight = overlay.waitFor((message) => message.type === 'theme' && message.theme === 'night');
  const controlStatusNight = control.waitFor(
    (message) => message.type === 'status' && message.status?.theme === 'night',
  );
  control.ws.send(JSON.stringify({ type: 'theme', theme: 'malam' }));
  await Promise.all([overlayNight, controlStatusNight]);
  status = await (await fetch(`${base}/api/status`)).json();
  assert.equal(status.theme, 'night');

  // Kembali otomatis.
  const overlayAuto = overlay.waitFor((message) => message.type === 'theme' && message.theme === null);
  const controlStatusAuto = control.waitFor(
    (message) => message.type === 'status' && message.status?.theme === null,
  );
  control.ws.send(JSON.stringify({ type: 'theme', theme: 'auto' }));
  await Promise.all([overlayAuto, controlStatusAuto]);
  status = await (await fetch(`${base}/api/status`)).json();
  assert.equal(status.theme, null);

  // Nilai tak dikenal diperlakukan sebagai otomatis (null), bukan error.
  const overlayPagi = overlay.waitFor((message) => message.type === 'theme' && message.theme === 'day');
  control.ws.send(JSON.stringify({ type: 'theme', theme: 'pagi' }));
  await overlayPagi;
  const overlayBad = overlay.waitFor((message) => message.type === 'theme' && message.theme === null);
  control.ws.send(JSON.stringify({ type: 'theme', theme: 'entah-apa' }));
  await overlayBad;
  status = await (await fetch(`${base}/api/status`)).json();
  assert.equal(status.theme, null);
});
