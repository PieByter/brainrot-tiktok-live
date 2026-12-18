import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DUEL_DURATION_MS,
  DUEL_WINNER_AT,
  computeDuelScore,
  defaultOpponentUsername,
  isDuelGiftName,
  pickRivalTeam,
  resolveDuel,
} from '../src/duel.js';
import { STANDARD_TEAMS, TEAMS } from '../src/teams.js';

test('isDuelGiftName & computeDuelScore: gift duel & skor = poin tim + bonus gift', () => {
  assert.equal(isDuelGiftName('Duel'), true);
  assert.equal(isDuelGiftName('Pedang Ajaib'), true);
  assert.equal(isDuelGiftName('Sarung Tinju'), true);
  assert.equal(isDuelGiftName('Mawar'), false);
  assert.equal(isDuelGiftName('Mobil Sport'), false);
  assert.equal(isDuelGiftName(''), false);

  assert.equal(computeDuelScore({ teamPoints: 12, giftIdr: 0 }), 12);
  assert.equal(computeDuelScore({ teamPoints: 12, giftIdr: 60000 }), 24);
  assert.equal(computeDuelScore({ teamPoints: 5, giftIdr: 100000 }), 25);
  assert.equal(computeDuelScore({ teamPoints: -4, giftIdr: -100 }), 0);
  assert.equal(computeDuelScore(), 0);
});

test('pickRivalTeam: selalu tim standar yang berbeda dari tim penantang', () => {
  for (const team of STANDARD_TEAMS) {
    const rival = pickRivalTeam(team, 'budi');
    assert.ok(STANDARD_TEAMS.includes(rival));
    assert.notEqual(rival, team);
  }
  const vsRoyal = pickRivalTeam('royal', 'budi');
  assert.ok(STANDARD_TEAMS.includes(vsRoyal));
  assert.ok(defaultOpponentUsername('budi', 'slytherin').includes('slytherin'));
});

test('resolveDuel: pemenang ditentukan poin Piala Asrama tim + nilai gift', () => {
  const base = {
    id: 'duel-1',
    challenger: 'budi',
    opponent: 'siti',
    teamA: 'gryffindor',
    teamB: 'slytherin',
    weekPoints: { gryffindor: 20, slytherin: 5 },
    ts: 42,
  };
  const aWins = resolveDuel(base);
  assert.equal(aWins.id, 'duel-1');
  assert.equal(aWins.durationMs, DUEL_DURATION_MS);
  assert.equal(aWins.winnerAtMs, Math.round(DUEL_DURATION_MS * DUEL_WINNER_AT));
  assert.equal(aWins.winner, 'challenger');
  assert.equal(aWins.winnerUsername, 'budi');
  assert.equal(aWins.winnerTeam, 'gryffindor');
  assert.equal(aWins.winnerTeamLabel, TEAMS.gryffindor.label);
  assert.deepEqual(aWins.scores, { challenger: 20, opponent: 5 });
  assert.equal(aWins.challenger.username, 'budi');
  assert.equal(aWins.challenger.initial, 'B');
  assert.equal(aWins.challenger.color, TEAMS.gryffindor.color);
  assert.equal(aWins.challenger.emblem, TEAMS.gryffindor.emblem);
  assert.equal(aWins.opponent.username, 'siti');
  assert.equal(aWins.opponent.team, 'slytherin');
  assert.equal(aWins.loserUsername, 'siti');
  assert.equal(aWins.reason, 'control');

  // Gift lawan membalikkan hasil: 5 + 100.000/5.000 = 25 > 20.
  const bWins = resolveDuel({ ...base, giftIdrB: 100000 });
  assert.equal(bWins.winner, 'opponent');
  assert.equal(bWins.winnerUsername, 'siti');
  assert.deepEqual(bWins.scores, { challenger: 20, opponent: 25 });

  // Gift penantang memperkuat skor.
  const aBoosted = resolveDuel({ ...base, weekPoints: { gryffindor: 0, slytherin: 5 }, giftIdrA: 50000 });
  assert.deepEqual(aBoosted.scores, { challenger: 10, opponent: 5 });
  assert.equal(aBoosted.winner, 'challenger');
});

test('resolveDuel: seri deterministik, default tim lawan, clamp durasi, & metadata tim', () => {
  const tieArgs = {
    challenger: 'budi',
    opponent: 'siti',
    teamA: 'ravenclaw',
    teamB: 'hufflepuff',
    weekPoints: {},
  };
  const first = resolveDuel(tieArgs);
  const second = resolveDuel(tieArgs);
  assert.equal(first.scores.challenger, 0);
  assert.equal(first.scores.opponent, 0);
  assert.ok(['challenger', 'opponent'].includes(first.winner));
  assert.equal(first.winner, second.winner, 'tie-break deterministik untuk seed sama');
  assert.notEqual(first.challenger.team, first.opponent.team);

  const defaulted = resolveDuel({ challenger: '@budi', teamA: 'royal', weekPoints: { royal: 5 } });
  assert.equal(defaulted.challenger.team, 'royal');
  assert.equal(defaulted.challenger.vip, true);
  assert.ok(STANDARD_TEAMS.includes(defaulted.opponent.team));
  assert.ok(defaulted.opponent.username.length > 0);
  assert.equal(defaulted.reason, 'control');

  const short = resolveDuel({ ...tieArgs, durationMs: 500 });
  assert.equal(short.durationMs, 2000);
  assert.equal(short.winnerAtMs, 1440);
  const long = resolveDuel({ ...tieArgs, durationMs: 99999 });
  assert.equal(long.durationMs, 20000);

  const special = resolveDuel({ ...tieArgs, teamA: 'death', teamB: undefined });
  assert.equal(special.challenger.team, 'death');
  assert.ok(STANDARD_TEAMS.includes(special.opponent.team));
  assert.ok(special.winnerUsername.length > 0);
});
