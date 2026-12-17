import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CELEBRATION_LABELS,
  DEFAULT_CELEBRATION_CONFIG,
  computeCelebrationTier,
  computeGiftValue,
  evaluateGiftCelebration,
  getCelebrationInfo,
  normalizeCelebrationConfig,
} from '../src/celebration.js';
import { parseGiftEvent } from '../src/tiktok.js';
import { loadConfig } from '../src/config.js';

const CFG = { diamondRateIdr: 200, tier1Idr: 50000, tier2Idr: 100000, tier1Ms: 9000, tier2Ms: 14000 };

test('computeGiftValue: diamond × repeatCount × kurs rupiah', () => {
  assert.deepEqual(computeGiftValue({ diamondCount: 250, repeatCount: 1 }, CFG), {
    unitDiamonds: 250,
    repeatCount: 1,
    diamonds: 250,
    amountIdr: 50000,
  });
  assert.equal(computeGiftValue({ diamondCount: 120, repeatCount: 3 }, CFG).amountIdr, 72000);
  assert.equal(computeGiftValue({ diamondCount: 0, repeatCount: 5 }, CFG).amountIdr, 0);
  assert.equal(computeGiftValue({ diamondCount: 10, repeatCount: 0 }, CFG).repeatCount, 1);
});

test('computeCelebrationTier: < 50rb tidak pesta, 50rb–99.999 Pesta Sihir, ≥ 100rb Royal Ball', () => {
  assert.equal(computeCelebrationTier(49999, CFG), null);
  assert.equal(computeCelebrationTier(50000, CFG), 'spell');
  assert.equal(computeCelebrationTier(99999, CFG), 'spell');
  assert.equal(computeCelebrationTier(100000, CFG), 'ball');
  assert.equal(computeCelebrationTier(250000, CFG), 'ball');
});

test('evaluateGiftCelebration: label & durasi mengikuti tier, item berbeda mengikuti diamondCount', () => {
  const kecil = evaluateGiftCelebration({ diamondCount: 100, repeatCount: 2 }, CFG);
  assert.equal(kecil.tier, null);
  assert.equal(kecil.amountIdr, 40000);
  assert.equal(kecil.durationMs, 0);

  const spell = evaluateGiftCelebration({ diamondCount: 300, repeatCount: 1 }, CFG);
  assert.equal(spell.tier, 'spell');
  assert.equal(spell.label, CELEBRATION_LABELS.spell);
  assert.equal(spell.label, 'PESTA SIHIR');
  assert.equal(spell.durationMs, 9000);
  assert.equal(spell.amountIdr, 60000);

  const ball = evaluateGiftCelebration({ diamondCount: 600, repeatCount: 1 }, CFG);
  assert.equal(ball.tier, 'ball');
  assert.equal(ball.label, CELEBRATION_LABELS.ball);
  assert.equal(ball.label, 'ROYAL BALL');
  assert.equal(ball.durationMs, 14000);
  assert.equal(ball.amountIdr, 120000);
});

test('normalizeCelebrationConfig: menghormati kurs, ambang, durasi, dan CELEBRATION_ENABLED=false', () => {
  const custom = normalizeCelebrationConfig({
    diamondRateIdr: 250,
    tier1Idr: 75000,
    tier2Idr: 150000,
    tier1Ms: 6000,
    tier2Ms: 12000,
  });
  assert.equal(custom.diamondRateIdr, 250);
  assert.equal(custom.tier1Idr, 75000);
  assert.equal(custom.tier2Idr, 150000);
  assert.equal(computeCelebrationTier(75000, custom), 'spell');
  assert.equal(computeCelebrationTier(150000, custom), 'ball');

  const off = normalizeCelebrationConfig({ enabled: false, ...CFG });
  assert.equal(off.enabled, false);
  assert.equal(computeCelebrationTier(999999, off), null);
  assert.equal(evaluateGiftCelebration({ diamondCount: 1000 }, off).tier, null);

  assert.equal(DEFAULT_CELEBRATION_CONFIG.tier1Idr, 50000);
  assert.equal(DEFAULT_CELEBRATION_CONFIG.tier2Idr, 100000);
  assert.equal(getCelebrationInfo(CFG).tier2Ms, 14000);
  assert.equal(getCelebrationInfo(CFG).labels.ball, 'ROYAL BALL');
});

test('config membaca variabel lingkungan pesta sihir + port default 3200', () => {
  const config = loadConfig({
    CELEBRATION_ENABLED: 'false',
    GIFT_DIAMOND_RATE_IDR: '300',
    CELEBRATION_TIER1_IDR: '60000',
    CELEBRATION_TIER2_IDR: '120000',
    CELEBRATION_TIER1_MS: '8000',
    CELEBRATION_TIER2_MS: '16000',
  });
  assert.equal(config.celebrationEnabled, false);
  assert.equal(config.giftDiamondRateIdr, 300);
  assert.equal(config.celebrationTier1Idr, 60000);
  assert.equal(config.celebrationTier2Idr, 120000);
  assert.equal(config.celebrationTier1Ms, 8000);
  assert.equal(config.celebrationTier2Ms, 16000);

  const defaults = loadConfig({});
  assert.equal(defaults.port, 3200);
  assert.equal(defaults.celebrationEnabled, true);
  assert.equal(defaults.giftDiamondRateIdr, 200);
  assert.equal(defaults.celebrationTier1Idr, 50000);
  assert.equal(defaults.celebrationTier2Idr, 100000);
});

test('parseGiftEvent: membaca nama item, diamond, repeatCount, dan combo repeatEnd', () => {
  const base = {
    user: { uniqueId: 'sultan_hogwarts', nickname: 'Sultan Hogwarts', userId: '123' },
    giftId: '5655',
    giftName: 'Mobil Sport',
    diamondCount: 350,
    repeatCount: 2,
    repeatEnd: true,
  };
  assert.deepEqual(parseGiftEvent(base, 'streamer'), {
    username: 'sultan_hogwarts',
    displayName: 'Sultan Hogwarts',
    userId: '123',
    giftId: '5655',
    giftName: 'Mobil Sport',
    repeatCount: 2,
    repeatEnd: true,
    diamondCount: 350,
  });

  const extended = parseGiftEvent(
    {
      user: { uniqueId: 'tamu_lain' },
      giftId: 99,
      repeatCount: 5,
      repeatEnd: false,
      extendedGiftInfo: { name: 'TikTok Universe', diamond_count: 600 },
    },
    'streamer',
  );
  assert.equal(extended.giftName, 'TikTok Universe');
  assert.equal(extended.diamondCount, 600);
  assert.equal(extended.repeatCount, 5);
  assert.equal(extended.repeatEnd, false);
  assert.equal(extended.giftId, '99');
  assert.equal(parseGiftEvent({ ...base, repeatEnd: undefined }, 'streamer').repeatEnd, true);
  assert.equal(parseGiftEvent(base, 'sultan_hogwarts'), null);
  assert.equal(parseGiftEvent({ giftName: 'Mawar' }, 'streamer'), null);
});
