import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CHAT_COMMAND_ALIASES,
  CHAT_COMMAND_COOLDOWNS,
  CHAT_COMMAND_HELP,
  createCommandCooldowns,
  parseChatCommand,
} from '../src/commands.js';

test('parseChatCommand: !vote, !predict/!tebak, !duel, !patronus, !cup & alias', () => {
  assert.equal(parseChatCommand('halo semua'), null);
  assert.equal(parseChatCommand(''), null);
  assert.equal(parseChatCommand('!'), null);

  assert.deepEqual(parseChatCommand('!vote Ravenclaw'), {
    command: 'vote',
    alias: 'vote',
    args: ['Ravenclaw'],
    argText: 'Ravenclaw',
  });
  assert.equal(parseChatCommand('!pilih death eaters').command, 'vote');
  assert.equal(parseChatCommand('!pilih death eaters').argText, 'death eaters');
  assert.equal(parseChatCommand('!tebak slytherin').command, 'predict');
  assert.equal(parseChatCommand('!prediksi royal').command, 'predict');
  assert.equal(parseChatCommand('!tarung').command, 'duel');
  assert.deepEqual(parseChatCommand('!duel').args, []);
  assert.equal(parseChatCommand('!expecto').command, 'patronus');
  assert.equal(parseChatCommand('!piala').command, 'cup');
  assert.equal(parseChatCommand('  !vote   gryffindor  ').argText, 'gryffindor');
  assert.equal(parseChatCommand('!vote').argText, '');
  const unknown = parseChatCommand('!apaini');
  assert.equal(unknown.command, 'unknown');
  assert.equal(unknown.alias, 'apaini');
  assert.ok(CHAT_COMMAND_HELP.includes('!vote'));
  assert.equal(CHAT_COMMAND_ALIASES.vote, 'vote');
});

test('createCommandCooldowns: cooldown per pengguna per perintah', () => {
  let now = 0;
  const cd = createCommandCooldowns({ now: () => now });
  // !vote & !predict tanpa cooldown; !duel 30 dtk, !patronus 15 dtk, !cup 8 dtk.
  assert.equal(CHAT_COMMAND_COOLDOWNS.vote, 0);
  assert.equal(CHAT_COMMAND_COOLDOWNS.duel, 30000);
  assert.equal(cd.allow('vote', 'budi').allowed, true);
  assert.equal(cd.allow('vote', 'budi').allowed, true);

  assert.equal(cd.allow('duel', 'budi').allowed, true);
  const blocked = cd.allow('duel', 'budi');
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remainingMs, 30000);
  assert.equal(cd.allow('duel', 'siti').allowed, true, 'pengguna lain tidak terkena cooldown');
  assert.equal(cd.allow('duel', 'BUDI').allowed, false, 'username tidak peka huruf besar');
  assert.equal(cd.allow('patronus', 'budi').allowed, true);

  now += 29999;
  assert.equal(cd.remaining('duel', 'budi'), 1);
  now += 1;
  assert.equal(cd.allow('duel', 'budi').allowed, true);

  const cup = createCommandCooldowns({ now: () => now });
  assert.equal(cup.allow('cup', 'budi').allowed, true);
  assert.equal(cup.remaining('cup', 'budi'), 8000);
  cup.reset();
  assert.equal(cup.remaining('cup', 'budi'), 0);
  assert.equal(cup.allow('cup', 'budi').allowed, true);
});
