// Pesta Sihir & Royal Ball: menghitung nilai gift TikTok (diamond → rupiah) dan menentukan tier pesta.

export const CELEBRATION_LABELS = {
  spell: 'PESTA SIHIR',
  ball: 'ROYAL BALL',
};

export const DEFAULT_CELEBRATION_CONFIG = {
  enabled: true,
  diamondRateIdr: 200,
  tier1Idr: 50000,
  tier2Idr: 100000,
  tier1Ms: 9000,
  tier2Ms: 14000,
};

function positiveNumber(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : fallback;
}

function positiveInt(value, fallback) {
  return Math.round(positiveNumber(value, fallback));
}

/** Normalisasi konfigurasi pesta dari config/.env. */
export function normalizeCelebrationConfig(raw = {}) {
  const base = { ...DEFAULT_CELEBRATION_CONFIG, ...(raw && typeof raw === 'object' ? raw : {}) };
  const enabled = !(base.enabled === false || String(base.enabled).trim().toLowerCase() === 'false');
  const tier1Idr = positiveInt(base.tier1Idr, DEFAULT_CELEBRATION_CONFIG.tier1Idr);
  const tier2Idr = Math.max(tier1Idr, positiveInt(base.tier2Idr, DEFAULT_CELEBRATION_CONFIG.tier2Idr));
  return {
    enabled,
    diamondRateIdr: positiveNumber(base.diamondRateIdr, DEFAULT_CELEBRATION_CONFIG.diamondRateIdr),
    tier1Idr,
    tier2Idr,
    tier1Ms: positiveInt(base.tier1Ms, DEFAULT_CELEBRATION_CONFIG.tier1Ms),
    tier2Ms: positiveInt(base.tier2Ms, DEFAULT_CELEBRATION_CONFIG.tier2Ms),
  };
}

/**
 * Hitung nilai gift: diamond per item × jumlah kirim (repeatCount) × kurs rupiah.
 * Item TikTok berbeda punya diamondCount berbeda, jadi nilainya otomatis mengikuti item.
 */
export function computeGiftValue(gift = {}, config = {}) {
  const cfg = normalizeCelebrationConfig(config);
  const unitDiamonds = Math.max(0, Math.floor(Number(gift?.diamondCount) || 0));
  const repeatCount = Math.max(1, Math.floor(Number(gift?.repeatCount) || 1));
  const diamonds = unitDiamonds * repeatCount;
  return {
    unitDiamonds,
    repeatCount,
    diamonds,
    amountIdr: Math.round(diamonds * cfg.diamondRateIdr),
  };
}

/** Tentukan tier pesta dari nominal rupiah: null | 'spell' | 'ball'. */
export function computeCelebrationTier(amountIdr, config = {}) {
  const cfg = normalizeCelebrationConfig(config);
  if (!cfg.enabled) return null;
  const amount = Number(amountIdr) || 0;
  if (amount >= cfg.tier2Idr) return 'ball';
  if (amount >= cfg.tier1Idr) return 'spell';
  return null;
}

/** Evaluasi lengkap satu event gift (dipakai server & tes). */
export function evaluateGiftCelebration(gift = {}, config = {}) {
  const cfg = normalizeCelebrationConfig(config);
  const value = computeGiftValue(gift, cfg);
  const tier = computeCelebrationTier(value.amountIdr, cfg);
  return {
    tier,
    label: tier ? CELEBRATION_LABELS[tier] : null,
    durationMs: tier === 'ball' ? cfg.tier2Ms : tier === 'spell' ? cfg.tier1Ms : 0,
    ...value,
    enabled: cfg.enabled,
    thresholds: {
      tier1Idr: cfg.tier1Idr,
      tier2Idr: cfg.tier2Idr,
      diamondRateIdr: cfg.diamondRateIdr,
    },
  };
}

/** Info publik untuk /api/status & control room (tanpa data pengguna). */
export function getCelebrationInfo(config = {}) {
  const cfg = normalizeCelebrationConfig(config);
  return {
    enabled: cfg.enabled,
    diamondRateIdr: cfg.diamondRateIdr,
    tier1Idr: cfg.tier1Idr,
    tier2Idr: cfg.tier2Idr,
    tier1Ms: cfg.tier1Ms,
    tier2Ms: cfg.tier2Ms,
    labels: { ...CELEBRATION_LABELS },
  };
}
