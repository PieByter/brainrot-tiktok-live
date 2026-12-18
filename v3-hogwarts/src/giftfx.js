// Efek gift kecil (< ambang pesta) supaya penonton yang memberi gift kecil/repeat cepat tetap terlihat.
// Kategori: bunga/hati → taburan bintang, petir → kilat langit, combo repeatCount ≥ 5 → hujan meteor,
// default → percikan warna Royal Champion.

export const GIFT_FX_COOLDOWN_MS = 1500;
export const COMBO_METEOR_MIN = 5;

export const GIFT_FX_META = {
  stars: { kind: 'stars', category: 'flower', label: 'taburan bintang', icon: '✨', color: '#ffd15c' },
  lightning: { kind: 'lightning', category: 'lightning', label: 'kilat langit', icon: '⚡', color: '#9bd7ff' },
  meteor: { kind: 'meteor', category: 'combo', label: 'hujan meteor', icon: '🌠', color: '#b07bff' },
  sparkle: { kind: 'sparkle', category: 'default', label: 'percikan Royal', icon: '👑', color: '#ffd15c' },
};

const FLOWER_HEART_PATTERN = /(bunga|mawar|hati|heart|love|rose|flower|tulip|matahari|sunflower|kiss|cium|peluk|hug|bouquet|buket)/i;
const LIGHTNING_PATTERN = /(petir|kilat|lightning|thunder|badai|storm|flash|geledek|halilintar)/i;

/**
 * Tentukan efek 3D untuk satu gift.
 * Mengembalikan null bila gift sudah memicu pesta (celebration tier) — pesta selalu prioritas.
 */
export function classifyGiftEffect({ giftName = '', repeatCount = 1, tier = null } = {}) {
  if (tier) return null;
  const repeat = Math.max(1, Math.floor(Number(repeatCount) || 1));
  if (repeat >= COMBO_METEOR_MIN) return { ...GIFT_FX_META.meteor };
  const name = String(giftName ?? '');
  if (FLOWER_HEART_PATTERN.test(name)) return { ...GIFT_FX_META.stars };
  if (LIGHTNING_PATTERN.test(name)) return { ...GIFT_FX_META.lightning };
  return { ...GIFT_FX_META.sparkle };
}

/** Buat objek efek siap broadcast (deskripsi untuk toast control room & HUD). */
export function buildGiftEffect({ id, username, giftName = 'hadiah', repeatCount = 1, tier = null, ts = Date.now() } = {}) {
  const cleanUser = String(username ?? '').trim().replace(/^@+/, '');
  if (!cleanUser) return null;
  const effect = classifyGiftEffect({ giftName, repeatCount, tier });
  if (!effect) return null;
  const cleanGift = String(giftName || 'hadiah').slice(0, 32);
  return {
    id: String(id || `giftfx-${ts}`),
    ...effect,
    username: cleanUser,
    giftName: cleanGift,
    repeatCount: Math.max(1, Math.floor(Number(repeatCount) || 1)),
    amountIdr: 0,
    description: `${effect.icon} @${cleanUser} kirim ${cleanGift} → ${effect.label} (+poin Royal)`,
    ts,
  };
}

/**
 * Gerbang cooldown per pengirim: maksimal 1 efek per `cooldownMs` (default 1,5 detik).
 * Gift tetap memberi Royal Champion + poin; hanya efek 3D-nya yang ditahan agar layar tidak banjir.
 */
export function createGiftEffectGate({ cooldownMs = GIFT_FX_COOLDOWN_MS, now = () => Date.now() } = {}) {
  const interval = Math.max(0, Math.floor(Number(cooldownMs) || 0));
  const lastAt = new Map();

  function allow(username) {
    const key = String(username ?? '').trim().replace(/^@+/, '').toLowerCase();
    if (!key) return false;
    const current = now();
    const previous = lastAt.get(key);
    if (previous !== undefined && current - previous < interval) return false;
    lastAt.set(key, current);
    if (lastAt.size > 400) {
      for (const [entryKey, timestamp] of lastAt) {
        if (current - timestamp > Math.max(interval * 8, 30000)) lastAt.delete(entryKey);
      }
    }
    return true;
  }

  function remaining(username) {
    const key = String(username ?? '').trim().replace(/^@+/, '').toLowerCase();
    const previous = lastAt.get(key);
    if (previous === undefined) return 0;
    return Math.max(0, interval - (now() - previous));
  }

  function reset() {
    lastAt.clear();
  }

  return { allow, remaining, reset, cooldownMs: interval };
}
