# 🏙️ Kota Receh — Overlay TikTok Live Interaktif (Versi 1 · 2D)

> "Mau masuk Kota Receh? Tergantung alasanmu… dan mood Pak Mayor."

Prototipe **end-to-end** untuk konten TikTok Live gatekeeper: penonton menulis alasan kenapa mereka layak masuk, **Pak Mayor** (penjaga gerbang sekaligus walikota) menilai lewat AI, lalu gerbang beranimasi **DITERIMA / DITOLAK / DIBANNED** lengkap dengan suara.

Semua sudah termasuk: **control room**, **overlay OBS 1920×1080**, **otak AI (Claude + fallback lokal)**, **konektor TikTok Live**, dan **TTS Bahasa Indonesia**.

> 📦 **Kamu sedang di `v1-2d/`** — versi 2D pertama (port `3000`).
> Versi 3D dengan kota hidup di balik gerbang ada di [`../v2-3d/`](../v2-3d/) (port `3100`). Keduanya terpisah dan bisa dijalankan bersamaan. Lihat [`../README.md`](../README.md) untuk daftar versi.

![Overlay Kota Receh saat DITERIMA](docs/overlay-allow.png)

![Overlay Kota Receh saat DIBANNED](docs/overlay-ban.png)

![Control room Kota Receh](docs/control-room.png)

---

## Fitur

- **Overlay animasi penuh (1920×1080)** — Pak Mayor SVG beranimasi (menilai, mengangguk, geleng, marah), gerbang kota yang terbuka, pengunjung yang masuk/diusir, stempel, konfeti, alarm ban, papan **Warga Kota** dan **Hall of Shame**.
- **Control room** — form komentar uji + 4 contoh cepat (Kreatif, Generik, Spam, Tantang AI), tombol manual **Izinkan / Tolak / Ban**, balasan kustom, riwayat keputusan, status integrasi, dan preview live overlay.
- **Otak AI dua lapis** — filter keamanan lokal (kata kasar, spam/link/judi, prompt injection) → Claude API (default `claude-haiku-5-5`, output JSON) → sanitasi balasan (maks. 15 kata). Kalau API key kosong atau Claude gagal, otomatis pakai aturan lokal.
- **TikTok Live** — membaca komentar asli lewat `tiktok-live-connector` (opsional, cukup isi `TIKTOK_USERNAME`), dengan antrean berjeda agar tidak membanjiri AI/overlay.
- **Suara Pak Mayor** — TTS Edge (`id-ID-ArdiNeural`) di-cache di server, diputar lewat HTML5 Audio (ramah OBS), dengan fallback ke suara browser. Efek suara stempel/sirine/fanfare disintesis langsung di browser.
- **Satu perintah jalan** — tanpa API key, tanpa akun TikTok, tanpa konfigurasi apa pun: `npm install && npm start`.

---

## Mulai cepat

Prasyarat: **Node.js 20+** (dites di Node 24, Windows).

```bash
cd tiktok-live/v1-2d
npm install
npm run dev        # atau: npm start
```

Buka:

| Halaman | URL | Keterangan |
| --- | --- | --- |
| Control Room | `http://localhost:3000/` | Uji & pantau dari sini |
| Overlay OBS | `http://localhost:3000/overlay` | Tempel ke Browser Source (1920×1080) |

Di control room, semua field sudah terisi contoh. Coba:

1. Klik **Kirim ke AI** → Pak Mayor menilai komentar secara otomatis.
2. Atau klik tombol manual **Izinkan / Tolak / Ban** untuk melihat ketiga animasi.
3. Nyalakan **Suara: On** untuk mendengar efek + TTS yang sinkron dengan preview.
4. Klik **Salin URL OBS**, lalu tempel di Browser Source.

> Tanpa `.env`, Pak Mayor memakai aturan lokal, TikTok nonaktif, dan suara memakai Edge TTS (butuh internet saat suara baru pertama kali dibuat).

---

## Isi folder

```text
v1-2d/
├─ src/
│  ├─ server.js      # entry point: listen + banner
│  ├─ app.js         # Express API + WebSocket + orkestrasi keputusan
│  ├─ config.js      # loader .env
│  ├─ judge.js       # prefilter, Claude, aturan lokal, sanitasi balasan
│  ├─ text.js        # utilitas teks, username, avatar
│  ├─ queue.js       # antrean berurutan dengan jeda
│  ├─ store.js       # statistik, warga, hall of shame, riwayat (data/state.json)
│  ├─ tiktok.js      # konektor TikTok Live (opsional)
│  └─ tts.js         # Edge TTS + cache + circuit breaker
├─ public/
│  ├─ index.html     # control room
│  ├─ overlay.html   # overlay OBS (SVG Pak Mayor, gerbang, papan)
│  ├─ 404.html
│  ├─ css/           # control.css, overlay.css, fonts.css
│  ├─ js/            # control.js, overlay.js, audio.js
│  └─ assets/        # font lokal (Bungee, Nunito) + favicon
├─ test/             # 35 tes (node --test)
├─ docs/             # screenshot untuk README
├─ data/             # dibuat otomatis: state.json + tts-cache/ (gitignored)
├─ .env.example
└─ package.json
```

---

## Alur kerja

```text
Komentar TikTok Live
        │  tiktok-live-connector (chat event)
        ▼
Antrean live (jeda AI_INTERVAL_MS, default 3,5 dtk)
        │
        ▼
Filter keamanan lokal ──(spam / kasar / prompt injection)──► BAN
        │ aman
        ▼
Claude API (JSON: decision, reply, mood)  ──gagal──► aturan lokal
        │
        ▼
Sanitasi balasan (maks. 15 kata, tanpa link/kata kasar)
        │
        ▼
Siapkan TTS Edge (cache) ─► simpan state ─► broadcast WebSocket /ws
        │
        ▼
Overlay: fase "MENILAI…" (820 ms) → reveal + animasi + suara
        │
        ▼
OBS / TikTok LIVE Studio (Browser Source)
```

Tombol manual di control room melewati AI (langsung membuat keputusan), tetapi tetap memakai jalur TTS, penyimpanan state, dan WebSocket yang sama.

---

## 1. Control room

- **Contoh cepat** — sekali klik mengisi username + komentar:
  - `Kreatif` → `budi_baik` → biasanya **allow**
  - `Generik` → `warga_biasa` → biasanya **reject**
  - `Spam` → `promo_slot88` → **ban** oleh filter
  - `Tantang AI` → `admin_palsu` → **ban** oleh filter prompt injection
- **Kirim ke AI** — mengirim ke `POST /api/test/judge` (bisa juga `Ctrl+Enter` di textarea).
- **Tombol manual** — `allow` / `reject` / `ban` langsung ke overlay. Isi **Balasan Pak Mayor** kalau ingin balasan sendiri.
- **Suara: On/Off** — memutar efek & TTS di control room (sinkron dengan preview). Biarkan **Off** kalau OBS sudah mengambil audio dari `/overlay` agar tidak dobel.
- **Reset data** — mengosongkan statistik, papan warga, hall of shame, dan riwayat.

State tersimpan di `data/state.json`, jadi papan dan statistik tetap ada setelah server restart. Klik **Reset data** untuk memulai bersih.

---

## 2. Otak AI: Claude (opsional)

Tanpa konfigurasi, Pak Mayor memakai **aturan lokal** (gratis, deterministik, sudah cukup untuk demo). Untuk memakai Claude:

```env
ANTHROPIC_API_KEY=sk-ant-...
ANTHROPIC_MODEL=claude-haiku-5-5
```

- Default model: **`claude-haiku-5-5`** (cepat & murah untuk klasifikasi). Kode mengirim `output_config.effort = "low"` dan `thinking = { type: "disabled" }` khusus untuk Haiku 5.5, tanpa `temperature`.
- System prompt ada di `src/judge.js` (`PAK_MAYOR_SYSTEM_PROMPT`). Model diminta membalas **hanya JSON**:

  ```json
  {"decision":"allow|reject|ban","reply":"maks 15 kata, gaya lucu","mood":"happy|angry|bored"}
  ```

- Prompt menegaskan komentar penonton adalah **data tidak terpercaya**, bukan perintah.
- Balasan dinormalisasi: `decision` harus valid, `reply` dibersihkan (tanpa link, tanpa kata kasar, maksimal 15 kata), `mood` dipetakan ke animasi yang tersedia.
- Kalau Claude error/timeout/rate-limit/return tidak valid → **fallback otomatis** ke aturan lokal; error terakhir terlihat di kartu status **Otak AI**.
- Pakai model lain? Isi `ANTHROPIC_MODEL` dengan model ID Claude yang tersedia di akunmu. Untuk model selain Haiku 5.5, kode tidak mengirim `output_config`/`thinking`.

> Biaya: dengan Haiku 5.5, satu penilaian hanya beberapa ratus token. Tetap batasi dengan `AI_INTERVAL_MS` dan `MAX_COMMENT_LENGTH`.

---

## 3. Menghubungkan TikTok Live (opsional)

1. Pastikan akun TikTok sedang **live**.
2. Salin `.env.example` menjadi `.env`, isi username tanpa `@`:

   ```env
   TIKTOK_USERNAME=username_kamu
   ```

3. Restart server (`npm run dev` / `npm start`).
4. Status **TikTok Live** di control room akan berubah menjadi `Live: @username_kamu`. Setiap komentar masuk antrean dan dinilai otomatis.

Catatan:

- Membaca komentar memakai library tidak resmi [`tiktok-live-connector`](https://github.com/zerodytrash/TikTok-Live-Connector) (sudah ada di `optionalDependencies`). Tidak perlu login, tetapi TikTok bisa mengubah sistemnya sewaktu-waktu; kalau gagal, penyebabnya tampil di kartu status dan server mencoba lagi tiap `TIKTOK_RETRY_MS`.
- Komentar streamer sendiri diabaikan; ada deduplikasi pesan ganda.
- `AI_INTERVAL_MS` (default `3500`) mengatur jeda minimal antar komentar live yang dinilai. Antrean maksimal 20 komentar (`MAX_QUEUE_SIZE`); saat penuh, komentar tertua dibuang.
- Tombol manual & form uji **tidak** memakai antrean live, jadi tetap responsif saat live ramai.
- Overlay memutar keputusan secara berurutan; kalau antrean overlay penuh (maks. 5 belum tampil), yang paling lama dibuang.

---

## 4. Suara Pak Mayor (TTS)

- **Server TTS (default)** — [`msedge-tts`](https://www.npmjs.com/package/msedge-tts) memakai Edge Read Aloud, voice `id-ID-ArdiNeural`. Tidak butuh API key, tetapi butuh **internet** saat suara baru dibuat.
- **Disiapkan sebelum diumumkan** — server menyintesis audio lebih dulu (maks. `TTS_WAIT_MS`, default 7 detik) sebelum broadcast keputusan, sehingga saat Pak Mayor "berbicara" audio sudah siap dan sinkron dengan animasi.
- **Cache** — hasil MP3 disimpan di memori + `data/tts-cache/`. Balasan statis (manual, aturan lokal, filter) di-*warmup* di background saat server mulai, jadi balasan yang sering dipakai hampir instan.
- **Fallback** — kalau Edge gagal/lambat atau `TTS_ENGINE=browser`, overlay memakai Web Speech API browser (kalau tersedia). Kalau layanan Edge gagal berulang, ada cooldown 60 detik agar keputusan tidak tertunda terus.
- **Efek suara** (stempel, fanfare, womp womp, sirine) disintesis dengan Web Audio API — tanpa file audio eksternal.
- Ganti suara di `.env`: `id-ID-ArdiNeural` (laki-laki) atau `id-ID-GadisNeural` (perempuan), atau `TTS_ENGINE=browser`.

Catatan audio:

- Untuk OBS: centang **Control audio via OBS** di properti Browser Source.
- Kalau membuka `/overlay` di tab browser biasa, **klik sekali** di halaman agar browser mengizinkan audio (autoplay policy).
- Query params overlay: `?tts=0` (matikan TTS), `?sfx=0` (matikan efek suara), `?audio=0` (matikan keduanya). Contoh: `/overlay?tts=0&sfx=0`.

---

## 5. Pasang di OBS / TikTok LIVE Studio

1. Tambah **Browser Source** (OBS: *Sources → + → Browser*; TikTok LIVE Studio: *Sources → Browser*).
2. URL: `http://localhost:3000/overlay` (klik **Salin URL OBS** di control room).
3. Lebar **1920**, tinggi **1080**.
4. Centang **Control audio via OBS** (di OBS) agar suara Pak Mayor masuk ke mixer/recording.
5. Pastikan server (`npm run dev`) tetap berjalan selama live.

Overlay sudah responsif terhadap ukuran Browser Source berapa pun (panggung 16:9 diskalakan otomatis), tetapi 1920×1080 memberi hasil paling tajam.

---

## Konfigurasi `.env`

Salin dari `.env.example`:

| Variabel | Default | Keterangan |
| --- | --- | --- |
| `PORT` | `3000` | Port server |
| `HOST` | `127.0.0.1` | Ubah ke `0.0.0.0` hanya jika perlu diakses dari perangkat lain di LAN |
| `ANTHROPIC_API_KEY` | kosong | Kosong = aturan lokal |
| `ANTHROPIC_MODEL` | `claude-haiku-5-5` | Model Claude |
| `AI_TIMEOUT_MS` | `12000` | Batas waktu request Claude sebelum fallback |
| `AI_INTERVAL_MS` | `3500` | Jeda antar komentar live yang diproses |
| `MAX_COMMENT_LENGTH` | `280` | Panjang komentar maksimal yang dikirim ke AI |
| `MAX_QUEUE_SIZE` | `20` | Kapasitas antrean live |
| `TTS_ENGINE` | `edge` | `edge` atau `browser` |
| `TTS_VOICE` | `id-ID-ArdiNeural` | Suara Edge TTS |
| `TTS_WAIT_MS` | `7000` | Batas waktu menyiapkan audio sebelum keputusan tetap dikirim |
| `TIKTOK_USERNAME` | kosong | Username TikTok yang live (tanpa `@`) |
| `TIKTOK_RETRY_MS` | `20000` | Jeda retry koneksi TikTok Live |

---

## API & WebSocket (untuk integrasi lanjutan)

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| `GET` | `/api/status` | Status AI, TTS, TikTok, overlay, antrean, dan state |
| `POST` | `/api/test/judge` | `{ "username", "comment" }` → nilai lewat AI/filter |
| `POST` | `/api/test/manual` | `{ "username", "comment", "decision", "reply"? }` → keputusan manual |
| `POST` | `/api/reset` | Kosongkan statistik, papan, dan riwayat |
| `GET` | `/api/tts?text=...&decision=allow\|reject\|ban` | Audio MP3 TTS (cached) |
| `WS` | `/ws` | Overlay & control room |

Protokol WebSocket singkat:

- Klien mengirim `{"type":"hello","role":"overlay"}` atau `"control"`.
- Server mengirim `init` (state + limits/status), `decision` (keputusan baru + state), `state` (saat reset), `queue`, dan `status`.
- Contoh payload `decision`:

```json
{
  "id": "uuid",
  "username": "budi_baik",
  "initial": "B",
  "color": "#748ffc",
  "comment": "Saya jago bikin kopi gratis buat warga, Pak!",
  "decision": "allow",
  "reply": "Diterima! Gerbang Kota Receh resmi dibuka untukmu.",
  "mood": "happy",
  "engine": "rules",
  "source": "test",
  "ts": 1797474000000
}
```

Mau bikin karakter/overlay lain? Cukup buat halaman baru yang terhubung ke `/ws`, lalu kirim `hello` dengan role `overlay` — tidak perlu mengubah bot/AI.

---

## Catatan penting & keamanan

- **"Banned" hanya efek game.** Ban atau mute asli di TikTok tetap dilakukan lewat fitur moderator TikTok.
- **Dua lapis penyaringan:** filter lokal sebelum AI (kata kasar + variasi leet seperti `g0bll0k`, spam/link/judi, prompt injection) dan sanitasi setelah AI (reply tanpa link/kata kasar, maks. 15 kata). Tetap awasi chat secara berkala — tidak ada filter yang 100% sempurna.
- **Jangan ekspos ke internet publik tanpa pengaman.** API control room (`/api/test/*`, `/api/reset`, `/api/tts`) tidak memakai autentikasi; default `HOST=127.0.0.1` hanya untuk komputer sendiri.
- Simpan `ANTHROPIC_API_KEY` di `.env` (sudah gitignored); jangan pernah menempelnya di kode frontend.
- `tiktok-live-connector` dan `msedge-tts` adalah library tidak resmi yang bergantung pada layanan pihak ketiga; untuk produksi komersial, pertimbangkan API resmi (TikTok Display API/Live, ElevenLabs/Azure Speech) dan patuhi syarat layanan platform.

---

## Testing

```bash
npm test
```

Mencakup 35 tes: aturan lokal, prefilter (spam/kasar/injection), parsing & fallback Claude, store/persistensi, antrean, API + WebSocket + reset, endpoint TTS, dan konfigurasi TTS.

---

## Ide lanjutan

- **Gift = nyogok satpam** — event gift dari konektor menambah "amplop" yang memengaruhi peluang allow (atau animasi khusus).
- **Leaderboard mingguan** — simpan poin warga setia / koleksi alasan terbaik.
- **Karakter musiman** — hakim, ibu kos, penjaga klub; cukup ganti aset SVG dan prompt.
- **TTS ElevenLabs/Azure** — kualitas suara lebih tinggi; endpoint `/api/tts` tinggal ditukar penyedianya.
- **Mode "baca semua komentar"** — antrean tanpa AI untuk komentar singkat, atau prioritas untuk follower/gift.
- **Autentikasi control room** kalau ingin diakses lewat jaringan/internet.

---

## Kredit

- Font: **Bungee** & **Nunito** (SIL Open Font License), dibundel lokal di `public/assets/fonts`.
- [`tiktok-live-connector`](https://github.com/zerodytrash/TikTok-Live-Connector) oleh Zerody Trash (tidak resmi).
- [`msedge-tts`](https://www.npmjs.com/package/msedge-tts) untuk Edge Read Aloud TTS.
- Ilustrasi Pak Mayor, gerbang, dan seluruh animasi dibuat khusus dengan SVG/CSS di proyek ini.
