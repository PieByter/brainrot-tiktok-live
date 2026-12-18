import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { createStore } from '../src/store.js';
import { TEAMS } from '../src/teams.js';

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'hogwarts-store-'));
}

function zeroHouses() {
  return { gryffindor: 0, hufflepuff: 0, slytherin: 0, ravenclaw: 0, royal: 0, death: 0 };
}

function fakeDecision(id, username, decision, extra = {}) {
  const allow = decision === 'allow';
  const team = allow ? extra.team ?? 'gryffindor' : null;
  const meta = team ? TEAMS[team] : null;
  return {
    id,
    username,
    initial: username[0].toUpperCase(),
    color: meta?.color ?? '#ffd166',
    comment: `Komentar ${username}`,
    reply: `Balasan untuk ${username}`,
    decision,
    team,
    teamLabel: meta?.label ?? null,
    teamColor: meta?.color ?? null,
    teamAccent: meta?.accent ?? null,
    teamKind: meta?.kind ?? null,
    teamEmblem: meta?.emblem ?? null,
    vip: allow && (Boolean(extra.vip) || team === 'royal'),
    royalDenied: allow && Boolean(extra.royalDenied) && team !== 'royal',
    mood: allow ? 'happy' : decision === 'reject' ? 'bored' : 'angry',
    engine: 'rules',
    source: 'test',
    reason: 'test',
    ts: Date.now(),
    ...extra,
  };
}

const silentLogger = { warn() {}, log() {} };

test('store mencatat statistik, penyihir per tim, banned, dan riwayat', () => {
  const dataDir = makeTempDir();
  const store = createStore({ dataDir, logger: silentLogger });

  assert.equal(store.getState().revision, 0);
  assert.equal(store.limits.citizens, 9);

  store.record(fakeDecision('1', 'budi', 'allow', { team: 'gryffindor' }));
  store.record(fakeDecision('2', 'siti', 'allow', { team: 'death' }));
  store.record(fakeDecision('3', 'warga_biasa', 'reject'));
  store.record(fakeDecision('4', 'promo_slot88', 'ban'));

  const state = store.getState();
  assert.equal(state.stats.allow, 2);
  assert.equal(state.stats.reject, 1);
  assert.equal(state.stats.ban, 1);
  assert.deepEqual(state.stats.houses, { ...zeroHouses(), gryffindor: 1, death: 1 });
  assert.equal(state.citizens.length, 2);
  assert.equal(state.citizens[0].username, 'siti');
  assert.equal(state.citizens[0].team, 'death');
  assert.equal(state.citizens[0].teamLabel, 'Death Eaters');
  assert.equal(state.citizens[0].vip, false);
  assert.equal(state.citizens[1].username, 'budi');
  assert.equal(state.citizens[1].team, 'gryffindor');
  assert.equal(state.banned.length, 1);
  assert.equal(state.banned[0].username, 'promo_slot88');
  assert.equal(state.banned[0].team, null);
  assert.equal(state.recent.length, 4);
  assert.equal(state.recent[0].username, 'promo_slot88');
  assert.equal(state.revision, 4);
});

test('store mencatat Royal Champion (VIP) & memindahkan user antar papan tanpa duplikat', () => {
  const store = createStore({ dataDir: makeTempDir(), logger: silentLogger });
  store.record(fakeDecision('1', 'budi', 'allow', { team: 'gryffindor' }));
  store.record(fakeDecision('2', 'budi', 'ban'));

  let state = store.getState();
  assert.equal(state.citizens.length, 0);
  assert.equal(state.banned.length, 1);
  assert.equal(state.banned[0].username, 'budi');

  store.record(fakeDecision('3', 'budi', 'allow', { team: 'hufflepuff' }));
  state = store.getState();
  assert.equal(state.citizens.length, 1);
  assert.equal(state.citizens[0].team, 'hufflepuff');
  assert.equal(state.banned.length, 0);
  assert.equal(state.stats.allow, 2);
  assert.equal(state.stats.ban, 1);
  assert.equal(state.stats.houses.hufflepuff, 1);

  store.record(fakeDecision('4', 'sultan', 'allow', { team: 'royal', vip: true }));
  state = store.getState();
  assert.equal(state.citizens[0].username, 'sultan');
  assert.equal(state.citizens[0].team, 'royal');
  assert.equal(state.citizens[0].teamLabel, 'Royal Champion');
  assert.equal(state.citizens[0].vip, true);
  assert.equal(state.stats.houses.royal, 1);

  // reject tidak mengubah papan penyihir.
  store.record(fakeDecision('5', 'sultan', 'reject'));
  state = store.getState();
  assert.equal(state.citizens.length, 2);
  assert.equal(state.recent[0].decision, 'reject');
  assert.equal(state.recent[0].team, null);
});

test('store membatasi jumlah penyihir, banned, dan riwayat', () => {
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
  assert.equal(state.stats.houses.gryffindor, 4);
});

test('store persisten setelah restart dan revision terus naik saat reset', () => {
  const dataDir = makeTempDir();
  const store1 = createStore({ dataDir, logger: silentLogger });
  store1.record(fakeDecision('1', 'budi', 'allow', { team: 'royal', vip: true }));
  store1.record(fakeDecision('2', 'siti', 'allow', { team: 'ravenclaw' }));
  store1.record(fakeDecision('3', 'promo', 'ban'));

  const store2 = createStore({ dataDir, logger: silentLogger });
  const loaded = store2.getState();
  assert.equal(loaded.stats.allow, 2);
  assert.equal(loaded.stats.houses.royal, 1);
  assert.equal(loaded.stats.houses.ravenclaw, 1);
  assert.equal(loaded.citizens[0].username, 'siti');
  assert.equal(loaded.citizens[0].team, 'ravenclaw');
  assert.equal(loaded.citizens[1].username, 'budi');
  assert.equal(loaded.citizens[1].vip, true);
  assert.equal(loaded.citizens[1].team, 'royal');
  assert.equal(loaded.recent.find((item) => item.username === 'budi').vip, true);
  assert.equal(loaded.revision, 3);

  const reset = store2.reset();
  assert.equal(reset.stats.allow, 0);
  assert.equal(reset.stats.reject, 0);
  assert.equal(reset.stats.ban, 0);
  assert.deepEqual(reset.stats.houses, zeroHouses());
  assert.equal(reset.citizens.length, 0);
  assert.equal(reset.banned.length, 0);
  assert.equal(reset.recent.length, 0);
  assert.equal(reset.updatedAt, null);
  assert.equal(reset.revision, 4);

  const store3 = createStore({ dataDir, logger: silentLogger });
  assert.equal(store3.getState().revision, 4);
});

test('store markCitizenRoyal: penyihir yang sudah ada naik jadi Royal Champion tanpa duplikat & tersimpan', () => {
  const dataDir = makeTempDir();
  const store = createStore({ dataDir, logger: silentLogger });
  store.record(fakeDecision('1', 'budi', 'allow', { team: 'gryffindor' }));
  store.record(fakeDecision('2', 'budi', 'reject'));
  store.record(fakeDecision('3', 'siti', 'allow', { team: 'hufflepuff' }));
  const before = store.getState();
  assert.equal(before.citizens.find((c) => c.username === 'budi').vip, false);

  const updated = store.markCitizenRoyal('@BUDI');
  assert.equal(updated.citizens.length, 2);
  const budi = updated.citizens.find((c) => c.username === 'budi');
  assert.equal(budi.team, 'royal');
  assert.equal(budi.teamLabel, 'Royal Champion');
  assert.equal(budi.vip, true);
  assert.equal(budi.teamKind, 'special');

  // Hanya entri allow di riwayat yang ikut naik jadi Royal Champion (reject tidak).
  const recentAllow = updated.recent.find((item) => item.username === 'budi' && item.decision === 'allow');
  const recentReject = updated.recent.find((item) => item.username === 'budi' && item.decision === 'reject');
  assert.equal(recentAllow.vip, true);
  assert.equal(recentAllow.team, 'royal');
  assert.equal(recentReject.vip, false);
  assert.equal(recentReject.team, null);
  assert.equal(updated.citizens.find((c) => c.username === 'siti').team, 'hufflepuff');
  assert.equal(updated.revision, before.revision + 1);

  // Tidak ada perubahan kedua kalinya â†’ tidak menaikkan revision.
  assert.equal(store.markCitizenRoyal('budi'), null);
  assert.equal(store.markCitizenRoyal('tidak_ada'), null);

  const reloaded = createStore({ dataDir, logger: silentLogger }).getState();
  const reloadedBudi = reloaded.citizens.find((c) => c.username === 'budi');
  assert.equal(reloadedBudi.vip, true);
  assert.equal(reloadedBudi.team, 'royal');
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

