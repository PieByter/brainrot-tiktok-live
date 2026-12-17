import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { createStore } from '../src/store.js';

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'kota-receh-store-'));
}

function fakeDecision(id, username, decision, extra = {}) {
  return {
    id,
    username,
    initial: username[0].toUpperCase(),
    color: '#ffd166',
    comment: `Komentar ${username}`,
    reply: `Balasan untuk ${username}`,
    decision,
    mood: decision === 'allow' ? 'happy' : decision === 'reject' ? 'bored' : 'angry',
    engine: 'rules',
    source: 'test',
    reason: 'test',
    ts: Date.now(),
    ...extra,
  };
}

const silentLogger = { warn() {}, log() {} };

test('store mencatat statistik, warga, banned, dan riwayat', () => {
  const dataDir = makeTempDir();
  const store = createStore({ dataDir, logger: silentLogger });

  assert.equal(store.getState().revision, 0);
  store.record(fakeDecision('1', 'budi', 'allow'));
  store.record(fakeDecision('2', 'warga_biasa', 'reject'));
  store.record(fakeDecision('3', 'promo_slot88', 'ban'));

  const state = store.getState();
  assert.deepEqual(state.stats, { allow: 1, reject: 1, ban: 1 });
  assert.equal(state.citizens.length, 1);
  assert.equal(state.citizens[0].username, 'budi');
  assert.equal(state.banned.length, 1);
  assert.equal(state.banned[0].username, 'promo_slot88');
  assert.equal(state.recent.length, 3);
  assert.equal(state.recent[0].username, 'promo_slot88');
  assert.equal(state.revision, 3);
});

test('store memindahkan user antar papan tanpa duplikat', () => {
  const store = createStore({ dataDir: makeTempDir(), logger: silentLogger });
  store.record(fakeDecision('1', 'budi', 'allow'));
  store.record(fakeDecision('2', 'budi', 'ban'));

  let state = store.getState();
  assert.equal(state.citizens.length, 0);
  assert.equal(state.banned.length, 1);
  assert.equal(state.banned[0].username, 'budi');

  store.record(fakeDecision('3', 'budi', 'allow'));
  state = store.getState();
  assert.equal(state.citizens.length, 1);
  assert.equal(state.banned.length, 0);
  assert.deepEqual(state.stats, { allow: 2, reject: 0, ban: 1 });
});

test('store membatasi jumlah warga, banned, dan riwayat', () => {
  const store = createStore({
    dataDir: makeTempDir(),
    logger: silentLogger,
    limits: { citizens: 2, banned: 2, recent: 3 },
  });
  for (let i = 0; i < 4; i += 1) store.record(fakeDecision(`a${i}`, `warga${i}`, 'allow'));
  for (let i = 0; i < 4; i += 1) store.record(fakeDecision(`b${i}`, `jahat${i}`, 'ban'));
  for (let i = 0; i < 3; i += 1) store.record(fakeDecision(`r${i}`, `ditolak${i}`, 'reject'));

  const state = store.getState();
  assert.equal(state.citizens.length, 2);
  assert.equal(state.citizens[0].username, 'warga3');
  assert.equal(state.banned.length, 2);
  assert.equal(state.banned[0].username, 'jahat3');
  assert.equal(state.recent.length, 3);
  assert.equal(state.recent[0].username, 'ditolak2');
  assert.equal(state.stats.reject, 3);
});

test('store persisten setelah restart dan revision terus naik saat reset', () => {
  const dataDir = makeTempDir();
  const store1 = createStore({ dataDir, logger: silentLogger });
  store1.record(fakeDecision('1', 'budi', 'allow', { vip: true }));
  store1.record(fakeDecision('2', 'promo', 'ban'));

  const store2 = createStore({ dataDir, logger: silentLogger });
  const loaded = store2.getState();
  assert.equal(loaded.stats.allow, 1);
  assert.equal(loaded.citizens[0].username, 'budi');
  assert.equal(loaded.citizens[0].vip, true);
  assert.equal(loaded.recent.find((item) => item.username === 'budi').vip, true);
  assert.equal(loaded.revision, 2);

  const reset = store2.reset();
  assert.deepEqual(reset.stats, { allow: 0, reject: 0, ban: 0 });
  assert.equal(reset.citizens.length, 0);
  assert.equal(reset.banned.length, 0);
  assert.equal(reset.recent.length, 0);
  assert.equal(reset.updatedAt, null);
  assert.equal(reset.revision, 3);

  const store3 = createStore({ dataDir, logger: silentLogger });
  assert.equal(store3.getState().revision, 3);
});

test('store markCitizenVip: warga yang sudah ada jadi VIP tanpa duplikat & tersimpan', () => {
  const dataDir = makeTempDir();
  const store = createStore({ dataDir, logger: silentLogger });
  store.record(fakeDecision('1', 'budi', 'allow'));
  store.record(fakeDecision('2', 'budi', 'allow', { vip: false })); // refresh entry
  const before = store.getState();
  assert.equal(before.citizens[0].vip, false);

  const updated = store.markCitizenVip('@BUDI', true);
  assert.equal(updated.citizens.length, 1);
  assert.equal(updated.citizens[0].vip, true);
  assert.equal(updated.recent.find((item) => item.username === 'budi').vip, true);
  assert.equal(updated.revision, before.revision + 1);

  // Tidak ada perubahan kedua kalinya → tidak menaikkan revision.
  assert.equal(store.markCitizenVip('budi', true), null);
  assert.equal(store.markCitizenVip('tidak_ada', true), null);

  const reloaded = createStore({ dataDir, logger: silentLogger }).getState();
  assert.equal(reloaded.citizens[0].vip, true);
});

test('store tahan terhadap file state.json yang rusak', () => {
  const dataDir = makeTempDir();
  fs.writeFileSync(path.join(dataDir, 'state.json'), '{bukan json', 'utf8');
  const warnings = [];
  const store = createStore({ dataDir, logger: { warn: (msg) => warnings.push(msg) } });
  assert.equal(store.getState().revision, 0);
  assert.equal(warnings.length, 1);
  store.record(fakeDecision('1', 'budi', 'allow'));
  assert.equal(store.getState().stats.allow, 1);
});
