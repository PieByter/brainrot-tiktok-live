# 🏙️ Kota Receh 3D — Overlay TikTok Live dengan Kota Hidup di Balik Gerbang

> Versi **3D** dari Kota Receh. Pak Mayor tetap galak di depan gerbang — tapi sekarang gerbangnya benar-benar 3D, dan di baliknya ada **kota yang hidup**: jalan berbatu, air mancur, rumah-rumah beratap warna-warni, menara jam, umbul-umbul, lampu jalan… plus **warga yang sudah diterima berjalan-jalan di dalam kota**. Langit dan suasananya juga **mengikuti jam asli komputer**: matahari terbit oranye saat subuh, terbenam saat senja, bulan & bintang saat malam.

Folder ini (`tiktok-live/v2-3d/`) adalah versi baru yang **terpisah** dari versi pertama di [`../v1-2d/`](../v1-2d/). Versi pertama tidak diubah. Keduanya bisa jalan bersamaan: versi 2D di port `3000`, versi 3D di port `3100`. Lihat [`../README.md`](../README.md) untuk daftar versi.

![Overlay 3D saat DITERIMA](docs/overlay-allow.png)

![Warga yang sudah masuk berjalan-jalan di kota 3D](docs/overlay-town.png)

![Overlay 3D saat DIBANNED](docs/overlay-ban.png)

![Control room versi 3D](docs/control-room.png)

---

## Apa yang baru di versi 3D?

| Bagian | Versi pertama (2D) | Versi 3D (folder ini) |
| --- | --- | --- |
| Panggung | SVG/CSS datar | **Three.js WebGL** perspektif 3D (kamera hidup, bayangan, parallax) |
| Gerbang | Gambar gerbang + efek buka | Bangunan gerbang 3D dengan lengkungan batu, pilar, **pintu kayu 3D yang benar-benar membuka/menutup** |
| Di balik gerbang | Efek "portal" bercahaya | **Kota 3D utuh**: jalan kota, air mancur, deretan rumah dengan jendela menyala, menara jam, lampu jalan, umbul-umbul, balon udara, kincir angin, bukit & rumah jauh |
| Warga diterima | Hanya di papan "Warga Kota" | **Avatar 3D berjalan mengelilingi air mancur di dalam kota**, lengkap dengan name tag, tetap ada setelah overlay di-reload |
| Pak Mayor | SVG 2D | **Karakter 3D** (kepala, topi, kumis, selempang, stempel) dengan ekspresi & gerakan menilai / senang / bosan / marah |
| Pengunjung | Paper-doll 2D | **Chibi 3D** berlari ke gerbang, masuk kota saat allow, pulang saat reject, ditendang melayang saat ban |
| Efek | Konfeti DOM | Konfeti & koin 3D, kilau emas, asap, percikan, lampu sirine merah-biru, kamera bergetar, zoom sinematik |
| Waktu & langit | Latar malam statis | **Real-time 24 jam**: matahari terbit/terbenam oranye, bulan & bintang memudar pagi, lampu kota & jendela terang malam, langit/kabut/cahaya berubah mulus mengikuti jam komputer |
| Performa | Ringan | Static batching antar material, bayangan statis, resolusi internal 3D 0.85× (HUD tetap tajam), blob shadow untuk karakter |

Yang tetap sama: **control room**, **AI Claude + fallback aturan lokal**, **konektor TikTok Live**, **TTS Edge + fallback browser**, filter keamanan, antrean, penyimpanan state, dan format API/WebSocket.

---

## Mulai cepat

Prasyarat: **Node.js 20+** dan browser/OBS dengan **WebGL 2** (OBS versi modern dengan akselerasi GPU).

```powershell
cd D:\personal\tiktok-live\v2-3d
npm install
npm run dev        # atau: npm start
```

Buka:

| Halaman | URL | Keterangan |
| --- | --- | --- |
| Control Room 3D | `http://localhost:3100/` | Uji, preview 3D, pantau antrean & riwayat |
| Overlay OBS 3D | `http://localhost:3100/overlay` | Tempel ke Browser Source (1920×1080) |

> Ingin menjalankan versi pertama juga? Di folder `tiktok-live/v1-2d/` jalankan `npm start` (port `3000`). Tidak saling mengganggu.

Tanpa `.env`, semuanya langsung jalan: AI memakai aturan lokal, TikTok nonaktif, suara memakai Edge TTS (butuh internet saat suara baru pertama kali dibuat). Salin `.env.example` menjadi `.env` untuk mengatur Claude, TikTok, atau TTS.

---

## Cara pakai di control room

1. **Kirim komentar uji** — isi username + komentar (atau klik contoh cepat: *Kreatif*, *Generik*, *Spam*, *Tantang AI*), lalu klik **Kirim ke AI**.
2. **Tombol manual** — **Izinkan / Tolak / Ban** langsung mengirim keputusan ke overlay tanpa AI. Isi **Balasan Pak Mayor** kalau mau balasan sendiri.
3. **Preview Overlay 3D** — iframe di kanan menampilkan panggung 3D secara live. Nyalakan **Suara: On** untuk mendengar efek + TTS di control room (sinkron dengan preview); biarkan **Suara: Off** kalau OBS sudah mengambil audio overlay.
4. **Riwayat Keputusan** — mencatat keputusan terakhir (tersimpan di `data/state.json`).
5. **Reset data** — menghapus statistik, papan warga, hall of shame, riwayat, **dan semua warga 3D dari kota**.

### Yang terjadi di panggung 3D

- **Fase menilai (±0,9 dtk)** — Pak Mayor menoleh dan mengangkat alis, pintu gerbang terbuka, pengunjung 3D berlari dari sisi kanan depan ke depan gerbang.
- **ALLOW (`DITERIMA!`)** — Pak Mayor melompat girang, melambai, dan mengangkat stempel; konfeti + koin meledak dari gerbang; pengunjung berlari melewati lengkungan, masuk ke plaza kota, lalu **resmi bergabung jadi warga yang berjalan mengelilingi air mancur**. Papan **Warga Kota** bertambah.
- **REJECT (`DITOLAK!`)** — Pak Mayor menggeleng lesu, **kedua pintu kayu menutup** (kota tertutup sementara), pengunjung berbalik dan pulang ke kanan depan; debu beterbangan; pintu terbuka lagi setelah selesai. Papan tidak berubah.
- **BAN (`DIBANNED!`)** — Pak Mayor marah (alis menukik, mulut menganga, uap keluar dari topi, tangan mengepal), lampu gerbang berkedip **merah-biru**, layar bergetar, pengunjung **terlempar berputar ke udara**, percikan & asap meledak. Nama masuk **Hall of Shame**.
- **Idle** — Pak Mayor bernapas santai dan berkedip; warga yang sudah diterima terus berjalan mengelilingi air mancur; balon udara melayang, kincir angin berputar, umbul-umbul bergoyang, air mancur memercik.

Warga yang sudah masuk **disimpan di state** (`data/state.json`), jadi kalau overlay/OBS di-reload, mereka otomatis muncul lagi di kota. Kalau nanti ada warga yang di-ban atau tergusur dari 7 kursi Warga Kota, avatarnya hilang dari kota. Klik **Reset data** untuk mengosongkan kota.

---

## 🌅 Waktu & suasana kota (real-time)

Tidak perlu API atau `.env`: panggung 3D membaca **jam lokal komputer** (`new Date()`) terus-menerus dan menginterpolasi suasana sepanjang 24 jam.

| Subuh ±05:00 | Siang ±12:00 | Senja ±17:30 |
| --- | --- | --- |
| ![Subuh](docs/overlay-subuh.png) | ![Siang](docs/overlay-siang.png) | ![Senja](docs/overlay-senja.png) |

Yang berubah otomatis mengikuti jam:

- **Langit** — gradien 4 lapis (atas, tengah, horizon, bawah) digambar ulang halus: biru gelap berbintang → ungu/oranye fajar → oranye keemasan saat matahari terbit → biru cerah siang → keemasan sore → oranye-merah senja → malam berbintang.
- **Matahari** — piringan + inti + halo yang naik-terbenam di langit kiri. Warnanya **oranye menyala saat rendah** (subuh ±04:30–05:45 dan senja ±16:45–18:45), menguning terang saat tinggi di siang hari.
- **Bulan & bintang** — muncul saat malam, memudar saat fajar, hilang saat siang; titik cahaya kota jauh dan lampu kelap-kelip kota ikut meredup.
- **Cahaya dunia** — warna & kekuatan hemisphere light, directional key light (matahari/malam), fill light, kabut (`near`/`far`), eksposur, warna awan, serta kecerahan lantai kota diinterpolasi mulus.
- **Lampu buatan** — lampu gerbang, lentera, lampu jalan kota, lampu bollard, air mancur, aura gerbang, dan pijar jendela meredup siang dan menyala hangat saat malam/twilight. Saat ban, sirine merah-biru tetap menimpa warna lampu.

Fase yang dipakai di `debug().time.phase`: `subuh` (04:30–06:12), `pagi`, `siang`, `sore`, `senja` (±17:00–18:54), `malam`.

### Preview vs OBS

- **Di control room**: baris chip **Suasana kota** di atas preview — `Waktu asli`, `Subuh 05:00`, `Siang 12:00`, `Senja 17:30`, `Malam 21:00`. Chip ini **hanya mengganti preview** (iframe memuat `/overlay?preview=1&audio=0&time=05:00`), berguna untuk mengetes tampilan tanpa mengubah jam komputer.
- **Di OBS / TikTok LIVE Studio**: `/overlay` tanpa parameter selalu memakai **jam asli** mesin yang menjalankan OBS.
- **Mengunci waktu di overlay** (untuk dekorasi/tema atau syuting): tambahkan `?time=HH:MM`, misalnya:
  - `/overlay?time=05:00` → subuh oranye
  - `/overlay?time=12:00` → siang
  - `/overlay?time=17:30` → senja oranye
  - `/overlay?time=21:00` → malam
  - Desimal juga boleh: `?time=5.5`, atau `?time=auto` untuk kembali waktu asli.
- Zona waktu mengikuti pengaturan **Windows／sistem operasi** (WIB/WITA/WIT jika itu zona waktu PC-mu). Kalau jam PC salah, matahari juga ikut salah — betulkan jam sistem.

> Cek cepat: `window.__kota3d.debug().time` di console browser menampilkan `{ hours, clock, mode, phase, sunVisible, sunArc, lamp }`.

---

## Alur data

```text
Komentar TikTok Live
        │  tiktok-live-connector
        ▼
Antrean live (AI_INTERVAL_MS, default 3,5 dtk)
        │
        ▼
Filter lokal (kata kasar, spam/link, prompt injection) ──► BAN
        │ aman
        ▼
Claude API (JSON) ──gagal/kosong──► aturan lokal
        │
        ▼
Sanitasi balasan (maks. 15 kata) ─► siapkan TTS Edge (cache)
        │
        ▼
simpan state ─► broadcast WebSocket /ws
        │
        ▼
Overlay 3D: HUD + scene3d.js → WebGL → OBS / TikTok LIVE Studio
```

Tombol manual & form uji melewati AI dan antrean live, tetapi tetap memakai jalur TTS, state, dan WebSocket yang sama.

---

## Struktur folder

```text
v2-3d/
├─ src/                     # backend (Express + ws + AI + TikTok + TTS)
│  ├─ server.js             # entry point, default port 3100
│  ├─ app.js                # API, WebSocket, orkestrasi keputusan
│  ├─ judge.js              # prefilter, Claude Haiku 5.5, aturan lokal
│  ├─ tts.js                # Edge TTS + cache + circuit breaker
│  ├─ tiktok.js             # konektor TikTok Live (opsional)
│  ├─ queue.js / store.js / text.js / config.js
├─ public/
│  ├─ index.html            # control room 3D
│  ├─ overlay.html          # canvas WebGL + HUD overlay
│  ├─ css/                  # overlay.css (HUD 3D), control.css, fonts.css
│  ├─ js/
│  │  ├─ scene3d.js         # ⭐ seluruh panggung Three.js: gerbang, kota, Pak Mayor, warga, efek
│  │  ├─ overlay.js         # WebSocket + HUD + orkestrasi animasi
│  │  ├─ control.js         # form uji, preview, riwayat, reset, salin URL
│  │  └─ audio.js           # SFX Web Audio + TTS server/browser
│  ├─ assets/               # font lokal (Bungee, Nunito) + favicon
│  └─ vendor/               # three.module.js, three.core.js, lisensi MIT Three.js
├─ test/                    # 35 tes backend (node --test)
├─ docs/                    # screenshot untuk README
├─ data/                    # dibuat otomatis: state.json + tts-cache/
├─ .env.example
└─ package.json
```

---

## Panggung 3D (`public/js/scene3d.js`)

Semua dibangun prosedural dengan geometri Three.js + tekstur canvas — **tanpa file model 3D atau aset gambar eksternal** (kecuali font).

- **Kamera**: perspektif FOV 35°, sedikit di kiri gerbang supaya Pak Mayor di kiri, gerbang di tengah-kanan, kota terlihat di balik lengkungan. Ada napas kamera halus, sedikit zoom saat menilai/mengumumkan, dan getaran saat reject/ban.
- **Gerbang**: blok batu berlubang lengkung (`ExtrudeGeometry`), trim batu, aksen emas, pilar, papan nama `KOTA RECEH` (tekstur canvas), dua menara sudut, tembok dengan battlement, dua lentera gantung yang bergoyang. Pintu kiri-kanan berengsel nyata: membuka keluar ~77° dan menutup rapat saat reject.
- **Kota di balik gerbang**:
  - Jalan berbatu + plaza bundar dengan **air mancur** (pancuran partikel + cahaya).
  - Deretan rumah 2 lantai di kiri-kanan jalan (atap pelana/limas, cerobong, jendela menyala, pintu, kanopi belang), rumah-rumah jauh di ujung jalan, dan **menara jam** yang mengintip di atas gerbang.
  - 4 lampu jalan, 3 baris umbul-umbul bergoyang, kerlip lampu kota, rumah-rumah di luar tembok kiri, pohon, **kincir angin berputar**, **balon udara** melayang, bulan, **matahari yang terbit/terbenam**, bintang, awan, perbukitan, dan titik cahaya kota jauh — semuanya mengikuti siklus waktu 24 jam.
- **Siklus waktu real-time**: keyframe 13 titik (malam, fajar, subuh, sunrise, pagi, siang, sore, golden hour, senja, dusk, malam) diinterpolasi dengan `smoothstep`; matahari bergerak di busur langit, bulan/bintang memudar, lampu mengikuti faktor `lamp`. Gradien langit hanya digambar ulang saat warna berubah, jadi hampir tanpa biaya GPU tambahan. Override lewat `?time=HH:MM` (dibaca di `overlay.js` → `scene3d.js`).
- **Pak Mayor 3D**: tubuh bulat, seragam navy, selempang merah bertulisan `MAYOR`, dasi kupu-kupu, lencana, topi dengan emblem bintang, kumis besar, stempel di tangan kiri. Mood: `idle`, `review`, `happy`, `bored`, `angry` — masing-masing menggerakkan kepala, alis, kelopak mata, mulut, lengan, lompatan, dan uap marah.
- **Chibi 3D (pengunjung & warga)**: badan & topi kupluk sesuai warna avatar, wajah lucu, kaki-tangan berayun saat berjalan, label `@username` sebagai sprite.
- **Warga kota**: setiap warga di `state.citizens` (maks. 7) punya avatar 3D sendiri yang berjalan mengelilingi air mancur dengan lintasan elips, kecepatan, dan fase sedikit berbeda. Saat pengunjung allow, ia berjalan masuk lewat lengkungan lalu dipromosikan menjadi warga di titik depan lintasan (`t = π/2`) sehingga transisinya mulus.
- **Efek**: konfeti & koin 3D (54 + 12 partikel), kilau emas, asap debu, percikan, sirine dua warna, flash gerbang, zoom kamera, getaran layar.
- **Optimisasi**:
  - Semua mesh statis digabung per material (*static batching*) → draw call turun dari ~1.370 menjadi ~360–420.
  - Bayangan directional dihitung sekali (`shadowMap.autoUpdate = false`), karakter memakai blob shadow murah.
  - Resolusi internal 3D `0.85×` (preview `0.72×`), HUD tetap DOM 1920×1080 tajam.
  - Hanya 2 PointLight aktif (gerbang & tengah kota) + hemisphere + 2 directional.
  - Tekstur label & material chibi dibuang saat warga keluar overlay, jadi memori tidak bocor saat live berjam-jam.
  - Jika konteks WebGL hilang, overlay memuat ulang otomatis saat konteks dipulihkan.
  - Jika WebGL sama sekali tidak tersedia, HUD tetap tampil dan ada pesan "Panggung 3D tidak tersedia" (daripada layar rusak).

> Hasil ukur di mesin uji (GPU GT 710, Chrome headless): ~43 fps pada 1920×1080, hampir menyamai batas rAF lingkungan headless (~45 fps). Di GPU yang lebih modern akan lebih lancar.

---

## Konfigurasi `.env`

Sama seperti versi 2D (`../v1-2d/`), kecuali port default:

| Variabel | Default | Keterangan |
| --- | --- | --- |
| `PORT` | `3100` | Port server 3D (versi lama di `3000`) |
| `HOST` | `127.0.0.1` | Ubah ke `0.0.0.0` hanya jika perlu diakses dari perangkat lain di LAN |
| `ANTHROPIC_API_KEY` | kosong | Kosong = aturan lokal |
| `ANTHROPIC_MODEL` | `claude-haiku-5-5` | Model Claude; kode mengirim `effort: low` + thinking off untuk Haiku 5.5 |
| `AI_TIMEOUT_MS` | `12000` | Batas waktu Claude sebelum fallback |
| `AI_INTERVAL_MS` | `3500` | Jeda antar komentar live yang dinilai |
| `MAX_COMMENT_LENGTH` | `280` | Panjang komentar maksimal |
| `MAX_QUEUE_SIZE` | `20` | Kapasitas antrean live |
| `TTS_ENGINE` | `edge` | `edge` (Edge Read Aloud) atau `browser` (Web Speech API saja) |
| `TTS_VOICE` | `id-ID-ArdiNeural` | Suara Indonesia: `id-ID-ArdiNeural` / `id-ID-GadisNeural` |
| `TTS_WAIT_MS` | `7000` | Batas waktu menyiapkan suara sebelum keputusan tetap dikirim |
| `TIKTOK_USERNAME` | kosong | Username TikTok yang sedang live (tanpa `@`) |
| `TIKTOK_RETRY_MS` | `20000` | Jeda retry koneksi TikTok Live |

Catatan AI, TikTok, dan TTS sama dengan versi pertama:

- **Claude** default `claude-haiku-5-5`; tanpa API key / jika gagal → fallback aturan lokal. Balasan selalu divalidasi dan dibersihkan (maks. 15 kata).
- **TikTok Live** memakai `tiktok-live-connector` (tidak resmi, tanpa login). Akun harus sedang live. Error tampil di kartu status & dicoba ulang otomatis.
- **TTS Edge** menyiapkan audio sebelum keputusan diumumkan (agar suara sinkron dengan animasi), menyimpan cache di `data/tts-cache/`, dan memanaskan balasan statis di background. Kalau gagal/lambat → fallback suara browser. `TTS_ENGINE=browser` melewati server TTS sepenuhnya.
- Query params overlay: `?tts=0`, `?sfx=0`, `?audio=0` (mis. `/overlay?tts=0&sfx=0` untuk membisukan total).

---

## Pasang di OBS / TikTok LIVE Studio

1. Tambah **Browser Source** (OBS: *Sources → + → Browser*; TikTok LIVE Studio: *Sources → Browser*).
2. URL: `http://localhost:3100/overlay` (klik **Salin URL OBS** di control room).
3. Lebar **1920**, tinggi **1080**.
4. Centang **Control audio via OBS** agar suara Pak Mayor ikut ke mixer/recording.
5. Pastikan server (`npm run dev`) berjalan.

Tips:

- Butuh **WebGL 2**. OBS versi lama / mesin tanpa akselerasi GPU yang memadai bisa gagal menampilkan panggung 3D; perbarui OBS dan pastikan GPU tidak diblokir.
- Kalau membuka `/overlay` di tab browser biasa, klik sekali di halaman agar browser mengizinkan audio.
- Jangan menyalakan **Suara: On** di control room bersamaan dengan audio OBS yang sedang menangkap `/overlay`, supaya suara tidak dobel.

---

## API & WebSocket

Endpoint sama dengan versi pertama:

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| `GET` | `/api/status` | Status AI, TTS, TikTok, overlay, antrean, state |
| `POST` | `/api/test/judge` | `{ "username", "comment" }` → nilai lewat AI/filter |
| `POST` | `/api/test/manual` | `{ "username", "comment", "decision", "reply"? }` → keputusan manual |
| `POST` | `/api/reset` | Kosongkan statistik, papan, riwayat (dan warga 3D) |
| `GET` | `/api/tts?text=...&decision=allow\|reject\|ban` | Audio MP3 TTS (cached) |
| `WS` | `/ws` | Overlay & control room |

Perbedaan kecil: pesan `init` untuk overlay kini menyertakan `tts: { engine, voice, available }`, sehingga overlay tahu harus meminta `/api/tts` atau langsung memakai suara browser. Overlay juga mengekspos `window.__kota3d.debug()` untuk memeriksa jumlah warga, posisi, status pintu, mood Pak Mayor, dan draw call.

Payload `decision` sama seperti versi pertama. Untuk integrasi kustom, cukup sambung ke `/ws`, kirim `hello` role `overlay`, lalu gambar sendiri karakter/animasi 3D-mu.

---

## Testing

```bash
npm test
```

35 tes backend (AI, prefilter, store, antrean, API/WebSocket, TTS) lulus. Alur 3D juga diuji di browser headless (Chrome + GPU):

- allow → pengunjung masuk, dipromosikan jadi warga, berjalan di kota, tetap ada setelah reload;
- reject → pintu menutup lalu terbuka lagi saat idle;
- ban → Pak Mayor marah, warga yang di-ban hilang dari kota;
- reset → warga 3D hilang;
- **siklus waktu** → dicek pada 05:00 (subuh, matahari oranye), 05:45, 12:00 (siang), 17:30 (senja, matahari oranye), 18:15, dan 21:00 (malam); chip **Suasana kota** di control room mengganti preview, `Waktu asli` kembali ke jam komputer; allow/ban tetap berjalan normal saat subuh;
- TTS Edge memutar suara di preview control room dan overlay standalone;
- tidak ada error di console.

---

## Troubleshooting

| Gejala | Penyebab umum | Solusi |
| --- | --- | --- |
| Layar 3D hitam / "Panggung 3D tidak tersedia" | WebGL 2 tidak aktif | Perbarui OBS/browser, aktifkan akselerasi hardware GPU, cek `chrome://gpu` |
| Panggung 3D terasa berat | GPU lemah / resolusi tinggi | Tutup aplikasi GPU berat lain; pastikan driver GPU terpasang; versi ini sudah memakai batching + bayangan statis + resolusi internal 0,85× |
| Suara tidak keluar di OBS | Audio belum diatur | Centang **Control audio via OBS**, cek mixer Audio OBS, cek volume Browser Source |
| Suara pertama lambat beberapa detik | Edge TTS sedang membuat audio baru | Normal; audio disimpan di cache `data/tts-cache/` dan dipanaskan otomatis saat server mulai |
| Warga tidak muncul setelah allow | Overlay belum menerima state / antrean belum selesai | Tunggu animasi selesai (±4 dtk); cek koneksi WS di control room |
| TikTok Live gagal terhubung | Akun tidak live / library tidak resmi terblokir | Pastikan live, cek pesan error di kartu **TikTok Live**, tunggu retry otomatis |
| Suasana tidak cocok dengan jam | Jam/zona waktu PC salah, atau URL overlay punya `?time=...` | Cek jam Windows, buka `/overlay` tanpa `time`, atau cek `window.__kota3d.debug().time` |
| Preview di control room beda dengan OBS | Chip **Suasana kota** di preview sedang memilih waktu lain (mis. Senja 17:30) | Klik **Waktu asli** di control room; chip tidak memengaruhi overlay OBS |

---

## Kredit & lisensi

- [Three.js](https://threejs.org/) r187 (MIT) — `public/vendor/THREE-LICENSE.txt`.
- Font **Bungee** & **Nunito** (SIL Open Font License) — dibundel lokal.
- [`tiktok-live-connector`](https://github.com/zerodytrash/TikTok-Live-Connector) (tidak resmi) dan [`msedge-tts`](https://www.npmjs.com/package/msedge-tts).
- Seluruh model 3D (Pak Mayor, gerbang, kota, warga, properti) dan tekstur dibuat prosedural di `public/js/scene3d.js`.
