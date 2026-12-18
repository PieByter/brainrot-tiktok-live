// Efek suara sintetis (Web Audio API) + TTS untuk Hogwarts 3D.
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

const TEAM_ARPEGGIOS = {
  gryffindor: [392.0, 523.25, 659.25, 783.99, 1046.5],
  hufflepuff: [440.0, 554.37, 659.25, 880.0, 1108.73],
  slytherin: [329.63, 415.3, 493.88, 659.25, 830.61],
  ravenclaw: [392.0, 493.88, 587.33, 783.99, 987.77],
  royal: [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98],
  death: [220.0, 261.63, 311.13, 369.99, 440.0, 523.25],
};

export function createAudioKit({
  sfx = true,
  tts = true,
  ttsPrefetch = tts,
  serverTts = true,
  record = false,
  monitor = true,
  browserTts = true,
} = {}) {
  let ctx = null;
  let master = null;
  let ttsGain = null;
  let recordDest = null;
  let noiseBuffer = null;
  let voices = [];
  let currentAudio = null;
  let currentAudioStop = null;
  let serverTtsEnabled = serverTts !== false;
  const serverTtsCache = new Map();
  // `record` = bus audio terpisah untuk klip (WebAudio MediaStreamDestination) meski monitor dimatikan.
  const audioBusEnabled = () => Boolean(sfx || record);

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

  function ensureRecordDest() {
    if (recordDest || !ctx) return recordDest;
    try {
      recordDest = ctx.createMediaStreamDestination();
      master.connect(recordDest);
      if (ttsGain) ttsGain.connect(recordDest);
    } catch {
      recordDest = null;
    }
    return recordDest;
  }

  function ensureContext() {
    if (!audioBusEnabled()) return null;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!ctx) {
        ctx = new AudioCtx();
        master = ctx.createGain();
        master.gain.value = 0.55;
        ttsGain = ctx.createGain();
        ttsGain.gain.value = 1;
        if (monitor) {
          master.connect(ctx.destination);
          ttsGain.connect(ctx.destination);
        }
        if (record) ensureRecordDest();
        noiseBuffer = createNoiseBuffer(ctx);
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    } catch {
      return null;
    }
  }

  /** Stream audio (SFX + TTS server) untuk digabung ke rekaman klip; null bila WebAudio tidak tersedia. */
  function getRecordStream() {
    if (!sfx && !record) return null;
    const c = ensureContext();
    if (!c) return null;
    const dest = ensureRecordDest();
    return dest ? dest.stream : null;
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
    noise(0, 0.42, { gain: 0.1, freq: 300, freqTo: 1900, q: 0.9 });
    tone(720, 0, 0.3, { type: 'sine', gain: 0.035, slideTo: 1240 });
  }

  function playAllow(team = 'gryffindor') {
    const notes = TEAM_ARPEGGIOS[team] || TEAM_ARPEGGIOS.gryffindor;
    const isRoyal = team === 'royal';
    const isDark = team === 'death';
    // "Poof" sihir saat Sorting Hat memilih.
    noise(0, 0.28, { gain: 0.12, freq: 420, freqTo: 2600, q: 0.8 });
    tone(170, 0, 0.2, { type: 'sine', gain: 0.3, slideTo: 70 });
    notes.forEach((freq, i) => {
      const start = 0.09 + i * (isRoyal ? 0.075 : 0.085);
      tone(freq, start, 0.36, { type: 'triangle', gain: isDark ? 0.14 : 0.16 });
      tone(freq * 2, start + 0.012, 0.24, { type: 'sine', gain: 0.045 });
      if (i === notes.length - 1) tone(freq * 1.5, start + 0.13, 0.55, { type: 'sine', gain: 0.055 });
    });
    if (isRoyal) {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => tone(freq, 0.58 + i * 0.07, 0.42, { type: 'triangle', gain: 0.085 }));
      tone(2093, 0.88, 0.55, { type: 'sine', gain: 0.05 });
    } else if (isDark) {
      tone(110, 0.12, 0.72, { type: 'sawtooth', gain: 0.07, slideTo: 82.41, filterFreq: 520 });
      tone(1244.5, 0.58, 0.4, { type: 'sine', gain: 0.035, slideTo: 622.25 });
    } else {
      tone(1567.98, 0.58, 0.42, { type: 'sine', gain: 0.05 });
    }
  }

  function playReject() {
    // Gong rendah + harpa sedih menurun.
    tone(130, 0, 0.34, { type: 'sine', gain: 0.42, slideTo: 62 });
    noise(0, 0.14, { gain: 0.11, freq: 720, freqTo: 180, type: 'lowpass' });
    [392, 349.23, 293.66, 246.94].forEach((freq, i) => {
      tone(freq, 0.1 + i * 0.16, 0.34, { type: 'triangle', gain: 0.1, filterFreq: 900 });
    });
  }

  function playBan() {
    // Guntur petir + mantra gelap.
    noise(0, 0.45, { gain: 0.24, freq: 1300, freqTo: 120, q: 0.6, type: 'lowpass' });
    tone(96, 0, 0.42, { type: 'sine', gain: 0.5, slideTo: 38 });
    tone(233.08, 0.08, 0.36, { type: 'sawtooth', gain: 0.09, slideTo: 116.54, filterFreq: 700 });
    tone(311.13, 0.26, 0.34, { type: 'sawtooth', gain: 0.08, slideTo: 155.56, filterFreq: 650 });
    [0, 1, 2, 3].forEach((i) => tone(1320 - i * 140, 0.45 + i * 0.1, 0.12, { type: 'square', gain: 0.04, filterFreq: 1900 }));
    noise(0.62, 0.32, { gain: 0.16, freq: 1800, freqTo: 220, q: 0.7 });
  }

  /** Mainkan efek suara keputusan. `decision` = allow | reject | ban; `team` menentukan arpeggio allow. */
  function playDecision(decision, team = null) {
    if (!audioBusEnabled()) return;
    if (decision === 'allow') playAllow(team || 'gryffindor');
    else if (decision === 'ban') playBan();
    else playReject();
  }

  // ── Efek suara fitur engagement (gift kecil, duel, patronus) ─────────────
  function playGiftEffect(kind = 'sparkle') {
    if (!audioBusEnabled()) return;
    if (kind === 'stars') {
      [1318.51, 1567.98, 2093.0, 2637.02].forEach((freq, i) => tone(freq, i * 0.06, 0.34, { type: 'sine', gain: 0.055 }));
      noise(0, 0.22, { gain: 0.045, freq: 5200, q: 0.9, type: 'highpass' });
      return;
    }
    if (kind === 'lightning') {
      noise(0, 0.32, { gain: 0.2, freq: 1800, freqTo: 160, q: 0.55, type: 'lowpass' });
      tone(148, 0, 0.26, { type: 'sawtooth', gain: 0.11, slideTo: 62, filterFreq: 600 });
      tone(1568, 0.02, 0.12, { type: 'square', gain: 0.03, filterFreq: 1900 });
      return;
    }
    if (kind === 'meteor') {
      noise(0, 0.62, { gain: 0.12, freq: 2600, freqTo: 320, q: 0.8 });
      [1046.5, 880.0, 739.99, 587.33].forEach((freq, i) => tone(freq, i * 0.07, 0.36, { type: 'triangle', gain: 0.055 }));
      return;
    }
    [783.99, 987.77, 1318.51, 1567.98].forEach((freq, i) => tone(freq, i * 0.05, 0.3, { type: 'triangle', gain: 0.06 }));
  }

  function playDuelStart() {
    if (!audioBusEnabled()) return;
    noise(0, 0.28, { gain: 0.14, freq: 480, freqTo: 2400, q: 0.8 });
    [196.0, 246.94, 293.66].forEach((freq, i) => tone(freq, 0.05 + i * 0.08, 0.3, { type: 'sawtooth', gain: 0.07, filterFreq: 900 }));
    tone(587.33, 0.32, 0.4, { type: 'triangle', gain: 0.09 });
    tone(880.0, 0.4, 0.45, { type: 'triangle', gain: 0.07 });
  }

  function playDuelWin() {
    if (!audioBusEnabled()) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      tone(freq, i * 0.085, 0.42, { type: 'triangle', gain: 0.12 });
      tone(freq * 2, i * 0.085 + 0.012, 0.26, { type: 'sine', gain: 0.04 });
    });
    [523.25, 659.25, 783.99, 1046.5].forEach((freq) => tone(freq, 0.42, 0.7, { type: 'sine', gain: 0.05 }));
    noise(0.42, 0.35, { gain: 0.05, freq: 5200, q: 0.9, type: 'highpass' });
  }

  function playPatronus() {
    if (!audioBusEnabled()) return;
    [523.25, 783.99, 1046.5, 1567.98].forEach((freq, i) => {
      tone(freq, i * 0.07, 0.9, { type: 'sine', gain: 0.055 });
      tone(freq * 1.5, i * 0.07 + 0.04, 0.7, { type: 'triangle', gain: 0.022 });
    });
    noise(0, 0.5, { gain: 0.04, freq: 4200, q: 0.7, type: 'highpass' });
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

  /** Mulai minta / menyiapkan audio TTS dari server lebih awal (mis. saat fase "menilai"). */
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
        // Rute audio TTS lewat WebAudio (monitor + bus rekaman klip) bila konteks tersedia.
        const routeCtx = ensureContext();
        let routed = false;
        if (routeCtx && ttsGain) {
          try {
            const source = routeCtx.createMediaElementSource(audio);
            source.connect(ttsGain);
            routed = true;
          } catch {
            routed = false;
          }
        }
        if (!routed && !monitor) {
          // Mode senyap tanpa WebAudio: jangan putar suara yang tidak bisa direkam.
          currentAudio = null;
          currentAudioStop = null;
          resolve(false);
          return;
        }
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
        utterance.rate = 1.02;
        utterance.pitch = decision === 'ban' ? 1.12 : decision === 'allow' ? 1.04 : 0.9;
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
   * Ucapkan satu kalimat lengkap (komentar penonton + balasan Kepala Hogwarts).
   * Resolve `true` kalau suara benar-benar diputar sampai selesai.
   */
  async function speakSpeech(text, decision = 'allow', hooks = {}) {
    if (!tts || !text) return false;
    cancelSpeech();
    const played = await playServerTts(text, decision, hooks);
    if (played) return true;
    if (!browserTts) return false;
    return speakBrowser(text, decision, hooks);
  }

  /**
   * Musik pesta sintetis (Web Audio):
   * - spell (Pesta Sihir): arpeggio lonceng sihir ceria dengan ketukan ringan.
   * - ball (Royal Ball): waltz anggun 3/4 dengan harpa, selo, dan kilau lonceng.
   */
  function playCelebration(tier = 'spell', durationMs = 9000) {
    if (!audioBusEnabled()) return false;
    const c = ensureContext();
    if (!c) return false;
    const total = Math.min(22000, Math.max(2000, Number(durationMs) || 9000)) / 1000;
    const isBall = tier === 'ball';

    if (isBall) {
      const beat = 0.46;
      const melody = [523.25, 659.25, 783.99, 880.0, 1046.5, 880.0, 783.99, 659.25, 698.46, 880.0, 1046.5, 1174.66, 1046.5, 880.0, 783.99, 659.25];
      const chords = [
        [261.63, 329.63, 392.0],
        [293.66, 349.23, 440.0],
        [329.63, 392.0, 493.88],
        [349.23, 440.0, 523.25],
      ];
      const intro = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      intro.forEach((freq, i) => {
        tone(freq, i * 0.09, 0.42, { type: 'triangle', gain: 0.11 });
        tone(freq * 2, i * 0.09 + 0.01, 0.26, { type: 'sine', gain: 0.04 });
      });
      const startAt = 0.5;
      const bars = Math.floor((total - startAt) / (beat * 3));
      for (let bar = 0; bar < bars; bar += 1) {
        const t0 = startAt + bar * beat * 3;
        const chord = chords[bar % chords.length];
        // Bass waltz: ketukan 1 dalam, 2 & 3 ringan.
        tone(chord[0] / 2, t0, beat * 1.5, { type: 'triangle', gain: 0.16, filterFreq: 460 });
        tone(chord[0], t0 + beat, beat * 0.75, { type: 'triangle', gain: 0.07, filterFreq: 700 });
        tone(chord[1], t0 + beat * 2, beat * 0.75, { type: 'triangle', gain: 0.07, filterFreq: 700 });
        for (let step = 0; step < 3; step += 1) {
          const idx = bar * 3 + step;
          const note = melody[idx % melody.length];
          tone(note, t0 + step * beat, beat * 0.86, { type: 'sine', gain: 0.095 });
          tone(note * 2, t0 + step * beat + 0.012, beat * 0.5, { type: 'triangle', gain: 0.03 });
          if (step === 0) {
            chord.forEach((freq, ci) => tone(freq, t0 + ci * 0.02, beat * 2.6, { type: 'sine', gain: 0.032 }));
          }
          if (idx % 6 === 0) tone(2093, t0 + step * beat + beat * 0.5, 0.4, { type: 'sine', gain: 0.035 });
        }
      }
      const endAt = startAt + bars * beat * 3;
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => tone(freq, endAt + i * 0.04, 0.75, { type: 'triangle', gain: 0.08 }));
      return true;
    }

    // Pesta Sihir: ceria, lincah, penuh lonceng.
    const beat = 0.36;
    const melody = [659.25, 783.99, 1046.5, 987.77, 880.0, 783.99, 880.0, 1046.5, 783.99, 987.77, 1174.66, 1046.5, 880.0, 783.99, 659.25, 783.99];
    const bass = [130.81, 164.81, 196.0, 146.83];
    const intro = [659.25, 783.99, 987.77, 1318.51];
    intro.forEach((freq, i) => {
      tone(freq, i * 0.065, 0.24, { type: 'triangle', gain: 0.11 });
      tone(freq * 2, i * 0.065 + 0.01, 0.16, { type: 'sine', gain: 0.04 });
    });
    const startAt = 0.34;
    const steps = Math.min(120, Math.floor((total - startAt) / beat));
    for (let i = 0; i < steps; i += 1) {
      const t = startAt + i * beat;
      if (i % 4 === 0) tone(118, t, 0.16, { type: 'sine', gain: 0.22, slideTo: 52 });
      if (i % 4 === 2) noise(t, 0.05, { gain: 0.045, freq: 5200, q: 0.9, type: 'highpass' });
      if (i % 2 === 0) tone(bass[Math.floor(i / 2) % bass.length], t, beat * 0.82, { type: 'triangle', gain: 0.13, filterFreq: 520 });
      const note = melody[i % melody.length];
      tone(note, t, beat * 0.58, { type: 'triangle', gain: 0.085 });
      tone(note * 2, t + beat * 0.5, beat * 0.3, { type: 'sine', gain: 0.042 });
      if (i % 8 === 0) tone(2093, t + beat * 0.25, 0.32, { type: 'sine', gain: 0.04 });
    }
    const endAt = startAt + steps * beat;
    [659.25, 783.99, 1046.5, 1318.51].forEach((freq, i) => tone(freq, endAt + i * 0.035, 0.55, { type: 'triangle', gain: 0.085 }));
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
    playCelebration,
    playGiftEffect,
    playDuelStart,
    playDuelWin,
    playPatronus,
    speakSpeech,
    cancelSpeech,
    prefetch,
    estimateSpeechMs,
    getRecordStream,
  };
}
