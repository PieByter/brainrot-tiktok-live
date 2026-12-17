# 🏙️ Kota Receh 3D — Overlay TikTok Live dengan Kota Hidup di Balik Gerbang

> Versi **3D** dari Kota Receh. Pak Mayor tetap galak di depan gerbang — tapi sekarang gerbangnya benar-benar 3D, dan di baliknya ada **kota yang hidup**: jalan berbatu, air mancur, rumah-rumah beratap warna-warni, menara jam, umbul-umbul, lampu jalan… plus **warga yang sudah diterima berjalan-jalan di dalam kota**. Sebelum gerbang dibuka, **Pak Mayor bicara dulu** — ia membacakan komentar penonton lalu balasannya sampai selesai dengan kamera zoom ke wajahnya dan mulut bergerak; baru setelah itu putusan diumumkan dan pintu terbuka. Ada juga **sistem VIP** (balasan khusus, mahkota emas di chibi — termasuk pengirim gift/pesta — dan badge) serta **dua pesta gift yang berbeda**: **Pesta Joget** (gift ≥ Rp 50.000 — cukup joget di tempat) dan **Pesta Raya** (gift ≥ Rp 100.000 — panggung khusus dengan Pak Mayor berkacamata hitam di tengah, dikelilingi warga kota yang joget memutar). Pesta selalu prioritas: kalau Pak Mayor sedang bicara, ucapannya langsung dipotong, lalu setelah pesta selesai semuanya kembali halus ke gerbang. Langit dan suasananya **mengikuti jam asli komputer**: matahari terbit oranye saat subuh, terbenam saat senja, dan saat malam langit dipenuhi **bintang yang kelap-kelip** bersama bulan. Saat **musim Natal** (1 Desember–6 Januari, otomatis; bisa dipaksa lewat `?theme=christmas`), suasananya otomatis **malam Natal (20:30)**: **salju turun di seluruh panggung**, **tumpukan salju menutupi atap-atap kota & gerbang**, **Pak Mayor berkostum Sinterklas** lengkap dengan **topi melengkung ber-pom-pom** serta **kumis & jenggot putih lebat**, ditemani **rusa (reindeer) yang idle beranimasi** di sampingnya, **pohon Natal + tumpukan kado**, dan **lampu hias warna-warni yang berkelap-kelip di atas pintu masuk**.

Folder ini (`tiktok-live/v2-3d/`) adalah versi baru yang **terpisah** dari versi pertama di [`../v1-2d/`](../v1-2d/). Versi pertama tidak diubah. Keduanya bisa jalan bersamaan: versi 2D di port `3000`, versi 3D di port `3100`. Lihat [`../README.md`](../README.md) untuk daftar versi.

![Overlay 3D saat DITERIMA](docs/overlay-allow.png)

![Tema Natal: malam Natal, salju turun, tumpukan salju di atap, Pak Mayor Sinterklas (topi melengkung, kumis & jenggot putih), rusa di sampingnya, pohon Natal + kado, dan lampu hias kelap-kelip di atas pintu masuk](docs/overlay-christmas.png)

![Fase bicara: kamera zoom ke wajah Pak Mayor, mulut bergerak, teks ngobrol muncul per kata, pintu masih tertutup](docs/overlay-speaking.png)

![Pesta Joget: Pak Mayor, warga, dan tamu VIP bermahkota joget di tempat (tanpa panggung)](docs/overlay-party-joget.png)

![Pesta Raya: panggung khusus — Pak Mayor berkacamata hitam di tengah, warga kota joget memutar mengelilinginya](docs/overlay-party-pesta.png)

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
| Suara | TTS balasan saja | **Pak Mayor mengucapkan komentar penonton + balasannya** (`speech`) sampai selesai sebelum putusan muncul; teks ngobrol di kartu muncul **per kata** mengikuti ucapan (kata aktif disorot); pintu baru terbuka setelah suara selesai |
| VIP | — | **Sistem VIP**: toggle Mode VIP di control room, gift TikTok → VIP 15 menit, balasan khusus VIP, **mahkota emas + name tag `★`** di chibi 3D (termasuk pengirim gift/pesta yang sudah jadi warga), chip/badge VIP di HUD, papan warga, dan riwayat |
| Pesta Joget & Raya | — | **Gift TikTok ≥ Rp 50.000 → Pesta Joget** (cukup joget di tempat), **≥ Rp 100.000 → Pesta Raya** (panggung khusus: Pak Mayor berkacamata hitam di tengah, warga kota joget memutar mengelilinginya). Pesta selalu prioritas: langsung memotong ucapan Pak Mayor, lalu kembali halus setelah selesai |
| Waktu & langit | Latar malam statis | **Real-time 24 jam**: matahari terbit/terbenam oranye, bulan, **620 bintang kelap-kelip** (30 bintang kilau 4 sirip) memudar pagi, lampu kota & jendela terang malam, langit/kabut/cahaya berubah mulus mengikuti jam komputer |
| Tema Natal | — | **Otomatis 1 Des–6 Jan** (atau `?theme=christmas`): suasana otomatis **malam Natal 20:30**, **3.400 salju turun** (shader 1 draw call), **tumpukan salju di atap rumah, menara, gerbang, papan nama, kincir, lampu, pohon & kado**, **Pak Mayor Sinterklas** (jas merah, selempang hijau, kerah/ujung bulu putih, **topi melengkung ber-pom-pom**, **kumis + jenggot putih lebat**), **rusa idle beranimasi** (hidung merah menyala, kalung lonceng, tanduk berlampu), **pohon Natal + 7 kado**, dan **35 lampu hias kelap-kelip di atas pintu masuk** — bisa dimatikan `?theme=off` / chip 🎄 |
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
3. **Preview Overlay 3D** — iframe di kanan menampilkan panggung 3D secara live. Nyalakan **Suara: On** untuk mendengar efek + TTS + musik pesta di control room (sinkron dengan preview); biarkan **Suara: Off** kalau OBS sudah mengambil audio overlay. Chip **🎄 Tema Natal** di baris **Suasana kota** menyalakan/mematikan tema Natal khusus untuk preview (otomatis aktif di musim Natal; saat aktif tanpa pilihan waktu, preview memakai suasana malam Natal 20:30).
4. **Pesta Joget Gift** — panel berisi ambang nilai gift dari server + dua tombol tes: **Tes Pesta Joget** (mengirim gift tiruan ≥ Rp 50.000) dan **Tes Pesta Raya** (≥ Rp 100.000). Gift tiruan lewat jalur yang sama dengan gift TikTok asli: penerima jadi VIP 15 menit dan pesta langsung jalan di preview/OBS.
5. **Riwayat Keputusan** — mencatat keputusan terakhir (tersimpan di `data/state.json`), termasuk badge `★ VIP`.
6. **Reset data** — menghapus statistik, papan warga, hall of shame, riwayat, **semua warga 3D dari kota**, dan membatalkan pesta yang sedang berjalan.

### Yang terjadi di panggung 3D

- **Fase menilai (±0,75 dtk)** — kedua pintu kayu menutup dulu, Pak Mayor menoleh dan mengangkat alis, pengunjung 3D (bermahkota kalau VIP) berlari dari sisi kanan depan ke depan gerbang. HUD menampilkan *MENILAI…*.
- **Fase bicara (sampai suara selesai)** — kamera **zoom halus ke wajah Pak Mayor**, mulutnya buka-tutup mengikuti suku kata, kepala mengangguk, alis & tangan bergerak. TTS membacakan **komentar penonton lalu balasan Pak Mayor** (`speech`) sampai habis; pintu tetap tertutup rapat, stempel putusan belum muncul, dan HUD menampilkan indikator *PAK MAYOR BERBICARA…*.
  - **Teks ngobrol muncul per kata** — saat fase bicara dimulai, teks `ALASAN` (komentar) dan `KATA PAK MAYOR` (balasan) di kartu dipecah menjadi `<span class="speech-word">` yang tersembunyi (`opacity: 0`), lalu muncul satu per satu sesuai urutan ucapan: kata-kata komentar dulu, baru kata-kata balasan. Kata yang sedang diucapkan disorot dengan cahaya putih-emas (`.is-current`), sedangkan kata yang belum diucapkan belum terlihat. Tata letak kartu tidak bergeser karena kata tersembunyi tetap memesan ruang.
  - **Sinkron dengan suara nyata** — `audio.speakSpeech()` meneruskan hook `onProgress` (audio MP3 server: durasi dari `loadedmetadata` + progres `currentTime / duration` tiap frame via rAF; Web Speech: event `onboundary` per kata + `onProgress(1)` saat `onend`) dan `onDuration`. Overlay memetakan progres itu ke posisi karakter tiap kata; kalau browser tidak mengirim boundary, ada fallback estimasi durasi (`700 ms + 310 ms × kata`, batas 1,5–14 dtk) dan watchdog 700 ms. Di preview `?audio=0`, estimasi durasi langsung dipakai sebagai penggerak.
  - Saat ucapan selesai, semua kata dipastikan tampil; di fase reveal teks ditampilkan penuh sebagai teks biasa (tanpa span) dan stempel muncul.
  - Di OBS / overlay dengan audio aktif (`/overlay`), overlay menunggu audio benar-benar selesai (`ended` untuk MP3 server, `onend` untuk Web Speech; ada batas waktu pengaman).
  - Di preview tanpa audio (`?audio=0`), overlay memakai perkiraan durasi dari jumlah kata (`700 ms + 310 ms × kata`, dibatasi 1,5–14 dtk) supaya animasi & gerbang tetap sinkron.
  - Di control room dengan **Suara: On**, TTS dipicu pesan `kota-receh:speak` saat fase bicara dimulai; efek suara putusan dipicu terpisah lewat `kota-receh:reveal` setelah bicara selesai.
- **ALLOW (`DITERIMA!`)** — baru setelah Pak Mayor selesai bicara: ia melompat girang, melambai, dan mengangkat stempel; konfeti + koin meledak; **gerbang terbuka** dan pengunjung berlari melewati lengkungan, masuk ke plaza kota, lalu **resmi bergabung jadi warga yang berjalan mengelilingi air mancur**. Papan **Warga Kota** bertambah (badge `VIP` kalau VIP).
- **REJECT (`DITOLAK!`)** — setelah bicara selesai: Pak Mayor menggeleng lesu, **pintu tetap tertutup** (bergetar sedikit), pengunjung berbalik dan pulang ke kanan depan; debu beterbangan. Pintu baru terbuka lagi saat idle. Papan tidak berubah.
- **BAN (`DIBANNED!`)** — setelah bicara selesai: Pak Mayor marah (alis menukik, mulut menganga, uap keluar dari topi, tangan mengepal), lampu gerbang berkedip **merah-biru**, layar bergetar, pengunjung **terlempar berputar ke udara** di depan gerbang yang tetap tertutup, percikan & asap meledak. Nama masuk **Hall of Shame**.
- **Idle** — pintu gerbang terbuka kembali, Pak Mayor bernapas santai dan berkedip; warga yang sudah diterima terus berjalan mengelilingi air mancur; balon udara melayang, kincir angin berputar, umbul-umbul bergoyang, air mancur memercik.
- **Prioritas pesta** — kalau gift pesta datang saat Pak Mayor sedang **menilai / bicara / menampilkan hasil**, presentasi & TTS langsung **dipotong seketika** (pesan `kota-receh:cut` dikirim ke control room agar suara induk juga berhenti), HUD/scene di-reset ke idle, lalu pesta langsung dimulai. Keputusan yang dipotong tidak akan reveal belakangan. Keputusan baru yang masuk selama pesta berlangsung **diantrekan** dan baru dipresentasikan setelah pesta (dan panggung Pesta Raya) selesai kembali.

Warga yang sudah masuk **disimpan di state** (`data/state.json`), jadi kalau overlay/OBS di-reload, mereka otomatis muncul lagi di kota. Kalau nanti ada warga yang di-ban atau tergusur dari 7 kursi Warga Kota, avatarnya hilang dari kota. Klik **Reset data** untuk mengosongkan kota.

---

## ⭐ Sistem VIP

VIP adalah **status tambahan untuk pengunjung yang diterima (`allow`)** — bukan keputusan keempat. `reject` dan `ban` tidak pernah menjadi VIP walaupun diminta.

**Cara mendapatkannya:**

1. **Mode VIP di control room** — klik tombol **Mode VIP** (di bawah kolom balasan). Keputusan berikutnya dari **Kirim ke AI** atau tombol manual akan membawa `vip: true`; kalau hasilnya *Izinkan*, pengunjung jadi VIP. Setelah terkirim, mode otomatis mati. Kalau hasilnya tolak/ban, flag diabaikan.
2. **Gift TikTok Live** — penonton yang mengirim **gift** otomatis dicatat sebagai VIP selama **15 menit** (butuh `TIKTOK_USERNAME` + konektor TikTok aktif). Control room menerima toast `★ @user mengirim gift … → otomatis VIP 15 menit!`. Kalau dalam 15 menit ia berkomentar dan diterima, keputusannya menjadi VIP. Daftar VIP sementara ini dikosongkan oleh **Reset data**. Kalau nilai gift-nya cukup besar, gift yang sama juga memicu **Pesta Joget / Pesta Raya**.

**Yang didapat VIP:**

- **Balasan khusus** — aturan lokal memilih dari kumpulan balasan VIP yang menyebut tamu VIP; prompt Claude juga meminta menyambut tamu VIP dengan kata "VIP". Balasan tetap dibersihkan & maksimal 15 kata.
- **Di panggung 3D** — chibi pengunjung (sejak berlari ke gerbang) dan warga VIP memakai **mahkota emas** berpermata serta **name tag emas `★ @username`**; warga VIP tetap bermahkota setelah reload. **Pengirim gift/pesta** yang sudah menjadi warga kota langsung mendapat mahkota VIP di karakternya (tersimpan di state); kalau belum jadi warga, ia muncul sebagai **tamu VIP bermahkota emas** selama pesta.
- **Di HUD** — chip `★ VIP` di samping sumber keputusan, bingkai avatar emas di kartu, badge `VIP` di papan **Warga Kota**, dan badge `★ VIP` di **Riwayat Keputusan** control room.
- **Tersimpan** — flag `vip` ikut tersimpan di `state.json` bersama warga/riwayat (hilang saat Reset data).

Untuk integrasi manual, kirim field opsional `vip: true` ke `POST /api/test/judge` atau `POST /api/test/manual`; payload `decision` akan memuat `vip: true/false`.

---

## 🎉 Pesta Joget & Pesta Raya (gift TikTok)

Setiap gift TikTok Live dihitung nilainya, lalu kalau melewati ambang, seluruh kota ikut **joget**!

**Cara nilai gift dihitung**

```text
nilai gift (Rp) = diamondCount item × repeatCount (jumlah kirim) × GIFT_DIAMOND_RATE_IDR
```

- Setiap **item TikTok** punya nilai `diamondCount` berbeda (Mawar, Mobil Sport, TikTok Universe, dst.), jadi besar nilainya otomatis tergantung item yang dikirim. Untuk combo (`repeatCount`), yang dihitung adalah event final (`repeatEnd`) dengan total `repeatCount`-nya, supaya combo tidak dihitung dobel.
- Konektor TikTok dijalankan dengan `enableExtendedGiftInfo: true`, sehingga nama item & `diamond_count` ikut di event `extendedGiftInfo` (ada fallback ke `giftName`/`diamondCount`/`giftDetails`).
- Kurs default **`GIFT_DIAMOND_RATE_IDR=200`** (1 diamond ≈ Rp 200) adalah perkiraan yang bisa diubah di `.env` sesuai harga koin/diamond di live-mu. Dengan kurs default: **250 diamond = Rp 50.000**, **500 diamond = Rp 100.000**.

**Dua tier pesta yang benar-benar berbeda (default, bisa diatur di `.env`)**

| Tier | Syarat nilai gift | Durasi | Yang terjadi |
| --- | --- | --- | --- |
| **Pesta Joget** (`joget`) | ≥ `PARTY_TIER1_IDR` = **Rp 50.000** | `PARTY_TIER1_MS` = **9 dtk** | **Cukup joget di tempat**: Pak Mayor, semua warga kota, dan tamu VIP pengirim pesta (bermahkota) joget di lokasi masing-masing. **Tanpa panggung, tanpa kacamata hitam, tanpa disco ball, tanpa lampu pelangi, tanpa konfeti**; tetap ada musik pesta & banner `PESTA JOGET!` |
| **Pesta Raya** (`pesta`) | ≥ `PARTY_TIER2_IDR` = **Rp 100.000** | `PARTY_TIER2_MS` = **14 dtk** | **Scene panggung khusus**: panggung bundar dengan lantai dansa, backdrop bintang/tirai, pengeras suara, bohlam warna, disco ball, konfeti, dan lampu pesta. **Pak Mayor berdiri di tengah panggung memakai kacamata hitam**, dikelilingi **warga yang sudah masuk kota yang joget memutar**; pengirim pesta tampil sebagai tamu VIP bermahkota di lingkaran (atau crown-nya aktif di karakternya bila sudah jadi warga). Kamera pindah ke panggung, lalu kembali halus setelah selesai |

**Hal penting yang terjadi saat pesta dipicu**

- **Pesta selalu prioritas (cut langsung)** — kalau Pak Mayor sedang menilai, **sedang bicara (zoom wajah + TTS)**, atau sedang menampilkan hasil, begitu event pesta masuk presentasi langsung dipotong: timer dibatalkan, TTS lokal dihentikan, pesan `kota-receh:cut` dikirim ke control room agar TTS di halaman induk juga berhenti, HUD/stempel dibersihkan, lalu pesta **langsung mulai** (biasanya < 0,3 dtk). Keputusan yang terpotong tidak akan reveal belakangan.
- **Keputusan saat pesta = antre** — komentar/keputusan baru yang masuk selama pesta (atau saat panggung Pesta Raya sedang kembali) disimpan di antrean dan baru dipresentasikan setelah pesta selesai dan animasi kembali ke gerbang selesai. Kalau ada beberapa gift pesta beruntun, pesta berikutnya mengambil giliran lebih dulu.
- **Pesta Joget = hanya joget** — Pak Mayor & warga berhenti jalan lalu joget di tempat (tangan melambai ke atas, lompat-lompat, badan bergoyang). Pengirim pesta yang belum jadi warga muncul sebagai tamu VIP bermahkota emas di depan gerbang dan ikut joget. Tidak ada panggung, lampu pelangi, disco ball, atau konfeti.
- **Pesta Raya = panggung baru** — seluruh scene berganti halus ke panggung: backdrop bercahaya, lantai dansa warna-warni, speaker, bohlam, disco ball, konfeti berkala. **Pak Mayor di tengah atas panggung dengan kacamata hitam**. Semua warga di `state.citizens` naik ke panggung dan **berputar mengelilingi Pak Mayor sambil joget** (lingkaran elips). Pengirim pesta (VIP) bermahkota emas di lingkaran itu; kalau ia sudah menjadi warga, crown-nya diaktifkan di dirinya (tanpa chibi duplikat) dan ikut tersimpan sebagai VIP.
- **Kembali halus** — setelah durasi habis, Pesta Raya tidak berhenti mendadak: panggung & backdrop memudar, kamera bergeser mulus kembali ke gerbang, Pak Mayor turun dari panggung ke posisi semula (kacamata hitam lepas), warga meluncur kembali ke lintasan kota, tamu VIP mengecil lalu hilang. Setelah panggung benar-benar kembali, antrean keputusan/pesta berikutnya baru dilanjutkan. Pesta Joget juga kembali halus (tangan turun, warga berputar arah ke lintasan dan melanjutkan jalan).
- **Pamflet/banner langsung hilang** — banner `PESTA JOGET!` / `PESTA RAYA!` (beserta progress bar) dihapus seketika saat pesta selesai (`hidden` + atribut `data-party` dilepas), dan kartu keputusan idle muncul lagi dengan transisi halus. Tidak ada banner yang tertinggal di layar.
- **Musik pesta** — musik sintetis Web Audio (kick, snare, hi-hat, bass, melodi ceria) diputar selama durasi pesta di overlay OBS; di control room dengan **Suara: On**, musik dipicu lewat pesan `kota-receh:party` dan TTS yang terpotong dibatalkan lewat `kota-receh:cut`.
- **VIP tetap jalan** — setiap pengirim gift otomatis VIP 15 menit; kalau dia sudah jadi warga kota, mahkota VIP-nya langsung aktif dan tersimpan di state. Gift di bawah Rp 50.000 tidak memicu pesta tetapi tetap memberi VIP (dan crown jika sudah jadi warga).
- **Antrean & Reset** — beberapa gift besar berdekatan diantrekan (maks. 3; jeda ±0,42 dtk untuk Joget, ±1,28 dtk + waktu panggung kembali untuk Pesta Raya). **Reset data** membatalkan pesta & presentasi seketika (banner, panggung, kacamata, tamuVIP langsung dibersihkan).
- **Nonaktif** — set `PARTY_ENABLED=false` untuk mematikan pesta otomatis (tombol tes di control room ikut nonaktif).

**Coba tanpa TikTok Live**

- Di control room: panel **Pesta Joget Gift** → klik **Tes Pesta Joget** atau **Tes Pesta Raya** (langsung mengirim gift tiruan + memicu pesta di preview).
- Lewat API:

```bash
# 300 diamond × Rp 200 = Rp 60.000 → Pesta Joget 9 dtk
curl -X POST http://localhost:3100/api/test/gift \
  -H "Content-Type: application/json" \
  -d '{"username":"sultan_joget","giftName":"Mobil Sport","diamondCount":300,"repeatCount":1}'

# 600 diamond × 2 = 1.200 diamond = Rp 240.000 → Pesta Raya 14 dtk
curl -X POST http://localhost:3100/api/test/gift \
  -H "Content-Type: application/json" \
  -d '{"username":"raja_pesta","giftName":"TikTok Universe","diamondCount":600,"repeatCount":2}'
```

Respons berisi `gift` (`diamonds`, `amountIdr`, `unitDiamonds`, `repeatCount`, …) dan `party` (`tier`, `label`, `durationMs`, …) atau `party: null` kalau belum mencapai ambang.

> Kalau pesta tidak terpicu saat gift asli masuk: cek `diamondCount` yang dikirim TikTok di `extendedGiftInfo` (beberapa item/akun bisa tidak menyertakan nilai), lalu sesuaikan `GIFT_DIAMOND_RATE_IDR` atau `PARTY_TIER1_IDR`/`PARTY_TIER2_IDR`. Selama `diamondCount` 0, pesta tidak jalan tetapi VIP tetap diberikan.

---

## 🌅 Waktu & suasana kota (real-time)

Tidak perlu API atau `.env`: panggung 3D membaca **jam & tanggal lokal komputer** (`new Date()`) terus-menerus dan menginterpolasi suasana sepanjang 24 jam. Bintang kelap-kelip, tema Natal otomatis (1 Des–6 Jan), dan langit panggung semuanya berjalan otomatis dari jam/tanggal komputer — tanpa API eksternal.

| Subuh ±05:00 | Siang ±12:00 | Senja ±17:30 | Malam ±21:00 |
| --- | --- | --- | --- |
| ![Subuh](docs/overlay-subuh.png) | ![Siang](docs/overlay-siang.png) | ![Senja](docs/overlay-senja.png) | ![Malam berbintang kelap-kelip](docs/overlay-malam.png) |

Yang berubah otomatis mengikuti jam:

- **Langit** — gradien 4 lapis (atas, tengah, horizon, bawah) digambar ulang halus: biru gelap berbintang → ungu/oranye fajar → oranye keemasan saat matahari terbit → biru cerah siang → keemasan sore → oranye-merah senja → malam berbintang.
- **Matahari** — piringan + inti + halo yang naik-terbenam di langit kiri. Warnanya **oranye menyala saat rendah** (subuh ±04:30–05:45 dan senja ±16:45–18:45), menguning terang saat tinggi di siang hari.
- **Bulan & bintang kelap-kelip** — **620 bintang** (30 di antaranya **bintang kilau** dengan pancaran 4 sirip) tersebar di pita langit malam. Tiap bintang punya fase, kecepatan kedip, ukuran, kedalaman redup, dan warna sendiri (putih hangat, emas, biru es, merah muda) yang dihitung di GPU lewat `ShaderMaterial` — hanya **1 draw call**, tanpa update buffer per frame. Bintang muncul bertahap saat senja, paling terang saat malam, lalu memudar saat fajar/siang. Titik cahaya kota jauh dan lampu kelap-kelip kota ikut meredup.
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

> Cek cepat: `window.__kota3d.debug().time` menampilkan `{ hours, clock, mode, phase, sunVisible, sunArc, lamp }` (`mode: 'christmas'` + `clock: '20:30'` saat tema Natal aktif tanpa `?time=`), sedangkan `window.__kota3d.debug().stars` menampilkan `{ count, sparkles, visible, fade, time }` untuk bintang kelap-kelip.

---

## 🎄 Tema Natal (malam Natal, salju, Pak Mayor Sinterklas, rusa, pohon & kado, lampu kelap-kelip)

Tema Natal **aktif otomatis tanggal 1 Desember – 6 Januari** mengikuti jam lokal komputer. Selama tema Natal aktif, suasana kota **otomatis malam Natal pukul 20:30** (langit gelap, 620 bintang, bulan, lampu kota terang) — tidak peduli jam komputer sedang siang. Di luar musim itu tema bisa dipaksa lewat URL, dan kapan pun bisa dimatikan:

| URL overlay | Efek |
| --- | --- |
| `/overlay` | Otomatis: Natal menyala saat musim Natal (suasana malam Natal 20:30); suasana biasa mengikuti jam komputer di luar musim |
| `/overlay?theme=christmas` | Paksa tema Natal **selalu aktif** + malam Natal 20:30 (mis. untuk syuting di luar bulan Desember) |
| `/overlay?theme=off` (atau `normal`/`none`) | Paksa tema Natal **mati** — Pak Mayor kembali memakai seragam & topi mayor biasa, suasana kembali mengikuti jam komputer |
| `/overlay?theme=auto` / tanpa `theme` | Kembali ke aturan otomatis musim Natal |

> **Menimpa suasana malam Natal:** parameter waktu eksplisit tetap dihormati. Mis. `/overlay?theme=christmas&time=12:00` menampilkan siang dengan tema Natal (untuk mengetes), `/overlay?theme=christmas&time=05:00` menampilkan subuh Natal. Tanpa `time` (atau `time=auto`), tema Natal selalu memakai **20:30 malam**.

Di control room ada chip **🎄 Tema Natal** di baris **Suasana kota** — hanya untuk preview (menambah/menghapus `theme=christmas|off` di URL iframe, sambil mempertahankan pilihan waktu preview). Saat tema Natal aktif dan `Waktu asli` dipilih, preview otomatis menampilkan malam Natal 20:30.

**Yang berubah saat tema Natal aktif**

- **Salju turun** — **3.400 kepingan salju** 3D (`THREE.Points` + `ShaderMaterial` khusus, hanya **1 draw call**). Tiap keping punya kecepatan jatuh, fase goyangan, amplitudo drift, dan ukuran sendiri; vertex shader melakukan wrap vertikal (tinggi 16) + drift angin + wrap horizontal, lalu mengatur `gl_PointSize` dengan redaman dekat (`depth < 3,2` agar tidak menutupi kamera) dan jauh. Volume salju **mengikuti posisi kamera** sehingga salju selalu memenuhi layar saat **wide shot, close-up wajah Pak Mayor saat bicara, maupun panggung Pesta Raya**. Muncul dengan fade-in halus (`uFade`) saat overlay dimuat.
- **Tumpukan salju di atap** — material salju bersama (`snowCapMat`, putih kebiruan dengan emissive lembut) dan **205 gumpalan/balok salju** (termasuk salju di pohon Natal, kado, & lampu depan) yang digabung static batching:
  - **Atap pelana (gable)**: selimut salju menutupi ±74% atas kedua sisi atap (sisa ujung atap/eaves tetap terlihat warna aslinya), **gulungan salju di bubungan**, gumpalan salju di keempat tepi atap, dan **topi salju di cerobong**.
  - **Atap limas (pyramid)**: kerucut salju di 74% bagian atas + gumpalan di puncak & keempat sudut atap.
  - **Atap datar**: slab salju tebal + gumpalan.
  - **Gerbang & tembok**: cornice atas gerbang, papan nama `KOTA RECEH`, **battlements**, tembok samping, dan **kedua menara sudut** (topi salju kerucut, ring cornice, gumpalan di puncak).
  - **Menara jam** (kerucut snow cap + puncak), **kincir angin**, dan **topi salju di lampu bollard** depan.
  - Semua rumah kota (depan, jauh, dan sisi luar) memakai `createHouse()` yang sama sehingga otomatis bersalju.
- **Pak Mayor baju Sinterklas**:
  - Jas & lengan **merah Sinterklas**, celana merah tua, **selempang `MAYOR` hijau** dengan tepi emas, **dasi kupu-kupu hijau**, epaulet & kancing emas, sabuk hitam + gesper emas.
  - **Kerah bulu putih** tebal di leher, **ujung mantel bulu putih** di bawah perut, dan **manset bulu putih** di kedua lengan; tangan tetap putih seperti sarung tangan.
  - **Topi Sinterklas baru**: brim bulu putih tebal (torus pipih + gulungan bulu) dan kerucut merah yang benar-benar **melengkung ke samping** (vertex cone ditekuk bertahap sampai ujungnya menggantung ke bawah) dengan **lipatan bulu di pangkal** dan **pom-pom putih besar** di ujung — menggantikan topi dinas navy (topi lama disembunyikan).
  - **Kumis & jenggot putih lebat (khusus Natal)**: kumis putih tebal dengan ujung melengkung ke atas, **jenggot putih penuh** dari cambang & pipi sampai bawah dagu (menjulur sedikit di depan dada), cambang serta alis ikut putih & tebal. Di luar tema Natal wajah kembali seperti semula (kumis gelap, tanpa jenggot, cambang abu-abu).
  - Kostum tetap dipakai saat Pak Mayor bicara, marah, joget, dan saat naik panggung Pesta Raya — di Pesta Raya ia memakai **topi Sinterklas + kacamata hitam** sekaligus.
- **Rusa Sinterklas (reindeer) di samping Pak Mayor** — berdiri di kiri Pak Mayor menghadap kamera, dengan **hidung merah menyala (Rudolph)** + glow berdenyut, kalung merah & lonceng emas, tanduk bercabang dengan lampu kecil berkelap-kelip. **Idle beranimasi** terus-menerus: napas (badan mengembang-mengempis), badan bob halus, kepala menoleh & mengangguk, sesekali menunduk mengendus, telinga bergerak/kedutan bergantian, ekor bergoyang, kaki depan sesekali mencakar tanah, mata berkedip, dan hidung berdenyut.
- **Pohon Natal & tumpukan kado** — di kiri panggung (samping Pak Mayor):
  - Pohon cemara 4 lapisan kerucut dengan pot merah berlis emas, salju di tepi tiap lapisan & pucuk, 25 bola hias mengkilap (5 warna), 32 lampu kelap-kelip spiral, dan **bintang emas** di puncak yang berputar & berdenyut dengan glow.
  - **7 kado** warna-warni bertumpuk (merah, hijau, biru, emas, pink, krem) lengkap dengan pita melintang & bow, plus salju di sela-selanya.
- **Lampu hias di atas pintu masuk** — **35 bola lampu warna-warni** (merah, emas, hijau, biru, pink, putih hangat): 6 di lengkungan kiri + 6 di lengkungan kanan mengikuti trim gerbang, dan **23 lampu festoon** melengkung di bawah papan nama `KOTA RECEH` sepanjang atas pintu masuk — semuanya dihubungkan kawat gelap dan **berkelap-kelip** dengan fase & kecepatan sendiri. Bersama 32 lampu pohon, total **67 bola** dirender hanya dengan **2 draw call** (1 `InstancedMesh` bola + 1 `Points` shader glow additive).
- **Kembali normal** saat `theme=off`: topi dinas navy, kumis gelap tanpa jenggot, jas biru & selempang merah kembali; salju, tumpukan salju, rusa, pohon, kado, dan lampu hias hilang.
- **Debug**: `window.__kota3d.debug().theme` → `{ christmas, night, snowflakes, snowBlobs, snowVisible, snowFade, mayorOutfit, santaHat, hatStyle, capVisible, mustache, beardVisible, reindeer: { idle, x, z, headYaw, headNod, earZ, tailYaw, paw, noseGlow }, tree: { x, z, lights, gifts, starSpin }, gateLights, fairyLights, twinkle, fairyTime }`. Saat Natal aktif tanpa `?time=`, `debug().time` menunjukkan `{ clock: '20:30', mode: 'christmas', phase: 'malam', hours: 20.5 }`.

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

Gift TikTok Live ─► parseGiftEvent (event final repeatEnd, extendedGiftInfo)
        │
        ├─► VIP 15 menit (broadcast {type:"vip"} ke control room; warga existing langsung crown VIP)
        ▼
Nilai gift = diamondCount × repeatCount × GIFT_DIAMOND_RATE_IDR (party.js)
        │ ≥ Rp 50.000 → Joget 9 dtk        │ ≥ Rp 100.000 → Pesta Raya 14 dtk
        ▼
broadcast {type:"party"} ─► Overlay: potong presentasi/TTS bila ada (kota-receh:cut)
        │                        → Pesta Joget: joget di tempat
        │                        → Pesta Raya: panggung baru (Mayor kacamata hitam + warga joget memutar)
        ▼
Selesai → banner langsung hilang → animasi kembali halus → antrean keputusan dilanjutkan
```

Tombol manual & form uji melewati AI dan antrean live, tetapi tetap memakai jalur TTS, state, dan WebSocket yang sama. Di control room, iframe preview mengirim pesan `kota-receh:speak` (mulai TTS), `kota-receh:cut` (batalkan TTS karena pesta memotong presentasi), `kota-receh:reveal` (efek suara putusan), dan `kota-receh:party` (musik pesta) ke halaman induk supaya audio tetap sinkron dengan animasi.

---

## Struktur folder

```text
v2-3d/
├─ src/                     # backend (Express + ws + AI + TikTok + TTS)
│  ├─ server.js             # entry point, default port 3100
│  ├─ app.js                # API, WebSocket, orkestrasi keputusan
│  ├─ judge.js              # prefilter, Claude Haiku 5.5, aturan lokal, speech + VIP
│  ├─ party.js              # nilai gift TikTok → tier Pesta Joget / Pesta Raya + durasi
│  ├─ tts.js                # Edge TTS + cache + circuit breaker (teks speech ≤ 520)
│  ├─ tiktok.js             # konektor TikTok Live: chat + parse gift (VIP & pesta) (opsional)
│  ├─ queue.js / store.js / text.js / config.js
├─ public/
│  ├─ index.html            # control room 3D
│  ├─ overlay.html          # canvas WebGL + HUD overlay (termasuk banner pesta)
│  ├─ css/                  # overlay.css (HUD 3D), control.css, fonts.css
│  ├─ js/
│  │  ├─ scene3d.js         # ⭐ seluruh panggung Three.js: gerbang, kota, Pak Mayor, warga, efek, pesta, panggung Pesta Raya
│  │  ├─ overlay.js         # WebSocket + HUD + orkestrasi review → speaking → reveal → idle, prioritas pesta (cut), antrean
│  │  ├─ control.js         # form uji, Mode VIP, Pesta Joget, preview, riwayat, reset, salin URL, pesan cut
│  │  └─ audio.js           # SFX Web Audio + TTS speech (server/browser, hook progres kata) + musik pesta + estimasi durasi
│  ├─ assets/               # font lokal (Bungee, Nunito) + favicon
│  └─ vendor/               # three.module.js, three.core.js, lisensi MIT Three.js
├─ test/                    # 47 tes backend (node --test)
├─ docs/                    # screenshot untuk README
├─ data/                    # dibuat otomatis: state.json + tts-cache/
├─ .env.example
└─ package.json
```

---

## Panggung 3D (`public/js/scene3d.js`)

Semua dibangun prosedural dengan geometri Three.js + tekstur canvas — **tanpa file model 3D atau aset gambar eksternal** (kecuali font).

- **Kamera**: perspektif FOV 35°, sedikit di kiri gerbang supaya Pak Mayor di kiri, gerbang di tengah-kanan, kota terlihat di balik lengkungan. Tiga rig — **wide** (default), **close-up wajah Pak Mayor** saat fase `speaking`, dan **kamera panggung Pesta Raya** — diblend mulus mengikuti `camBlend` / `stageParty.blend`. Ada napas kamera halus, goyangan kecil mengikuti irama pesta, dan getaran saat reject/ban.
- **Gerbang**: blok batu berlubang lengkung (`ExtrudeGeometry`), trim batu, aksen emas, pilar, papan nama `KOTA RECEH` (tekstur canvas), dua menara sudut, tembok dengan battlement, dua lentera gantung yang bergoyang. Pintu kiri-kanan berengsel nyata: **menutup rapat saat fase menilai & bicara**, membuka keluar ~77° saat `allow` di fase reveal dan saat idle, tetap tertutup (bergetar sedikit) saat reject/ban, lalu terbuka lagi saat idle.
- **Kota di balik gerbang**:
  - Jalan berbatu + plaza bundar dengan **air mancur** (pancuran partikel + cahaya).
  - Deretan rumah 2 lantai di kiri-kanan jalan (atap pelana/limas, cerobong, jendela menyala, pintu, kanopi belang), rumah-rumah jauh di ujung jalan, dan **menara jam** yang mengintip di atas gerbang.
  - 4 lampu jalan, 3 baris umbul-umbul bergoyang, kerlip lampu kota, rumah-rumah di luar tembok kiri, pohon, **kincir angin berputar**, **balon udara** melayang, bulan, **matahari yang terbit/terbenam**, awan, perbukitan, dan titik cahaya kota jauh — semuanya mengikuti siklus waktu 24 jam.
- **Panggung Pesta Raya**: scene panggung khusus di depan gerbang yang muncul/memudar mulus (`stageRoot` + `stageMaterials`, `stageParty.blend` 0→1→0 dalam ~1 dtk). Isinya: dek bundar dengan **lantai dansa** (tekstur canvas), rim emas & neon, **backdrop 18×9,2** bergambar sinar sorot/tirai/bintang/bokeh, pengeras suara kiri-kanan dengan cone menyala, 7 bohlam warna-warni, aura lembut, lampu pelangi berputar, konfeti berkala, dan **disco ball + 8 orb** di samping panggung. Semua material panggung di-fade lewat `opacity` sehingga tidak ada pop mendadak.
- **Bintang kelap-kelip**: `THREE.Points` berisi **620 bintang** (30 bintang kilau 4 sirip) dengan `ShaderMaterial` khusus. Vertex shader menghitung kedip tiap bintang dari `uTime`, `aPhase`, `aSpeed`, `aDepth`, dan `aSparkle` (campuran dua gelombang sinus + flare `pow` untuk bintang kilau), lalu mengatur `gl_PointSize`; fragment shader menggambar inti bercahaya + halo + salib 4 sirip untuk bintang istimewa dengan blending aditif. `uFade` mengikuti faktor `star` siklus waktu (senja/malam/fajar) sehingga bintang muncul & memudar otomatis tanpa mengubah posisi.
- **Siklus waktu real-time**: keyframe 13 titik (malam, fajar, subuh, sunrise, pagi, siang, sore, golden hour, senja, dusk, malam) diinterpolasi dengan `smoothstep`; matahari bergerak di busur langit, bulan/bintang memudar, lampu mengikuti faktor `lamp`. Gradien langit hanya digambar ulang saat warna berubah, jadi hampir tanpa biaya GPU tambahan. Override lewat `?time=HH:MM` (dibaca di `overlay.js` → `scene3d.js`).
- **Pak Mayor 3D**: tubuh bulat, seragam navy, selempang merah bertulisan `MAYOR`, dasi kupu-kupu, lencana, topi dengan emblem bintang, kumis besar, stempel di tangan kiri, plus **kacamata hitam** yang muncul khusus saat naik panggung Pesta Raya. Mood: `idle`, `review`, `speaking`, `happy`, `bored`, `angry` — masing-masing menggerakkan kepala, alis, kelopak mata, mulut, lengan, lompatan, dan uap marah. Saat `speaking`, mulut khusus (`mouthTalk`) buka-tutup dengan tiga frekuensi campuran supaya terasa seperti suku kata. Saat pesta (Joget atau Raya), tubuhnya joget: kedua tangan melambai ke atas (tetap memegang stempel), lompat-lompat, pinggul/badan bergoyang. Di Pesta Raya, `mayorRoot` di-blend mulus ke tengah panggung (`STAGE_MAYOR_POS`, y = `STAGE_TOP`), skala & bayangannya ikut pindah, lalu kembali ke posisi asal saat pesta selesai.
- **Chibi 3D (pengunjung & warga)**: badan & topi kupluk sesuai warna avatar, wajah lucu, kaki-tangan berayun saat berjalan, label `@username` sebagai sprite. Setiap chibi selalu punya grup mahkota emas (torus + 5 ujung + permata) yang ditampilkan untuk VIP; helper `makeChibiVip()` menyalakan mahkota + mengganti name tag jadi `★ @username` emas untuk warga yang baru jadi VIP. Saat pesta, chibi punya pose joget khusus (tangan ke atas melambai, lompat, badan & kepala bergoyang) lalu kembali berjalan normal dengan redaman halus.
- **Warga kota**: setiap warga di `state.citizens` (maks. 7) punya avatar 3D sendiri yang berjalan mengelilingi air mancur dengan lintasan elips, kecepatan, dan fase sedikit berbeda. Saat pengunjung allow, ia berjalan masuk lewat lengkungan lalu dipromosikan menjadi warga di titik depan lintasan (`t = π/2`) sehingga transisinya mulus. Flag `vip` ikut dibawa ke warga (mahkota tetap ada setelah reload). **Pesta Joget**: warga joget di tempat menghadap kamera. **Pesta Raya**: semua warga naik ke panggung dan berputar mengelilingi Pak Mayor pada lintasan elips (`stageRingPose`: rx 2,95, rz 1,75, kecepatan sudut 0,6 rad/dt) sambil joget; posisi di-blend `lerp` dari lintasan kota → ring panggung saat masuk dan sebaliknya saat keluar, dengan `lerpAngle`/`dampAngle` agar arah hadap berputar mulus.
- **Efek**: konfeti & koin 3D (54 + 12 partikel), kilau emas, asap debu, percikan, sirine dua warna, flash gerbang, zoom kamera, getaran layar, pintu bergetar saat reject. **Pesta Joget**: tanpa efek tambahan (hanya joget + musik + banner). **Pesta Raya**: konfeti warna-warni berkala + finale, lampu pelangi berputar di panggung/karakter, lantai dansa berdenyut, bohlam & cone speaker berganti warna, disco ball berputar + orb warna — tetap tanpa menambah PointLight baru (2 PointLight).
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
| `PARTY_ENABLED` | `true` | Aktifkan Pesta Joget otomatis dari gift TikTok (`false` = nonaktif) |
| `GIFT_DIAMOND_RATE_IDR` | `200` | Kurs 1 diamond gift TikTok ke rupiah (penentu nilai gift) |
| `PARTY_TIER1_IDR` | `50000` | Ambang nilai gift untuk **Pesta Joget** (Rp) |
| `PARTY_TIER2_IDR` | `100000` | Ambang nilai gift untuk **Pesta Raya** (Rp) |
| `PARTY_TIER1_MS` | `9000` | Durasi Pesta Joget (ms) |
| `PARTY_TIER2_MS` | `14000` | Durasi Pesta Raya (ms) |

Catatan AI, TikTok, dan TTS sama dengan versi pertama:

- **Claude** default `claude-haiku-5-5`; tanpa API key / jika gagal → fallback aturan lokal. Balasan selalu divalidasi dan dibersihkan (maks. 15 kata).
- **TikTok Live** memakai `tiktok-live-connector` (tidak resmi, tanpa login). Akun harus sedang live. Error tampil di kartu status & dicoba ulang otomatis.
- **TTS Edge** menyiapkan audio **komentar penonton + balasan Pak Mayor** (`speech`) sebelum keputusan diumumkan, menyimpan cache di `data/tts-cache/`, dan memanaskan balasan statis di background. Teks TTS dibatasi 520 karakter; `speech` sendiri maksimal 500 karakter. Kalau gagal/lambat → fallback suara browser atau estimasi durasi. `TTS_ENGINE=browser` melewati server TTS sepenuhnya.
- **TikTok Live** juga mendengarkan event **gift** (lewat `WebcastEvent.GIFT` + `enableExtendedGiftInfo: true`) untuk memberi VIP 15 menit dan menghitung nilai Pesta Joget/Pesta Raya; event chat tetap dinilai seperti biasa. Hanya event final combo (`repeatEnd !== false`) yang diproses supaya nilai tidak dobel.
- Query params overlay: `?tts=0`, `?sfx=0`, `?audio=0` (mis. `/overlay?tts=0&sfx=0` untuk membisukan total — termasuk musik pesta), dan `?theme=christmas|off|auto` untuk tema Natal. Tanpa audio, fase bicara memakai estimasi durasi kata; dengan audio, overlay menunggu suara selesai. Musik pesta mengikuti `sfx` (nyala kecuali `sfx=0` atau `audio=0`).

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
| `POST` | `/api/test/gift` | `{ "username", "giftName"?, "diamondCount", "repeatCount"? }` → simulasi gift: VIP 15 menit + Pesta Joget/Raya |
| `POST` | `/api/reset` | Kosongkan statistik, papan, riwayat (dan warga 3D), batalkan pesta |
| `GET` | `/api/tts?text=...&decision=allow\|reject\|ban` | Audio MP3 TTS (cached) |
| `WS` | `/ws` | Overlay & control room |

Perbedaan kecil: pesan `init` untuk overlay kini menyertakan `tts: { engine, voice, available }`, sehingga overlay tahu harus meminta `/api/tts` atau langsung memakai suara browser. `GET /api/status` juga menyertakan `party: { enabled, diamondRateIdr, tier1Idr, tier2Idr, tier1Ms, tier2Ms, labels }`. Overlay juga mengekspos `window.__kota3d.debug()` untuk memeriksa jumlah warga (termasuk `vip`, `crown`, posisi `x/y/z`, `armZ` saat joget), status pintu (`doorsOpen`), mood & posisi/tangan Pak Mayor (`mayorX`, `mayorPosY`, `mayorZ`, `mayorRightArmZ`), kacamata hitam (`sunglasses`), fase bicara (`talking`, `camMode`, `camBlend`), pesta (`party: { id, tier, elapsed, duration, bursts, ending }`), panggung Pesta Raya (`stageParty: { blend, target, visible }`), tamu VIP pengirim pesta (`partyGuest: { username, kind, crown, vip, x, y, z, scale }`), tema Natal (`theme: { christmas, night, snowflakes, snowBlobs, snowVisible, snowFade, mayorOutfit, santaHat, hatStyle, capVisible, mustache, beardVisible, reindeer: { idle, x, z, headYaw, headNod, earZ, tailYaw, paw, noseGlow }, tree: { x, z, lights, gifts, starSpin }, gateLights, fairyLights, twinkle, fairyTime }`), bintang (`stars: { count, sparkles, visible, fade, time }`), waktu, dan draw call.

Payload `decision` sama seperti versi pertama, ditambah:

- `speech` — teks yang diucapkan Pak Mayor: `"<komentar penonton>. <balasan>"` (placeholder `(tidak memberikan alasan)` dilewati; maks. 500 karakter).
- `vip` — `true` hanya bila pengunjung diterima (`allow`) dan ditandai VIP.

Pesan WebSocket tambahan:

- `{ type: "vip", username, giftName, expiresAt }` — dikirim ke control room saat gift diterima (VIP 15 menit).
- `{ type: "party", party: { id, tier, label, durationMs, username, displayName, giftName, initial, color, diamonds, amountIdr, ts } }` — dibroadcast ke overlay & control room saat nilai gift mencapai ambang Pesta Joget (`tier: "joget"`) atau Pesta Raya (`tier: "pesta"`).
- `{ type: "state", state }` — dikirim ulang saat pengirim gift yang sudah menjadi warga kota langsung diubah jadi VIP (mahkota & badge `VIP` aktif).

Pesan overlay → control room (iframe preview): `kota-receh:speak`, `kota-receh:cut` (batalkan TTS induk saat presentasi dipotong pesta), `kota-receh:reveal`, `kota-receh:party` (putar musik pesta).

Untuk integrasi kustom, cukup sambung ke `/ws`, kirim `hello` role `overlay`, lalu gambar sendiri karakter/animasi 3D-mu.

---

## Testing

```bash
npm test
```

47 tes backend (AI, prefilter, speech, VIP, nilai gift & tier pesta, parse gift, `markCitizenVip`, store, antrean, API/WebSocket, TTS) lulus. Alur 3D juga diuji di browser headless (Chrome + GPU):

- **fase bicara**: `review` → `speaking` → `reveal` → `idle` teramati; saat `speaking` kamera `closeup` (`camBlend` → 1), `talking: true`, `mayorMood: 'speaking'`, pintu `doorsOpen: 0`, stempel belum muncul, indikator *PAK MAYOR BERBICARA…* tampil;
- **urutan gerbang**: reveal baru terjadi setelah durasi bicara selesai (selisih < 0,3 dtk dari estimasi); `allow` membuka gerbang di reveal, `reject`/`ban` tetap tertutup sampai idle;
- **allow → pengunjung masuk, dipromosikan jadi warga, berjalan di kota, tetap ada setelah reload**;
- **reject → pintu tetap tertutup saat reveal lalu terbuka lagi saat idle**;
- **ban → Pak Mayor marah, pintu tetap tertutup, warga yang di-ban hilang dari kota, pengunjung terlempar**;
- **reset → warga 3D hilang**;
- **VIP**: chip & bingkai emas di kartu, badge di papan warga, badge `★ VIP` di riwayat control room, mahkota 3D pada pengunjung & warga, status `vip` tersimpan setelah restart, dan `reject`/`ban` tidak pernah VIP walau diminta;
- **tema Natal**: otomatis aktif di musim Natal (`theme.christmas: true`, `night: true`) dan **suasana otomatis malam Natal** (`time.clock: '20:30'`, `mode: 'christmas'`, `phase: 'malam'`, 620 bintang); `?time=12:00` tetap menimpa jadi siang untuk pengetesan; `snowflakes: 3400`, `snowBlobs > 160` (naik ±205 termasuk salju pohon/kado), `mayorOutfit: 'santa'`, `santaHat: true`, `hatStyle: 'bent-fur-trim'`, `capVisible: false`, `mustache: 'white-bushy'`, `beardVisible: true`; area atap rumah kiri jauh lebih terang (+±55 luminansi) dibanding `?theme=off`; badan Pak Mayor merah (42% piksel merah vs 36% biru saat `off`); area wajah didominasi putih (51% vs 10% saat `off` — kumis & jenggot putih); dekorasi tampil (`reindeer.idle: true`, `tree.lights: 32`, `tree.gifts: 7`, `gateLights: 35`, `fairyLights: 67`); idle rusa beranimasi (kepala/ekor/telinga/hidung berubah antar sampel), bintang pohon berputar, 67 lampu berdenyut (`twinkle`, `fairyTime`); piksel putih salju & warna lampu gerbang berubah antar frame (salju turun + lampu kelap-kelip); close-up bicara memakai topi melengkung merah + bulu/pom putih utuh di layar, kumis/jenggot putih, & salju; Pesta Raya saat Natal tetap memakai topi Sinterklas + kacamata hitam + jenggot; `?theme=off` mematikan semuanya (topi mayor, kumis gelap, tanpa rusa/pohon/kado/lampu); chip **🎄 Tema Natal** di control room men-toggle `theme=off`/`theme=christmas` di URL preview sambil mempertahankan pilihan waktu, dan `Waktu asli` + tema Natal kembali ke malam Natal 20:30;
- **teks ngobrol per kata**: fase `speaking` memecah komentar + balasan menjadi 18 span `.speech-word` (8 komentar + 10 balasan); awal bicara hanya 1–4 kata terlihat, kata lain `opacity: 0`, tepat satu kata aktif `.is-current`; tengah ucapan kata muncul bertahap & berurutan (komentar penuh dulu sebelum balasan mulai); kata terakhir tampil sebelum `reveal`, lalu teks penuh + stempel muncul; dengan audio aktif (Web Speech headless) progres per kata tetap bertahap sampai selesai sebelum reveal (±8,7 dtk);
- **control room**: toggle **Mode VIP** aktif lalu otomatis mati setelah kirim; dengan **Suara: On**, pesan `kota-receh:speak` dikirim sebelum `kota-receh:reveal` dengan jeda sesuai durasi bicara (±5 dtk);
- **prioritas pesta / cut ucapan**: saat Pak Mayor sedang `speaking` (close-up, `talking: true`), gift Pesta Joget maupun Pesta Raya langsung memotong presentasi dalam < 0,3 dtk → fase `idle`, TTS lokal dibatalkan, pesan `kota-receh:cut` dikirim ke control room sebelum `kota-receh:party`, stempel tersembunyi, dan keputusan yang dipotong tidak pernah reveal belakangan;
- **pesta mengantrekan keputusan**: keputusan baru saat Pesta Joget/Pesta Raya aktif (atau saat panggung kembali) tidak menyerobot — baru dipresentasikan setelah banner hilang & panggung kembali;
- **Pesta Joget = hanya joget**: gift 300 diamond (Rp 60.000) memicu `tier: "joget"` 9 dtk; Pak Mayor, warga, & tamu VIP pengirim (`partyGuest.kind: "joget"`, `crown: true`) joget di tempat; `stageParty.blend: 0` (tanpa panggung), `sunglasses: false`, `bursts: 0` (tanpa konfeti/lampu pelangi); banner/pamflet `PESTA JOGET!` tampil lalu `hidden` + `display: none` + atribut `data-party` terlepas setelah selesai; warga & kartu idle kembali normal;
- **Pesta Raya = panggung khusus**: gift 600 diamond (Rp 120.000) memicu `tier: "pesta"` 14 dtk; `stageParty.blend` naik ke 1, `sunglasses: true`, Pak Mayor di tengah panggung (`mayorX ≈ -1,8`, `mayorZ ≈ 5,35`, `mayorPosY ≈ 1,15–1,4`), tamu VIP pengirim di ring dengan `crown: true`, warga kota bergerak memutar mengelilingi Mayor (jarak ring 1,6–3,6, `armZ < -1,3`); setelah selesai `stageParty.target: 0` & `party.ending: true` (panggung keluar perlahan, `blend` turun bertahap), lalu panggung/tamu hilang, kacamata lepas, Mayor & warga kembali ke posisi semula, dan keputusan tertunda baru diproses; **Reset** saat Pesta Raya membersihkan semuanya seketika;
- **crown VIP pengirim gift/pesta**: warga yang sudah ada di kota dan mengirim gift (walau di bawah ambang pesta) langsung bermahkota (`crown: true`, `vip: true`, state tersimpan); kalau pengirim Pesta Raya sudah jadi warga, tidak ada tamu duplikat — dia ikut di ring panggung dengan mahkota;
- **control room Pesta Joget**: panel menampilkan ambang dari server (`Rp 50.000` / `Rp 100.000` / `Rp 200 / diamond`), tombol **Tes Pesta Joget** & **Tes Pesta Raya** memicu pesta di preview + toast; dengan **Suara: On**, pesan `kota-receh:party` (tier + durasi) dikirim ke parent untuk memutar musik, dan `kota-receh:cut` membatalkan TTS;
- **bintang kelap-kelip**: malam 21:00 menampilkan 620 bintang + 30 bintang kilau (`visible: true`, `fade: 1`), waktu shader terus berjalan, dan piksel area langit berubah jelas antar frame (bukti kedip); senja 18:45 mulai muncul dengan fade parsial (`0,764`); siang 12:00 bintang disembunyikan (`visible: false`, `fade: 0`); preview control room (resolusi internal 0,72×) juga jalan tanpa error shader;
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
| Gift besar tidak memicu Pesta Joget/Raya | Kurs/ambang tidak cocok dengan nilai item, `PARTY_ENABLED=false`, atau event tidak membawa `diamondCount` | Cek nilai item di `extendedGiftInfo`; sesuaikan `GIFT_DIAMOND_RATE_IDR` / `PARTY_TIER1_IDR` / `PARTY_TIER2_IDR`; coba tombol **Tes Pesta Joget/Raya** di control room; pastikan `PARTY_ENABLED=true` |
| Pesta jalan tapi musik tidak terdengar | `sfx=0`/`audio=0` di URL overlay, audio belum di-unlock, atau Suara control room Off | Di OBS centang **Control audio via OBS** (atau nyalakan **Suara: On** di control room); buka `/overlay` tanpa `sfx=0`; klik halaman sekali di tab biasa |
| Pesta tidak muncul saat combo gift | Event antara (`repeatEnd=false`) belum final | Normal; combo dihitung sekali saat event terakhir (`repeatEnd=true`) dengan total `repeatCount` |
| Gift pesta datang tapi Pak Mayor tetap bicara | Presentasi/ucapan belum terpotong | Pastikan memakai versi terbaru; event party memanggil `cutPresentation()` + `kota-receh:cut`. Cek `window.__kota3d.debug().party` dan `stage.dataset.party` |
| Pesta Raya selesai tapi panggung/banner masih ada | Animasi keluar atau override CSS | Banner memakai atribut `hidden` + `data-party` dilepas; panggung butuh ±1 dtk animasi keluar. Pastikan tidak ada `data-party=""` tersisa; versi ini memakai `removeAttribute('data-party')` |
| Crown VIP tidak muncul di pengirim gift | Pengirim belum/tidak muncul di scene atau state lama | Kalau sudah jadi warga, gift berikutnya memanggil `markCitizenVip` & broadcast state; kalau belum, saat pesta ia muncul sebagai tamu VIP bermahkota (`partyGuest`) |
| Suasana tidak cocok dengan jam | Jam/zona waktu PC salah, atau URL overlay punya `?time=...` | Cek jam Windows, buka `/overlay` tanpa `time`, atau cek `window.__kota3d.debug().time` |
| Preview di control room beda dengan OBS | Chip **Suasana kota** di preview sedang memilih waktu lain (mis. Senja 17:30) | Klik **Waktu asli** di control room; chip tidak memengaruhi overlay OBS |

---

## Kredit & lisensi

- [Three.js](https://threejs.org/) r187 (MIT) — `public/vendor/THREE-LICENSE.txt`.
- Font **Bungee** & **Nunito** (SIL Open Font License) — dibundel lokal.
- [`tiktok-live-connector`](https://github.com/zerodytrash/TikTok-Live-Connector) (tidak resmi) dan [`msedge-tts`](https://www.npmjs.com/package/msedge-tts).
- Seluruh model 3D (Pak Mayor, gerbang, kota, warga, properti) dan tekstur dibuat prosedural di `public/js/scene3d.js`.
