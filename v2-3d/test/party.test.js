import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_PARTY_CONFIG,
  PARTY_LABELS,
  computeGiftValue,
  computePartyTier,
  evaluateGiftParty,
  getPartyInfo,
  normalizePartyConfig,
} from '../src/party.js';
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

test('computePartyTier: di bawah 50rb tidak pesta, 50rb–99.999 joget, ≥100rb pesta raya', () => {
  assert.equal(computePartyTier(49999, CFG), null);
  assert.equal(computePartyTier(50000, CFG), 'joget');
  assert.equal(computePartyTier(99999, CFG), 'joget');
  assert.equal(computePartyTier(100000, CFG), 'pesta');
  assert.equal(computePartyTier(250000, CFG), 'pesta');
});

test('evaluateGiftParty: label & durasi mengikuti tier, item berbeda mengikuti diamondCount', () => {
  const kecil = evaluateGiftParty({ diamondCount: 100, repeatCount: 2 }, CFG);
  assert.equal(kecil.tier, null);
  assert.equal(kecil.amountIdr, 40000);
  assert.equal(kecil.durationMs, 0);

  const joget = evaluateGiftParty({ diamondCount: 300, repeatCount: 1 }, CFG);
  assert.equal(joget.tier, 'joget');
  assert.equal(joget.label, PARTY_LABELS.joget);
  assert.equal(joget.durationMs, 9000);
  assert.equal(joget.amountIdr, 60000);

  const pesta = evaluateGiftParty({ diamondCount: 600, repeatCount: 1 }, CFG);
  assert.equal(pesta.tier, 'pesta');
  assert.equal(pesta.label, PARTY_LABELS.pesta);
  assert.equal(pesta.durationMs, 14000);
  assert.equal(pesta.amountIdr, 120000);
});

test('normalizePartyConfig: menghormati kurs, ambang, durasi, dan PARTY_ENABLED=false', () => {
  const custom = normalizePartyConfig({
    diamondRateIdr: 250,
    tier1Idr: 75000,
    tier2Idr: 150000,
    tier1Ms: 6000,
    tier2Ms: 12000,
  });
  assert.equal(custom.diamondRateIdr, 250);
  assert.equal(custom.tier1Idr, 75000);
  assert.equal(custom.tier2Idr, 150000);
  assert.equal(computePartyTier(75000, custom), 'joget');
  assert.equal(computePartyTier(150000, custom), 'pesta');

  const off = normalizePartyConfig({ enabled: false, ...CFG });
  assert.equal(off.enabled, false);
  assert.equal(computePartyTier(999999, off), null);
  assert.equal(evaluateGiftParty({ diamondCount: 1000 }, off).tier, null);

  assert.equal(DEFAULT_PARTY_CONFIG.tier1Idr, 50000);
  assert.equal(DEFAULT_PARTY_CONFIG.tier2Idr, 100000);
  assert.equal(getPartyInfo(CFG).tier2Ms, 14000);
  assert.equal(getPartyInfo(CFG).labels.pesta, 'PESTA RAYA');
});

test('config membaca variabel lingkungan pesta', () => {
  const config = loadConfig({
    PARTY_ENABLED: 'false',
    GIFT_DIAMOND_RATE_IDR: '300',
    PARTY_TIER1_IDR: '60000',
    PARTY_TIER2_IDR: '120000',
    PARTY_TIER1_MS: '8000',
    PARTY_TIER2_MS: '16000',
  });
  assert.equal(config.partyEnabled, false);
  assert.equal(config.giftDiamondRateIdr, 300);
  assert.equal(config.partyTier1Idr, 60000);
  assert.equal(config.partyTier2Idr, 120000);
  assert.equal(config.partyTier1Ms, 8000);
  assert.equal(config.partyTier2Ms, 16000);

  const defaults = loadConfig({});
  assert.equal(defaults.partyEnabled, true);
  assert.equal(defaults.giftDiamondRateIdr, 200);
  assert.equal(defaults.partyTier1Idr, 50000);
  assert.equal(defaults.partyTier2Idr, 100000);
});

test('parseGiftEvent: membaca nama item, diamond, repeatCount, dan combo repeatEnd', () => {
  const base = {
    user: { uniqueId: 'sultan_receh', nickname: 'Sultan Receh', userId: '123' },
    giftId: '5655',
    giftName: 'Mobil Sport',
    diamondCount: 350,
    repeatCount: 2,
    repeatEnd: true,
  };
  assert.deepEqual(parseGiftEvent(base, 'streamer'), {
    username: 'sultan_receh',
    displayName: 'Sultan Receh',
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
  assert.equal(parseGiftEvent(base, 'sultan_receh'), null);
  assert.equal(parseGiftEvent({ giftName: 'Mawar' }, 'streamer'), null);
});
