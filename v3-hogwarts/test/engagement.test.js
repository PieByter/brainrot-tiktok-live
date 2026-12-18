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

async function postJson(base, endpoint, body) {
  const response = await fetch(`${base}${endpoint}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  });
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  return { response, data };
}

async function getJson(base, endpoint) {
  const response = await fetch(`${base}${endpoint}`);
  return { response, data: await response.json() };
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
    ws.on('open', () => {
      ws.send(JSON.stringify({ type: 'hello', role }));
    });

    waitFor((message) => message.type === 'init')
      .then((init) => resolve({ ws, waitFor, messages, init }))
      .catch(reject);
  });
}

test('Gift kecil, voting/chat, prediksi, duel & patronus (API + WebSocket)', async (t) => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hogwarts-engage-'));
  const config = loadConfig({
    ...process.env,
    PORT: '0',
    HOST: '127.0.0.1',
    DATA_DIR: dataDir,
    ANTHROPIC_API_KEY: '',
    TIKTOK_USERNAME: '',
    AI_INTERVAL_MS: '0',
    TTS_ENGINE: 'browser',
    DUEL_DURATION_MS: '6000',
  });
  const instance = createHogwartsApp({ config, logger: silentLogger, warmTts: false });
  await instance.start();
  const port = await listen(instance.server);
  const base = `http://127.0.0.1:${port}`;

  let overlay = null;
  let control = null;

  t.after(async () => {
    for (const client of [overlay, control]) {
      try {
        client?.ws?.terminate();
      } catch {
        // abaikan
      }
    }
    await instance.close();
    fs.rmSync(dataDir, { recursive: true, force: true });
  });

  await t.test('status & init memuat poll, giftEffects, duel, commands', async () => {
    const { data } = await getJson(base, '/api/status');
    assert.equal(data.poll.question, 'Tim mana yang menang malam ini?');
    assert.equal(data.poll.total, 0);
    for (const team of ['gryffindor', 'hufflepuff', 'slytherin', 'ravenclaw', 'royal', 'death']) {
      assert.equal(data.poll.counts[team], 0);
    }
    assert.equal(data.giftEffects.cooldownMs, 1500);
    assert.equal(data.duel.enabled, true);
    assert.equal(data.duel.durationMs, 6000);
    assert.equal(data.commands.cooldowns.duel, 30000);
    assert.ok(data.commands.help.includes('!vote'));

    overlay = await connectWs(base, 'overlay');
    control = await connectWs(base, 'control');
    assert.equal(overlay.init.poll.total, 0);
    assert.equal(overlay.init.giftEffects.cooldownMs, 1500);
    assert.equal(overlay.init.duel.enabled, true);
    assert.equal(control.init.poll.total, 0);
    assert.equal(control.init.status.poll.total, 0);
  });

  await t.test('!vote: polling HUD, ganti suara, validasi tim, broadcast overlay + control', async () => {
    const pollWait = overlay.waitFor((m) => m.type === 'poll' && m.poll.counts.ravenclaw === 1);
    const controlPollWait = control.waitFor((m) => m.type === 'poll' && m.poll.counts.ravenclaw === 1);
    const vote = await postJson(base, '/api/test/chat', { username: 'siti_cerdas', comment: '!vote Ravenclaw' });
    assert.equal(vote.response.status, 200);
    assert.equal(vote.data.ok, true);
    assert.equal(vote.data.command, 'vote');
    assert.equal(vote.data.team, 'ravenclaw');
    assert.equal(vote.data.poll.total, 1);
    assert.equal(vote.data.poll.counts.ravenclaw, 1);
    assert.match(vote.data.text, /Ravenclaw/);
    await pollWait;
    await controlPollWait;
    const ack = await overlay.waitFor((m) => m.type === 'chatCommand' && m.command === 'vote' && m.username === 'siti_cerdas');
    assert.equal(ack.ok, true);
    assert.equal(ack.team, 'ravenclaw');

    // Ganti suara: total tetap 1, pindah ke Slytherin.
    const changed = await postJson(base, '/api/test/chat', { username: 'siti_cerdas', comment: '!vote slytherin' });
    assert.equal(changed.data.poll.total, 1);
    assert.equal(changed.data.poll.counts.ravenclaw, 0);
    assert.equal(changed.data.poll.counts.slytherin, 1);

    const second = await postJson(base, '/api/test/chat', { username: 'pemilih_setia', comment: '!vote hufflepuff' });
    assert.equal(second.data.poll.total, 2);
    assert.equal(second.data.poll.counts.hufflepuff, 1);
    assert.equal(second.data.poll.counts.slytherin, 1);

    const royal = await postJson(base, '/api/test/chat', { username: 'pemilih_royal', comment: '!vote royal' });
    assert.equal(royal.data.ok, true);
    assert.equal(royal.data.poll.counts.royal, 1);
    assert.equal(royal.data.poll.total, 3);

    const invalid = await postJson(base, '/api/test/chat', { username: 'siti_cerdas', comment: '!vote gandalf' });
    assert.equal(invalid.data.ok, false);
    assert.match(invalid.data.text, /Format: !vote/);
    const status = await getJson(base, '/api/status');
    assert.equal(status.data.poll.total, 3);

    const unknown = await postJson(base, '/api/test/chat', { username: 'siti_cerdas', comment: '!halo' });
    assert.equal(unknown.data.ok, false);
    assert.match(unknown.data.text, /tidak dikenal/);
  });

  await t.test('pilihan !vote dipakai untuk komentar berikutnya bila tim belum disebut (sekali pakai)', async () => {
    const first = await postJson(base, '/api/test/judge', {
      username: 'pemilih_setia',
      comment: 'Saya berani bertarung melawan naga demi Hogwarts',
    });
    assert.equal(first.response.status, 200);
    assert.equal(first.data.decision.decision, 'allow');
    assert.equal(first.data.decision.team, 'hufflepuff', 'preferensi !vote hufflepuff mengalahkan sifat Gryffindor');
    assert.equal(first.data.state.stats.houses.hufflepuff, 1);

    const second = await postJson(base, '/api/test/judge', {
      username: 'pemilih_setia',
      comment: 'Saya berani melawan naga demi melindungi Hogwarts',
    });
    assert.equal(second.data.decision.decision, 'allow');
    assert.equal(second.data.decision.team, 'gryffindor', 'preferensi sudah terpakai di komentar sebelumnya');
  });

  await t.test('!vote royal tidak otomatis jadi Royal Champion tanpa sawer', async () => {
    const judged = await postJson(base, '/api/test/judge', {
      username: 'pemilih_royal',
      comment: 'Saya berani melawan naga demi melindungi Hogwarts',
    });
    assert.equal(judged.data.decision.decision, 'allow');
    assert.notEqual(judged.data.decision.team, 'royal');
    assert.equal(judged.data.decision.vip, false);
  });

  await t.test('!predict: prediksi benar dapat +3 poin Piala Asrama, prediksi salah tidak', async () => {
    const before = (await getJson(base, '/api/status')).data.state.houseCup.week.points.slytherin;
    const predictOk = await postJson(base, '/api/test/chat', { username: 'peramal_tepat', comment: '!predict slytherin' });
    assert.equal(predictOk.data.ok, true);
    assert.equal(predictOk.data.command, 'predict');
    assert.equal(predictOk.data.team, 'slytherin');
    const predictWrong = await postJson(base, '/api/test/chat', { username: 'peramal_meleset', comment: '!predict gryffindor' });
    assert.equal(predictWrong.data.ok, true);

    const correctWait = overlay.waitFor(
      (m) => m.type === 'chatCommand' && m.command === 'predict' && m.username === 'peramal_tepat' && m.correct === true,
    );
    const allowed = await postJson(base, '/api/test/judge', {
      username: 'penyihir_baru',
      comment: 'Saya cerdik dan ambisius memimpin strategi',
      team: 'slytherin',
    });
    assert.equal(allowed.data.decision.decision, 'allow');
    assert.equal(allowed.data.decision.team, 'slytherin');
    // +10 poin allow + 3 poin prediksi benar.
    assert.equal(allowed.data.state.houseCup.week.points.slytherin, before + 13);
    const reward = await correctWait;
    assert.equal(reward.points, 3);
    assert.equal(reward.team, 'slytherin');
    assert.match(reward.text, /Prediksi @peramal_tepat benar/);

    const messagesBefore = overlay.messages.filter((m) => m.type === 'chatCommand' && m.command === 'predict').length;
    const next = await postJson(base, '/api/test/judge', {
      username: 'penyihir_dua',
      comment: 'Saya cerdik dan ambisius memimpin strategi',
      team: 'slytherin',
    });
    assert.equal(next.data.state.houseCup.week.points.slytherin, before + 13 + 10, 'prediksi sudah direset setelah satu keputusan allow');
    const messagesAfter = overlay.messages.filter((m) => m.type === 'chatCommand' && m.command === 'predict').length;
    assert.equal(messagesAfter, messagesBefore);
  });

  await t.test('!cup: info juara Piala Asrama dari perintah chat', async () => {
    const cup = await postJson(base, '/api/test/chat', { username: 'info_user', comment: '!cup' });
    assert.equal(cup.data.ok, true);
    assert.equal(cup.data.command, 'cup');
    assert.equal(cup.data.houseCup.week.team, 'slytherin');
    assert.equal(cup.data.houseCup.week.points, 23);
    assert.match(cup.data.text, /Piala Asrama/);
    assert.match(cup.data.text, /Slytherin/);
    const msg = await overlay.waitFor((m) => m.type === 'chatCommand' && m.command === 'cup' && m.username === 'info_user');
    assert.match(msg.text, /Minggu ini/);
  });

  await t.test('!patronus: spell broadcast + cooldown per pengguna', async () => {
    const spellWait = overlay.waitFor((m) => m.type === 'spell' && m.spell.username === 'patronus_user');
    const first = await postJson(base, '/api/test/chat', { username: 'patronus_user', comment: '!patronus' });
    assert.equal(first.data.ok, true);
    assert.equal(first.data.command, 'patronus');
    assert.equal(first.data.spell.kind, 'patronus');
    assert.ok(['gryffindor', 'hufflepuff', 'slytherin', 'ravenclaw'].includes(first.data.spell.team));
    assert.match(first.data.text, /Patronus/);
    const spellMsg = await spellWait;
    assert.equal(spellMsg.spell.kind, 'patronus');

    const blocked = await postJson(base, '/api/test/chat', { username: 'patronus_user', comment: '!patronus' });
    assert.equal(blocked.data.ok, false);
    assert.ok(blocked.data.cooldownMs > 0);
    assert.match(blocked.data.text, /tunggu/);
    const other = await postJson(base, '/api/test/chat', { username: 'patronus_lain', comment: '!patronus' });
    assert.equal(other.data.ok, true);
  });

  await t.test('!duel: duel chat + cooldown per pengguna (pengguna lain boleh)', async () => {
    const duelWait = overlay.waitFor((m) => m.type === 'duel' && m.duel.challenger.username === 'duel_user');
    const first = await postJson(base, '/api/test/chat', { username: 'duel_user', comment: '!duel' });
    assert.equal(first.data.ok, true);
    assert.equal(first.data.command, 'duel');
    assert.equal(first.data.duel.challenger.username, 'duel_user');
    assert.notEqual(first.data.duel.challenger.team, first.data.duel.opponent.team);
    assert.ok(['challenger', 'opponent'].includes(first.data.duel.winner));
    const msg = await duelWait;
    assert.equal(msg.duel.reason, 'chat:duel_user');

    const blocked = await postJson(base, '/api/test/chat', { username: 'duel_user', comment: '!duel' });
    assert.equal(blocked.data.ok, false);
    assert.ok(blocked.data.cooldownMs > 0);
    assert.match(blocked.data.text, /tunggu/);
    const other = await postJson(base, '/api/test/chat', { username: 'duel_user2', comment: '!duel' });
    assert.equal(other.data.ok, true);
    assert.equal(other.data.duel.challenger.username, 'duel_user2');
  });

  await t.test('gift kecil: kategori efek + cooldown per pengirim + toast broadcast', async () => {
    const fxWait = overlay.waitFor((m) => m.type === 'giftEffect' && m.effect.username === 'bunga_user');
    const controlFxWait = control.waitFor((m) => m.type === 'giftEffect' && m.effect.username === 'bunga_user');
    const bunga = await postJson(base, '/api/test/gift', { username: 'bunga_user', giftName: 'Bunga', diamondCount: 1 });
    assert.equal(bunga.data.ok, true);
    assert.equal(bunga.data.celebration, null);
    assert.equal(bunga.data.duel, null);
    assert.equal(bunga.data.giftEffect.kind, 'stars');
    assert.equal(bunga.data.giftEffect.label, 'taburan bintang');
    assert.equal(bunga.data.giftEffect.description, '✨ @bunga_user kirim Bunga → taburan bintang (+poin Royal)');
    assert.equal(bunga.data.gift.amountIdr, 200);
    assert.equal(bunga.data.houseCup.points, 5);
    const fx = await fxWait;
    assert.equal(fx.effect.kind, 'stars');
    const controlFx = await controlFxWait;
    assert.equal(controlFx.effect.username, 'bunga_user');

    // Cooldown 1,5 dtk per pengirim: efek kedua ditahan, Royal + poin tetap diberikan.
    const suppressed = await postJson(base, '/api/test/gift', { username: 'bunga_user', giftName: 'Mawar', diamondCount: 1 });
    assert.equal(suppressed.data.ok, true);
    assert.equal(suppressed.data.giftEffect, null);
    assert.equal(suppressed.data.giftEffectSuppressed, true);
    assert.equal(suppressed.data.houseCup.points, 5);
    const bungaEffects = overlay.messages.filter((m) => m.type === 'giftEffect' && m.effect.username === 'bunga_user');
    assert.equal(bungaEffects.length, 1);

    const petir = await postJson(base, '/api/test/gift', { username: 'petir_user', giftName: 'Petir', diamondCount: 1 });
    assert.equal(petir.data.giftEffect.kind, 'lightning');
    assert.equal(petir.data.giftEffect.label, 'kilat langit');

    const meteor = await postJson(base, '/api/test/gift', { username: 'combo_user', giftName: 'Mawar', diamondCount: 1, repeatCount: 5 });
    assert.equal(meteor.data.giftEffect.kind, 'meteor');
    assert.equal(meteor.data.giftEffect.label, 'hujan meteor');
    assert.equal(meteor.data.giftEffect.repeatCount, 5);

    const sparkle = await postJson(base, '/api/test/gift', { username: 'default_user', giftName: 'Kopi', diamondCount: 1 });
    assert.equal(sparkle.data.giftEffect.kind, 'sparkle');
    assert.equal(sparkle.data.giftEffect.label, 'percikan Royal');

    // Gift ≥ ambang pesta tidak memakai efek kecil (pesta prioritas).
    const big = await postJson(base, '/api/test/gift', { username: 'sultan_besar', giftName: 'Mawar', diamondCount: 300 });
    assert.equal(big.data.celebration.tier, 'spell');
    assert.equal(big.data.giftEffect, null);
    assert.equal(big.data.giftEffectSuppressed, false);
  });

  await t.test('gift duel & /api/test/duel: pemenang dari poin tim + nilai gift', async () => {
    const stateNow = (await getJson(base, '/api/status')).data.state;
    const royalPoints = stateNow.houseCup.week.points.royal;
    assert.ok(royalPoints >= 20);

    const duelWait = overlay.waitFor((m) => m.type === 'duel' && m.duel.challenger.username === 'duel_giver');
    const gift = await postJson(base, '/api/test/gift', { username: 'duel_giver', giftName: 'Pedang Ajaib', diamondCount: 1 });
    assert.equal(gift.data.ok, true);
    assert.equal(gift.data.giftEffect, null);
    assert.ok(gift.data.duel);
    assert.equal(gift.data.duel.challenger.username, 'duel_giver');
    assert.equal(gift.data.duel.challenger.team, 'royal');
    assert.equal(gift.data.duel.reason, 'gift:Pedang Ajaib');
    assert.equal(gift.data.duel.durationMs, 6000);
    const msg = await duelWait;
    assert.equal(msg.duel.id, gift.data.duel.id);

    const flagged = await postJson(base, '/api/test/gift', { username: 'duel_flag', giftName: 'Kopi', diamondCount: 1, duel: true });
    assert.ok(flagged.data.duel);
    assert.equal(flagged.data.giftEffect, null);

    const invalid = await postJson(base, '/api/test/duel', { username: 'uji_duel', teamA: 'gandalf', teamB: 'gryffindor' });
    assert.equal(invalid.response.status, 400);

    const direct = await postJson(base, '/api/test/duel', {
      username: 'uji_duel',
      opponent: 'lawan_uji',
      teamA: 'slytherin',
      teamB: 'gryffindor',
    });
    assert.equal(direct.response.status, 200);
    assert.equal(direct.data.duel.challenger.username, 'uji_duel');
    assert.equal(direct.data.duel.opponent.username, 'lawan_uji');
    assert.equal(direct.data.duel.challenger.team, 'slytherin');
    assert.equal(direct.data.duel.opponent.team, 'gryffindor');
    // Slytherin 23 poin vs Gryffindor 20 poin → penantang menang.
    assert.deepEqual(direct.data.duel.scores, { challenger: 23, opponent: 20 });
    assert.equal(direct.data.duel.winner, 'challenger');
    assert.equal(direct.data.duel.winnerUsername, 'uji_duel');

    // Gift lawan membalikkan duel: +100.000 = +20 poin untuk Gryffindor (20 + 20 = 40 > 23).
    const flipped = await postJson(base, '/api/test/duel', {
      username: 'uji_duel',
      teamA: 'slytherin',
      teamB: 'gryffindor',
      giftIdrB: 100000,
    });
    assert.equal(flipped.data.duel.winner, 'opponent');
    assert.deepEqual(flipped.data.duel.scores, { challenger: 23, opponent: 40 });
  });

  await t.test('reset membersihkan polling, prediksi, cooldown, & gate efek gift', async () => {
    const pollResetWait = overlay.waitFor((m) => m.type === 'poll' && m.poll.total === 0);
    const reset = await postJson(base, '/api/reset', {});
    assert.equal(reset.response.status, 200);
    assert.equal(reset.data.poll.total, 0);
    const pollMsg = await pollResetWait;
    assert.equal(pollMsg.poll.counts.slytherin, 0);

    // Cooldown !duel ikut direset.
    const duelAgain = await postJson(base, '/api/test/chat', { username: 'duel_user', comment: '!duel' });
    assert.equal(duelAgain.data.ok, true);
    // Gate efek gift ikut direset.
    const fxAgain = await postJson(base, '/api/test/gift', { username: 'bunga_user', giftName: 'Bunga', diamondCount: 1 });
    assert.ok(fxAgain.data.giftEffect);
    assert.equal(fxAgain.data.giftEffect.kind, 'stars');
  });
});
