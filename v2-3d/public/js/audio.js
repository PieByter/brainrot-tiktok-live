// Efek suara sintetis (Web Audio API) + TTS.
// TTS memakai server /api/tts (Edge Read Aloud, suara Indonesia) lebih dulu;
// kalau server/TTS tidak tersedia, otomatis fallback ke Web Speech API browser.

/** Perkiraan durasi bicara (ms) untuk komentar + balasan; dipakai saat audio lokal dimatikan (preview). */
export function estimateSpeechMs(text) {
  const words = String(text ?? '').trim().split(/\s+/).filter(Boolean).length;
  return Math.min(14000, Math.max(1500, Math.round(700 + words * 310)));
}

function createNoiseBuffer(ctx) {
  const duration = 1;
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duration), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  return buffer;
}

export function createAudioKit({ sfx = true, tts = true, ttsPrefetch = tts, serverTts = true } = {}) {
  let ctx = null;
  let master = null;
  let noiseBuffer = null;
  let voices = [];
  let currentAudio = null;
  let currentAudioStop = null;
  let serverTtsEnabled = serverTts !== false;
  const serverTtsCache = new Map();

  function setServerTts(enabled) {
    serverTtsEnabled = enabled !== false;
  }

  function refreshVoices() {
    try {
      if ('speechSynthesis' in window) voices = window.speechSynthesis.getVoices() || [];
    } catch {
      voices = [];
    }
  }

  refreshVoices();
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
    } catch {
      // sebagian browser tidak mendukung addEventListener di speechSynthesis
    }
  }

  // ── Web Audio (SFX) ──────────────────────────────────────────────────────

  function ensureContext() {
    if (!sfx) return null;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!ctx) {
        ctx = new AudioCtx();
        master = ctx.createGain();
        master.gain.value = 0.55;
        master.connect(ctx.destination);
        noiseBuffer = createNoiseBuffer(ctx);
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    } catch {
      return null;
    }
  }

  function unlock() {
    ensureContext();
    refreshVoices();
  }

  function tone(freq, start, duration, { type = 'sine', gain = 0.2, slideTo = null, filterFreq = null, filterType = 'lowpass' } = {}) {
    const c = ensureContext();
    if (!c) return;
    const t0 = c.currentTime + start;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + duration);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + Math.min(0.025, duration * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    let tail = g;
    if (filterFreq) {
      const filter = c.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(filterFreq, t0);
      filter.Q.value = 0.8;
      g.connect(filter);
      tail = filter;
    }
    osc.connect(g);
    tail.connect(master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.04);
  }

  function noise(start, duration, { gain = 0.12, freq = 900, freqTo = null, q = 0.8, type = 'bandpass' } = {}) {
    const c = ensureContext();
    if (!c || !noiseBuffer) return;
    const t0 = c.currentTime + start;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;

    const filter = c.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(freq, t0);
    if (freqTo) filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqTo), t0 + duration);

    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + Math.min(0.03, duration * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t0);
    src.stop(t0 + duration + 0.05);
  }

  function whoosh() {
    noise(0, 0.42, { gain: 0.11, freq: 320, freqTo: 1700, q: 0.9 });
  }

  function playAllow() {
    // "Tum!" stempel mendarat
    tone(150, 0, 0.24, { type: 'sine', gain: 0.5, slideTo: 55 });
    noise(0, 0.09, { gain: 0.18, freq: 1100, freqTo: 280, type: 'lowpass' });
    // Fanfare kecil
    const notes = [
      [523.25, 0.08, 0.28],
      [659.25, 0.16, 0.28],
      [783.99, 0.24, 0.3],
      [1046.5, 0.34, 0.34],
      [1318.51, 0.46, 0.52],
    ];
    for (const [freq, start, dur] of notes) {
      tone(freq, start, dur, { type: 'triangle', gain: 0.16 });
      tone(freq * 2, start + 0.01, dur * 0.7, { type: 'sine', gain: 0.045 });
    }
    tone(1567.98, 0.62, 0.45, { type: 'sine', gain: 0.06 });
  }

  function playReject() {
    // "Dug" pintu menutup
    tone(115, 0, 0.26, { type: 'sine', gain: 0.42, slideTo: 48 });
    noise(0, 0.12, { gain: 0.14, freq: 700, freqTo: 180, type: 'lowpass' });
    // Womp womp sedih
    tone(196, 0.06, 0.24, { type: 'sawtooth', gain: 0.1, slideTo: 155, filterFreq: 620 });
    tone(155, 0.31, 0.42, { type: 'sawtooth', gain: 0.11, slideTo: 98, filterFreq: 560 });
  }

  function playBan() {
    // Benturan besar
    tone(105, 0, 0.32, { type: 'sine', gain: 0.55, slideTo: 42 });
    noise(0, 0.16, { gain: 0.22, freq: 950, freqTo: 180, type: 'lowpass' });
    // Sirine dua nada
    for (let i = 0; i < 4; i += 1) {
      const freq = i % 2 === 0 ? 880 : 622;
      tone(freq, 0.08 + i * 0.17, 0.16, { type: 'sawtooth', gain: 0.075, filterFreq: 1800 });
    }
    // Ledakan kecil saat "ditendang"
    noise(0.52, 0.34, { gain: 0.14, freq: 1600, freqTo: 240, q: 0.7 });
  }

  /**
   * Mainkan efek suara keputusan. `decision` = allow | reject | ban.
   */
  function playDecision(decision) {
    if (!sfx) return;
    if (decision === 'allow') playAllow();
    else if (decision === 'ban') playBan();
    else playReject();
  }

  // ── Text-to-Speech ───────────────────────────────────────────────────────

  function stopCurrentAudio() {
    const audio = currentAudio;
    const stop = currentAudioStop;
    currentAudio = null;
    currentAudioStop = null;
    if (stop) {
      try {
        stop();
      } catch {
        // abaikan
      }
    }
    if (audio) {
      try {
        audio.pause();
      } catch {
        // abaikan
      }
    }
  }

  function cancelSpeech() {
    stopCurrentAudio();
    try {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    } catch {
      // abaikan
    }
  }

  function ttsCacheKey(text, decision) {
    return `${decision}|${text}`;
  }

  /**
   * Mulai minta / menyiapkan audio TTS dari server lebih awal (mis. saat fase "menilai"),
   * supaya ketika tiba waktunya berbicara audio sudah siap.
   */
  function prefetch(text, decision = 'allow') {
    if (!ttsPrefetch || !serverTtsEnabled || !text) return null;
    return requestServerTts(text, decision);
  }

  function requestServerTts(text, decision) {
    if (!serverTtsEnabled) return Promise.resolve(null);
    const key = ttsCacheKey(text, decision);
    if (serverTtsCache.has(key)) return serverTtsCache.get(key);

    const url = `/api/tts?text=${encodeURIComponent(text)}&decision=${encodeURIComponent(decision)}`;
    const job = fetch(url, { method: 'GET' })
      .then(async (response) => {
        if (!response.ok) return null;
        const type = response.headers.get('content-type') || '';
        if (!type.includes('audio')) return null;
        const blob = await response.blob();
        if (!blob || blob.size === 0) return null;
        return URL.createObjectURL(blob);
      })
      .catch(() => null);

    serverTtsCache.set(key, job);
    if (serverTtsCache.size > 24) {
      const oldestKey = serverTtsCache.keys().next().value;
      serverTtsCache.delete(oldestKey);
    }
    return job;
  }

  async function playServerTts(text, decision, hooks = {}) {
    const job = requestServerTts(text, decision);
    // Jangan biarkan animasi menunggu terlalu lama; kalau server lambat, pakai suara browser.
    const timeout = new Promise((resolve) => setTimeout(() => resolve(undefined), 4000));
    const objectUrl = await Promise.race([job, timeout]);
    if (!objectUrl) return false;

    return new Promise((resolve) => {
      try {
        stopCurrentAudio();
        const audio = new Audio(objectUrl);
        currentAudio = audio;
        let settled = false;
        let rafId = 0;
        let durationReported = false;
        const reportDuration = () => {
          if (durationReported) return;
          const d = Number(audio.duration);
          if (Number.isFinite(d) && d > 0) {
            durationReported = true;
            hooks.onDuration?.(d * 1000);
          }
        };
        const tick = () => {
          if (settled) return;
          const d = Number(audio.duration);
          if (Number.isFinite(d) && d > 0) {
            reportDuration();
            hooks.onProgress?.(Math.max(0, Math.min(1, audio.currentTime / d)));
          }
          rafId = requestAnimationFrame(tick);
        };
        const finish = (ok) => {
          if (settled) return;
          settled = true;
          if (rafId) cancelAnimationFrame(rafId);
          if (currentAudio === audio) {
            currentAudio = null;
            currentAudioStop = null;
          }
          if (ok) {
            reportDuration();
            hooks.onProgress?.(1);
          }
          resolve(ok);
        };
        currentAudioStop = () => finish(false);
        audio.addEventListener('loadedmetadata', reportDuration);
        audio.addEventListener('ended', () => finish(true), { once: true });
        audio.addEventListener('error', () => finish(false), { once: true });
        audio.volume = 1;
        const playPromise = audio.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise
            .then(() => {
              if (settled) return;
              reportDuration();
              hooks.onProgress?.(0);
              tick();
            })
            .catch(() => finish(false));
        } else {
          tick();
        }
      } catch {
        resolve(false);
      }
    });
  }

  function pickVoice() {
    if (!voices.length) refreshVoices();
    const indonesian = voices.filter((voice) => /^id([-_]|$)/i.test(voice.lang || '') || /indonesia/i.test(voice.name || ''));
    return (
      indonesian.find((voice) => /natural|neural|google/i.test(voice.name || '')) ||
      indonesian.find((voice) => /gadis|ardi/i.test(voice.name || '')) ||
      indonesian[0] ||
      null
    );
  }

  /**
   * Fallback Web Speech API. Promise selesai saat ucapan benar-benar berakhir (atau gagal/ditolak).
   * Hook `onBoundary(charIndex)` meneruskan posisi kata yang sedang diucapkan (bila browser mendukung).
   */
  function speakBrowser(text, decision = 'allow', hooks = {}) {
    return new Promise((resolve) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        resolve(false);
        return;
      }
      let settled = false;
      let timer = null;
      let startCheck = null;
      const finish = (ok) => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        if (startCheck) clearTimeout(startCheck);
        resolve(ok);
      };
      try {
        const utterance = new SpeechSynthesisUtterance(String(text));
        const voice = pickVoice();
        if (voice) utterance.voice = voice;
        utterance.lang = voice?.lang || 'id-ID';
        utterance.rate = 1.04;
        utterance.pitch = decision === 'ban' ? 1.16 : decision === 'allow' ? 1.06 : 0.93;
        utterance.volume = 1;
        utterance.onboundary = (event) => {
          const charIndex = Number(event?.charIndex);
          if (Number.isFinite(charIndex) && charIndex >= 0) {
            hooks.onBoundary?.(charIndex, Number(event?.charLength) || 0);
          }
        };
        utterance.onend = () => {
          hooks.onProgress?.(1);
          finish(true);
        };
        utterance.onerror = () => finish(false);
        window.speechSynthesis.speak(utterance);
        timer = setTimeout(() => {
          try {
            window.speechSynthesis.cancel();
          } catch {
            // abaikan
          }
          finish(false);
        }, estimateSpeechMs(text) + 2500);
        // Browser tanpa voice / OBS CEF yang memblokir TTS tidak memicu event apa pun.
        startCheck = setTimeout(() => {
          try {
            if (!window.speechSynthesis.speaking && !window.speechSynthesis.pending) finish(false);
          } catch {
            finish(false);
          }
        }, 400);
      } catch {
        finish(false);
      }
    });
  }

  /**
   * Ucapkan satu kalimat lengkap (komentar penonton + balasan Pak Mayor).
   * Resolve `true` kalau suara benar-benar diputar sampai selesai, `false` kalau TTS nonaktif/gagal.
   * Hook opsional: `onProgress(fraction 0..1)`, `onDuration(ms)`, `onBoundary(charIndex)`
   * dipakai overlay untuk memunculkan teks per kata mengikuti ucapan Pak Mayor.
   */
  async function speakSpeech(text, decision = 'allow', hooks = {}) {
    if (!tts || !text) return false;
    cancelSpeech();
    const played = await playServerTts(text, decision, hooks);
    if (played) return true;
    return speakBrowser(text, decision, hooks);
  }

  /**
   * Musik pesta sintetis (Web Audio): drum, bass, dan melodi ceria selama durasi pesta.
   * Dipanggil saat event `party` tiba (Pesta Joget / Pesta Raya).
   */
  function playParty(tier = 'joget', durationMs = 9000) {
    if (!sfx) return false;
    const c = ensureContext();
    if (!c) return false;
    const total = Math.min(20000, Math.max(2000, Number(durationMs) || 9000)) / 1000;
    const isMega = tier === 'pesta';
    const beat = isMega ? 0.36 : 0.4;
    const intro = isMega ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98] : [523.25, 659.25, 783.99, 1046.5];
    intro.forEach((freq, i) => {
      tone(freq, i * 0.07, 0.22, { type: 'triangle', gain: 0.13 });
      tone(freq * 2, i * 0.07, 0.14, { type: 'sine', gain: 0.035 });
    });
    const melody = isMega
      ? [523.25, 659.25, 783.99, 1046.5, 880, 783.99, 659.25, 783.99, 1046.5, 1318.51, 1174.66, 1046.5, 880, 783.99, 659.25, 783.99]
      : [523.25, 659.25, 783.99, 880, 783.99, 659.25, 523.25, 659.25];
    const bass = isMega ? [130.81, 146.83, 164.81, 196] : [130.81, 164.81, 196, 164.81];
    const startAt = 0.36;
    const steps = Math.floor((total - startAt) / beat);
    for (let i = 0; i < steps; i += 1) {
      const t = startAt + i * beat;
      // Kick di ketukan, snare di ketukan 2 & 4, hi-hat di off-beat.
      if (i % 2 === 0) tone(125, t, 0.16, { type: 'sine', gain: 0.28, slideTo: 48 });
      if (i % 4 === 1 || i % 4 === 3) noise(t, 0.07, { gain: 0.09, freq: 1900, freqTo: 1100, q: 0.7, type: 'highpass' });
      noise(t + beat * 0.5, 0.035, { gain: 0.04, freq: 6500, q: 0.9, type: 'highpass' });
      if (i % 2 === 0) {
        const bassFreq = bass[Math.floor(i / 2) % bass.length];
        tone(bassFreq, t, beat * 0.86, { type: 'triangle', gain: 0.15, filterFreq: 520 });
      }
      const note = melody[i % melody.length];
      tone(note, t, beat * 0.6, { type: 'square', gain: 0.04, filterFreq: 1650 });
      tone(note * 2, t + beat * 0.5, beat * 0.3, { type: 'triangle', gain: 0.03 });
    }
    // Akor penutup ceria.
    const endAt = startAt + steps * beat;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      tone(freq, endAt + i * 0.035, 0.55, { type: 'triangle', gain: 0.09 });
    });
    return true;
  }

  return {
    unlock,
    setServerTts,
    whoosh,
    playDecision,
    playAllow,
    playReject,
    playBan,
    playParty,
    speakSpeech,
    cancelSpeech,
    prefetch,
    estimateSpeechMs,
  };
}
