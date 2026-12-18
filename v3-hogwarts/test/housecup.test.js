import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  HOUSE_CUP_POINTS,
  createStore,
  giftHouseCupPoints,
  houseCupMonthKey,
  houseCupWeekKey,
  pickHouseCupLeader,
} from '../src/store.js';
import { loadConfig } from '../src/config.js';
import { createHogwartsApp } from '../src/app.js';

const silentLogger = { warn() {}, log() {}, error() {} };
const zeroPoints = { gryffindor: 0, hufflepuff: 0, slytherin: 0, ravenclaw: 0, royal: 0, death: 0 };

function makeTempDir(prefix = 'hogwarts-cup-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function fakeDecision(id, username, decision, extra = {}) {
  const allow = decision === 'allow';
  const team = allow ? extra.team ?? 'gryffindor' : null;
  return {
    id,
    username,
    initial: username[0].toUpperCase(),
    color: '#ffd166',
    comment: 'Komentar uji',
    reply: 'Balasan uji',
    decision,
    team,
    vip: allow && (Boolean(extra.vip) || team === 'royal'),
    mood: allow ? 'happy' : decision === 'reject' ? 'bored' : 'angry',
    engine: 'rules',
    source: 'test',
    reason: 'test',
    ts: Date.now(),
  };
}

// Senin 14 Des 2026 10:00 waktu lokal (minggu ke-51, Desember).
const MONDAY_DEC14 = new Date(2026, 11, 14, 10, 0, 0).getTime();
const SUNDAY_DEC20 = new Date(2026, 11, 20, 23, 50, 0).getTime();
const MONDAY_DEC21 = new Date(2026, 11, 21, 0, 5, 0).getTime();
const FRIDAY_JAN1 = new Date(2027, 0, 1, 8, 0, 0).getTime();

test('kunci minggu (Senin) & bulan lokal dihitung benar', () => {
  assert.equal(houseCupWeekKey(MONDAY_DEC14), '2026-12-14');
  assert.equal(houseCupWeekKey(SUNDAY_DEC20), '2026-12-14');
  assert.equal(houseCupWeekKey(MONDAY_DEC21), '2026-12-21');
  assert.equal(houseCupMonthKey(MONDAY_DEC14), '2026-12');
  assert.equal(houseCupMonthKey(FRIDAY_JAN1), '2027-01');
});

test('poin gift: Rp 5.000 = 1 poin, minimal 5, maksimal 250', () => {
  assert.equal(giftHouseCupPoints(0), HOUSE_CUP_POINTS.giftMin);
  assert.equal(giftHouseCupPoints(200), 5); // 1 diamond
  assert.equal(giftHouseCupPoints(50000), 10);
  assert.equal(giftHouseCupPoints(60000), 12);
  assert.equal(giftHouseCupPoints(120000), 24);
  assert.equal(giftHouseCupPoints(99999999), HOUSE_CUP_POINTS.giftMax);
});

test('pemimpin House Cup: poin tertinggi, seri dimenangkan tim lebih awal, nol = tanpa juara', () => {
  assert.equal(pickHouseCupLeader(zeroPoints), null);
  assert.deepEqual(pickHouseCupLeader({ ...zeroPoints, slytherin: 10, death: 10 }), { team: 'slytherin', points: 10 });
  assert.deepEqual(pickHouseCupLeader({ ...zeroPoints, royal: 24, gryffindor: 10 }), { team: 'royal', points: 24 });
});

test('komentar diterima menambah +10 poin; reject/ban tidak menambah', () => {
  const dataDir = makeTempDir();
  const store = createStore({ dataDir, logger: silentLogger, now: () => MONDAY_DEC14 });
  const initial = store.getState().houseCup;
  assert.equal(initial.week.key, '2026-12-14');
  assert.equal(initial.month.key, '2026-12');
  assert.deepEqual(initial.week.points, zeroPoints);
  assert.deepEqual(initial.lifetime, zeroPoints);

  store.record(fakeDecision('d1', 'budi', 'allow', { team: 'gryffindor' }));
  store.record(fakeDecision('d2', 'siti', 'allow', { team: 'death' }));
  store.record(fakeDecision('d3', 'warga', 'reject'));
  store.record(fakeDecision('d4', 'spam', 'ban'));

  const cup = store.getState().houseCup;
  assert.equal(cup.week.points.gryffindor, 10);
  assert.equal(cup.week.points.death, 10);
  assert.equal(cup.week.points.royal, 0);
  assert.deepEqual(cup.month.points, cup.week.points);
  assert.deepEqual(cup.lifetime, cup.week.points);

  // VIP/royal juga dihitung untuk tim royal.
  store.record(fakeDecision('d5', 'sultan', 'allow', { team: 'royal', vip: true }));
  const after = store.getState().houseCup;
  assert.equal(after.week.points.royal, 10);
  assert.equal(after.week.points.gryffindor, 10);
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('gift menambah poin Royal Champion (week, month, lifetime)', () => {
  const dataDir = makeTempDir();
  const store = createStore({ dataDir, logger: silentLogger, now: () => MONDAY_DEC14 });
  const state = store.addHouseCupPoints('royal', 12);
  assert.equal(state.houseCup.week.points.royal, 12);
  assert.equal(state.houseCup.month.points.royal, 12);
  assert.equal(state.houseCup.lifetime.royal, 12);
  assert.equal(store.addHouseCupPoints('unknown', 5), null);
  assert.equal(store.addHouseCupPoints('royal', 0), null);
  assert.equal(store.getState().houseCup.week.points.royal, 12);
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('rollover mingguan mengarsipkan juara & reset poin minggu, bulan tetap berjalan', () => {
  const dataDir = makeTempDir();
  let now = MONDAY_DEC14;
  const store = createStore({ dataDir, logger: silentLogger, now: () => now });
  store.record(fakeDecision('d1', 'budi', 'allow', { team: 'gryffindor' }));
  store.record(fakeDecision('d2', 'siti', 'allow', { team: 'gryffindor' }));
  store.addHouseCupPoints('royal', 15);
  let state = store.getState();
  assert.equal(state.houseCup.week.points.gryffindor, 20);
  assert.equal(state.houseCup.week.points.royal, 15);
  const revisionBefore = state.revision;

  now = MONDAY_DEC21;
  state = store.getState();
  assert.equal(state.houseCup.week.key, '2026-12-21');
  assert.deepEqual(state.houseCup.week.points, zeroPoints);
  assert.equal(state.houseCup.week.lastChampion.team, 'gryffindor');
  assert.equal(state.houseCup.week.lastChampion.points, 20);
  assert.equal(state.houseCup.week.lastChampion.key, '2026-12-14');
  assert.equal(state.houseCup.week.lastChampion.endedAt, MONDAY_DEC21);
  assert.equal(state.houseCup.month.key, '2026-12');
  assert.equal(state.houseCup.month.points.gryffindor, 20);
  assert.equal(state.houseCup.month.points.royal, 15);
  assert.equal(state.houseCup.lifetime.gryffindor, 20);
  assert.ok(state.revision > revisionBefore);

  // Poin minggu baru mulai dari nol lagi.
  store.record(fakeDecision('d3', 'raka', 'allow', { team: 'death' }));
  state = store.getState();
  assert.equal(state.houseCup.week.points.death, 10);
  assert.equal(state.houseCup.week.points.gryffindor, 0);
  assert.equal(state.houseCup.month.points.gryffindor, 20);
  assert.equal(state.houseCup.month.points.death, 10);
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('rollover bulanan mengarsipkan juara bulan & reset poin bulan', () => {
  const dataDir = makeTempDir();
  let now = MONDAY_DEC14;
  const store = createStore({ dataDir, logger: silentLogger, now: () => now });
  store.record(fakeDecision('d1', 'budi', 'allow', { team: 'gryffindor' }));
  store.record(fakeDecision('d2', 'siti', 'allow', { team: 'hufflepuff' }));
  store.record(fakeDecision('d3', 'siti2', 'allow', { team: 'hufflepuff' }));
  store.addHouseCupPoints('royal', 20);
  let state = store.getState();
  assert.equal(state.houseCup.month.points.hufflepuff, 20);
  assert.equal(state.houseCup.month.points.royal, 20);

  now = FRIDAY_JAN1;
  state = store.getState();
  assert.equal(state.houseCup.month.key, '2027-01');
  assert.deepEqual(state.houseCup.month.points, zeroPoints);
  // Seri 20-20 → tim lebih awal di TEAM_IDS (hufflepuff) menang.
  assert.equal(state.houseCup.month.lastChampion.team, 'hufflepuff');
  assert.equal(state.houseCup.month.lastChampion.points, 20);
  assert.equal(state.houseCup.month.lastChampion.key, '2026-12');
  assert.equal(state.houseCup.week.key, '2026-12-28');
  assert.deepEqual(state.houseCup.week.points, zeroPoints);
  assert.equal(state.houseCup.lifetime.hufflepuff, 20);
  assert.equal(state.houseCup.lifetime.royal, 20);
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('poin & juara Piala Asrama tersimpan setelah restart; state lama tanpa houseCup dimigrasi', () => {
  const dataDir = makeTempDir();
  let now = MONDAY_DEC14;
  const store = createStore({ dataDir, logger: silentLogger, now: () => now });
  store.record(fakeDecision('d1', 'budi', 'allow', { team: 'slytherin' }));
  store.addHouseCupPoints('royal', 24);

  // Restart di minggu yang sama: poin tetap.
  const reloaded = createStore({ dataDir, logger: silentLogger, now: () => now });
  let state = reloaded.getState();
  assert.equal(state.houseCup.week.points.slytherin, 10);
  assert.equal(state.houseCup.week.points.royal, 24);

  // Restart di minggu berikutnya: rollover terjadi saat load & tersimpan.
  now = MONDAY_DEC21;
  const restarted = createStore({ dataDir, logger: silentLogger, now: () => now });
  state = restarted.getState();
  assert.equal(state.houseCup.week.key, '2026-12-21');
  assert.deepEqual(state.houseCup.week.points, zeroPoints);
  assert.equal(state.houseCup.week.lastChampion.team, 'royal');
  assert.equal(state.houseCup.week.lastChampion.points, 24);
  const onDisk = JSON.parse(fs.readFileSync(path.join(dataDir, 'state.json'), 'utf8'));
  assert.equal(onDisk.houseCup.week.key, '2026-12-21');
  assert.equal(onDisk.houseCup.week.lastChampion.team, 'royal');

  // state.json lama tanpa houseCup tetap bisa dibaca & mendapat houseCup baru.
  const legacyDir = makeTempDir('hogwarts-legacy-');
  fs.writeFileSync(
    path.join(legacyDir, 'state.json'),
    JSON.stringify({ revision: 3, stats: { allow: 0, reject: 0, ban: 0, houses: zeroPoints }, citizens: [], banned: [], recent: [], updatedAt: null }),
    'utf8',
  );
  const migrated = createStore({ dataDir: legacyDir, logger: silentLogger, now: () => MONDAY_DEC14 });
  const migratedState = migrated.getState();
  assert.equal(migratedState.houseCup.week.key, '2026-12-14');
  assert.deepEqual(migratedState.houseCup.week.points, zeroPoints);

  // Reset membersihkan houseCup dan tetap menaikkan revision.
  const beforeReset = restarted.getState().revision;
  const reset = restarted.reset();
  assert.ok(reset.revision > beforeReset);
  assert.deepEqual(reset.houseCup.week.points, zeroPoints);
  assert.equal(reset.houseCup.week.lastChampion, null);
  assert.deepEqual(reset.houseCup.lifetime, zeroPoints);
  fs.rmSync(dataDir, { recursive: true, force: true });
  fs.rmSync(legacyDir, { recursive: true, force: true });
});

test('API: allow menambah poin tim, gift menambah poin Royal, /scene & /hud tersedia', async (t) => {
  const dataDir = makeTempDir('hogwarts-cup-api-');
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
  await new Promise((resolve) => instance.server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${instance.server.address().port}`;
  t.after(async () => {
    await instance.close();
    fs.rmSync(dataDir, { recursive: true, force: true });
  });

  const post = async (endpoint, body) => {
    const res = await fetch(`${base}${endpoint}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    return { status: res.status, data: await res.json() };
  };

  const initial = await (await fetch(`${base}/api/status`)).json();
  assert.equal(initial.state.houseCup.week.points.gryffindor, 0);

  const allow = await post('/api/test/manual', {
    username: 'budi_berani',
    comment: 'Gryffindor!',
    decision: 'allow',
    team: 'gryffindor',
  });
  assert.equal(allow.status, 200);
  assert.equal(allow.data.decision.team, 'gryffindor');
  assert.equal(allow.data.state.houseCup.week.points.gryffindor, 10);
  assert.equal(allow.data.state.houseCup.month.points.gryffindor, 10);

  const reject = await post('/api/test/manual', { username: 'x', comment: 'y', decision: 'reject' });
  assert.equal(reject.data.state.houseCup.week.points.gryffindor, 10);

  // Gift 300 diamond (Rp 60.000) → Royal +12 poin + tetap memicu Pesta Sihir.
  const gift = await post('/api/test/gift', { username: 'sultan', giftName: 'Mobil Sport', diamondCount: 300 });
  assert.equal(gift.status, 200);
  assert.equal(gift.data.houseCup.team, 'royal');
  assert.equal(gift.data.houseCup.points, 12);
  assert.equal(gift.data.celebration.tier, 'spell');
  assert.equal(gift.data.state.houseCup.week.points.royal, 12);
  assert.equal(gift.data.state.houseCup.lifetime.royal, 12);

  // Gift 1 diamond → minimal 5 poin.
  const small = await post('/api/test/gift', { username: 'kecil', giftName: 'Mawar', diamondCount: 1 });
  assert.equal(small.data.houseCup.points, 5);
  assert.equal(small.data.state.houseCup.week.points.royal, 17);

  // Reset membersihkan Piala Asrama.
  const reset = await post('/api/reset', {});
  assert.equal(reset.data.state.houseCup.week.points.royal, 0);
  assert.equal(reset.data.state.houseCup.lifetime.royal, 0);

  // Split endpoint mengirim halaman overlay yang sama.
  for (const route of ['/overlay', '/scene', '/hud']) {
    const res = await fetch(`${base}${route}`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.match(html, /id="scene3d"/);
    assert.match(html, /overlay\.js/);
  }
});
