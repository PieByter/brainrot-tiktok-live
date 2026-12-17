# 🏙️ Kota Receh 3D — Overlay TikTok Live dengan Kota Hidup di Balik Gerbang

> Versi **3D** dari Kota Receh. Pak Mayor tetap galak di depan gerbang — tapi sekarang gerbangnya benar-benar 3D, dan di baliknya ada **kota yang hidup**: jalan berbatu, air mancur, rumah-rumah beratap warna-warni, menara jam, umbul-umbul, lampu jalan… plus **warga yang sudah diterima berjalan-jalan di dalam kota**. Sebelum gerbang dibuka, **Pak Mayor bicara dulu** — ia membacakan komentar penonton lalu balasannya sampai selesai dengan kamera zoom ke wajahnya dan mulut bergerak; baru setelah itu putusan diumumkan dan pintu terbuka. Ada juga **sistem VIP**: tamu istimewa mendapat balasan khusus, mahkota emas 3D, dan badge VIP. Langit dan suasananya **mengikuti jam asli komputer**: matahari terbit oranye saat subuh, terbenam saat senja, bulan & bintang saat malam.

Folder ini (`tiktok-live/v2-3d/`) adalah versi baru yang **terpisah** dari versi pertama di [`../v1-2d/`](../v1-2d/). Versi pertama tidak diubah. Keduanya bisa jalan bersamaan: versi 2D di port `3000`, versi 3D di port `3100`. Lihat [`../README.md`](../README.md) untuk daftar versi.

![Overlay 3D saat DITERIMA](docs/overlay-allow.png)

![Fase bicara: kamera zoom ke wajah Pak Mayor, mulut bergerak, pintu masih tertutup](docs/overlay-speaking.png)

![Warga yang sudah masuk berjalan-jalan di kota 3D — dua di antaranya VIP bermahkota](docs/overlay-town.png)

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
| Pak Mayor | SVG 2D | **Karakter 3D** (kepala, topi, kumis, selempang, stempel) dengan ekspresi & gerakan menilai / **bicara (close-up, mulut buka-tutup)** / senang / bosan / marah |
| Pengunjung | Paper-doll 2D | **Chibi 3D** berlari ke gerbang, menunggu selama Pak Mayor bicara, masuk kota saat allow, pulang saat reject, ditendang melayang saat ban |
| Efek | Konfeti DOM | Konfeti & koin 3D, kilau emas, asap, percikan, lampu sirine merah-biru, kamera bergetar, **zoom sinematik ke wajah Pak Mayor saat bicara** |
| Suara | TTS balasan saja | **Pak Mayor mengucapkan komentar penonton + balasannya** (`speech`) sampai selesai sebelum putusan muncul; pintu baru terbuka setelah suara selesai |
| VIP | — | **Sistem VIP**: toggle Mode VIP di control room, gift TikTok → VIP 15 menit, balasan khusus VIP, **mahkota emas + name tag `★`** di chibi 3D, chip/badge VIP di HUD, papan warga, dan riwayat |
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
2. **Tombol manual & Mode VIP** — **Izinkan / Tolak / Ban** langsung mengirim keputusan ke overlay tanpa AI. Isi **Balasan Pak Mayor** kalau mau balasan sendiri. Klik **Mode VIP** kalau pengunjung berikutnya adalah tamu istimewa (berlaku kalau hasilnya *Izinkan*; otomatis mati setelah dikirim).
3. **Preview Overlay 3D** — iframe di kanan menampilkan panggung 3D secara live. Nyalakan **Suara: On** untuk mendengar efek + TTS di control room (sinkron dengan preview); biarkan **Suara: Off** kalau OBS sudah mengambil audio overlay.
4. **Riwayat Keputusan** — mencatat keputusan terakhir (tersimpan di `data/state.json`), termasuk badge `★ VIP`.
5. **Reset data** — menghapus statistik, papan warga, hall of shame, riwayat, **dan semua warga 3D dari kota**.

### Yang terjadi di panggung 3D

- **Fase menilai (±0,75 dtk)** — kedua pintu kayu menutup dulu, Pak Mayor menoleh dan mengangkat alis, pengunjung 3D (bermahkota kalau VIP) berlari dari sisi kanan depan ke depan gerbang. HUD menampilkan *MENILAI…*.
- **Fase bicara (sampai suara selesai)** — kamera **zoom halus ke wajah Pak Mayor**, mulutnya buka-tutup mengikuti suku kata, kepala mengangguk, alis & tangan bergerak. TTS membacakan **komentar penonton lalu balasan Pak Mayor** (`speech`) sampai habis; pintu tetap tertutup rapat, stempel putusan belum muncul, dan HUD menampilkan indikator *PAK MAYOR BERBICARA…*.
  - Di OBS / overlay dengan audio aktif (`/overlay`), overlay menunggu audio benar-benar selesai (`ended` untuk MP3 server, `onend` untuk Web Speech; ada batas waktu pengaman).
  - Di preview tanpa audio (`?audio=0`), overlay memakai perkiraan durasi dari jumlah kata (`700 ms + 310 ms × kata`, dibatasi 1,5–14 dtk) supaya animasi & gerbang tetap sinkron.
  - Di control room dengan **Suara: On**, TTS dipicu pesan `kota-receh:speak` saat fase bicara dimulai; efek suara putusan dipicu terpisah lewat `kota-receh:reveal` setelah bicara selesai.
- **ALLOW (`DITERIMA!`)** — baru setelah Pak Mayor selesai bicara: ia melompat girang, melambai, dan mengangkat stempel; konfeti + koin meledak; **gerbang terbuka** dan pengunjung berlari melewati lengkungan, masuk ke plaza kota, lalu **resmi bergabung jadi warga yang berjalan mengelilingi air mancur**. Papan **Warga Kota** bertambah (badge `VIP` kalau VIP).
- **REJECT (`DITOLAK!`)** — setelah bicara selesai: Pak Mayor menggeleng lesu, **pintu tetap tertutup** (bergetar sedikit), pengunjung berbalik dan pulang ke kanan depan; debu beterbangan. Pintu baru terbuka lagi saat idle. Papan tidak berubah.
- **BAN (`DIBANNED!`)** — setelah bicara selesai: Pak Mayor marah (alis menukik, mulut menganga, uap keluar dari topi, tangan mengepal), lampu gerbang berkedip **merah-biru**, layar bergetar, pengunjung **terlempar berputar ke udara** di depan gerbang yang tetap tertutup, percikan & asap meledak. Nama masuk **Hall of Shame**.
- **Idle** — pintu gerbang terbuka kembali, Pak Mayor bernapas santai dan berkedip; warga yang sudah diterima terus berjalan mengelilingi air mancur; balon udara melayang, kincir angin berputar, umbul-umbul bergoyang, air mancur memercik.

Warga yang sudah masuk **disimpan di state** (`data/state.json`), jadi kalau overlay/OBS di-reload, mereka otomatis muncul lagi di kota. Kalau nanti ada warga yang di-ban atau tergusur dari 7 kursi Warga Kota, avatarnya hilang dari kota. Klik **Reset data** untuk mengosongkan kota.

---

## ⭐ Sistem VIP

VIP adalah **status tambahan untuk pengunjung yang diterima (`allow`)** — bukan keputusan keempat. `reject` dan `ban` tidak pernah menjadi VIP walaupun diminta.

**Cara mendapatkannya:**

1. **Mode VIP di control room** — klik tombol **Mode VIP** (di bawah kolom balasan). Keputusan berikutnya dari **Kirim ke AI** atau tombol manual akan membawa `vip: true`; kalau hasilnya *Izinkan*, pengunjung jadi VIP. Setelah terkirim, mode otomatis mati. Kalau hasilnya tolak/ban, flag diabaikan.
2. **Gift TikTok Live** — penonton yang mengirim **gift** otomatis dicatat sebagai VIP selama **15 menit** (butuh `TIKTOK_USERNAME` + konektor TikTok aktif). Control room menerima toast `★ @user mengirim gift … → otomatis VIP 15 menit!`. Kalau dalam 15 menit ia berkomentar dan diterima, keputusannya menjadi VIP. Daftar VIP sementara ini dikosongkan oleh **Reset data**.

**Yang didapat VIP:**

- **Balasan khusus** — aturan lokal memilih dari kumpulan balasan VIP yang menyebut tamu VIP; prompt Claude juga meminta menyambut tamu VIP dengan kata "VIP". Balasan tetap dibersihkan & maksimal 15 kata.
- **Di panggung 3D** — chibi pengunjung (sejak berlari ke gerbang) dan warga VIP memakai **mahkota emas** berpermata serta **name tag emas `★ @username`**; warga VIP tetap bermahkota setelah reload.
- **Di HUD** — chip `★ VIP` di samping sumber keputusan, bingkai avatar emas di kartu, badge `VIP` di papan **Warga Kota**, dan badge `★ VIP` di **Riwayat Keputusan** control room.
- **Tersimpan** — flag `vip` ikut tersimpan di `state.json` bersama warga/riwayat (hilang saat Reset data).

Untuk integrasi manual, kirim field opsional `vip: true` ke `POST /api/test/judge` atau `POST /api/test/manual`; payload `decision` akan memuat `vip: true/false`.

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
Sanitasi balasan (maks. 15 kata) ─► susun speech = komentar + balasan
        │
        ▼
Siapkan TTS Edge untuk speech (cache) ─► simpan state (+vip) ─► broadcast WebSocket /ws
        │
        ▼
Overlay 3D: review (pintu menutup) → speaking (zoom wajah, TTS sampai selesai) → reveal (stempel/SFX, allow buka gerbang) → idle
```

Tombol manual & form uji melewati AI dan antrean live, tetapi tetap memakai jalur TTS, state, dan WebSocket yang sama. Di control room, iframe preview mengirim pesan `kota-receh:speak` (mulai TTS) dan `kota-receh:reveal` (efek suara putusan) ke halaman induk supaya audio tetap sinkron dengan animasi.

---

## Struktur folder

```text
v2-3d/
├─ src/                     # backend (Express + ws + AI + TikTok + TTS)
│  ├─ server.js             # entry point, default port 3100
│  ├─ app.js                # API, WebSocket, orkestrasi keputusan
│  ├─ judge.js              # prefilter, Claude Haiku 5.5, aturan lokal, speech + VIP
│  ├─ tts.js                # Edge TTS + cache + circuit breaker (teks speech ≤ 520)
│  ├─ tiktok.js             # konektor TikTok Live: chat + gift (VIP) (opsional)
│  ├─ queue.js / store.js / text.js / config.js
├─ public/
│  ├─ index.html            # control room 3D
│  ├─ overlay.html          # canvas WebGL + HUD overlay
│  ├─ css/                  # overlay.css (HUD 3D), control.css, fonts.css
│  ├─ js/
│  │  ├─ scene3d.js         # ⭐ seluruh panggung Three.js: gerbang, kota, Pak Mayor, warga, efek
│  │  ├─ overlay.js         # WebSocket + HUD + orkestrasi fase review → speaking → reveal → idle
│  │  ├─ control.js         # form uji, Mode VIP, preview, riwayat, reset, salin URL
│  │  └─ audio.js           # SFX Web Audio + TTS speech (server/browser) + estimasi durasi
│  ├─ assets/               # font lokal (Bungee, Nunito) + favicon
│  └─ vendor/               # three.module.js, three.core.js, lisensi MIT Three.js
├─ test/                    # 38 tes backend (node --test)
├─ docs/                    # screenshot untuk README
├─ data/                    # dibuat otomatis: state.json + tts-cache/
├─ .env.example
└─ package.json
```

---

## Panggung 3D (`public/js/scene3d.js`)

Semua dibangun prosedural dengan geometri Three.js + tekstur canvas — **tanpa file model 3D atau aset gambar eksternal** (kecuali font).

- **Kamera**: perspektif FOV 35°, sedikit di kiri gerbang supaya Pak Mayor di kiri, gerbang di tengah-kanan, kota terlihat di balik lengkungan. Dua rig — **wide** (default) dan **close-up wajah Pak Mayor** — diblend mulus dengan `damp`; close-up aktif selama fase `speaking` (sedikit mendorong maju selama bicara). Ada napas kamera halus dan getaran saat reject/ban.
- **Gerbang**: blok batu berlubang lengkung (`ExtrudeGeometry`), trim batu, aksen emas, pilar, papan nama `KOTA RECEH` (tekstur canvas), dua menara sudut, tembok dengan battlement, dua lentera gantung yang bergoyang. Pintu kiri-kanan berengsel nyata: **menutup rapat saat fase menilai & bicara**, membuka keluar ~77° saat `allow` di fase reveal dan saat idle, tetap tertutup (bergetar sedikit) saat reject/ban, lalu terbuka lagi saat idle.
- **Kota di balik gerbang**:
  - Jalan berbatu + plaza bundar dengan **air mancur** (pancuran partikel + cahaya).
  - Deretan rumah 2 lantai di kiri-kanan jalan (atap pelana/limas, cerobong, jendela menyala, pintu, kanopi belang), rumah-rumah jauh di ujung jalan, dan **menara jam** yang mengintip di atas gerbang.
  - 4 lampu jalan, 3 baris umbul-umbul bergoyang, kerlip lampu kota, rumah-rumah di luar tembok kiri, pohon, **kincir angin berputar**, **balon udara** melayang, bulan, **matahari yang terbit/terbenam**, bintang, awan, perbukitan, dan titik cahaya kota jauh — semuanya mengikuti siklus waktu 24 jam.
- **Siklus waktu real-time**: keyframe 13 titik (malam, fajar, subuh, sunrise, pagi, siang, sore, golden hour, senja, dusk, malam) diinterpolasi dengan `smoothstep`; matahari bergerak di busur langit, bulan/bintang memudar, lampu mengikuti faktor `lamp`. Gradien langit hanya digambar ulang saat warna berubah, jadi hampir tanpa biaya GPU tambahan. Override lewat `?time=HH:MM` (dibaca di `overlay.js` → `scene3d.js`).
- **Pak Mayor 3D**: tubuh bulat, seragam navy, selempang merah bertulisan `MAYOR`, dasi kupu-kupu, lencana, topi dengan emblem bintang, kumis besar, stempel di tangan kiri. Mood: `idle`, `review`, `speaking`, `happy`, `bored`, `angry` — masing-masing menggerakkan kepala, alis, kelopak mata, mulut, lengan, lompatan, dan uap marah. Saat `speaking`, mulut khusus (`mouthTalk`) buka-tutup dengan tiga frekuensi campuran supaya terasa seperti suku kata, ditemani anggukan kepala, alis naik-turun, dan tangan bergestur.
- **Chibi 3D (pengunjung & warga)**: badan & topi kupluk sesuai warna avatar, wajah lucu, kaki-tangan berayun saat berjalan, label `@username` sebagai sprite. Chibi **VIP** memakai mahkota emas (torus + 5 ujung + permata) dan name tag berbingkai emas `★ @username`.
- **Warga kota**: setiap warga di `state.citizens` (maks. 7) punya avatar 3D sendiri yang berjalan mengelilingi air mancur dengan lintasan elips, kecepatan, dan fase sedikit berbeda. Saat pengunjung allow, ia berjalan masuk lewat lengkungan lalu dipromosikan menjadi warga di titik depan lintasan (`t = π/2`) sehingga transisinya mulus. Flag `vip` ikut dibawa ke warga (mahkota tetap ada setelah reload).
- **Efek**: konfeti & koin 3D (54 + 12 partikel), kilau emas, asap debu, percikan, sirine dua warna, flash gerbang, zoom kamera, getaran layar, pintu bergetar saat reject.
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
| `TTS_WAIT_MS` | `9000` | Batas waktu menyiapkan suara (komentar + balasan) sebelum keputusan tetap dikirim |
| `TIKTOK_USERNAME` | kosong | Username TikTok yang sedang live (tanpa `@`) |
| `TIKTOK_RETRY_MS` | `20000` | Jeda retry koneksi TikTok Live |

Catatan AI, TikTok, dan TTS sama dengan versi pertama:

- **Claude** default `claude-haiku-5-5`; tanpa API key / jika gagal → fallback aturan lokal. Balasan selalu divalidasi dan dibersihkan (maks. 15 kata).
- **TikTok Live** memakai `tiktok-live-connector` (tidak resmi, tanpa login). Akun harus sedang live. Error tampil di kartu status & dicoba ulang otomatis.
- **TTS Edge** menyiapkan audio **komentar penonton + balasan Pak Mayor** (`speech`) sebelum keputusan diumumkan, menyimpan cache di `data/tts-cache/`, dan memanaskan balasan statis di background. Teks TTS dibatasi 520 karakter; `speech` sendiri maksimal 500 karakter. Kalau gagal/lambat → fallback suara browser atau estimasi durasi. `TTS_ENGINE=browser` melewati server TTS sepenuhnya.
- **TikTok Live** juga mendengarkan event **gift** (lewat `WebcastEvent.GIFT`) untuk memberi VIP 15 menit; event chat tetap dinilai seperti biasa.
- Query params overlay: `?tts=0`, `?sfx=0`, `?audio=0` (mis. `/overlay?tts=0&sfx=0` untuk membisukan total). Tanpa audio, fase bicara memakai estimasi durasi kata; dengan audio, overlay menunggu suara selesai.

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
| `POST` | `/api/test/judge` | `{ "username", "comment", "vip"? }` → nilai lewat AI/filter |
| `POST` | `/api/test/manual` | `{ "username", "comment", "decision", "reply"?, "vip"? }` → keputusan manual |
| `POST` | `/api/reset` | Kosongkan statistik, papan, riwayat (dan warga 3D) |
| `GET` | `/api/tts?text=...&decision=allow\|reject\|ban` | Audio MP3 TTS (cached) |
| `WS` | `/ws` | Overlay & control room |

Perbedaan kecil: pesan `init` untuk overlay kini menyertakan `tts: { engine, voice, available }`, sehingga overlay tahu harus meminta `/api/tts` atau langsung memakai suara browser. Overlay juga mengekspos `window.__kota3d.debug()` untuk memeriksa jumlah warga (termasuk `vip`), posisi, status pintu (`doorsOpen`), mood Pak Mayor, fase bicara (`talking`, `camMode`, `camBlend`), waktu, dan draw call.

Payload `decision` sama seperti versi pertama, ditambah:

- `speech` — teks yang diucapkan Pak Mayor: `"<komentar penonton>. <balasan>"` (placeholder `(tidak memberikan alasan)` dilewati; maks. 500 karakter).
- `vip` — `true` hanya bila pengunjung diterima (`allow`) dan ditandai VIP.

Pesan WebSocket tambahan: `{ type: "vip", username, giftName, expiresAt }` dikirim ke control room saat gift TikTok diterima. Untuk integrasi kustom, cukup sambung ke `/ws`, kirim `hello` role `overlay`, lalu gambar sendiri karakter/animasi 3D-mu.

---

## Testing

```bash
npm test
```

38 tes backend (AI, prefilter, speech, VIP, store, antrean, API/WebSocket, TTS) lulus. Alur 3D juga diuji di browser headless (Chrome + GPU):

- **fase bicara**: `review` → `speaking` → `reveal` → `idle` teramati; saat `speaking` kamera `closeup` (`camBlend` → 1), `talking: true`, `mayorMood: 'speaking'`, pintu `doorsOpen: 0`, stempel belum muncul, indikator *PAK MAYOR BERBICARA…* tampil;
- **urutan gerbang**: reveal baru terjadi setelah durasi bicara selesai (selisih < 0,3 dtk dari estimasi); `allow` membuka gerbang di reveal, `reject`/`ban` tetap tertutup sampai idle;
- **allow → pengunjung masuk, dipromosikan jadi warga, berjalan di kota, tetap ada setelah reload**;
- **reject → pintu tetap tertutup saat reveal lalu terbuka lagi saat idle**;
- **ban → Pak Mayor marah, pintu tetap tertutup, warga yang di-ban hilang dari kota, pengunjung terlempar**;
- **reset → warga 3D hilang**;
- **VIP**: chip & bingkai emas di kartu, badge di papan warga, badge `★ VIP` di riwayat control room, mahkota 3D pada pengunjung & warga, status `vip` tersimpan setelah restart, dan `reject`/`ban` tidak pernah VIP walau diminta;
- **control room**: toggle **Mode VIP** aktif lalu otomatis mati setelah kirim; dengan **Suara: On**, pesan `kota-receh:speak` dikirim sebelum `kota-receh:reveal` dengan jeda sesuai durasi bicara (±5 dtk);
- **siklus waktu** → dicek pada 05:00 (subuh, matahari oranye), 05:45, 12:00 (siang), 17:30 (senja, matahari oranye), 18:15, dan 21:00 (malam); chip **Suasana kota** di control room mengganti preview, `Waktu asli` kembali ke jam komputer; allow/ban tetap berjalan normal saat subuh;
- TTS server (prefetch audio untuk `speech`) diuji lewat API test dengan TTS palsu; fallback Web Speech & estimasi durasi diuji di browser;
- tidak ada error di console.

---

## Troubleshooting

| Gejala | Penyebab umum | Solusi |
| --- | --- | --- |
| Layar 3D hitam / "Panggung 3D tidak tersedia" | WebGL 2 tidak aktif | Perbarui OBS/browser, aktifkan akselerasi hardware GPU, cek `chrome://gpu` |
| Panggung 3D terasa berat | GPU lemah / resolusi tinggi | Tutup aplikasi GPU berat lain; pastikan driver GPU terpasang; versi ini sudah memakai batching + bayangan statis + resolusi internal 0,85× |
| Suara tidak keluar di OBS | Audio belum diatur | Centang **Control audio via OBS**, cek mixer Audio OBS, cek volume Browser Source |
| Suara pertama lambat beberapa detik | Edge TTS sedang membuat audio baru | Normal; audio disimpan di cache `data/tts-cache/` dan dipanaskan otomatis saat server mulai |
| Warga tidak muncul setelah allow | Overlay belum menerima state / antrean belum selesai | Tunggu fase bicara + reveal + hold selesai (±10–20 dtk tergantung panjang teks); cek koneksi WS di control room |
| Gerbang tidak langsung terbuka setelah komentar | Pak Mayor harus selesai membaca komentar + balasan dulu | Normal; fase bicara berlangsung ±3–14 dtk (lebih lama untuk teks panjang), pintu baru terbuka saat `DITERIMA!` |
| Suara tidak terdengar tapi animasi jalan | Audio browser belum di-unlock atau TTS gagal | Di OBS centang **Control audio via OBS** (atau **Suara: On** di control room); di tab biasa klik halaman sekali; tanpa audio overlay memakai estimasi durasi |
| TikTok Live gagal terhubung | Akun tidak live / library tidak resmi terblokir | Pastikan live, cek pesan error di kartu **TikTok Live**, tunggu retry otomatis |
| Suasana tidak cocok dengan jam | Jam/zona waktu PC salah, atau URL overlay punya `?time=...` | Cek jam Windows, buka `/overlay` tanpa `time`, atau cek `window.__kota3d.debug().time` |
| Preview di control room beda dengan OBS | Chip **Suasana kota** di preview sedang memilih waktu lain (mis. Senja 17:30) | Klik **Waktu asli** di control room; chip tidak memengaruhi overlay OBS |

---

## Kredit & lisensi

- [Three.js](https://threejs.org/) r187 (MIT) — `public/vendor/THREE-LICENSE.txt`.
- Font **Bungee** & **Nunito** (SIL Open Font License) — dibundel lokal.
- [`tiktok-live-connector`](https://github.com/zerodytrash/TikTok-Live-Connector) (tidak resmi) dan [`msedge-tts`](https://www.npmjs.com/package/msedge-tts).
- Seluruh model 3D (Pak Mayor, gerbang, kota, warga, properti) dan tekstur dibuat prosedural di `public/js/scene3d.js`.
