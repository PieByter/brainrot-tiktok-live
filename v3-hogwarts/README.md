# 🏰 Hogwarts 3D — Overlay TikTok Live Malam Sihir

> Versi **Hogwarts** dari overlay TikTok Live Kota Receh. **Kepala Hogwarts** — penjaga portal berjubah putih, bertopi sihir putih, berjanggut putih, dan memegang tongkat bercahaya — menilai komentar penonton di malam berbintang. Di tengah fasad istana berdiri **satu portal ajaib raksasa** di dalam lengkungan batu setengah lingkaran; **warnanya berubah sesuai tim yang dipilih/diputuskan** — **Gryffindor** merah, **Hufflepuff** kuning, **Slytherin** hijau, **Ravenclaw** biru, **Royal Champion** ungu (VIP untuk penyawer/pengirim gift), dan **Death Eaters** hijau neon–ungu (dulu Dark Magic, sihir terlarang) — Portal tampil netral ungu–emas dengan tag `PORTAL HOGWARTS` saat idle; begitu karakter penonton selesai masuk ke pusaran portal, warnanya kembali netral dan tag nama tim hilang sampai komentar berikutnya. **Sorting Hat** 3D melayang dan berputar di atas **panggung Sortir** untuk memilihkan tim. Di langit malam, **ghoul-ghoul melayang seperti hantu** — tembus pandang, berekor kabut, bermata menyala, tanpa sapu & bukan manusia — ditemani kucing, kodok, dan rusa patronus perak. Overlay punya **dua tema** yang bergantian otomatis mengikuti jam lokal: **pagi** (langit biru hangat + matahari terbit, burung hantu tidur dengan Zzz) dan **malam** (langit gelap berbintang + bulan, burung hantu melek). Seekor **burung hantu** bertengger di **kayu bentuk T di samping kiri Kepala Hogwarts**: **melek dan menoleh saat malam** (18.00–06.00) serta **tidur dengan animasi Zzzz melayang saat pagi** (06.00–18.00) — memang nocturnal! Paksa temanya lewat `?time=pagi` / `?time=malam`. Penonton yang **diterima masuk Hogwarts** berjalan ke panggung Sortir, berganti kostum tim, lalu tersedot masuk ke **portal timnya** dan tinggal di halaman mengelilingi panggung; yang **ditolak** tetap di luar portal; yang **dibanned** diusir dengan kutukan Death Eaters.

Folder ini (`tiktok-live/v3-hogwarts/`) adalah versi baru yang **terpisah** dari `v1-2d/` (port `3000`) dan `v2-3d/` (port `3100`). Ketiganya bisa dijalankan bersamaan. Versi lama tidak diubah. Roadmap & PRD pengembangan lanjutan ada di [`../PRD.md`](../PRD.md).

> **Baru (Fase 1 PRD):** 🏆 **Piala Asrama** (poin 6 tim dari komentar diterima & gift, juara mingguan/bulanan, aksen emas di portal utama), **tampilan terpisah** `/scene` (3D saja) & `/hud` (HUD saja, latar transparan), **layout vertikal 9:16** (`?layout=portrait`), dan tombol **Rekam klip 15 dtk** di control room.

> **Baru (Fase 2 PRD — Engagement):** ✨ **Gift kecil berefek** (bunga/hati → taburan bintang, petir → kilat langit, combo ≥ 5× → hujan meteor, lainnya → percikan Royal; cooldown 1,5 dtk per pengirim) · ⚔️ **Duel Penyihir** ±6 dtk (gift bertema duel / `!duel` / tombol control room; pemenang dari poin Piala Asrama tim + bonus nilai gift) · 🗳️ **Perintah chat & voting** (`!vote`, `!predict`, `!duel`, `!patronus`, `!cup`) + polling HUD · 🎬 **Klip 15 dtk ber-HUD + audio** (kanvas komposisi 3D + HUD + WebAudio/TTS).

| Piala Asrama di HUD + aksen emas portal | Layout vertikal 9:16 |
| --- | --- |
| ![Piala Asrama: bar skor 6 tim, delta poin, juara mingguan/bulanan, portal utama bercincin emas](docs/overlay-housecup.png) | ![Overlay Hogwarts 3D layout portrait 9:16: HUD di bagian atas (papan 3 kolom + Piala Asrama) dan 3D tampil lebar penuh di tengah](docs/overlay-portrait.png) |

![Overlay Hogwarts 3D saat idle — 1 portal ajaib netral di fasad lengkung, bulan, ghoul melayang seperti hantu, Kepala Hogwarts berjubah putih](docs/overlay-idle.png)

![Fase menilai: Sorting Hat raksasa berputar di atas panggung Sortir, pengunjung berlari ke panggung](docs/overlay-review.png)

![Tema pagi: matahari keemasan bersinar dengan mahkota sinar, 4 penyihir Hogwarts terbang menaiki sapu di langit biru, tanpa ghoul/bulan, burung hantu tidur di kayu T dengan Zzz](docs/overlay-pagi.png)

![Fase bicara: kamera zoom ke wajah Kepala Hogwarts, teks ngobrol muncul per kata](docs/overlay-speaking.png)

![Reveal Gryffindor: stempel tim, konfeti, portal berubah merah–emas, penyihir baru terbang masuk ke portal](docs/overlay-allow.png)

![Pesta Sihir: semua penyihir & Kepala Hogwarts menari di halaman, kembang api sihir](docs/overlay-spell.png)

![Royal Ball: panggung emas khusus dengan backdrop Royal Ball, semua menari mengelilingi Kepala Hogwarts](docs/overlay-royal-ball.png)

| Control Room | Penghuni 6 tim di halaman |
| --- | --- |
| ![Control room Hogwarts 3D](docs/control-room-top.png) | ![Penghuni dari 6 tim berjalan mengelilingi panggung Sortir di depan portal ajaib](docs/overlay-town.png) |

| Royal Champion (penyawer) | Death Eaters | Ditolak | Diban |
| --- | --- | --- | --- |
| ![Reveal Royal Champion](docs/overlay-royal.png) | ![Reveal Death Eaters](docs/overlay-death.png) | ![Ditolak](docs/overlay-reject.png) | ![Dibanned](docs/overlay-ban.png) |

| Duel Penyihir (fase cast) | Pemenang duel dirayakan |
| --- | --- |
| ![Duel Penyihir: dua karakter saling tembak sihir di depan portal, banner DUEL PENYIHIR, polling tim di HUD](docs/overlay-duel.png) | ![Pemenang duel: banner emas @siti_cerdas MENANG, konfeti dan kembang api](docs/overlay-duel-win.png) |

| Gift kecil: taburan bintang | Polling tim (!vote) di HUD |
| --- | --- |
| ![Gift kecil Bunga memicu taburan bintang + toast](docs/overlay-giftfx.png) | ![Polling tim di bawah Piala Asrama dengan suara Gryffindor, Hufflepuff, Ravenclaw](docs/overlay-poll.png) |

![Klip 15 detik dengan HUD hasil komposisi kanvas (brand, statistik, Piala Asrama, polling, kartu keputusan Ravenclaw, watermark) — siap diunggah ke TikTok](docs/clip-hud.png)

---

## Apa yang baru di versi Hogwarts?

| Bagian | v2 (Kota Receh 3D) | **v3 Hogwarts 3D (folder ini)** |
| --- | --- | --- |
| Tema | Gerbang kota + Pak Mayor | **Fasad pelengkung setengah lingkaran dengan 1 portal ajaib yang berubah warna sesuai tim + panggung Sortir + istana dengan 2 tema (pagi & malam) + Kepala Hogwarts berjubah & topi sihir putih** |
| Tim | — | **6 tim**: 4 standar (Gryffindor, Hufflepuff, Slytherin, Ravenclaw) + 2 non-standar (**Royal Champion** khusus penyawer, **Death Eaters** — dulu Dark Magic) |
| Sorting | — | **Sorting Hat 3D** melayang berputar di atas panggung Sortir saat menilai; pilihan tim di komentar/control room dihormati, atau otomatis dari sifat komentar (aturan lokal) / saran AI |
| Keputusan | allow / reject / ban | Tetap **Izinkan (masuk Hogwarts + disortir ke portal tim)** / **Tolak (tetap di luar portal)** / **Ban (diusir, Hall of Shame)** |
| VIP | VIP 15 menit untuk pengirim gift | **Royal Champion**: semua pengirim gift otomatis Royal Champion 15 menit; jika diterima langsung masuk tim Royal Champion; warga yang sudah masuk langsung naik kelas (mahkota, jubah ungu-emas) saat mengirim gift |
| Pesta | Pesta Joget & Pesta Raya | **Pesta Sihir** (≥ Rp 50.000) & **Royal Ball** (≥ Rp 100.000) dengan panggung emas, backdrop Royal Ball, kembang api sihir, dan antrean prioritas yang memotong ucapan |
| Gift kecil | — | **Gift di bawah ambang pesta tetap berefek**: bunga/hati → **taburan bintang**, petir → **kilat langit**, combo `repeatCount ≥ 5` → **hujan meteor**, lainnya → **percikan Royal**; cooldown **1,5 dtk per pengirim** (`GIFT_EFFECT_COOLDOWN_MS`); toast di control room & HUD |
| Duel & chat | — | **Duel Penyihir** ±6 dtk: 2 karakter saling tembak sihir, pemenang = poin Piala Asrama mingguan tim + bonus gift (Rp 5.000 = 1 poin), lalu dirayakan dengan konfeti & kembang api. Perintah chat **`!vote`, `!predict`/`!tebak`, `!duel`, `!patronus`, `!cup`** + **polling tim** di HUD; prediksi benar **+3 poin Piala Asrama** |
| Latar | Kota warna-warni + siang/malam real-time | **Tema pagi & malam otomatis**: **malam** = 700 bintang kelap-kelip (36 bintang kilau) + bulan besar ber-halo + **7 ghoul melayang seperti hantu**; **pagi** = langit biru hangat + **matahari keemasan dengan mahkota 12 sinar berputar**, tanpa bulan/bintang/ghoul, digantikan **4 penyihir terbang menaiki sapu**; 1 portal ajaib berubah warna, panggung Sortir, burung hantu di kayu T (melek malam / tidur + Zzz saat pagi), 2 kucing, 3 kodok, rusa patronus, lilin melayang, debu sihir |
| Karakter | Pak Mayor + chibi kota | **Kepala Hogwarts** (jubah putih, topi sihir putih, janggut & kumis putih, tongkat kristal + wand) + chibi penyihir dengan topi/jubah/syal per tim, **Royal Champion bermahkota**, **Death Eaters ber-hood dengan mata & aura hijau** |
| HUD | Papan warga + Hall of Shame | Papan **Penyihir Hogwarts** + **peta 6 tim dengan penghitung** + **Piala Asrama** (bar skor 6 tim, juara mingguan 👑 & bulanan 🏆) + **polling tim** (`!vote`) + Hall of Shame + kartu keputusan dengan chip tim yang baru diungkap saat reveal + banner Duel Penyihir & toast event |
| Piala Asrama | — | Komentar diterima **+10 poin** untuk timnya; setiap gift menambah poin **Royal Champion** (`clamp(round(rupiah / 5.000), 5, 250)`); rollover otomatis mingguan (Senin) & bulanan dengan arsip juara; **portal utama fasad diberi cincin + glow emas** selama ada pemimpin |
| Produksi / OBS | `/overlay` 16:9 saja | **`/scene`** (3D saja), **`/hud`** (HUD saja, latar transparan, tanpa WebGL), **`?layout=portrait`** (1080×1920), tombol **🎬 Rekam klip 15 dtk** di control room — **WebM berisi 3D + HUD + audio** (kanvas komposisi + WebAudio/TTS) |
| Font | Bungee + Nunito | **Cinzel Decorative + Cinzel** untuk judul/heading bertema sihir, Bungee & Nunito untuk angka/isi (semua lokal, OFL) |

Yang tetap sama: **control room**, **AI Claude opsional + fallback aturan lokal**, **konektor TikTok Live**, **TTS Edge + fallback browser**, filter keamanan (kata kasar, spam/link, prompt injection), antrean berjeda, penyimpanan state, dan format API/WebSocket yang mudah diintegrasikan.

---

## Mulai cepat

Prasyarat: **Node.js 20+** dan browser/OBS dengan **WebGL 2** (disarankan OBS modern dengan akselerasi GPU).

```powershell
cd D:\personal\tiktok-live\v3-hogwarts
npm install
npm run dev        # atau: npm start
```

| Halaman | URL | Keterangan |
| --- | --- | --- |
| Control Room | `http://localhost:3200/` | Uji keputusan, pilih tim, tes pesta, preview 3D, **Rekam klip 15 dtk**, riwayat |
| Overlay OBS | `http://localhost:3200/overlay` | Tempel ke Browser Source **1920×1080** (lengkap 3D + HUD) |
| Scene 3D saja | `http://localhost:3200/scene` | Layer bawah OBS / klip bersih |
| HUD saja (transparan) | `http://localhost:3200/hud` | Layer atas OBS di atas `/scene` atau kamera |
| Vertikal 9:16 | `http://localhost:3200/overlay?layout=portrait` | Stage 1080×1920 (juga untuk `/scene` & `/hud`) |

Tanpa `.env`, semuanya langsung jalan: AI memakai aturan lokal + Sorting Hat, TikTok nonaktif, dan suara memakai Edge TTS (butuh internet saat suara baru pertama kali dibuat; kalau gagal otomatis fallback ke suara browser/estimasi durasi). Salin `.env.example` menjadi `.env` untuk mengatur Claude, TikTok, TTS, atau ambang pesta.

> Ingin menjalankan versi lain juga? `v1-2d/` di port `3000` dan `v2-3d/` di port `3100`. Tidak saling mengganggu.

---

## 6 Tim Hogwarts

| Tim | Jenis | Warna | Cara mendapatkannya |
| --- | --- | --- | --- |
| 🦁 **Gryffindor** | Standar | Merah–emas | Pilih eksplisit di komentar (`Gryffindor`, `Grifindor`, `Gryff`) / control room, atau sifat berani/petualang |
| 🦡 **Hufflepuff** | Standar | Kuning–hitam | Pilih eksplisit (`Hufflepuff`, `Huflepuff`) / control room, atau sifat setia, tulus, suka membantu/memasak/merawat |
| 🐍 **Slytherin** | Standar | Hijau–perak | Pilih eksplisit (`Slytherin`, `Sliterin`, `Slytheryn`) / control room, atau sifat ambisius, cerdik, strategis, pemimpin |
| 🦅 **Ravenclaw** | Standar | Biru–perunggu | Pilih eksplisit (`Ravenclaw`, `Raven`) / control room, atau sifat cerdas, bijak, suka buku/riset/teknologi |
| 👑 **Royal Champion** | **Non-standar (VIP penyawer)** | Ungu kerajaan–emas | **Hanya untuk penyawer**: pengirim gift TikTok (otomatis Royal Champion 15 menit), Mode Royal Champion di control room, atau `vip: true` / `team: "royal"` di API |
| 💀 **Death Eaters** | **Non-standar** | Ungu gelap–hijau neon (portal hijau–ungu) | Pilih eksplisit (`Death Eaters`, `Death Eater`, `Death`, `Pelahap Maut`, `Topeng Perak`) / control room, atau sifat gelap (kutukan, ramuan terlarang, mayat, hantu, iblis, bayangan, dll.). Alias lama `Dark Magic`, `Dark`, `sihir hitam`, `ilmu hitam` tetap diterima dan diarahkan ke Death Eaters |

**Aturan penting:**

- **Pilihan eksplisit dihormati** saat keputusan *allow*. Kalau komentar menyebut beberapa tim, yang paling awal disebut yang dipakai; pilihan di control room/API mengalahkan kata di komentar.
- **Tanpa pilihan** → Sorting Hat memilih otomatis dari sifat komentar (aturan lokal, deterministik) atau saran tim dari Claude (tetap divalidasi).
- **Royal Champion tanpa sawer** → permintaan `Royal Champion` dari penonton yang belum/tidak mengirim gift **tidak langsung diberikan**; Sorting Hat mengalihkannya ke salah satu dari **4 tim standar**, dan balasan mengingatkan bahwa *Royal Champion khusus penyawer* (`royalDenied: true` di payload).
- **VIP selalu menang** — kalau pengunjung sedang berstatus Royal Champion (gift aktif 15 menit, Mode Royal Champion, atau `vip: true`) dan diterima, tim finalnya **selalu Royal Champion**, apa pun pilihan tim lainnya.
- **Ditolak / dibanned tidak pernah dapat tim** (`team: null`, `vip: false`).
- **Penolakan** artinya penonton **tidak masuk Hogwarts** — ia berbalik pulang, semua portal tetap tenang, papan tidak berubah.
- **Penyawer yang sudah jadi penyihir** dan mengirim gift lagi langsung di-upgrade jadi Royal Champion (jubah, mahkota, aura emas) tanpa duplikat dan tersimpan permanen di `state.json`.
- Komentar yang meminta **Death Eaters** tetap melewati filter keamanan & penilaian alasan; Death Eaters bukan jalan pintas untuk spam/toxic.

---

## Cara pakai control room

1. **Kirim komentar uji** — isi username + komentar/alasan. Contoh cepat: **🦁 Gryffindor**, **🦅 Ravenclaw**, **💀 Death Eaters**, **Generik** (biasanya ditolak), **Spam** (ban filter), **Tantang AI** (ban filter prompt injection).
2. **Pilihan Tim / Asrama** — klik salah satu dari 7 tombol: **Sorting Hat** (otomatis), 4 tim standar, **Royal Champion**, atau **Death Eaters**. Pilihan berlaku untuk tombol **Kirim ke Kepala Hogwarts** maupun tombol manual, lalu otomatis kembali ke *Sorting Hat* setelah terkirim.
3. **Mode Royal Champion (PENYAWER)** — toggle khusus penyawer/VIP; mengaktifkannya otomatis memilih tim Royal Champion, dan mematikannya mengembalikan pilihan tim sebelumnya. Cocok untuk menguji Royal Champion tanpa mengirim gift.
4. **Tombol manual** — **Izinkan / Tolak / Ban** langsung mengirim keputusan ke overlay tanpa AI. Isi **Balasan Kepala Hogwarts** untuk balasan sendiri. Untuk *Izinkan*, tim mengikuti pilihan tim; untuk *Tolak/Ban*, pilihan tim diabaikan.
5. **Preview Overlay 3D** — iframe di kanan menampilkan panggung 3D secara live. Nyalakan **Suara: On** untuk mendengar efek + TTS + musik pesta di control room (sinkron dengan preview); biarkan **Suara: Off** kalau OBS sudah mengambil audio `/overlay`. Tombol **🎬 Rekam klip 15 dtk** di header preview meminta 15 detik terakhir dari preview 3D lalu mengunduh file `.webm` ke folder Download. Tombol **Tema** di **topbar (pusat control)** dan di bawah header (**🕒 Otomatis / ☀️ Siang / Pagi / 🌙 Malam**) mengganti suasana pagi/siang ↔ malam secara langsung di preview **dan** overlay OBS.
6. **Pesta Sihir Gift** — panel menampilkan ambang & kurs dari server + dua tombol tes: **Tes Pesta Sihir** (gift tiruan ≥ Rp 50.000) dan **Tes Royal Ball** (≥ Rp 100.000). Gift tiruan lewat jalur yang sama dengan gift TikTok asli: pengirim jadi Royal Champion 15 menit dan pesta langsung jalan di preview/OBS.
7. **Duel, Voting & Gift Kecil** — panel baru: tombol **⚔️ Mulai Duel Penyihir** (2 penyihir bertarung ±6 dtk di halaman; pemenang dihitung dari poin Piala Asrama mingguan tim + bonus gift), tombol tes **Tes Gift Bunga / Petir / Combo 5×** (gift 1 diamond yang memicu efek kecil), dan **hasil polling tim real-time** (`!vote`). Panel ini juga menampilkan daftar perintah chat yang didukung.
8. **Riwayat Keputusan** — mencatat keputusan terakhir (tersimpan di `data/state.json`) dengan chip tim berwarna, badge `★ ROYAL`, dan catatan `♛ tanpa sawer → dialihkan` bila permintaan Royal Champion ditolak halus.
9. **Reset data** — menghapus statistik, papan penyihir, Hall of Shame, riwayat, **poin & juara Piala Asrama**, **polling tim, prediksi & cooldown perintah chat**, semua penyihir 3D di sekitar panggung Sortir, status Royal Champion sementara, antrean, serta membatalkan pesta/duel yang sedang berjalan.

![Control room saat preview menampilkan Royal Ball & riwayat keputusan dengan chip tim](docs/control-room-ball.png)

### Yang terjadi di panggung 3D

- **Fase menilai (±1,5 dtk)** — pengunjung 3D berjubah netral (`Belum Disortir`) berlari ke **panggung Sortir** di tengah halaman; **Sorting Hat 3D raksasa** muncul melayang dan berputar di atasnya; portal utama berdenyut tenang dalam warna netral. HUD menampilkan *MENILAI…* dan menyembunyikan identitas tim.
- **Fase bicara (sampai suara selesai)** — kamera **zoom halus ke wajah Kepala Hogwarts** (topi putih, kumis & janggut putih, mata biru), mulutnya buka-tutup mengikuti suku kata, alis & kepala bergerak, tongkat dan wand berkedip. TTS membacakan **komentar penonton lalu balasan Kepala Hogwarts**; teks di kartu muncul **per kata** mengikuti suara (kata aktif disorot emas), tidak ada portal yang menyala, stempel belum muncul.
- **ALLOW → MASUK HOGWARTS + TIM** — setelah selesai bicara: Kepala Hogwarts melompat girang, melambai dengan wand, mengangkat tongkat; **Sorting Hat berputar cepat lalu lenyap**; konfeti warna tim meledak; **portal langsung berubah warna sesuai tim yang diputuskan** (pusaran, cincin, glow, lis pilar, dan papan nama tim di puncak lengkungan ikut berganti), menyala terang, berpusar lebih cepat, dan memancarkan berkas cahaya warna tim; pengunjung berganti kostum sesuai tim (jubah/topi/syal; Royal Champion bermahkota & berjubah ungu-emas; Death Eaters ber-hood ungu dengan trim, mata, dan aura hijau). Ia terbang melengkung naik dari panggung Sortir menuju pusaran portal, mengecil, lalu **tersedot ke dalam portal** dan **resmi jadi penghuni yang berjalan mengelilingi panggung Sortir**. Begitu karakter selesai tersedot masuk ke portal, portal langsung kembali ke warna netral dan tag nama tim di puncak lengkungan hilang — tidak menyimpan keadaan tim sebelumnya. HUD menampilkan chip tim (`🦁 Gryffindor`, `★ ROYAL CHAMPION`, `💀 Death Eaters`, dll.), stempel tim di fasad, dan badge tim di papan.
- **REJECT → DITOLAK!** — Kepala Hogwarts menggeleng lesu, **portal tetap netral & tenang** (sub-stempel *PORTAL HOGWARTS TERTUTUP*), pengunjung berbalik dan pulang ke kanan, debu bertiup. Papan & jumlah penyihir tidak berubah.
- **BAN → DIBANNED!** — Kepala Hogwarts marah (alis menukik, mulut menganga, uap keluar dari topi), layar bergetar, **portal berubah warna menjadi Death Eaters** (hijau neon–ungu) saat fasad berkedip **ungu–hijau** (kutukan Death Eaters, sub-stempel *KUTUKAN DEATH EATERS*), **petir sihir** menyambar pengunjung hingga terlempar berputar ke udara, percikan ungu/hijau meledak. Nama masuk **Hall of Shame**; jika ia sebelumnya penghuni, ia hilang dari halaman; setelah idle portal kembali netral.
- **Idle** — portal kembali berdenyut & berpusar pelan dalam warna netral **putih mutiara–emas** bertag `PORTAL HOGWARTS`, Sorting Hat menghilang, Kepala Hogwarts bernapas santai & berkedip; para penghuni terus berjalan mengelilingi panggung Sortir; ghoul melayang seperti hantu di langit kiri, burung hantu di kayu T melek & menoleh saat malam atau tidur dengan Zzzz melayang saat pagi, kucing mengibaskan ekor, kodok melompat sesekali, rusa patronus melompat pelan, lilin melayang & debu sihir berkelip. Semua latar (langit, matahari/bulan, bintang, awan, kabut, lampu) mengikuti tema pagi/malam.
- **Prioritas pesta** — kalau gift pesta datang saat Kepala Hogwarts sedang **menilai / bicara / menampilkan hasil**, presentasi & TTS langsung dipotong seketika (pesan `hogwarts:cut` dikirim ke control room), HUD/scene di-reset ke idle, state terbaru dari presentasi yang dipotong tetap diterapkan ke papan (agar statistik/penghuni tidak tertinggal), lalu pesta langsung dimulai. Keputusan baru yang masuk selama pesta **diantrekan** dan baru dipresentasikan setelah pesta (dan panggung Royal Ball) selesai kembali.

Penghuni yang sudah masuk **disimpan di state** (`data/state.json`), jadi kalau overlay/OBS di-reload, mereka otomatis muncul lagi di halaman. Klik **Reset data** untuk mengosongkannya.

---

## 👑 Royal Champion (Penyawer / Gift TikTok)

**Royal Champion adalah status + tim non-standar**, bukan keputusan keempat. `reject` dan `ban` tidak pernah menjadi Royal Champion walaupun diminta.

**Cara mendapatkannya:**

1. **Gift TikTok Live** — penonton yang mengirim **gift** (berapa pun nilainya, ≥ 1 diamond) otomatis dicatat sebagai Royal Champion selama **15 menit** (butuh `TIKTOK_USERNAME` + konektor TikTok aktif). Control room menerima toast `♛ @user mengirim gift … → otomatis Royal Champion 15 menit!`. Kalau dalam 15 menit ia berkomentar dan diterima, keputusannya menjadi tim Royal Champion.
2. **Warga yang sudah masuk mengirim gift** — karakternya di halaman langsung berganti jubah ungu-emas, memakai mahkota, label emas `ROYAL CHAMPION`, dan statusnya tersimpan di `state.json` (riwayat allow-nya juga naik jadi Royal Champion).
3. **Mode Royal Champion di control room** — aktifkan toggle atau klik kartu tim Royal Champion sebelum mengirim komentar uji/tombol manual.
4. **API** — kirim `vip: true` atau `team: "royal"` ke `/api/test/judge` atau `/api/test/manual`. Untuk *allow*, tim final menjadi `royal` dan `vip: true`.

**Yang didapat Royal Champion:**

- Balasan khusus penyawer (`Royal Champion! Penyawer hebat seperti dirimu pantas masuk Hogwarts.`, dll. — dari AI atau aturan lokal).
- Di 3D: jubah ungu kerajaan berhias emas, kerah bulu putih, cape, **mahkota emas berpermata**, aura keemasan, label `ROYAL CHAMPION`, dan **portal Royal Champion (ungu–emas) menyala** saat reveal.
- Di HUD: chip `★ ROYAL CHAMPION`, bingkai avatar emas, badge `Royal` + ikon mahkota di papan, badge `★ ROYAL` di riwayat, penghitung `★` di peta tim.
- Sebagai tamu saat pesta: muncul sebagai **tamu Royal Champion bermahkota** di halaman (Pesta Sihir) atau di lingkaran panggung (Royal Ball).

**Tanpa sawer?** Jika penonton menulis `Royal Champion` di komentar tetapi belum mengirim gift / bukan VIP, Sorting Hat **tidak** memasukkannya ke Royal Champion: ia dialihkan ke tim standar (atau Death Eaters bila juga disebut) dan balasan menjelaskan *Royal Champion khusus penyawer*. Di payload keputusan terdapat `royalDenied: true` dan `requestedTeam: "royal"` (opsional, untuk integrasi).

---

## 🪄 Pesta Sihir & Royal Ball (gift TikTok)

Setiap gift TikTok dihitung nilainya:

```text
nilai gift (Rp) = diamondCount item × repeatCount (jumlah kirim) × GIFT_DIAMOND_RATE_IDR
```

- Setiap item TikTok punya `diamondCount` berbeda; untuk combo (`repeatCount`), hanya event final (`repeatEnd`) yang dihitung agar tidak dobel.
- Kurs default **`GIFT_DIAMOND_RATE_IDR=200`** (1 diamond ≈ Rp 200), bisa diubah di `.env`. Dengan default: **250 diamond = Rp 50.000**, **500 diamond = Rp 100.000**.

| Tier | Syarat nilai gift (default) | Durasi | Yang terjadi |
| --- | --- | --- | --- |
| **Pesta Sihir** (`spell`) | ≥ `CELEBRATION_TIER1_IDR` = **Rp 50.000** | `CELEBRATION_TIER1_MS` = **9 dtk** | **Semua menari di halaman**: Kepala Hogwarts mengangkat tongkat & kedua tangan, para penghuni dan tamu Royal Champion (bermahkota) menari di tempat menghadap kamera. Kembang api sihir berwarna meledak di celah langit kiri secara berkala + kilau debu sihir. Tanpa panggung. Banner `PESTA SIHIR!` dengan progress bar. |
| **Royal Ball** (`ball`) | ≥ `CELEBRATION_TIER2_IDR` = **Rp 100.000** | `CELEBRATION_TIER2_MS` = **14 dtk** | **Panggung emas khusus muncul** di halaman depan (di depan fasad portal): lantai dansa bintang ungu-emas, pilar emas dengan bola cahaya, backdrop `ROYAL BALL`, bola sihir menggantung, orb warna mengelilingi panggung, konfeti berkala. Kamera pindah ke panggung; **Kepala Hogwarts berdiri di tengah**, para penghuni & tamu Royal Champion menari memutar mengelilingi beliau. Setelah selesai, panggung & backdrop memudar, kamera dan semua karakter kembali halus ke panggung Sortir/halaman. |

**Hal penting yang terjadi saat pesta dipicu:**

- **Cut langsung (prioritas)** — presentasi yang sedang berjalan (menilai, bicara dengan TTS, atau reveal) langsung dipotong; timer dibatalkan, TTS dihentikan, `hogwarts:cut` dikirim ke control room agar suara induk berhenti, HUD/scene di-reset, lalu pesta dimulai (biasanya < 0,3 dtk). Presentasi yang dipotong tidak akan muncul lagi belakangan.
- **Keputusan saat pesta = antre** — komentar/keputusan baru selama pesta (atau saat panggung Royal Ball kembali) disimpan di antrean dan baru dipresentasikan setelah pesta selesai & animasi kembali tuntas. State terbaru dari keputusan yang dipotong tetap diterapkan ke papan agar statistik tidak tertinggal.
- **Banner/pamflet langsung hilang** — banner `PESTA SIHIR!` / `ROYAL BALL!` beserta progress bar dihapus seketika saat pesta selesai (`hidden` + atribut `data-celebration` dilepas); kartu keputusan idle muncul kembali dengan transisi halus.
- **Musik pesta** — musik sintetis Web Audio: Pesta Sihir = arpeggio lonceng sihir ceria dengan ketukan ringan; Royal Ball = waltz anggun 3/4 (harpa, selo, lonceng). Diputar di overlay OBS; di control room dengan **Suara: On** musik dipicu lewat pesan `hogwarts:celebration`.
- **VIP tetap jalan** — gift di bawah Rp 50.000 tidak memicu pesta, tetapi pengirim tetap Royal Champion 15 menit (dan mahkota langsung aktif bila ia sudah jadi penghuni).
- **Antrean & Reset** — beberapa gift besar berdekatan diantrekan (maks. 3; jeda ±0,42 dtk untuk Pesta Sihir, ±1,28 dtk + waktu panggung kembali untuk Royal Ball). **Reset data** membatalkan pesta, panggung, tamu, dan presentasi seketika.
- **Nonaktif** — set `CELEBRATION_ENABLED=false` untuk mematikan pesta otomatis (tombol tes di control room ikut nonaktif; Royal Champion dari gift tetap berlaku).

**Coba tanpa TikTok Live:**

- Di control room: panel **Pesta Sihir Gift** → klik **Tes Pesta Sihir** atau **Tes Royal Ball**.
- Lewat API:

```bash
# 300 diamond × Rp 200 = Rp 60.000 → Pesta Sihir 9 dtk + Royal Champion 15 menit
curl -X POST http://localhost:3200/api/test/gift \
  -H "Content-Type: application/json" \
  -d '{"username":"sultan_sihir","giftName":"Mobil Sport","diamondCount":300,"repeatCount":1}'

# 600 diamond × 2 = 1.200 diamond = Rp 240.000 → Royal Ball 14 dtk
curl -X POST http://localhost:3200/api/test/gift \
  -H "Content-Type: application/json" \
  -d '{"username":"raja_ball","giftName":"TikTok Universe","diamondCount":600,"repeatCount":2}'
```

Respons berisi `gift` (`diamonds`, `amountIdr`, `unitDiamonds`, `repeatCount`, …) dan `celebration` (`tier`, `label`, `durationMs`, …) atau `celebration: null` kalau belum mencapai ambang.

---

## ⚔️ Gift Kecil, Duel Penyihir, Voting & Prediksi (Fase 2 PRD)

### Gift kecil tetap berefek (GF-01…GF-03)

Gift yang **di bawah ambang pesta** (< `CELEBRATION_TIER1_IDR`) tidak lagi sekadar jadi Royal Champion — pengirim tetap dapat **Royal Champion 15 menit + poin Piala Asrama Royal**, dan overlay menampilkan efek 3D singkat sesuai kategori:

| Kategori | Contoh nama gift | Efek 3D (`scene.playGiftEffect`) | Label |
| --- | --- | --- | --- |
| Bunga / hati | `Bunga`, `Mawar`, `Hati`, `Heart`, `Bouquet` | **Taburan bintang** — 38 bintang emas/pink/putih berkilau jatuh dari langit | `taburan bintang` |
| Petir | `Petir`, `Kilat`, `Lightning`, `Badai`, `Thunder` | **Kilat langit** — 3 sambaran petir biru-putih di langit + kilau | `kilat langit` |
| Combo | `repeatCount ≥ 5` (item apa pun) | **Hujan meteor** — 24 meteor ungu/emas melesat diagonal dengan ekor & ledakan kecil | `hujan meteor` |
| Default | item lain (mis. `Kopi`, `Mobil Sport` kecil) | **Percikan warna Royal** — ledakan glow ungu–emas di portal & panggung | `percikan Royal` |

- **Prioritas:** combo `repeatCount ≥ 5` menang atas kategori nama; gift yang mencapai ambang pesta **tidak** memakai efek kecil (Pesta Sihir/Royal Ball yang jalan); gift pemicu duel juga tidak memakai efek kecil.
- **Cooldown per pengirim** — `GIFT_FX_COOLDOWN_MS` (default **1500 ms**): maksimal 1 efek per pengirim per 1,5 dtk; gift kedua tetap memberi Royal Champion + poin + broadcast `state`, hanya efek 3D-nya ditahan (`giftEffectSuppressed: true` di respons API). Pengirim lain tidak terpengaruh.
- **Toast** — broadcast `{ type: "giftEffect", effect }` ke overlay & control room: overlay main efek 3D + toast `✨ @user kirim Bunga → taburan bintang (+poin Royal)`; control room menampilkan toast yang sama. SFX `audio.playGiftEffect(kind)`.
- **Uji cepat:** control room panel **Duel, Voting & Gift Kecil** → **Tes Gift Bunga / Petir / Combo 5×**, atau `POST /api/test/gift` (`diamondCount: 1`).

### Duel Penyihir (DU-01…DU-03)

- **Pemicu:** gift bertema duel (nama item mengandung `Duel`, `Pedang`, `Tinju`, `Sarung Tangan`, `Perisai`, `Shield`, `Battle`, `Tarung` — atau flag `duel: true`), perintah chat **`!duel`**, atau tombol **⚔️ Mulai Duel Penyihir** di control room (`POST /api/test/duel`).
- **Duelis & tim:** penantang = pengirim gift (tim `Royal Champion`) atau pengguna `!duel` (tim pilihan `!vote`-nya bila ada, kalau tidak dipilih deterministik); lawan = pemimpin mingguan standar saat itu atau rival standar deterministik yang berbeda tim (`src/duel.js`).
- **Pemenang** dihitung dari **poin Piala Asrama mingguan tim + bonus nilai gift**: `skor = poin_minggu_tim + round(giftIdr / 5000)`. Skor seri → tie-break deterministik dari hash nama & tim. Gift lawan (`giftIdrB` di API) bisa membalikkan hasil.
- **Animasi ±6 dtk (default `DUEL_DURATION_MS=6000`):**
  1. `faceoff` (±0,8 dtk) — dua penyihir berdiri berhadapan di halaman (x −1,25 & 2,05, z 4,75) dengan label nama & seragam timnya; banner `⚔️ DUEL PENYIHIR!` muncul di atas dengan progress bar.
  2. `cast` — bergantian menembakkan **bolt sihir** (3 lapis glow, ukuran 0,92) tiap ±0,42 dtk; kena target → kilau ledakan + target terpental kecil. Bendera `DUEL PENYIHIR` tampil di HUD.
  3. `finish` (mulai ±72% durasi = 4,32 dtk) — pemenang melepas **bolt pamungkas** besar (1,3) + petir; yang kalah terlempar ke belakang, tertunduk, asap kecil; **pemenang melompat & menari** dengan konfeti, kembang api, glow burst warna timnya. Banner berubah emas: `🏆 @pemenang MENANG!` + skor. SFX `playDuelStart` / `playDuelWin`.
  4. Setelah 6 dtk (mengikuti `elapsed` scene, bukan timer buta — sinkron walau FPS drop) banner hilang & karakter duel dihapus.
- **Prioritas & antrean (DU-03):** presentasi keputusan yang sedang berjalan dipotong saat duel datang; keputusan baru selama duel **diantrekan** dan baru dipresentasikan setelah duel selesai. Pesta Sihir/Royal Ball yang sedang berjalan **tidak dipotong** — duel menunggu di antrean; sebaliknya pesta yang datang saat duel memotong duel. Reset membatalkan duel & antreannya.
- **Debug:** `window.__hogwarts3d.debug().duel` → `{ active, phase: 'faceoff'|'cast'|'finish', elapsed, duration, winnerAt, winner, winnerUsername, winnerTeam, ending, bolts, challenger:{username,team,x,y,z}, opponent:{...} }`; `debug().fxCount` untuk partikel aktif. `window.__hogwartsHud.duel()` → status banner pemenang. Scene API: `scene.startDuel(duel)`, `scene.stopDuel(immediate)`, `scene.getDuelState()`.

### Perintah chat & voting (CMD-01…CMD-03)

Komentar live (TikTok) yang diawali `!` ditangani `src/commands.js` sebelum masuk antrean AI. Untuk mencoba tanpa live gunakan `POST /api/test/chat` `{ "username", "comment": "!vote ravenclaw" }`.

| Perintah | Alias | Cooldown/user | Efek |
| --- | --- | --- | --- |
| `!vote <tim>` | `!pilih`, `!v` | — | Menambah/mengganti suara polling **"Tim mana yang menang malam ini?"** di strip polling HUD (6 tim, suara terbanyak disorot emas) **dan** menyimpan tim pilihan untuk **komentar berikutnya bila komentarnya belum menyebut tim** (sekali pakai; komentar yang menyebut tim tetap memakai tim di komentar). Pilihan `royal` hanya dihitung di polling — tidak otomatis menjadikan Royal Champion tanpa sawer. Broadcast `poll` + `chatCommand` + toast. |
| `!predict <tim>` | `!tebak`, `!prediksi` | — | Memprediksi tim yang akan dipilih untuk **komentar diterima berikutnya**. Saat ada keputusan `allow` dengan tim X: setiap pemain yang memprediksi X mendapat **+3 poin Piala Asrama** untuk tim X (broadcast `state` + `chatCommand` `🎯 Prediksi @user benar!`), lalu semua prediksi direset. Prediksi salah tidak memberi poin. |
| `!duel` | `!tarung` | **30 dtk** | Memicu Duel Penyihir (pemain jadi penantang). |
| `!patronus` | `!expecto` | **15 dtk** | Memanggil **rusa patronus perak** — kilau & burst biru-perak di sekitar patronus, toast `🦌 @user memanggil Patronus <Tim>!`, SFX `playPatronus`; broadcast `spell` + `chatCommand`. |
| `!cup` | `!piala`, `!housecup` | **8 dtk** | Menampilkan juara **Piala Asrama** minggu & bulan berjalan di toast overlay/control room (broadcast `chatCommand` dengan `houseCup`). |

- **Polling HUD:** strip `#pollStrip` di bawah Piala Asrama — pertanyaan, 6 chip tim (emblem + nama + jumlah suara, yang memimpin disorot), total suara; chip yang naik beranimasi bump. Di portrait HUD-atas strip berada tepat di bawah Piala Asrama; di portrait HUD-kanan di bawah papan. Data tersimpan di runtime server (ikut init overlay/control & `/api/status` → `poll`).
- **Cooldown & anti-spam:** cooldown per pengguna per perintah untuk `!duel`, `!patronus`, `!cup`; perintah yang masih cooldown dibalas toast `⏳ @user tunggu N dtk…` tanpa memicu aksi. Perintah tak dikenal dibalas petunjuk singkat. Semua kooldown, polling, prediksi, dan preferensi tim direset oleh **Reset data**.
- **Respons `/api/test/chat`:** `{ ok, handled, command, username, text, ... }` — untuk `!vote`/`!predict` memuat `team`, `teamLabel`, `poll`/`totalPredictions`; untuk `!duel` memuat `duel`; untuk `!patronus` memuat `spell`; untuk `!cup` memuat `houseCup: { week, month }`. Komentar bukan perintah dapat diantrekan dengan `"enqueue": true`.

---

## 🏆 Piala Asrama (House Cup)

Piala Asrama memberi alasan penonton kembali live: setiap interaksi yang sah menambah poin untuk tim.

| Aksi | Poin |
| --- | --- |
| Komentar **diterima** (`allow`) dengan tim final (termasuk Royal Champion) | **+10 poin** untuk tim tersebut |
| Setiap **gift** (TikTok Live maupun `/api/test/gift`) | Poin untuk **Royal Champion**: `clamp(round(amountIdr / 5000), 5, 250)` — Rp 50.000 = 10 poin, Rp 100.000 = 20 poin, gift 1 diamond (Rp 200) = 5 poin |
| **Prediksi benar** (`!predict <tim>` / `!tebak <tim>`) | **+3 poin** untuk tim yang diprediksi (setiap pemain yang prediksinya benar saat ada keputusan `allow`; semua prediksi direset setelah satu keputusan `allow`) |
| `reject` / `ban` | Tidak menambah poin |

- **Dua papan berjalan** — `week` (mulai Senin 00:00 waktu lokal) dan `month` (tanggal 1), plus `lifetime` (total sepanjang masa). Semua tersimpan di `data/state.json` → `houseCup`.
  ```json
  "houseCup": {
    "week": { "key": "2026-12-14", "points": { "gryffindor": 20, "hufflepuff": 10, "slytherin": 10, "ravenclaw": 10, "royal": 5, "death": 0 },
              "lastChampion": { "team": "hufflepuff", "points": 80, "key": "2026-12-07", "endedAt": 1765238400000 } },
    "month": { "key": "2026-12", "points": { "...": 0 }, "lastChampion": null },
    "lifetime": { "...": 0 },
    "updatedAt": 1766000000000
  }
  ```
- **Rollover otomatis** — setiap load, `getState`, keputusan baru, atau poin gift, sistem membandingkan kunci periode dengan waktu sekarang. Bila minggu/bulan berganti: juara periode lama (poin tertinggi; seri → urutan tim) diarsipkan ke `lastChampion`, poin periode direset ke 0, `revision` naik, file disimpan.
- **Di HUD** — panel **🏆 PIALA ASRAMA** (di bawah ribbon, di atas panggung): 6 sel tim berisi emblem, nama, **poin minggu ini**, dan bar relatif terhadap pemimpin; label `👑 Minggu ini: …` dan `🏆 Bulan ini: …`. Saat poin bertambah, sel ber-`is-bumped` dan menampilkan delta hijau (`+10`, `+12`, …).
- **Di 3D** — selama ada pemimpin minggu/bulan berjalan, **portal utama fasad** (yang label & warnanya mengikuti tim aktif) mendapat **aksen emas**: cincin emas di lengkungan luar dan glow emas berdenyut. Saat belum ada poin, grup emas disembunyikan sehingga tidak menambah draw call.
- **Reset data** mengosongkan poin, `lifetime`, dan arsip juara.
- **Cek cepat**: `window.__hogwartsHud.houseCup()` → `{ weekLeader, monthLeader, weekPoints, monthPoints, lifetime, weekKey, monthKey, lastWeekChampion, lastMonthChampion }`; `window.__hogwarts3d.debug().houseCup` → `{ weekLeader, monthLeader, goldPortals, goldVisible }`.

---

## 📺 Tampilan Terpisah, Layout 9:16 & Klip 15 Detik

### `/overlay`, `/scene`, `/hud`

| URL | Isi | Cocok untuk |
| --- | --- | --- |
| `/overlay` | Lengkap: 3D + seluruh HUD | Browser Source tunggal (default) |
| `/scene` | **3D saja** (kanvas, vignette, efek alarm); semua HUD & stempel disembunyikan | Layer bawah di OBS, klip 3D bersih, dipadukan dengan `/hud` |
| `/hud` | **HUD saja** di atas latar **transparan**; kanvas 3D tidak dibuat (hemat GPU). Stempel keputusan & banner pesta ikut di sini | Layer atas di OBS di atas `/scene` atau kamera/facecam |

- Ketiga halaman memakai WebSocket yang sama; `/scene` dan `/hud` yang dibuka bersamaan menerima event keputusan/pesta yang sama sehingga sinkron. Query `?view=scene|hud` juga diterima.
- Aktifkan audio hanya di **satu** Browser Source (mis. `/scene` atau `/overlay` dengan *Control audio via OBS*), atau matikan audio di semuanya dan pakai **Suara: On** di control room.
- Contoh OBS: Source 1 = `http://localhost:3200/scene?layout=portrait`; Source 2 = `http://localhost:3200/hud?layout=portrait` (centang *Shutdown source when not visible* boleh dimatikan agar sinkron).

### Layout vertikal 9:16 (`?layout=portrait`)

Tambahkan `?layout=portrait` (alias `?ratio=9:16`, `vertical`, `9x16`, `story`) di `/overlay`, `/scene`, maupun `/hud`:

- Stage virtual **1080×1920**, `fitStage()` menskalakan ke jendela; kanvas 3D memakai buffer rasio 9:16 dan kamera `fov 42` khusus portrait.
- **HUD di bagian atas (default, `?hud=top`)** — semua panel disusun di atas & bawah supaya 3D tampil **lebar penuh di tengah** tanpa tertutup panel kanan:
  - Baris 1: brand (kiri) + 3 kartu statistik (kanan); baris 2: ribbon instruksi lebar penuh; baris 3: **papan Penyihir Hogwarts** lebar penuh dengan grid 3 kolom (daftar penyihir | peta 6 tim + panduan singkat | Hall of Shame); baris 4: **Piala Asrama** 6 tim dalam satu baris; bawah: kartu keputusan lebar penuh. Stempel keputusan & banner pesta tampil di tengah area 3D.
  - Kamera portrait-atas memakai lebar penuh: Kepala Hogwarts + tongkat di kiri, portal utama & panggung Sortir di tengah-kanan; close-up bicara pas di tengah tanpa tertutup panel.
- `?hud=right` (alias `kanan`) mengembalikan tata letak lama: papan di kolom kanan (x 680–1056), Piala Asrama di kiri bawah, dan komposisi kamera digeser ke kolom kiri (faktor 0.26 wide / 0.33 close-up).
- Untuk `/hud?layout=portrait` (HUD saja, latar transparan), semua panel menumpuk di atas & bawah sehingga bagian tengah-bawah layar bebas untuk kamera/3D di belakangnya.

### Rekam klip 15 detik terakhir

- Halaman overlay (`/overlay` & `/scene`, bukan `/hud`) menjalankan **rolling recorder** dengan **kanvas komposisi** (1920×1080 atau 1080×1920 untuk portrait): tiap frame kanvas WebGL 3D digambar ke kanvas kedua lalu **HUD digambar ulang di atasnya** (`public/js/cliphud.js`) — brand, 3 statistik, Piala Asrama, polling tim, kartu keputusan/alasan+balasan+putusan, banner pesta/duel, toast event, dan watermark `HOGWARTS 3D • LIVE`. Hasilnya `MediaRecorder` **WebM VP9/VP8 + Opus** (6 Mbps video, 128 kbps audio) yang siap diunggah ke TikTok.
- **Audio klip** — `audio.js` punya **bus rekaman** Web Audio (`MediaStreamDestination`): SFX sintetis (fanfare, whoosh, pesta, duel, gift kecil, patronus) + TTS server (bila `TTS_ENGINE=edge`) dirutekan ke trek audio klip. Agar tidak dobel suara dengan control room, iframe preview (`?preview=1&audio=0`) menjalankan bus ini dalam **mode monitor senyap** — suara tidak keluar dari iframe tetapi tetap terekam ke klip; di OBS (`/overlay` tanpa `audio=0`) audio tetap terdengar sekaligus terekam. Web Speech API browser tidak bisa direkam (hanya TTS server/Edge + SFX).
- Rekaman dibagi segmen `clip` detik (default 15, ubah lewat `?clip=3..30`; matikan dengan `?record=0`); segmen selesai terakhir disimpan di memori. Permintaan saat segmen berjalan sudah ≥ separuh durasi akan memfinalisasi segmen tersebut agar klip paling segar; bila baru dimuat, control room menampilkan pesan menunggu.
- Di control room, tombol **🎬 Rekam klip 15 dtk** mengirim `hogwarts:unlock-audio` lalu `postMessage({ type: 'hogwarts:clip-request', requestId })` ke iframe preview. Overlay membalas `hogwarts:clip-ready` berisi `Blob` WebM; control room mengunduh `hogwarts-<timestamp>.webm` dan menampilkan toast durasi/ukuran.
- **batasan**: HUD yang digambar di klip adalah **versi kanvas** dari data HUD (bukan tangkapan DOM apa adanya) supaya tetap 30 fps; emoji mengikuti font sistem. Web Speech API (fallback TTS browser) tidak ikut terekam — gunakan Edge TTS atau biarkan SFX/musik yang mengisi audio.
- Debug: `window.__hogwartsClip = { supported, seconds, state(), snapshot(), requestClip() }` — `state()` memuat `composited: true`, `hud: true`, `audio`, `audioTracks`, `width`, `height`, `mimeType`; `snapshot()` mengembalikan data URL PNG kanvas komposisi (HUD + 3D). `window.__hogwartsHud = { view, layout, houseCup(), poll(), duel(), toast(), clip() }`. Scene debug juga memuat `layout`, `hudLayout` (`top`/`right`), `viewport`, `houseCup`, `giftFx`, `duel`, `fxCount`, `patronus.castCount`; `window.__hogwartsHud.hud` bernilai `top`/`right`.

---

## 🌅🌙 Tema Pagi & Malam — panggung 3D (`public/js/scene3d.js`)

Semua dibangun **prosedural** dengan geometri Three.js + tekstur canvas — tanpa file model 3D atau gambar eksternal (kecuali font).

- **Dua tema: pagi & malam (otomatis)** — mengikuti **jam lokal** (pagi 06.00–18.00, malam 18.00–06.00) dan bisa dipaksa lewat `?time=pagi` / `?time=malam` (alias `siang`/`day` dan `night`). Di control room, tombol **Tema: 🕒 Otomatis / ☀️ Siang / Pagi / 🌙 Malam** di **topbar (pusat control)** dan di bawah header preview mengganti tema **secara live di preview dan overlay OBS** lewat WebSocket (`{ type: 'theme', theme: 'day' | 'night' | 'auto' }`) tanpa reload; pilihan tersimpan di server selama proses berjalan sehingga overlay/OBS yang baru dibuka ikut memakainya, dan **Otomatis** mengembalikannya mengikuti jam lokal. Peralihan dianimasikan halus ±1 dtk (langit, kabut, bintang, bulan ↔ matahari, awan, dan lampu utama):
  - **Tema malam** — gradien langit biru tua → ungu, **700 bintang** (36 bintang kilau 4 sirip) berkelap-kelip di GPU, **bulan besar** ber-halo dengan kawah di langit kiri, awan malam tipis ungu, kabut malam `#0a1030`, lampu utama biru dingin.
  - **Tema pagi/siang** - gradien langit biru cerah → krem & persik hangat di horizon, **matahari terbit keemasan dengan mahkota 12 sinar berputar** di langit kiri; **bulan, bintang, dan ghoul hilang total** (tidak digambar sama sekali), awan putih-krem, kabut pagi `#cfdcf0`, lampu utama hangat & lebih terang; **4 penyihir Hogwarts (warna 4 tim) terbang melengkung di langit menaiki sapu** dengan jubah, syal berkibar, dan topi runcing; portal, Kepala Hogwarts, burung hantu tidur + Zzz, kucing, kodok, & patronus tetap tampil.
  - Bukit jauh dan **hutan terlarang** berisi pohon pinus gelap melengkapi cakrawala di kedua tema.
- **HUD mengikuti tema** — kartu idle di overlay berubah otomatis: *"Portal ajaib menyala di malam Hogwarts — tim mana yang memanggilmu?"* saat malam dan *"Portal ajaib bersinar di pagi Hogwarts — tim mana yang memanggilmu?"* saat pagi; `#stage[data-theme="pagi|malam"]` diisi untuk integrasi/CSS.
- **Ghoul melayang seperti hantu (bukan manusia, tanpa sapu)** — 7 ghoul tembus pandang berwarna pucat kehijauan dengan **mata menyala** dan mulut berongga, tubuh bagian bawahnya berupa **ekor kabut meruncing** yang bergoyang, lengan melayang terangkat ke depan, serta aura & pijar hijau lembut. Mereka mengambang naik-turun di **celah langit kiri di sekitar bulan** (serta di pita langit di atas fasad portal), sesekali melintas di depan bulan. Mereka **hanya muncul saat tema malam**; saat pagi ghoul memudar dan menghilang total. Tidak ada sapu terbang — ghoul murni melayang seperti hantu.
- **Penyihir menaiki sapu terbang (hanya tema pagi)** - 4 penyihir Hogwarts berjubah warna tim (Gryffindor, Slytherin, Ravenclaw, Hufflepuff) terbang melengkung di langit kiri-atas menaiki **sapu** (gagang kayu + jerami di belakang), membungkuk ke depan, kaki menggantung, tangan memegang gagang, syal & jubah berkibar, serta topi sihir runcing. Muncul memudar saat transisi ke pagi dan hilang saat malam - menggantikan ghoul di langit pagi.
- **Kayu bertengger bentuk T + 1 burung hantu (nocturnal)** — di **samping kiri Kepala Hogwarts** berdiri kayu bertengger berbentuk **T** (tiang vertikal, palang horizontal, penyangga diagonal, ikatan tali, dan alas batu di kaki tiang). Seekor burung hantu cokelat-krem bertengger di palang kanannya dan perilakunya mengikuti tema pagi/malam:
  - **Malam (tema malam) — melek**: mata bulat kuning dengan pupil gelap terbuka, kepala menoleh penasaran ke kiri-kanan, berkedip sesekali, sesekali mengembangkan sayap kecil — tetap bertengger di kayu T (tidak terbang).
  - **Pagi/siang (tema pagi) — tidur**: karena burung hantu itu nocturnal, ia tidur di tenggeran yang sama: sayap terlipat, kepala menunduk miring, **mata terpejam** (lengkung gelap), napas pelan, dan **animasi Zzzz melayang** (5 huruf Z keemasan bergaris tepi biru tua naik bergoyang & memudar). Peralihan pagi ↔ malam dianimasikan halus.
- **Hewan-hewan Hogwarts** — 2 **kucing** (hitam di rim lengkungan fasad kiri atas, oranye berjalan di depan fasad) dengan ekor bergoyang; 3 **kodok** melompat sesekali di atas plinth fasad; 1 **rusa patronus perak** bercahaya biru yang melompat pelan di langit kiri bawah bulan.
- **Kepala Hogwarts** — karakter 3D lengkap: jubah putih panjang berlis emas, panel krem berkancing emas, sabuk & gesper emas, jubah belakang, epaulet, bintang orde; kepala dengan mata biru, alis putih lebat, kumis & **janggut putih panjang** bercincin emas; **topi sihir putih** bertonjolan dengan pita emas & bintang-bintang; **tongkat kayu dengan bola kristal bercahaya** di sisi kiri dan **wand berujung pijar** di tangan kanan. Mood: `idle`, `review`, `speaking`, `happy`, `bored`, `angry`; saat pesta ia menari dengan kedua tangan terangkat.
- **Sorting Hat 3D** — topi kulit tua penyok dengan mata kuning menyala dan pinggiran emas; muncul melayang di atas **panggung Sortir** saat fase menilai, berputar & bergoyang, lalu berputar cepat dan mengecil saat reveal.
- **Penyihir (chibi) per tim** — mahasiswa penyihir dengan wajah lucu, rambut, topi sihir & syal warna tim, jubah dengan lis kontras, dan wand kecil:
  - **Gryffindor** merah–emas, **Hufflepuff** kuning–hitam, **Slytherin** hijau–perak, **Ravenclaw** biru–perunggu.
  - **Royal Champion**: jubah ungu kerajaan, cape & kerah bulu putih, **mahkota emas berpermata**, aura emas, label emas.
  - **Death Eaters**: jubah ungu gelap dengan **hood runcing**, lis & syal hijau neon, **mata menyala hijau**, **aura gelap**, label hijau.
  - Pengunjung awal berjubah netral (`Belum Disortir`) dan berganti kostum saat tim diungkap.
- **1 portal ajaib yang berubah warna + fasad pelengkung setengah lingkaran** — fasad batu **pelengkung setengah lingkaran** (dinding setengah cakram + persegi, lis batu & emas mengikuti lengkungan, 15 batu mahkota/voussoir, batu kunci, plinth fasad, dan dua menara sudut pengapit) membingkai **satu portal raksasa** di tengah, tepat di belakang panggung Sortir. Portal punya bingkai batu besar (dua pilar berlis warna tim, lengkungan batu archR 2,25, pusaran openR 1,65 dengan tekstur canvas, cincin ganda, glow, 3 orb mengorbit, dan **papan nama tim di puncak lengkungan**). Warnanya **berganti mulus mengikuti tim** dari 7 palet (netral + 6 tim):
  - **Netral / kosong (idle awal, setelah karakter masuk, setelah reset)**: putih mutiara–emas dengan papan nama `PORTAL HOGWARTS` — sengaja bukan warna tim mana pun (termasuk tidak mirip biru Ravenclaw / ungu Royal Champion).
  - **Gryffindor** merah–emas, **Hufflepuff** kuning–emas, **Slytherin** hijau–perak, **Ravenclaw** biru–perak, **Royal Champion** ungu–emas, **Death Eaters** hijau neon–ungu — papan nama di puncak lengkungan ikut berganti nama + ikon tim, dan lis pilar/pusaran/cincin/glow/orb di-blend ke warna tim.
  - Saat reveal *allow*: tekstur pusaran & papan nama langsung berganti ke tim terpilih, warna material di-blend halus, portal menyala + berkas cahaya; **begitu karakter selesai masuk ke pusaran** (atau saat idle/reset), portal kembali ke palet netral dan tag nama tim hilang. Saat *ban*: portal berubah ke palet Death Eaters lalu kembali netral saat idle.
  - Papan nama `HOGWARTS — SEKOLAH SIHIR & KESIHIRAN` bertengger di puncak lengkungan di atas papan nama portal; di tengah halaman: **panggung Sortir** bercahaya dengan cincin rune berdenyut tempat pengunjung menunggu & Sorting Hat melayang; dua brazier hangat di kiri-kanan depan fasad; kucing hitam duduk di rim lengkungan kiri atas.
  - Di belakang fasad: **Great Hall** dengan jendela panjang menyala, pintu gerbang emas, mawar jendela bundar, menara-menara beratap kerucut, sayap kastil, teras & tangga; halaman berbatu (plaza & jalan setapak) dengan lilin melayang dan **debu sihir** (88 partikel) yang melayang.
- **Panggung Royal Ball** — dibangun khusus dan muncul dengan fade: alas bertingkat, lantai dansa tekstur bintang, pilar emas dengan bola cahaya, backdrop `ROYAL BALL`, bola sihir menggantung berputar, 8 orb warna, konfeti berkala.
- **Pemotongan draw call** — semua mesh statis digabung per material (static batching); ghoul, burung hantu, kucing, kodok, patronus, Sorting Hat, dan bagian statis tiap penyihir digabung per material; bayangan directional dihitung sekali (`shadowMap.autoUpdate=false`), karakter memakai blob shadow; resolusi internal 3D 0,82× (preview 0,72×). Idle malam ±426 draw call / ±128 ribu segitiga; idle pagi ±425 draw call / ±126 ribu segitiga (dengan Zzz); saat Pesta Sihir dengan 6 penghuni + tamu ±692 draw call / ±166 ribu segitiga.
- **Fallback WebGL** — jika konteks WebGL hilang, overlay memuat ulang otomatis saat pulih; jika WebGL tidak tersedia, HUD tetap tampil dengan pesan *Panggung 3D tidak tersedia*.

> Cek cepat di console browser: `window.__hogwarts3d.debug()` menampilkan `projected` (posisi layar bulan, matahari, papan nama, wajah Kepala Hogwarts, bola tongkat, `dais`, `sortingHatSpot`, `portal`, `portalTop`, `portalLabel`, `owl`, `owlPerch`), `headmaster` (mood, kamera, mulut aktif, jubah/topi `putih`), `activePortal`, `portalTheme`, `portal` (label, warna `color`/`accent`/`deep`, `targetColor`, tekstur pusaran & papan nama, 7 tema, `active`, `intensity`), `sortingHat`, `stars` (termasuk `fade`), `moon` (termasuk `visible`), `sun` (posisi & `visible`), `timeOfDay` (`day`/`night`), `theme` (`pagi`/`malam`), `themeBlend`, `owlSleep`, `owlTimeSource` (`auto`/`override`), `zzzVisible`, `owls` (1 burung hantu: posisi, `sleeping`, `eyes`, jumlah `zzz`), `ghouls` (7, `ghost: true`, `broom: false`), `cats`, `toads`, `patronus`, `residents` (tim, vip, crown, posisi), `entrant`, `celebration`, `stage`, `partyGuest`, `fx`, `houseCup` (`weekLeader`, `monthLeader`, `goldPortals`, `goldVisible`), `layout` (`landscape`/`portrait`), dan `viewport`. Debug juga memuat `giftFx` (`count`, `lastKind`, `lastLabel`, `lastUsername`, `active`), `duel` (lihat bagian Duel), `fxCount`, dan `patronus.castCount`/`lastTeam`/`lastUsername`. Tersedia juga `window.__hogwarts3d.setVisible(nama, boolean)` dan `probe(nx, ny)` untuk QA. HUD mengekspos `window.__hogwartsHud` (`houseCup()`, `poll()`, `duel()`, `toast()`, `view`, `layout`, `clip()`) dan perekam klip `window.__hogwartsClip` (`supported`, `seconds`, `state()`, `snapshot()`, `requestClip()`). `debug().broomRiders` menampilkan 4 penyihir bersapu (posisi, `visible`, `broom: true`), dan tiap item `debug().ghouls` punya `visible` (`false` saat pagi).

---

## Alur data

```text
Komentar TikTok Live
        │  tiktok-live-connector
        ▼
Perintah chat? (!vote/!predict/!duel/!patronus/!cup) ──► src/commands.js ─► poll/spell/duel/chatCommand broadcast (+ poin prediksi)
        │ bukan perintah
        ▼
Preferensi !vote pengguna (bila komentar tidak menyebut tim & belum pernah dipakai) ─► requestedTeam
        │
        ▼
Antrean live (AI_INTERVAL_MS, default 3,5 dtk)
        │
        ▼
Filter lokal (kata kasar, spam/link, prompt injection) ──► BAN (team null)
        │ aman
        ▼
Claude API (JSON: decision, team, reply, mood) ──gagal/kosong──► aturan lokal + Sorting Hat
        │
        ▼
Sorting Hat final (src/teams.js):
  vip aktif? ──► royal
  pilih eksplisit (komentar/control room/AI)? ──► tim itu (kecuali royal tanpa vip → dialihkan)
  tidak memilih? ──► sifat komentar / hash deterministik
        │
        ▼
Sanitasi balasan (maks. 15 kata) ─► susun speech = komentar + balasan ─► siapkan TTS Edge
        │
        ▼
Simpan state (+tim, +vip, +stats.houses) ─► broadcast WebSocket /ws
        │
        ▼
Overlay 3D: review (pengunjung ke panggung Sortir, Sorting Hat berputar) → speaking (zoom wajah, kata per kata)
        → reveal (stempel tim / DITOLAK / DIBANNED, portal berubah warna sesuai tim, efek) → idle

Gift TikTok Live ─► parseGiftEvent (event final repeatEnd, extendedGiftInfo)
        │
        ├─► Royal Champion 15 menit (broadcast {type:"royal"}; warga existing langsung di-upgrade + state)
        ▼
Nilai gift = diamondCount × repeatCount × GIFT_DIAMOND_RATE_IDR (src/celebration.js)
        │ ≥ Rp 50.000 → Pesta Sihir 9 dtk      │ ≥ Rp 100.000 → Royal Ball 14 dtk
        ▼
broadcast {type:"celebration"} ─► Overlay: potong presentasi/TTS bila ada (hogwarts:cut)
        │                        → Pesta Sihir: semua menari di halaman + kembang api
        │                        → Royal Ball: panggung emas + semua menari memutar
        ├─ < ambang pesta & bukan gift duel ─► src/giftfx.js (cooldown 1,5 dtk/pengirim)
        │      broadcast {type:"giftEffect"} ─► Overlay: taburan bintang / kilat langit / hujan meteor / percikan Royal
        └─ gift bertema duel (Pedang/Tinju/Duel/… atau duel:true) ─► src/duel.js (skor tim + bonus gift)
               broadcast {type:"duel"} ─► Overlay: duel ±6 dtk (memotong presentasi; antrean keputusan menunggu)
        ▼
Selesai → banner langsung hilang → animasi kembali halus → antrean keputusan dilanjutkan
```

Tombol manual & form uji melewati AI dan antrean live, tetapi tetap memakai jalur TTS, state, dan WebSocket yang sama. Di control room, iframe preview mengirim pesan `hogwarts:speak` (mulai TTS), `hogwarts:cut` (batalkan TTS induk saat presentasi dipotong pesta/reset), `hogwarts:reveal` (efek suara putusan + tim), `hogwarts:celebration` (musik pesta), `hogwarts:duel` (mulai/menang duel), `hogwarts:gift-effect` (SFX gift kecil), dan `hogwarts:patronus` (SFX patronus) ke halaman induk.

---

## Struktur folder

```text
v3-hogwarts/
├─ src/                     # backend (Express + ws + AI + TikTok + TTS)
│  ├─ server.js             # entry point, default port 3200
│  ├─ app.js                # API, WebSocket, orkestrasi keputusan, gift → Royal Champion + pesta
│  ├─ teams.js              # 6 tim, alias komentar, Sorting Hat (sortTeam), sifat rumah
│  ├─ judge.js              # prefilter, Claude, aturan lokal + Sorting Hat, balasan per tim, speech
│  ├─ celebration.js        # nilai gift → tier Pesta Sihir / Royal Ball + durasi
│  ├─ giftfx.js             # klasifikasi gift kecil → efek 3D + cooldown 1,5 dtk per pengirim
│  ├─ duel.js               # Duel Penyihir: skor tim + bonus gift, pemenang, metadata duelis
│  ├─ commands.js           # parser perintah chat (!vote/!predict/!duel/!patronus/!cup) + cooldown per pengguna
│  ├─ tts.js                # Edge TTS + cache + circuit breaker (teks speech ≤ 520)
│  ├─ tiktok.js             # konektor TikTok Live: chat + parse gift (opsional)
│  ├─ config.js / store.js / queue.js / text.js
├─ public/
│  ├─ index.html            # control room Hogwarts 3D
│  ├─ overlay.html          # canvas WebGL + HUD overlay (peta 6 tim, stempel tim, banner pesta)
│  ├─ 404.html
│  ├─ css/                  # overlay.css, control.css, fonts.css (tema malam sihir)
│  ├─ js/
│  │  ├─ scene3d.js         # ⭐ seluruh panggung Three.js: istana, fasad lengkung + 1 portal ajaib berubah warna, panggung Sortir, Kepala Hogwarts, ghoul, hewan, Sorting Hat, chibi, panggung Royal Ball
│  │  ├─ overlay.js         # WebSocket + HUD + orkestrasi review → speaking → reveal → idle, prioritas pesta/duel, antrean, polling & toast, perekam klip komposisi
│  │  ├─ cliphud.js         # penggambar HUD kanvas untuk klip 15 dtk (brand, statistik, Piala Asrama, polling, kartu keputusan, banner, toast)
│  │  ├─ control.js         # form uji, pemilih 6 tim + Sorting Hat, Mode Royal Champion, tes pesta/duel/gift kecil, polling, preview, riwayat, reset
│  │  └─ audio.js           # SFX Web Audio per tim + TTS + musik pesta + SFX duel/gift/patronus + bus rekaman klip (MediaStreamDestination)
│  ├─ assets/               # font lokal (Cinzel, Cinzel Decorative, Bungee, Nunito) + favicon
│  └─ vendor/               # three.module.js, three.core.js, lisensi MIT Three.js (r187)
├─ test/                    # 88 tes backend (node --test)
├─ docs/                    # screenshot untuk README
├─ data/                    # dibuat otomatis: state.json + tts-cache/ (gitignored)
├─ .env.example
├─ package.json
└─ README.md
```

---

## Konfigurasi `.env`

Salin `.env.example` menjadi `.env`:

| Variabel | Default | Keterangan |
| --- | --- | --- |
| `PORT` | `3200` | Port server Hogwarts 3D (v1 `3000`, v2 `3100`) |
| `HOST` | `127.0.0.1` | Ubah ke `0.0.0.0` hanya jika perlu diakses dari perangkat lain di LAN |
| `ANTHROPIC_API_KEY` | kosong | Kosong = aturan lokal + Sorting Hat |
| `ANTHROPIC_MODEL` | `claude-haiku-5-5` | Model Claude; kode mengirim `effort: low` + thinking off untuk Haiku 5.5 |
| `AI_TIMEOUT_MS` | `12000` | Batas waktu Claude sebelum fallback |
| `AI_INTERVAL_MS` | `3500` | Jeda antar komentar live yang dinilai |
| `MAX_COMMENT_LENGTH` | `280` | Panjang komentar maksimal |
| `MAX_QUEUE_SIZE` | `20` | Kapasitas antrean live |
| `TTS_ENGINE` | `edge` | `edge` (Edge Read Aloud) atau `browser` (Web Speech API saja) |
| `TTS_VOICE` | `id-ID-ArdiNeural` | Suara Indonesia: `id-ID-ArdiNeural` / `id-ID-GadisNeural` |
| `TTS_WAIT_MS` | `9000` | Batas waktu menyiapkan suara sebelum keputusan tetap dikirim |
| `TIKTOK_USERNAME` | kosong | Username TikTok yang sedang live (tanpa `@`) |
| `TIKTOK_RETRY_MS` | `20000` | Jeda retry koneksi TikTok Live |
| `CELEBRATION_ENABLED` | `true` | Aktifkan Pesta Sihir/Royal Ball otomatis dari gift (`false` = nonaktif; Royal Champion tetap) |
| `GIFT_DIAMOND_RATE_IDR` | `200` | Kurs 1 diamond gift TikTok ke rupiah |
| `CELEBRATION_TIER1_IDR` | `50000` | Ambang nilai gift untuk **Pesta Sihir** (Rp) |
| `CELEBRATION_TIER2_IDR` | `100000` | Ambang nilai gift untuk **Royal Ball** (Rp) |
| `CELEBRATION_TIER1_MS` | `9000` | Durasi Pesta Sihir (ms) |
| `CELEBRATION_TIER2_MS` | `14000` | Durasi Royal Ball (ms) |
| `GIFT_EFFECT_COOLDOWN_MS` | `1500` | Cooldown efek gift kecil per pengirim (ms; `0` = tanpa cooldown) |
| `DUEL_ENABLED` | `true` | Aktifkan Duel Penyihir (gift duel, `!duel`, tombol control room) |
| `DUEL_DURATION_MS` | `6000` | Durasi satu Duel Penyihir (ms, 2000–20000) |

Catatan:

- **Claude** default `claude-haiku-5-5`; tanpa API key / jika gagal → fallback otomatis ke aturan lokal + Sorting Hat. Balasan selalu divalidasi dan dibersihkan (maks. 15 kata).
- **TikTok Live** memakai `tiktok-live-connector` (tidak resmi, tanpa login). Akun harus sedang live. Error tampil di kartu status & dicoba ulang otomatis. Gift diproses pada event final combo (`repeatEnd !== false`).
- **TTS Edge** menyiapkan audio **komentar penonton + balasan Kepala Hogwarts** (`speech`) sebelum keputusan diumumkan, menyimpan cache di `data/tts-cache/`, dan memanaskan balasan statis di background. Teks TTS dibatasi 520 karakter; `speech` maksimal 500 karakter. Kalau gagal/lambat → fallback suara browser atau estimasi durasi.
- **Query params overlay**: `?tts=0`, `?sfx=0`, `?audio=0` (mis. `/overlay?audio=0` untuk membisukan total termasuk musik pesta). Tanpa audio, fase bicara memakai estimasi durasi kata.
- **Tema pagi/malam + burung hantu**: default mengikuti jam lokal (pagi 06.00–18.00 → tema pagi dengan matahari terbit & burung hantu tidur + Zzzz; malam 18.00–06.00 → tema malam dengan bulan & bintang serta burung hantu melek di kayu T). Warna portal mengikuti tim yang diputuskan (bukan jam). Paksa lewat `?time=pagi` atau `?time=malam` (alias `?time=siang` / `?time=day` dan `?time=night`); parameter `time` di URL control room (`/?time=pagi`, `/?time=malam`) langsung mengirim tema ke server saat control room terhubung. Tombol tema di control room (**Otomatis / Siang-Pagi / Malam**) mengubah tema live untuk preview & OBS lewat pesan WebSocket `{ type: 'theme', theme: 'day' | 'night' | 'auto' }`; `GET /api/status` → `theme` (`'day'`, `'night'`, atau `null` = otomatis).

---

## Pasang di OBS / TikTok LIVE Studio

1. Tambah **Browser Source** (OBS: *Sources → + → Browser*; TikTok LIVE Studio: *Sources → Browser*).
2. URL: `http://localhost:3200/overlay` (klik **Salin URL OBS** di control room).
3. Lebar **1920**, tinggi **1080**.
4. Centang **Control audio via OBS** agar suara Kepala Hogwarts & musik pesta ikut ke mixer/recording.
5. Pastikan server (`npm run dev`) berjalan.

Tips:

- Butuh **WebGL 2**. Perbarui OBS dan pastikan akselerasi GPU aktif.
- Kalau membuka `/overlay` di tab browser biasa, klik sekali di halaman agar browser mengizinkan audio.
- Jangan menyalakan **Suara: On** di control room bersamaan dengan audio OBS yang sedang menangkap `/overlay`, supaya suara tidak dobel.

---

## API & WebSocket

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| `GET` | `/api/status` | Status AI, TTS, TikTok, overlay, antrean, tim, konfigurasi pesta, `poll`, `giftEffects`, `duel`, `commands`, state |
| `POST` | `/api/test/judge` | `{ "username", "comment", "team"?, "vip"? }` → nilai lewat filter/AI/aturan + Sorting Hat (preferensi `!vote` pengguna dipakai bila komentar belum menyebut tim) |
| `POST` | `/api/test/manual` | `{ "username", "comment", "decision", "reply"?, "team"?, "vip"? }` → keputusan manual |
| `POST` | `/api/test/gift` | `{ "username", "giftName"?, "diamondCount", "repeatCount"?, "duel"? }` → Royal Champion 15 menit + poin Royal + (Pesta Sihir/Royal Ball ATAU efek gift kecil ATAU duel); respons memuat `celebration`, `giftEffect`, `giftEffectSuppressed`, `duel` |
| `POST` | `/api/test/chat` | `{ "username", "comment": "!vote ravenclaw" }` → jalankan perintah chat (polling, prediksi, duel, patronus, cup); `"enqueue": true` untuk komentar biasa ke antrean live |
| `POST` | `/api/test/duel` | `{ "username"?, "opponent"?, "teamA"?, "teamB"?, "giftIdr"?, "giftIdrB"?, "reason"? }` → mulai Duel Penyihir; respons `{ ok, duel, state }` |
| `POST` | `/api/reset` | Kosongkan statistik, papan, riwayat, penghuni 3D, status Royal sementara, **polling/prediksi/cooldown/duel/gift gate**, batalkan pesta |
| `GET` | `/api/tts?text=...&decision=allow\|reject\|ban` | Audio MP3 TTS (cached) |
| `GET` | `/overlay`, `/scene`, `/hud` | Halaman overlay (lengkap / 3D saja / HUD saja transparan); tambahkan `?layout=portrait` untuk 9:16 |
| `WS` | `/ws` | Overlay & control room |

**Nilai `team` yang diterima** (`/api/test/judge` & `/api/test/manual`): `gryffindor`, `hufflepuff`, `slytherin`, `ravenclaw`, `royal`, `death` (atau alias seperti `Grifindor`, `Huflepuff`, `Sliterin`, `Royal Champion`, `Death Eaters`, `Pelahap Maut`, `sihir hitam`; alias lama `dark` tetap diterima dan dinormalisasi ke `death`). Nilai asing → `400 Tim tidak dikenal`. Kosongkan untuk otomatis. Untuk manual *allow*: `team: "royal"` atau `vip: true` → Royal Champion; `team` standar/death → tim itu; kosong → Sorting Hat dari komentar.

**Contoh payload `decision`:**

```json
{
  "id": "uuid",
  "username": "budi_berani",
  "initial": "B",
  "color": "#b8202e",
  "comment": "Gryffindor! Saya berani jaga Hogwarts dari ancaman apa pun!",
  "decision": "allow",
  "reply": "Diterima! Sorting Hat mengirimmu ke Gryffindor.",
  "speech": "Gryffindor! Saya berani jaga Hogwarts dari ancaman apa pun!. Diterima! Sorting Hat mengirimmu ke Gryffindor.",
  "replyWords": 7,
  "vip": false,
  "royalDenied": false,
  "team": "gryffindor",
  "teamLabel": "Gryffindor",
  "teamColor": "#b8202e",
  "teamAccent": "#ffc857",
  "teamKind": "standard",
  "teamEmblem": "🦁",
  "mood": "happy",
  "engine": "rules",
  "source": "test",
  "reason": "sorting",
  "ts": 1797500000000
}
```

Untuk `reject`/`ban`: `team`, `teamLabel`, `teamColor`, `teamAccent`, `teamKind`, `teamEmblem` bernilai `null`, `vip: false`, `royalDenied: false`. Untuk Royal Champion: `team: "royal"`, `teamLabel: "Royal Champion"`, `teamKind: "special"`, `vip: true`. Untuk permintaan Royal tanpa sawer: `team` berisi tim standar, `royalDenied: true`.

**State (`/api/status` → `state`):**

- `stats: { allow, reject, ban, houses: { gryffindor, hufflepuff, slytherin, ravenclaw, royal, death } }`
- `citizens` (maks. 9, terbaru dulu): `{ id, username, team, teamLabel, teamColor, teamAccent, teamKind, teamEmblem, vip, royalDenied, comment, reply, … }`
- `banned` (maks. 5), `recent` (maks. 14), `revision`, `updatedAt`.
- `houseCup`: `{ week: { key, points, lastChampion }, month: { key, points, lastChampion }, lifetime, updatedAt }` — lihat bagian [Piala Asrama](#-piala-asrama-house-cup).

Respons `/api/test/gift` menambahkan `houseCup: { team: "royal", points }`, dan `celebration` untuk pesta memuat `cupPoints`.

**Pesan WebSocket tambahan:**

- `{ type: "royal", username, giftName, expiresAt }` — ke control room saat gift diterima (Royal Champion 15 menit).
- `{ type: "celebration", celebration: { id, tier: "spell"|"ball", label, durationMs, username, displayName, giftName, initial, color, accent, diamonds, amountIdr, cupPoints, ts } }` — ke overlay & control room saat nilai gift mencapai ambang.
- `{ type: "state", state }` — saat reset, saat warga existing di-upgrade jadi Royal Champion, dan setiap penambahan poin Piala Asrama dari gift.
- `init` untuk overlay menyertakan `teams` (6 tim) & `celebration` (konfigurasi pesta) selain `state` (termasuk `houseCup`), `queue`, `limits`, `tts`, dan `theme` (`'day'`/`'night'`/`null`).
- `{ type: "theme", theme: "day"|"night"|null }` — control room mengirim pilihan tema ke server; server menormalkannya (`pagi`/`siang`/`day` → `'day'`, `malam`/`night` → `'night'`, lainnya → `null` otomatis), menyiarkannya ke semua overlay, dan memperbarui `status.theme` untuk control room.
- `{ type: "poll", poll: { question: "Tim mana yang menang malam ini?", total, counts: { gryffindor, hufflepuff, slytherin, ravenclaw, royal, death }, updatedAt } }` — setiap `!vote` berubah dan saat reset.
- `{ type: "giftEffect", effect: { id, kind: "stars"|"lightning"|"meteor"|"sparkle", category, label, icon, color, username, giftName, repeatCount, amountIdr, description, ts } }` — gift kecil < ambang pesta (setelah lolos cooldown).
- `{ type: "duel", duel: { id, reason, durationMs, winnerAtMs, winner: "challenger"|"opponent", winnerUsername, winnerTeam, winnerTeamLabel, winnerColor, winnerAccent, winnerScore, loserUsername, loserTeam, scores: { challenger, opponent }, challenger: { username, initial, team, teamLabel, color, accent, emblem, kind, vip, score }, opponent: { … }, ts } }` — ke overlay & control room.
- `{ type: "spell", spell: { id, kind: "patronus", username, initial, team, teamLabel, color, accent, emblem, ts } }` — `!patronus`.
- `{ type: "chatCommand", command: "vote"|"predict"|"duel"|"patronus"|"cup"|"unknown", username, ok, text, team?, teamLabel?, poll?, correct?, points?, houseCup?, duel?, spell?, ts }` — acknowledgment & toast untuk semua perintah chat (termasuk `🎯 Prediksi @user benar!`).
- `init` overlay kini juga memuat `poll`, `giftEffects: { cooldownMs }`, `duel: { enabled, durationMs }`, dan `commands: { cooldowns, help }`; `init` control room memuat `poll`; `/api/status` memuat semuanya.

**Pesan overlay → control room (iframe preview):** `hogwarts:speak`, `hogwarts:cut`, `hogwarts:reveal`, `hogwarts:celebration`, `hogwarts:duel` (`phase: 'start'|'win'`), `hogwarts:gift-effect` (`kind`), `hogwarts:patronus`, `hogwarts:clip-ready` (balasan permintaan klip). **Control room → overlay:** `hogwarts:clip-request`, `hogwarts:unlock-audio`.

Untuk integrasi kustom, cukup sambung ke `/ws`, kirim `hello` role `overlay`, lalu gambar sendiri karakter/animasi 3D-mu.

---

## Testing

```bash
npm test
```

**88 tes backend** lulus (Node test runner):

- `teams.test.js` — 4 tim standar + 2 non-standar (termasuk `death`/Death Eaters), alias/salah ketik & alias lama `dark`, deteksi pilihan di komentar, sifat rumah, `sortTeam` (eksplisit, Death Eaters, Royal hanya untuk VIP, permintaan Royal tanpa sawer dialihkan).
- `judge.test.js` — balasan ≤ 15 kata, aturan lokal, prefilter spam/toxic/injection, sanitasi, prompt & parsing Claude (termasuk `team`), profil Haiku 5.5, finalisasi tim, `buildDecision`, speech.
- `store.test.js` — statistik + `stats.houses`, papan & batas, persistensi, `markCitizenRoyal`, reset, file rusak.
- `housecup.test.js` — **Piala Asrama**: kunci minggu (Senin) & bulan lokal, poin gift (`clamp`, min 5, maks 250), +10 poin allow, reject/ban nol, rollover mingguan & bulanan dengan jam palsu, arsip `lastChampion`, persistensi & migrasi state lama, reset, API allow/gift/reset, endpoint `/scene` & `/hud`.
- `celebration.test.js` — nilai gift, tier Pesta Sihir/Royal Ball, konfigurasi `.env`, parse event gift.
- `api.test.js` — status, WebSocket, manual + tim + Royal, AI offline (pilihan tim, Royal tanpa sawer, Death Eaters, filter), validasi, TTS, reset, gift → Royal + pesta + poin Royal, upgrade warga existing, halaman statis.
- `theme.test.js` — tombol tema: control room mengirim `theme` (`siang` → `'day'`, `malam` → `'night'`, `auto`/asing → `null`), overlay menerima broadcast `{ type: 'theme' }`, overlay baru menerima `theme` di `init`, `GET /api/status` → `theme` ikut berubah.
- `giftfx.test.js` — klasifikasi gift kecil (bunga/hati → stars, petir → lightning, combo ≥ 5 → meteor, default → sparkle, tier pesta → null), deskripsi toast, gerbang cooldown 1,5 dtk per pengirim.
- `duel.test.js` — `isDuelGiftName`, skor duelis (poin tim + bonus gift), pemenang, tie-break deterministik, default tim lawan, clamp durasi 2000–20000 ms, metadata tim.
- `commands.test.js` — parser `!vote`/`!predict`/`!tebak`/`!duel`/`!patronus`/`!cup` + alias & perintah tak dikenal, cooldown per pengguna per perintah.
- `engagement.test.js` — API + WebSocket: polling & ganti suara, preferensi `!vote` sekali pakai untuk komentar berikutnya, `!vote royal` tidak otomatis VIP, `!predict` +3 poin Piala Asrama & reset prediksi, `!cup`, `!patronus` + cooldown, `!duel` + cooldown, gift kecil 4 kategori + cooldown + gift besar tanpa efek kecil, gift duel & `/api/test/duel` (skor tim + gift lawan membalikkan hasil), reset membersihkan poll/prediksi/cooldown/gate.
- `queue.test.js`, `tts.test.js`.

**Uji browser (Chrome + GPU) - 69 pemeriksaan overlay + 21 pemeriksaan control room + 43 pemeriksaan fitur engagement (polling, prediksi, gift kecil, patronus, duel, klip HUD+audio, control room) + 8 cek khusus tema pagi/penyihir sapu, semua lulus tanpa error console:**

- Fase `review` (Sorting Hat aktif di atas panggung Sortir, pengunjung menunggu di panggung, 1 portal utama netral putih mutiara–emas bertag `PORTAL HOGWARTS` di tengah fasad lengkung, 7 ghoul melayang seperti hantu tanpa sapu, tim masih rahasia) → `speaking` (kamera close-up, `talking`, tidak ada portal aktif) → `reveal` → `idle`.
- **Tema malam (`?time=malam`)**: `theme: 'malam'`, `themeBlend: 0`, bintang `fade: 1`, bulan terlihat di layar, matahari tersembunyi, HUD idle berbunyi *"…di malam Hogwarts…"*; **tema pagi (`?time=pagi`)**: `theme: 'pagi'`, `themeBlend: 1`, bintang `fade: 0`, matahari terbit terlihat di layar (`projected.sun`), bulan tersembunyi, HUD idle berbunyi *"…di pagi Hogwarts…"* + screenshot `overlay-pagi.png`; tanpa `?time`, tema mengikuti jam lokal.
- **Burung hantu**: saat malam (`?time=malam`) 1 burung hantu melek (`eyes: 'open'`) & bertengger di kayu T (terproyeksi di layar, di kiri wajah Kepala Hogwarts) tanpa Zzz; saat pagi (`?time=pagi`) burung hantu yang sama tidur terpejam (`eyes: 'closed'`, `sleeping: true`) di kayu T dengan animasi Zzz melayang aktif (5 sprite Z).
- Allow untuk **keenam tim** (Gryffindor, Hufflepuff, Slytherin, Ravenclaw, Royal Champion, Death Eaters): stempel & chip tim benar, portal tunggal **berubah warna sesuai tim** (pusaran, cincin, glow, lis pilar, papan nama + ikon tim di puncak lengkungan) & berkas cahaya warna tim benar (Death Eaters hijau), penghuni muncul di sekitar panggung Sortir dengan mahkota untuk Royal, papan HUD & peta tim terisi; **setelah karakter selesai masuk ke portal, portal kembali netral & tag tim hilang** (tidak menyimpan warna tim sebelumnya).
- Tolak: stempel `DITOLAK!` + sub `PORTAL HOGWARTS TERTUTUP`, Kepala Hogwarts sedih, portal tetap netral & tenang, tidak menambah penghuni. Ban: `DIBANNED!` + sub `KUTUKAN DEATH EATERS`, alarm kutukan & portal berubah warna Death Eaters, pria terlempar, masuk Hall of Shame; setelah idle portal kembali netral.
- Gift dari penghuni existing → langsung naik jadi Royal Champion di state, 3D (mahkota), dan papan HUD.
- **Pesta Sihir** memotong presentasi `speaking` seketika, tamu Royal bermahkota & semua penghuni menari (`armZ < -1.2`), keputusan baru diantrekan dan baru tampil setelah pesta; banner langsung hilang setelah selesai.
- **Royal Ball**: panggung `blend = 1`, Kepala Hogwarts pindah ke panggung, 8 penghuni + tamu Royal menari di panggung, konfeti/kembang api berjalan; setelah selesai panggung tersembunyi, semua kembali mengelilingi panggung Sortir, tamu hilang.
- Reset membersihkan papan, statistik, penghuni 3D, pesta, tamu, dan mengembalikan portal ke palet netral `PORTAL HOGWARTS`.
- **Tema malam/pagi (`?time=malam` / `?time=pagi`)**: `theme`, `themeBlend`, bintang, bulan/matahari, HUD idle (`Portal ajaib…`), burung hantu melek/tidur + Zzz. **Portal**: 7 tekstur tema siap, warna netral saat review, berganti ke tiap tim saat reveal, kembali netral + tag `PORTAL HOGWARTS` setelah karakter masuk, dan setelah reset.
- **Tema pagi bersih (8/8 cek browser)**: pagi → `moon.visible: false`, `stars.visible: false`, semua 7 ghoul `visible: false`, `sun.visible: true`, 4 `broomRiders` tampil (`broom: true`) & bergerak melengkung di langit; malam → bulan & bintang aktif, ghoul kembali terlihat, penyihir sapu tersembunyi; topbar control room punya saklar **Tema: Otomatis / Siang / Malam** yang sinkron dengan tombol di preview & live ke OBS.
- **Portrait HUD-atas (7/7 cek browser)**: default portrait memakai `hudLayout: top` — papan 3 kolom & Piala Asrama di atas (tidak ada panel di kolom kanan area 3D), area 3D tengah bebas, Kepala Hogwarts + tongkat + panggung Sortir + papan nama terlihat di lebar penuh, `/hud?layout=portrait` transparan dengan panel atas/bawah, dan `?hud=right` tetap tersedia untuk layout lama.
- **Fase 1 PRD (19/19 cek browser)**: Piala Asrama (+10 allow, +12 gift Rp 60.000, delta & bar HUD, juara mingguan/bulanan, portal utama bercincin + glow emas saat ada pemimpin, reset), `/scene` (HUD tersembunyi, presentasi 3D tetap jalan), `/hud` (transparan, tanpa WebGL, alur speaking→reveal & Piala Asrama tetap jalan), layout portrait 9:16 (kanvas 1080×1920, Kepala Hogwarts + tongkat + panggung Sortir di kolom kiri `onScreen`, HUD tidak tumpang tindih, close-up bicara pas), perekam klip rolling (Blob WebM > 0 byte, segmen baru otomatis mulai), dan tombol **Rekam klip 15 dtk** di control room (toast `Klip tersimpan: hogwarts-….webm`).
- **Tema live dari control room (8/8 cek browser)**: tombol `🕒 Otomatis` / `☀️ Siang / Pagi` / `🌙 Malam` tampil di **topbar (pusat control)** dan di bawah header preview; klik **Malam** → preview (tanpa reload iframe) & halaman `/overlay` OBS langsung `theme: 'malam'`, `owlTimeSource: 'override'`, bintang/bulan aktif, burung hantu melek; klik **Siang / Pagi** → `theme: 'pagi'`, matahari terbit, bintang pudar, burung hantu tidur + Zzz; overlay OBS yang baru dibuka mewarisi tema aktif; klik **Otomatis** → server `theme: null` dan kedua halaman kembali mengikuti jam lokal (`owlTimeSource: 'auto'`).
- **Control room**: 7 pilihan tim (termasuk kartu Death Eaters, tanpa copy Dark Magic), toggle Mode Royal Champion, preset (termasuk Death Eaters), kirim ke AI offline, tombol manual, tes Royal Ball di preview, toggle suara, tombol klip, tombol tema, reset, toast, riwayat dengan chip tim.
- **Engagement (43/43 cek browser)**: strip polling HUD menampilkan 6 tim & ter-update oleh `!vote` (chip memimpin disorot, total suara, toast); `!predict` memberi +3 poin Piala Asrama saat prediksi benar & toast; gift Bunga/Petir/Combo 5×/Kopi memicu `giftFx` stars/lightning/meteor/sparkle, toast `giftEffect`, dan cooldown per pengirim menahan efek kedua (poin Royal tetap +5); `!patronus` menaikkan `patronus.castCount` + toast, cooldown per pengguna; `!cup` menampilkan juara; Duel Penyihir: `/api/test/duel` memilih pemenang dari poin tim + bonus gift, scene melewati `faceoff → cast → finish`, banner `DUEL PENYIHIR!` lalu emas `🏆 @pemenang MENANG!` selaras dengan timeline scene, pemenang dirayakan (konfeti/kembang api), bersih setelah 6 dtk; presentasi keputusan mengantre selama duel lalu langsung dipresentasikan; gift `Pedang Ajaib` memicu duel otomatis (tim Royal); reset membatalkan duel/poll/statistik; klip: kanvas komposisi 1920×1080 dengan HUD + 1 trek audio, `snapshot()` PNG HUD, `requestClip()` menghasilkan WebM VP9+Opus > 1 MB; control room: panel engage + 4 tombol + polling 6 tim, tombol Tes Gift Bunga & Mulai Duel bekerja di preview, perekam klip preview siap dengan HUD + audio.

---

## Troubleshooting

| Gejala | Penyebab umum | Solusi |
| --- | --- | --- |
| Layar 3D hitam / "Panggung 3D tidak tersedia" | WebGL 2 tidak aktif | Perbarui OBS/browser, aktifkan akselerasi hardware GPU, cek `chrome://gpu` |
| Panggung terasa berat | GPU lemah | Tutup aplikasi GPU berat; versi ini sudah memakai static batching + penggabungan mesh per karakter; turunkan beban dengan lebih sedikit penghuni (Reset) |
| Suara tidak keluar di OBS | Audio belum diatur | Centang **Control audio via OBS**, cek mixer Audio OBS, cek volume Browser Source |
| Suara pertama lambat | Edge TTS membuat audio baru | Normal; audio disimpan di cache `data/tts-cache/` dan dipanaskan otomatis saat server mulai |
| Penghuni tidak muncul setelah allow | Fase bicara + reveal + hold belum selesai | Tunggu ±8–20 dtk tergantung panjang teks; cek koneksi WS di control room |
| Komentar minta Royal Champion tapi tidak dapat Royal | Belum mengirim gift / bukan VIP | Royal Champion khusus penyawer; kirim gift, aktifkan Mode Royal Champion, atau pilih `team: "royal"` di API |
| Komentar minta Death Eaters tapi dapat tim standar | Filter mengubah keputusan jadi reject/ban, atau pilihan tidak terbaca | Pastikan alasan kreatif & tidak spam/kasar; tulis `Death Eaters` (atau alias lama `Dark Magic`/`sihir hitam`) di komentar atau pilih kartu Death Eaters di control room |
| Gift besar tidak memicu pesta | Kurs/ambang tidak cocok, `CELEBRATION_ENABLED=false`, atau event tanpa `diamondCount` | Cek nilai item di `extendedGiftInfo`; sesuaikan `GIFT_DIAMOND_RATE_IDR` / `CELEBRATION_TIER1_IDR` / `CELEBRATION_TIER2_IDR`; coba tombol tes di control room |
| Pesta jalan tapi musik tidak terdengar | `sfx=0`/`audio=0` di URL overlay, audio belum di-unlock, atau Suara control room Off | Di OBS centang **Control audio via OBS** (atau nyalakan **Suara: On**); buka `/overlay` tanpa `sfx=0`; klik halaman sekali di tab biasa |
| Gift pesta datang tapi Kepala Hogwarts tetap bicara | Presentasi/ucapan belum terpotong | Pastikan memakai versi terbaru; cek `window.__hogwarts3d.debug().celebration` dan `stage.dataset.celebration` |
| Panggung Royal Ball selesai tapi backdrop/banner masih ada | Animasi keluar atau override CSS | Banner memakai atribut `hidden` + `data-celebration` dilepas; panggung butuh ±1 dtk animasi keluar |
| TikTok Live gagal terhubung | Akun tidak live / library tidak resmi terblokir | Pastikan live, cek pesan error di kartu **TikTok Live**, tunggu retry otomatis |
| Tema siang/malam tidak berubah saat tombol diklik | WebSocket control room belum terhubung, atau OBS memakai URL `?time=` yang belum di-override | Tunggu pill Overlay berstatus **Terhubung**; klik **Otomatis** lalu pilih ulang. Untuk OBS, tombol tema berlaku live lewat WebSocket selama server & overlay terhubung — atau kunci permanen di URL Browser Source dengan `?time=pagi` / `?time=malam` (dan hapus parameter itu untuk otomatis). |
| Bulan/ghoul terlihat berbeda dari screenshot | Komposisi mengikuti ukuran Browser Source; objek langit bergerak | Pastikan Browser Source **1920×1080**; cek posisi layar lewat `window.__hogwarts3d.debug().projected` serta data `ghouls`/`moon` |
| Klip 15 detik gagal / "Klip belum siap" | Preview baru dimuat atau dibuka di `/hud` (tanpa kanvas) | Tunggu ±8 dtk setelah preview 3D tampil, pastikan memakai `/overlay` atau `/scene` (bukan `/hud`); perekam bisa dimatikan `?record=0` |
| Klip tidak ada suara | `TTS_ENGINE=browser` (Web Speech tidak bisa direkam), `?sfx=0`, atau audio belum di-unlock | Pakai `TTS_ENGINE=edge` untuk suara Kepala Hogwarts di klip; SFX/musik tetap terekam dari bus Web Audio. Di tab biasa klik halaman sekali agar AudioContext berjalan; di OBS aktifkan autoplay audio |
| Gift kecil tidak memunculkan efek | Gift mencapai ambang pesta, memicu duel, atau terkena cooldown pengirim | Efek kecil hanya untuk gift < `CELEBRATION_TIER1_IDR` yang bukan gift duel; tunggu `GIFT_EFFECT_COOLDOWN_MS` (default 1,5 dtk) atau turunkan ke `0` di `.env` |
| `!vote` / `!duel` / `!predict` tidak direspons | Komentar live tidak diawali `!`, atau pengguna masih cooldown | Tulis persis `!vote ravenclaw` (spasi, huruf kecil/besar bebas); `!duel` cooldown 30 dtk, `!patronus` 15 dtk, `!cup` 8 dtk per pengguna; coba `POST /api/test/chat` |
| Duel tidak muncul di overlay | `DUEL_ENABLED=false`, pesta sedang berjalan, atau overlay belum tersambung WebSocket | Cek pill Overlay **Terhubung**; duel menunggu pesta selesai (pesta tidak dipotong); pastikan `DUEL_ENABLED=true` dan tombol tes di control room berfungsi |
| `/hud` latar hitam di OBS | Browser Source tidak transparan | Pastikan URL `/hud` (CSS latar transparan), bukan `/overlay`; di OBS gunakan Browser Source biasa (tidak perlu chroma key) |

---

## Kredit & lisensi

- [Three.js](https://threejs.org/) r187 (MIT) — `public/vendor/THREE-LICENSE.txt`.
- Font **Cinzel**, **Cinzel Decorative**, **Bungee**, dan **Nunito** (SIL Open Font License) — dibundel lokal di `public/assets/fonts/`.
- [`tiktok-live-connector`](https://github.com/zerodytrash/TikTok-Live-Connector) (tidak resmi) dan [`msedge-tts`](https://www.npmjs.com/package/msedge-tts).
- Seluruh model 3D (Kepala Hogwarts, Sorting Hat, istana, fasad lengkung, portal ajaib, panggung Sortir, ghoul, hewan, penyihir, panggung Royal Ball, properti) dan tekstur dibuat prosedural di `public/js/scene3d.js`.
- Proyek penggemar bertema sihir; tidak berafiliasi dengan pemilik waralaba terkait.
