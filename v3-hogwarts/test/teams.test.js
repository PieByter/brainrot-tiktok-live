import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SPECIAL_TEAMS,
  STANDARD_TEAMS,
  TEAMS,
  TEAM_IDS,
  detectRequestedTeam,
  detectRequestedTeams,
  getTeamsInfo,
  houseTraitScores,
  normalizeTeamId,
  pickHouseByTraits,
  sortTeam,
  teamMeta,
  teamSeed,
} from '../src/teams.js';

test('daftar tim: 4 standar + 2 non-standar (Royal Champion & Death Eaters)', () => {
  assert.deepEqual(STANDARD_TEAMS, ['gryffindor', 'hufflepuff', 'slytherin', 'ravenclaw']);
  assert.deepEqual(SPECIAL_TEAMS, ['royal', 'death']);
  assert.deepEqual(TEAM_IDS, ['gryffindor', 'hufflepuff', 'slytherin', 'ravenclaw', 'royal', 'death']);

  const info = getTeamsInfo();
  assert.equal(info.length, 6);
  assert.deepEqual(
    info.map((team) => team.label),
    ['Gryffindor', 'Hufflepuff', 'Slytherin', 'Ravenclaw', 'Royal Champion', 'Death Eaters'],
  );
  assert.equal(info.filter((team) => team.kind === 'standard').length, 4);
  assert.equal(info.filter((team) => team.kind === 'special').length, 2);
  assert.equal(TEAMS.royal.kind, 'special');
  assert.equal(TEAMS.royal.vip, true);
  assert.equal(TEAMS.death.kind, 'special');
  for (const team of info) {
    assert.match(team.color, /^#[0-9a-f]{6}$/i);
    assert.match(team.accent, /^#[0-9a-f]{6}$/i);
    assert.ok(team.label && team.emblem && team.motto);
  }
});

test('normalizeTeamId menerima ID, nama resmi, dan alias / salah ketik umum', () => {
  assert.equal(normalizeTeamId('gryffindor'), 'gryffindor');
  assert.equal(normalizeTeamId('Grifindor'), 'gryffindor');
  assert.equal(normalizeTeamId('HUFFLEPUFF'), 'hufflepuff');
  assert.equal(normalizeTeamId('huflepuff'), 'hufflepuff');
  assert.equal(normalizeTeamId('sliterin'), 'slytherin');
  assert.equal(normalizeTeamId('Ravenclaw'), 'ravenclaw');
  assert.equal(normalizeTeamId('Royal Champion'), 'royal');
  assert.equal(normalizeTeamId('royal_champion'), 'royal');
  assert.equal(normalizeTeamId('Death Eaters'), 'death');
  assert.equal(normalizeTeamId('death_eaters'), 'death');
  assert.equal(normalizeTeamId('death'), 'death');
  // Alias lama tetap diarahkan ke Death Eaters.
  assert.equal(normalizeTeamId('dark-magic'), 'death');
  assert.equal(normalizeTeamId('dark'), 'death');
  assert.equal(normalizeTeamId('tidak-ada'), null);
  assert.equal(normalizeTeamId(''), null);
  assert.equal(normalizeTeamId(null), null);
});

test('detectRequestedTeam membaca pilihan tim di komentar (termasuk dua tim â†’ yang paling awal)', () => {
  assert.equal(detectRequestedTeam('Gryffindor! Saya berani jaga Hogwarts!'), 'gryffindor');
  assert.equal(detectRequestedTeam('Saya pilih huflepuff karena suka masak'), 'hufflepuff');
  assert.equal(detectRequestedTeam('sliterin dong, saya ambisius'), 'slytherin');
  assert.equal(detectRequestedTeam('Ravenclaw, saya cinta perpustakaan'), 'ravenclaw');
  assert.equal(detectRequestedTeam('Death Eaters! Saya bawa ramuan terlarang'), 'death');
  assert.equal(detectRequestedTeam('Death Eater siap menyerang'), 'death');
  assert.equal(detectRequestedTeam('Dark Magic! Saya bawa ramuan terlarang'), 'death'); // alias lama
  assert.equal(detectRequestedTeam('sihir hitam yang paling keren'), 'death');
  assert.equal(detectRequestedTeam('Royal Champion untuk penyawer!'), 'royal');
  assert.equal(detectRequestedTeam('Saya pilih Ravenclaw bukan Gryffindor'), 'ravenclaw');
  assert.deepEqual(detectRequestedTeams('Gryffindor atau Slytherin?'), ['gryffindor', 'slytherin']);
  assert.equal(detectRequestedTeam('Saya mau masuk Hogwarts dan bawa kopi'), null);
  assert.equal(detectRequestedTeam('Saya suka cokelat manis dan kopi'), null);
});

test('pickHouseByTraits: sifat komentar memilih tim yang cocok; tanpa sifat â†’ deterministik', () => {
  assert.equal(pickHouseByTraits('Saya berani bertarung melawan naga demi melindungi Hogwarts'), 'gryffindor');
  assert.equal(pickHouseByTraits('Saya setia kawan, suka memasak kue dan merawat hewan'), 'hufflepuff');
  assert.equal(pickHouseByTraits('Saya punya strategi bisnis dan ambisi jadi juara'), 'slytherin');
  assert.equal(pickHouseByTraits('Saya cinta buku, riset, dan teknologi di perpustakaan'), 'ravenclaw');
  assert.equal(pickHouseByTraits('Saya menguasai ramuan terlarang dan kutukan malam'), 'death');

  const scores = houseTraitScores('Saya berani dan setia');
  assert.equal(scores.gryffindor, 1);
  assert.equal(scores.hufflepuff, 1);

  const neutralA = pickHouseByTraits('Saya bawa payung warna-warni', { username: 'budi' });
  const neutralB = pickHouseByTraits('Saya bawa payung warna-warni', { username: 'budi' });
  assert.equal(neutralA, neutralB);
  assert.ok(STANDARD_TEAMS.includes(neutralA));
  assert.ok(STANDARD_TEAMS.includes(pickHouseByTraits('Saya bawa payung', { username: 'x', standardOnly: true })));
});

test('sortTeam: pilihan eksplisit dihormati, termasuk Death Eaters', () => {
  assert.equal(sortTeam({ comment: 'Gryffindor! Saya berani!' }).team, 'gryffindor');
  assert.equal(sortTeam({ comment: 'Saya pilih Hufflepuff dan suka membantu' }).team, 'hufflepuff');
  assert.equal(sortTeam({ comment: 'Slytherin, saya ambisius dan cerdik' }).team, 'slytherin');
  assert.equal(sortTeam({ comment: 'Ravenclaw, saya cerdas dan suka buku' }).team, 'ravenclaw');
  assert.equal(sortTeam({ comment: 'Death Eaters! Saya bawa ramuan terlarang' }).team, 'death');

  const forced = sortTeam({ comment: 'Saya bawa kopi gratis', requestedTeam: 'slytherin' });
  assert.equal(forced.team, 'slytherin');
  assert.equal(forced.source, 'explicit');

  const forcedDeath = sortTeam({ comment: 'Saya bawa kopi gratis', requestedTeam: 'death' });
  assert.equal(forcedDeath.team, 'death');
});

test('sortTeam: Royal Champion hanya untuk penyawer (VIP), dan selalu menang bila VIP', () => {
  const royal = sortTeam({ vip: true, comment: 'Gryffindor! Saya berani!' });
  assert.equal(royal.team, 'royal');
  assert.equal(royal.royalDenied, false);
  assert.equal(royal.source, 'vip');

  const royalExplicit = sortTeam({ vip: true, comment: 'Royal Champion! Saya bawa kopi gratis' });
  assert.equal(royalExplicit.team, 'royal');
  assert.equal(royalExplicit.requestedTeam, 'royal');

  // Minta Royal Champion tanpa sawer â†’ ditolak halus & dialihkan ke tim standar.
  const denied = sortTeam({ vip: false, comment: 'Royal Champion! Saya bawa kopi gratis buat semua' });
  assert.equal(denied.royalDenied, true);
  assert.equal(denied.requestedTeam, 'royal');
  assert.ok(STANDARD_TEAMS.includes(denied.team));
  assert.notEqual(denied.team, 'royal');

  // Kalau menyebut tim standar lain juga, hormati tim standar itu.
  const deniedWithAlternative = sortTeam({ vip: false, comment: 'Royal Champion atau Hufflepuff ya' });
  assert.equal(deniedWithAlternative.royalDenied, true);
  assert.equal(deniedWithAlternative.team, 'hufflepuff');

  // requestedTeam='royal' dari API tanpa vip juga dialihkan.
  const requestedRoyalNoVip = sortTeam({ vip: false, requestedTeam: 'royal', comment: 'Saya bawa kopi' });
  assert.equal(requestedRoyalNoVip.royalDenied, true);
  assert.notEqual(requestedRoyalNoVip.team, 'royal');
});

test('sortTeam: saran AI dipakai kalau tidak ada pilihan eksplisit, tapi tidak boleh royal untuk non-VIP', () => {
  const suggested = sortTeam({ vip: false, suggestedTeam: 'ravenclaw', comment: 'Saya bawa kopi gratis' });
  assert.equal(suggested.team, 'ravenclaw');
  assert.equal(suggested.source, 'sorting');

  const suggestedDeath = sortTeam({ vip: false, suggestedTeam: 'death', comment: 'Saya bawa kopi gratis' });
  assert.equal(suggestedDeath.team, 'death');

  const suggestedRoyalNoVip = sortTeam({ vip: false, suggestedTeam: 'royal', comment: 'Saya bawa kopi gratis' });
  assert.ok(STANDARD_TEAMS.includes(suggestedRoyalNoVip.team));
  assert.equal(suggestedRoyalNoVip.royalDenied, false);
});

test('teamMeta & teamSeed: data aman untuk payload dan hash stabil', () => {
  assert.deepEqual(teamMeta('royal'), {
    team: 'royal',
    teamLabel: 'Royal Champion',
    teamColor: TEAMS.royal.color,
    teamAccent: TEAMS.royal.accent,
    teamKind: 'special',
    teamEmblem: TEAMS.royal.emblem,
  });
  assert.deepEqual(teamMeta('ngawur'), {
    team: null,
    teamLabel: null,
    teamColor: null,
    teamAccent: null,
    teamKind: null,
    teamEmblem: null,
  });
  assert.equal(teamSeed('death', 'a'), teamSeed('death', 'a'));
  assert.notEqual(teamSeed('death', 'a'), teamSeed('royal', 'a'));
});

