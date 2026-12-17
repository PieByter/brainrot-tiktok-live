// Konektor TikTok Live (opsional). Membaca komentar live lewat tiktok-live-connector.
// Tidak pernah membuat server crash kalau paket belum terpasang atau akun sedang tidak live.

function formatError(error, username) {
  const name = error && typeof error === 'object' ? error.name ?? '' : '';
  let raw;
  if (typeof error === 'string') {
    raw = error;
  } else if (error && typeof error === 'object') {
    raw = error.message || error.error || error.reason || (() => {
      try {
        return JSON.stringify(error);
      } catch {
        return String(error);
      }
    })();
  } else {
    raw = String(error ?? 'Gagal terhubung ke TikTok Live.');
  }
  raw = String(raw || 'Gagal terhubung ke TikTok Live.');

  if (name === 'UserOfflineError' || /not live|offline|user is not live/i.test(raw)) {
    return `@${username} sedang tidak live.`;
  }
  if (name === 'InvalidUniqueIdError') {
    return `Username TikTok "@${username}" tidak valid.`;
  }
  return raw.replace(/\s+/g, ' ').slice(0, 220);
}

function firstPositive(...values) {
  for (const value of values) {
    const number = Number(value);
    if (Number.isFinite(number) && number > 0) return number;
  }
  return 0;
}

/**
 * Normalisasi event gift TikTok Live. Mengembalikan null untuk event tanpa user / gift dari streamer sendiri.
 * `repeatEnd === false` menandai update antara dalam combo (belum final); event final membawa repeatCount total.
 */
export function parseGiftEvent(data, streamerUsername = '') {
  const user = data?.user ?? {};
  const uniqueId = String(user.uniqueId || data?.uniqueId || '').trim();
  if (!uniqueId) return null;
  if (streamerUsername && uniqueId.toLowerCase() === String(streamerUsername).toLowerCase()) return null;

  const gift = data?.gift ?? {};
  const extended = data?.extendedGiftInfo ?? {};
  const details = data?.giftDetails ?? {};
  const giftName =
    String(
      data?.giftName ||
        gift?.name ||
        extended?.name ||
        details?.name ||
        extended?.giftName ||
        details?.giftName ||
        'hadiah',
    )
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 32) || 'hadiah';
  const giftId = String(data?.giftId ?? gift?.id ?? extended?.id ?? details?.id ?? '')
    .trim()
    .slice(0, 48);
  const repeatRaw = Math.floor(firstPositive(data?.repeatCount, 1));
  const repeatCount = Math.min(9999, Math.max(1, repeatRaw));
  const repeatEnd = data?.repeatEnd !== false && data?.repeat_end !== false;
  const diamondCount = Math.floor(
    firstPositive(
      data?.diamondCount,
      data?.diamond_count,
      gift?.diamondCount,
      gift?.diamond_count,
      extended?.diamondCount,
      extended?.diamond_count,
      details?.diamondCount,
      details?.diamond_count,
    ),
  );

  return {
    username: uniqueId,
    displayName: String(user.nickname || data?.nickname || uniqueId).trim().slice(0, 48),
    userId: String(user.userId || data?.userId || ''),
    giftId,
    giftName,
    repeatCount,
    repeatEnd,
    diamondCount,
  };
}

export function createTikTokService({ config, onChat, onGift, onStatusChange, logger = console }) {
  const status = {
    enabled: Boolean(config.tiktokUsername),
    connected: false,
    connecting: false,
    username: config.tiktokUsername || null,
    roomId: null,
    error: null,
    lastEventAt: null,
    eventsReceived: 0,
    retryAt: null,
  };

  let connection = null;
  let stopped = false;
  let starting = false;
  let retryTimer = null;
  let ChatEventName = null;
  let GiftEventName = null;
  let ConnectedEventName = null;
  let DisconnectedEventName = null;
  let ErrorEventName = null;
  const recentMessages = new Map();

  function snapshot() {
    return { ...status };
  }

  function update(patch) {
    Object.assign(status, patch);
    try {
      onStatusChange?.(snapshot());
    } catch (error) {
      logger.warn(`[tiktok] onStatusChange error: ${error.message}`);
    }
  }

  function scheduleRetry() {
    if (stopped || !status.enabled || retryTimer) return;
    const delay = config.tiktokRetryMs ?? 20000;
    update({ retryAt: Date.now() + delay });
    retryTimer = setTimeout(() => {
      retryTimer = null;
      connect();
    }, delay);
    retryTimer.unref?.();
  }

  function isDuplicate(messageId, username, comment) {
    const now = Date.now();
    if (messageId) {
      const key = `id:${messageId}`;
      if (recentMessages.has(key)) return true;
      recentMessages.set(key, now);
    }
    const key = `text:${String(username).toLowerCase()}:${String(comment).toLowerCase()}`;
    const lastSeen = recentMessages.get(key);
    if (lastSeen && now - lastSeen < 1800) return true;
    recentMessages.set(key, now);

    // Bersihkan cache sesekali supaya tidak tumbuh tanpa batas.
    if (recentMessages.size > 300) {
      for (const [entryKey, timestamp] of recentMessages) {
        if (now - timestamp > 10000) recentMessages.delete(entryKey);
      }
    }
    return false;
  }

  async function connect() {
    if (stopped || !status.enabled) return;
    if (status.connecting || status.connected) return;

    let mod;
    try {
      mod = await import('tiktok-live-connector');
    } catch (error) {
      update({
        enabled: true,
        connected: false,
        connecting: false,
        error: 'Paket "tiktok-live-connector" belum terpasang. Jalankan: npm install',
      });
      logger.warn(`[tiktok] Modul tidak tersedia: ${error.message}`);
      return;
    }

    const { TikTokLiveConnection, WebcastEvent } = mod;
    ChatEventName = WebcastEvent?.CHAT ?? 'chat';
    GiftEventName = WebcastEvent?.GIFT ?? 'gift';
    ConnectedEventName = WebcastEvent?.CONNECTED ?? 'connected';
    DisconnectedEventName = WebcastEvent?.DISCONNECTED ?? 'disconnected';
    ErrorEventName = WebcastEvent?.ERROR ?? 'error';

    update({ connecting: true, error: null, retryAt: null });

    try {
      connection = new TikTokLiveConnection(config.tiktokUsername, {
        processInitialData: false,
        // Supaya event gift membawa extendedGiftInfo (nama + diamond_count) untuk hitung nilai pesta sihir.
        enableExtendedGiftInfo: true,
      });

      connection.on(ChatEventName, (data) => {
        try {
          const user = data?.user ?? {};
          const uniqueId = String(user.uniqueId || data?.uniqueId || '').trim();
          const nickname = String(user.nickname || data?.nickname || uniqueId).trim();
          const comment = String(data?.comment ?? data?.content ?? '').trim();
          if (!comment) return;
          // Jangan nilai komentar streamer sendiri.
          if (uniqueId.toLowerCase() === config.tiktokUsername.toLowerCase()) return;

          const messageId = String(data?.common?.msgId || data?.msgId || data?.msgIdStr || '');
          if (isDuplicate(messageId, uniqueId || nickname, comment)) return;

          status.lastEventAt = Date.now();
          status.eventsReceived += 1;

          onChat?.({
            username: uniqueId || nickname || 'anonim',
            displayName: nickname,
            comment,
            userId: String(user.userId || data?.userId || ''),
          });
        } catch (error) {
          logger.warn(`[tiktok] Gagal membaca event chat: ${error.message}`);
        }
      });

      // Gift dari penonton â†’ VIP 15 menit + hitung nilai untuk Pesta Joget/Pesta Raya.
      connection.on(GiftEventName, (data) => {
        try {
          const gift = parseGiftEvent(data, config.tiktokUsername);
          if (!gift) return;
          status.lastEventAt = Date.now();
          // Update antara combo (repeatEnd=false) diabaikan; event final membawa total repeatCount.
          if (!gift.repeatEnd) return;
          onGift?.(gift);
        } catch (error) {
          logger.warn(`[tiktok] Gagal membaca event gift: ${error.message}`);
        }
      });

      connection.on(ConnectedEventName, () => {
        update({ connected: true, connecting: false, error: null, retryAt: null });
        logger.log(`[tiktok] Terhubung ke live @${config.tiktokUsername}.`);
      });

      connection.on(DisconnectedEventName, () => {
        if (stopped) return;
        update({ connected: false, connecting: false, error: 'Terputus dari TikTok Live. Mencoba lagiâ€¦' });
        scheduleRetry();
      });

      connection.on(ErrorEventName, (error) => {
        logger.warn(`[tiktok] Error koneksi: ${formatError(error, config.tiktokUsername)}`);
        if (!status.connected) {
          update({ error: formatError(error, config.tiktokUsername), connecting: false });
        }
      });

      const state = await connection.connect();
      update({
        connected: true,
        connecting: false,
        error: null,
        retryAt: null,
        roomId: state?.roomId ? String(state.roomId) : null,
      });
      logger.log(`[tiktok] Terhubung ke live @${config.tiktokUsername} (room ${state?.roomId ?? '?'}).`);
    } catch (error) {
      const message = formatError(error, config.tiktokUsername);
      logger.warn(`[tiktok] Gagal terhubung: ${message}`);
      update({ connected: false, connecting: false, error: message });
      try {
        await connection?.disconnect?.();
      } catch {
        // abaikan error saat membersihkan koneksi yang gagal
      }
      connection = null;
      scheduleRetry();
    }
  }

  async function start() {
    if (!status.enabled || starting || stopped) return;
    starting = true;
    await connect();
    starting = false;
  }

  async function stop() {
    stopped = true;
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
    try {
      await connection?.disconnect?.();
    } catch {
      // abaikan
    }
    connection = null;
    update({ connected: false, connecting: false, retryAt: null });
  }

  return { start, stop, snapshot, status };
}

