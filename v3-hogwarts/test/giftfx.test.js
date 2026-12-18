import test from 'node:test';
import assert from 'node:assert/strict';

import {
  GIFT_FX_COOLDOWN_MS,
  buildGiftEffect,
  classifyGiftEffect,
  createGiftEffectGate,
} from '../src/giftfx.js';

test('classifyGiftEffect: bunga/hati → taburan bintang, petir → kilat langit, combo ≥5 → hujan meteor, default → percikan Royal', () => {
  assert.equal(classifyGiftEffect({ giftName: 'Mawar' }).kind, 'stars');
  assert.equal(classifyGiftEffect({ giftName: 'Bunga Matahari' }).kind, 'stars');
  assert.equal(classifyGiftEffect({ giftName: 'Heart Me' }).category, 'flower');
  assert.equal(classifyGiftEffect({ giftName: 'Hati' }).label, 'taburan bintang');
  assert.equal(classifyGiftEffect({ giftName: 'Petir' }).kind, 'lightning');
  assert.equal(classifyGiftEffect({ giftName: 'Lightning Bolt' }).label, 'kilat langit');
  assert.equal(classifyGiftEffect({ giftName: 'Badai' }).kind, 'lightning');
  // Combo repeatCount ≥ 5 menang atas kategori nama item.
  const combo = classifyGiftEffect({ giftName: 'Mawar', repeatCount: 5 });
  assert.equal(combo.kind, 'meteor');
  assert.equal(combo.category, 'combo');
  assert.equal(combo.label, 'hujan meteor');
  assert.equal(classifyGiftEffect({ giftName: 'Kopi', repeatCount: 4 }).kind, 'sparkle');
  const fallback = classifyGiftEffect({ giftName: 'Mobil Sport' });
  assert.equal(fallback.kind, 'sparkle');
  assert.equal(fallback.label, 'percikan Royal');
  // Gift pesta (tier) tidak memakai efek kecil — pesta selalu prioritas.
  assert.equal(classifyGiftEffect({ giftName: 'Mawar', repeatCount: 10, tier: 'spell' }), null);
});

test('buildGiftEffect: objek siap broadcast dengan deskripsi toast control room', () => {
  const effect = buildGiftEffect({
    id: 'fx-1',
    username: '@budi',
    giftName: 'Bunga',
    repeatCount: 1,
    ts: 123,
  });
  assert.equal(effect.id, 'fx-1');
  assert.equal(effect.kind, 'stars');
  assert.equal(effect.username, 'budi');
  assert.equal(effect.description, '✨ @budi kirim Bunga → taburan bintang (+poin Royal)');
  assert.equal(effect.ts, 123);
  assert.equal(buildGiftEffect({ username: 'budi', giftName: 'Mobil Sport', tier: 'ball' }), null);
  assert.equal(buildGiftEffect({ username: '', giftName: 'Bunga' }), null);
});

test('createGiftEffectGate: cooldown per pengirim maks. 1 efek / 1,5 dtk', () => {
  let now = 1000;
  const gate = createGiftEffectGate({ now: () => now });
  assert.equal(gate.cooldownMs, GIFT_FX_COOLDOWN_MS);
  assert.equal(GIFT_FX_COOLDOWN_MS, 1500);
  assert.equal(gate.allow('budi'), true);
  assert.equal(gate.allow('budi'), false);
  assert.equal(gate.remaining('budi'), 1500);
  assert.equal(gate.allow('siti'), true, 'pengirim lain tidak terkena cooldown budi');
  now += 700;
  assert.equal(gate.remaining('budi'), 800);
  assert.equal(gate.allow('budi'), false);
  now += 800;
  assert.equal(gate.allow('budi'), true);
  assert.equal(gate.remaining('budi'), 1500);
  gate.reset();
  assert.equal(gate.remaining('budi'), 0);
  assert.equal(gate.allow('budi'), true);

  const always = createGiftEffectGate({ cooldownMs: 0, now: () => now });
  assert.equal(always.allow('budi'), true);
  assert.equal(always.allow('budi'), true);
  const caseGate = createGiftEffectGate({ now: () => now });
  assert.equal(caseGate.allow('Budi'), true);
  assert.equal(caseGate.allow('@budi'), false);
});
