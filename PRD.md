# PRD — Overlay TikTok Live Kota Receh (Fokus v3 Hogwarts)

| | |
| --- | --- |
| Versi dokumen | 1.1 |
| Tanggal | 18 Desember 2026 |
| Produk aktif | `v3-hogwarts/` (port `3200`) — versi lain (`v1-2d`, `v2-3d`) tetap stabil & tidak diubah kecuali disebutkan |
| Dokumen terkait | [`README.md`](README.md), [`v3-hogwarts/README.md`](v3-hogwarts/README.md) |
| Status | **Fase 1 (Quick Wins)** & **Fase 2 (gelombang rekomendasi: gift kecil, duel, voting/prediksi, klip HUD+audio)** selesai diimplementasikan; Fase 3–4 dan sisa Fase 2 (raid, avatar, musim, dll.) belum dimulai |

## 1. Ringkasan

Hogwarts 3D adalah overlay OBS/TikTok LIVE Studio untuk live Kota Receh: Kepala Hogwarts menilai komentar penonton (Sorting Hat memilih salah satu dari 6 tim), menerima/menolak/ban, dan bereaksi terhadap gift lewat Pesta Sihir & Royal Ball. Versi ini sudah stabil secara alur inti; PRD ini merangkum pengembangan lanjutan yang berfokus pada **engagement penonton**, **kualitas konten/audio**, **fleksibilitas produksi (OBS & klip)**, dan **ketahanan teknis**.

**Status Fase 2 (gelombang rekomendasi — sudah diimplementasikan):** ✨ **gift kecil berefek** (taburan bintang / kilat langit / hujan meteor / percikan Royal + cooldown 1,5 dtk/pengirim), ⚔️ **Duel Penyihir** 6 dtk (pemenang = poin Piala Asrama tim + bonus gift), 🗳️ **perintah chat & voting** (`!vote`, `!predict`/`!tebak`, `!duel`, `!patronus`, `!cup`) + polling HUD + prediksi berhadiah +3 poin, dan 🎬 **klip 15 dtk ber-HUD + audio** (kanvas komposisi 3D + HUD + bus audio WebAudio/TTS). 18 poin pengembangan lengkap dipetakan di [§6.1](#61-daftar-18-poin-pengembangan-rekomendasi--peta-ke-backlog).

## 2. Masalah & peluang

1. **Penonton kecil belum terlihat.** Gift di bawah Rp 50.000 awalnya hanya membuat pengirim jadi Royal Champion 15 menit (tanpa efek panggung). *Diatasi di Fase 2:* gift kecil kini memicu efek 3D singkat sesuai kategori (GF-01…GF-03).
2. **Tidak ada alasan untuk kembali.** Setelah disortir, tidak ada target jangka panjang (skor tim, piala mingguan/bulanan).
3. **Produksi konten manual.** Streamer harus merekam sendiri momen reveal/pesta; tombol klip cepat sudah ada sejak Fase 1, dan sejak Fase 2 klip sudah menyertakan **HUD + audio** (CL-02).
4. **Overlay masih monolitik 16:9.** `/overlay` menggabungkan 3D + HUD, sulit dilapisi kamera/facecam atau dipakai untuk klip vertikal TikTok.
5. **Interaksi lanjutan belum ada.** Sebagian sudah tersedia sejak Fase 2: **Duel Penyihir** (DU-01/DU-03), **voting & perintah chat** (CMD-01…CMD-03), **prediksi**; yang belum: raid Death Eaters berkala (DU-02), foto profil (AV-01), misi/gelar (MS-01), Quidditch pagi (QU-01), musim/tema (SN-01…03), kamera sinematik (CAM-01), audio lanjutan (AU-02/SH-01), bilingual (BI-01), panel moderasi (MOD-01), dan lainnya di §6.1.
6. **Operasional & pengujian.** Tes browser belum masuk repo/CI, belum ada quality preset untuk GPU lemah, backup state, atau diagnosa koneksi TikTok.

## 3. Tujuan & metrik keberhasilan

| Tujuan | Metrik yang disarankan |
| --- | --- |
| Meningkatkan interaksi chat | jumlah komentar diterima per sesi, rasio partisipasi penonton baru |
| Menghargai gift kecil | jumlah gift < ambang pesta per sesi, repeat/combo gift |
| Retensi penonton | penonton berulang, perebutan Piala Asrama mingguan |
| Mempermudah produksi klip | jumlah klip yang diunduh per sesi, waktu antar-klip |
| Menjaga kelancaran | FPS ≥ 30 di PC kelas GT 710 pada preset low; tanpa error console |

## 4. Pengguna

- **Streamer/operator** — memakai control room, mengatur keputusan, pesta, audio, klip, moderasi.
- **Penonton** — berkomentar & memilih tim, mengirim gift, mengikuti Piala Asrama/event.
- **Editor/klip** — memotong momen reveal/pesta dari layar vertikal.

## 5. Prinsip produk

- **Pesta selalu prioritas** — presentasi/ucapan yang sedang berjalan dipotong seketika; keputusan saat pesta mengantre.
- **Ringan** — efek baru memakai batching/instancing bila memungkinkan; fitur berat opsional.
- **Lokal & aman** — data tersimpan di `data/state.json`, akses default `127.0.0.1`.
- **Komedi & tema sihir** — semua fitur memakai bahasa visual Hogwarts (tim, portal, sihir) tanpa merusak alur 3 keputusan (`allow` / `reject` / `ban`).

## 6. Backlog kebutuhan (epics)

Prioritas: **P0** = Quick Win gelombang 1, **P1** = gelombang 2, **P2** = pengembangan lanjutan.

### E1 — Piala Asrama / House Cup (P0)
| ID | Kebutuhan | Prioritas |
| --- | --- | --- |
| HC-01 | Komentar diterima (`allow`) menambah **+10 poin** untuk tim akhir pemenang (termasuk Royal Champion). Reject/ban tidak menambah poin. | P0 |
| HC-02 | Setiap gift menambah poin untuk tim **Royal Champion** (lenient/penyawer): `poin = clamp(round(amountIdr / 5000), 5, 250)` — gift Rp 50.000 = 10 poin, Rp 100.000 = 20 poin. Gift tetap memicu Royal Champion 15 menit + pesta seperti sebelumnya. | P0 |
| HC-03 | Skor disimpan per periode: **mingguan** (mulai Senin 00:00 waktu lokal), **bulanan** (tanggal 1), plus **lifetime**. Rollover otomatis mengarsipkan juara periode sebelumnya (`lastChampion`) lalu mereset poin periode baru. | P0 |
| HC-04 | HUD menampilkan **bar skor 6 tim** (Piala Asrama) dengan poin minggu berjalan, penanda juara mingguan 👑 & bulanan 🏆, animasi bump saat poin bertambah. | P0 |
| HC-05 | Selama ada pemimpin minggu/bulan berjalan, **portal utama fasad** mendapat **aksen emas** di 3D: cincin emas pada lengkungan luar + glow emas berdenyut; tersembunyi saat belum ada poin. | P0 |
| HC-06 | Control room menampilkan ringkasan Piala Asrama & reset data ikut mereset poin. | P1 |
| HC-07 | Riwayat juara beberapa periode terakhir + Hall of Fame Piala Asrama. | P2 |

### E2 — Gift kecil tetap berefek (P1) — ✅ SELESAI (Fase 2)
| ID | Kebutuhan | Status |
| --- | --- | --- |
| GF-01 | Gift < ambang pesta memicu efek 3D singkat sesuai kategori: bunga/hati → **taburan bintang**; petir → **kilat langit**; combo `repeatCount ≥ 5` → **hujan meteor**; default → **percikan warna Royal**. Combo menang atas kategori nama; gift tier pesta & gift pemicu duel tidak memakai efek kecil. | ✅ Selesai (`src/giftfx.js`, `scene.playGiftEffect`) |
| GF-02 | Cooldown per pengirim (maks. 1 efek / 1,5 dtk; `GIFT_EFFECT_COOLDOWN_MS`, `0` = tanpa cooldown) agar tidak membanjiri layar. Gift yang tertahan tetap memberi Royal Champion + poin; respons `giftEffectSuppressed: true`. | ✅ Selesai (`createGiftEffectGate`) |
| GF-03 | Toast control room & overlay "✨ @user kirim Bunga → taburan bintang (+poin Royal)" lewat broadcast `giftEffect`; overlay juga memutar SFX `audio.playGiftEffect(kind)`. | ✅ Selesai |

### E3 — Duel Penyihir & Serangan Death Eaters (P1)
| ID | Kebutuhan | Status |
| --- | --- | --- |
| DU-01 | Gift bertipe pemicu duel (nama item `Duel`/`Pedang`/`Tinju`/`Sarung Tangan`/`Perisai`/`Shield`/`Battle`/`Tarung` atau flag `duel: true`), perintah `!duel`, atau tombol **Mulai Duel Penyihir** di control room memunculkan 2 karakter di halaman, saling menembak sihir; pemenang = **poin Piala Asrama mingguan tim + bonus gift (Rp 5.000 = 1 poin)**; animasi ±6 dtk (`DUEL_DURATION_MS`), lalu pemenang dirayakan (konfeti, kembang api, banner emas `🏆 @pemenang MENANG!`). | ✅ Selesai (`src/duel.js`, `scene.startDuel`, `/api/test/duel`, tombol `#btnDuel`) |
| DU-02 | Event berkala "Serangan Death Eaters" (interval dapat diatur): portal Death Eaters menyala, kabut ungu, penghuni bertahan; penonton membantu lewat komentar/gift. | ⬜ Belum |
| DU-03 | Selama duel/raid, presentasi keputusan mengantre seperti pesta. Duel memotong presentasi yang sedang berjalan; keputusan baru menunggu sampai duel selesai. Pesta yang sedang berjalan tidak dipotong — duel mengantre; pesta yang datang saat duel memotong duel. | ✅ Selesai (duel); ⬜ raid |

### E4 — Perintah chat & voting (P1/P2) — ✅ SELESAI (Fase 2)
| ID | Kebutuhan | Status |
| --- | --- | --- |
| CMD-01 | `!vote <tim>` (alias `!pilih`, `!v`) menambah/mengganti suara polling HUD **"Tim mana yang menang malam ini?"** (6 tim, suara terbanyak disorot) dan memilih tim untuk **komentar berikutnya bila belum disebut** (sekali pakai; `!vote royal` tidak otomatis jadi VIP). Broadcast `poll` + `chatCommand`. | ✅ Selesai (`src/commands.js`, `/api/test/chat`, strip `#pollStrip`) |
| CMD-02 | `!duel` (cooldown 30 dtk), `!patronus`/`!expecto` (15 dtk, kilau patronus + SFX), `!cup`/`!piala` (8 dtk, info juara Piala Asrama) dengan cooldown per pengguna; cooldown direset `/api/reset`. | ✅ Selesai |
| CMD-03 | Prediksi tim untuk komentar diterima berikutnya: `!predict <tim>` (alias `!tebak`, `!prediksi`); saat keputusan `allow` dengan tim X, setiap pemain yang memprediksi X mendapat **+3 poin Piala Asrama** untuk X, lalu semua prediksi direset. | ✅ Selesai (`PREDICTION_POINTS = 3`) |

### E5 — Profil, Misi & Sorting Hat (P1)
- **AV-01** foto profil TikTok (dari event live, di-proxy & di-cache lokal) tampil di kartu keputusan, papan penyihir, dan billboard/medali 3D; fallback inisial. *Belum.*
- **SH-01** Sorting Hat memiliki suara/voice TTS sendiri (pitch/kecepatan beda) yang membacakan teka-teki singkat sebelum balasan Kepala Hogwarts; bisa dimatikan. *Belum.*
- **MS-01** misi/gelar penonton: achievement ("Pertama kali masuk", "Sawer 3×", streak 3 hari) + gelar (Prefect, Kapten Quidditch) di papan. *Belum.*

### E6 — Paket musim/tema v3 (P1)
- **SN-01** Halloween: labu jack-o'-lantern, kelelawar, kabut ungu, lilin oranye.
- **SN-02** Natal Hogwarts: pohon besar di halaman, salju turun, topi Sinterklas opsional, lampu kelap-kelip.
- **SN-03** Yule Ball / tema lain; otomatis berdasarkan tanggal lokal + override `?theme=halloween|christmas|off|auto` (pola sama seperti v2).

### E7 — Audio, kamera, dunia, bilingual (P1/P2)
- **AU-01** fanfare berbeda per tim saat reveal (sudah ada `TEAM_ARPEGGIOS`; ditingkatkan dengan instrumen/ritme khas & opsi volume).
- **AU-02** whoosh portal, langkah kaki, hoot burung hantu malam, ambient angin, *ducking* musik saat TTS bicara, pitch suara per tim.
- **CAM-01** kamera sinematik opsional: orbit pelan saat idle, cut-in dekat portal saat reveal, slow-mo kilat ban (`?camera=cinematic|off`).
- **WD-01** detail dunia: lukisan bergerak, lilin melayang raksasa, patronus per tim, kucing/kodok bereaksi ke Kepala Hogwarts.
- **QU-01** Quidditch pagi: 4 penyihir bersapu (sudah tampil di tema pagi) dijadikan mini-game skor tim saat komentar masuk. *Belum.*
- **BI-01** deteksi bahasa komentar → balasan + TTS mengikuti bahasa (Indonesia/Inggris), HUD dapat berganti bahasa.
- **Catatan:** patronus `!patronus` (CMD-02) sudah aktif sejak Fase 2 — rusa patronus perak yang sudah ada di langit kini memberi kilau + burst tambahan saat perintah dipakai.

### E8 — OBS, produksi & kontrol (P0/P1)
| ID | Kebutuhan | Prioritas |
| --- | --- | --- |
| OB-01 | Endpoint terpisah: `/overlay` (lengkap), `/scene` (3D saja), `/hud` (HUD saja, latar transparan). Semua mendengarkan WebSocket yang sama sehingga sinkron. | P0 |
| OB-02 | Layout **9:16 vertikal** (`?layout=portrait`): stage 1080×1920, kamera 3D portrait, HUD ditata ulang untuk kolom 3D + panel kanan. Berlaku untuk `/overlay`, `/scene`, dan `/hud`. | P0 |
| OB-03 | Dokumentasi OBS: `/scene` sebagai layer bawah + `/hud` di atasnya, atau `/overlay?layout=portrait` untuk klip vertikal. | P0 |
| CL-01 | Tombol **"🎬 Rekam klip 15 dtk"** di control room meminta klip 15 detik terakhir dari preview (rolling buffer `canvas.captureStream` + `MediaRecorder` WebM) lalu mengunduh file `.webm`. | P0 ✅ |
| CL-02 | Klip 15 dtk **dengan HUD + audio**: kanvas komposisi (3D + HUD digambar ulang via `public/js/cliphud.js`) + trek audio WebAudio/TTS (`audio.js` bus rekaman `MediaStreamDestination`; iframe preview monitor senyap) → WebM VP9/VP8 + Opus siap unggah TikTok; `window.__hogwartsClip.snapshot()` untuk pratinjau PNG. | P1 ✅ Selesai (Fase 2) |
| OS-01 | Integrasi OBS WebSocket untuk auto ganti scene/replay saat pesta (opsional, `.env`). | P2 |
| SEC-01 | Auth control room (PIN/token) + rate limit `/api/test/*` + opsi bind non-lokal aman. | P1 |
| MOD-01 | Panel moderasi dari UI: daftar kata kasar/blokir, cooldown per penonton, whitelist; tanpa edit `.env`. | P1 |
| DS-01 | Dashboard statistik: rasio diterima, top sawer, tim favorit, ekspor CSV, Hall of Fame. | P2 |

### E9 — Teknis & operasional (P1)
- **E2E-01** pindahkan tes browser (Puppeteer) ke `test/e2e` repo + `npm run test:e2e` + GitHub Actions + screenshot regression.
- **Q-01** quality preset (`?quality=low|high`) & auto-low (turunkan pixel ratio/FPS saat frame drop) untuk GPU kelas GT 710.
- **BK-01** backup & rotasi `state.json` (mis. 5 salinan terakhir) + pemulihan otomatis bila file rusak.
- **DIAG-01** panel diagnosa koneksi TikTok di control room (status, reconnect manual, log error terakhir).

### 6.1 Daftar 18 poin pengembangan (rekomendasi) — peta ke backlog

18 poin berikut adalah daftar pengembangan yang ditambahkan ke PRD; **poin yang direkomendasikan untuk gelombang ini sudah diimplementasikan** (Fase 2), sisanya menjadi backlog Fase 3–4.

| # | Poin pengembangan | ID PRD | Status |
| --- | --- | --- | --- |
| 1 | **Gift kecil tetap berefek** — bunga/hati → taburan bintang, petir → kilat langit, combo `repeatCount ≥ 5` → hujan meteor, default → percikan warna Royal; cooldown per pengirim | GF-01, GF-02, GF-03 (E2) | ✅ **Selesai** |
| 2 | **Klip 15 detik dengan HUD + audio** — komposisi `canvas.captureStream` + audio track + HUD ke kanvas kedua, siap unggah TikTok | CL-01, CL-02 (E8) | ✅ **Selesai** |
| 3 | **Perintah chat & voting** — `!vote <tim>`, `!duel`, `!patronus`, `!cup`, `!predict`; polling HUD "Tim mana yang menang malam ini?" + prediksi tim untuk komentar berikutnya | CMD-01, CMD-02, CMD-03 (E4) | ✅ **Selesai** |
| 4 | **Foto profil TikTok** di kartu keputusan, papan penyihir, dan billboard/medali 3D (fallback inisial) | AV-01 (E5) | ⬜ Belum |
| 5 | **Duel Penyihir** — 2 karakter di halaman saling tembak sihir ±6 dtk; pemenang dari nilai gift/poin tim, lalu dirayakan; presentasi mengantre | DU-01, DU-03 (E3) | ✅ **Selesai** |
| 6 | **Serangan Death Eaters berkala** — portal Death Eaters menyala, kabut ungu, penghuni bertahan; penonton membantu lewat komentar/gift | DU-02 (E3) | ⬜ Belum |
| 7 | **Hall of Fame Piala Asrama** — arsip juara mingguan/bulanan di HUD/3D + riwayat beberapa periode | HC-07 (E1) | ⬜ Belum |
| 8 | **Misi/gelar penonton** — achievement ("Pertama kali masuk", "Sawer 3×", streak 3 hari) + gelar (Prefect, Kapten Quidditch) di papan | MS-01 (E5) | ⬜ Belum |
| 9 | **Quidditch pagi** — 4 penyihir bersapu (sudah ada di tema pagi) dijadikan mini-game skor tim saat komentar masuk | QU-01 (E7) | ⬜ Belum |
| 10 | **Kamera sinematik** — orbit pelan saat idle, cut-in dekat portal saat reveal, slow-mo saat ban (`?camera=cinematic`) | CAM-01 (E7) | ⬜ Belum |
| 11 | **Paket musim** — Halloween (labu, kelelawar, kabut ungu) dan Natal Hogwarts (pohon, salju, lampu), otomatis dari tanggal + `?theme=halloween|christmas|off` | SN-01, SN-02, SN-03 (E6) | ⬜ Belum |
| 12 | **Suara lebih hidup** — voice Sorting Hat sendiri, pitch TTS beda per tim, hoot burung hantu malam, whoosh portal, ducking musik saat Kepala Hogwarts bicara, mode bilingual ID/EN | AU-02, SH-01, BI-01 (E7/E5) | ⬜ Belum (sebagian SFX dasar sudah ada) |
| 13 | **Integrasi OBS WebSocket** — auto pindah scene / replay buffer saat Pesta Sihir & Royal Ball | OS-01 (E8) | ⬜ Belum |
| 14 | **Panel moderasi UI** — kelola kata kasar/blokir, cooldown per penonton, whitelist, antrean komentar tanpa edit `.env` | MOD-01 (E8) | ⬜ Belum |
| 15 | **Auth control room (PIN) + rate limit API** — aman kalau bind ke LAN | SEC-01 (E8) | ⬜ Belum |
| 16 | **Dashboard statistik** — rasio diterima, top sawer, tim favorit, ekspor CSV | DS-01 (E8) | ⬜ Belum |
| 17 | **Quality preset low/high + auto-low**, **backup & rotasi `state.json`**, **diagnosa koneksi TikTok** | Q-01, BK-01, DIAG-01 (E9) | ⬜ Belum |
| 18 | **E2E tes browser masuk repo + CI** (sekarang tes browser masih di folder sementara) | E2E-01 (E9) | ⬜ Belum |

**Rekomendasi gelombang berikutnya (Fase 3):** AV-01 (foto profil), DU-02 (raid Death Eaters), HC-07 (Hall of Fame) + MS-01 (misi/gelar), lalu SN-01…03 (paket musim), CAM-01, dan AU-02/SH-01/BI-01.

## 7. Roadmap fase

| Fase | Isi | Status |
| --- | --- | --- |
| **Fase 1 — Quick Wins** | E1 House Cup (HC-01…HC-05), E8 split endpoint (OB-01…OB-03), CL-01 klip 15 dtk, AU-01 verifikasi/poles fanfare per tim | **Selesai** |
| **Fase 2 — Engagement (gelombang rekomendasi)** | E2 gift kecil (GF-01…03), E3 Duel Penyihir (DU-01, DU-03), E4 chat/voting/prediksi (CMD-01…03), E8 CL-02 klip HUD+audio | **Selesai** |
| Fase 2 — sisa | E3 raid Death Eaters (DU-02), E5 avatar & Sorting Hat voice (AV-01, SH-01) + misi/gelar (MS-01), QU-01 Quidditch pagi | Belum |
| Fase 3 — Produksi & musim | E6 paket musim (SN-01…03), E7 audio/kamera/dunia/bilingual (AU-02, CAM-01, WD-01, BI-01), SEC-01, MOD-01, DS-01, OS-01 | Belum |
| Fase 4 — Teknis | E2E-01, Q-01, BK-01, DIAG-01, HC-06/HC-07 | Belum |

## 8. Spesifikasi Fase 1

### 8.1 House Cup (HC-01…HC-05)

**Model data** (di `data/state.json` → `state.houseCup`):

```json
{
  "week": { "key": "2026-12-14", "points": { "gryffindor": 30, "hufflepuff": 0, "slytherin": 0, "ravenclaw": 0, "royal": 12, "death": 0 },
            "lastChampion": { "team": "gryffindor", "points": 80, "key": "2026-12-07", "endedAt": 1765238400000 } },
  "month": { "key": "2026-12", "points": { "...": 0 }, "lastChampion": null },
  "lifetime": { "gryffindor": 310, "...": 0 },
  "updatedAt": 1766000000000
}
```

- **Kunci minggu** = tanggal Senin minggu berjalan (waktu lokal server) `YYYY-MM-DD`; **kunci bulan** = `YYYY-MM`.
- **Poin komentar**: `allow` + tim final valid → `+10` ke `week.points[team]`, `month.points[team]`, `lifetime[team]`.
- **Poin gift**: setiap gift sukses → `royal` mendapat `clamp(round(amountIdr / 5000), 5, 250)` poin (week, month, lifetime). `amountIdr = diamondCount × repeatCount × GIFT_DIAMOND_RATE_IDR`.
- **Rollover otomatis** (dicek saat load, `getState`, `record`, dan penambahan poin gift): bila `week.key`/`month.key` berbeda dari periode sekarang → tentukan juara periode lama (poin tertinggi; seri → urutan tim `TEAM_IDS`), simpan ke `lastChampion` (`team`, `points`, `key`, `endedAt`), reset poin periode itu ke 0, naikkan `revision`, simpan.
- **Pemimpin berjalan**: tim dengan poin tertinggi di `week.points` / `month.points` (hanya jika > 0).
- **HUD** (`#houseCup`): 6 sel tim (emblem, nama, poin minggu, bar relatif terhadap poin tertinggi) + label juara berjalan `👑 Minggu ini: <tim> · <poin>` dan `🏆 Bulan ini: <tim> · <poin>`. Saat poin tim bertambah, sel beranimasi bump dan menampilkan delta (`+10`, `+12`, …). Di layout portrait panel disusun grid 3×2 di kolom kiri.
- **3D**: `scene.setHouseCup({ weekLeader, monthLeader })`. Selama ada pemimpin minggu/bulanan, portal utama fasad (label & warnanya mengikuti tim aktif) menampilkan **cincin emas di lengkungan luar** dan **cahaya emas berdenyut**; grup emas disembunyikan saat belum ada poin. Debug: `window.__hogwarts3d.debug().houseCup = { weekLeader, monthLeader, goldPortals, goldVisible, crowns }` (`goldPortals` = daftar unik pemimpin berjalan; `goldVisible` = grup emas portal utama tampil).
- **Debug HUD**: `window.__hogwartsHud` (`view`, `layout`, `houseCup()`, `clip()`); panel `#houseCup` memuat `data-week-leader`, `data-month-leader`, dengan `.cup-pts`, `.cup-delta`, dan `.cup-fill` per tim.
- **Reset data** (`POST /api/reset`) mengosongkan poin & juara.

**Kriteria terima**
1. `POST /api/test/manual` `{decision:'allow', team:'gryffindor'}` → `state.houseCup.week.points.gryffindor` naik 10 (dan month/lifetime).
2. `POST /api/test/gift` `{diamondCount:300}` → `royal` +12 poin (Rp 60.000 / 5.000); gift 1 diamond → minimal +5.
3. Rollover dengan jam yang dimanipulasi (unit test `createStore({ now })`): poin minggu lalu pindah ke `lastChampion`, poin minggu baru 0; hal sama untuk bulan.
4. HUD memperbarui bar & juara dari pesan `state`/`decision`; portal utama menyalakan aksen emas saat ada pemimpin (terlihat di screenshot & debug `houseCup.goldVisible`).
5. `npm test` lulus (termasuk tes baru `test/housecup.test.js`).

### 8.2 Split endpoint & 9:16 (OB-01…OB-03)

- **Route**: `GET /overlay`, `GET /scene`, `GET /hud` mengirim `overlay.html` yang sama. Query `?view=scene|hud` juga diterima (prioritas) ; default `overlay`.
- **Deteksi dini** (inline script di `<head>`): menulis `data-view` dan `data-layout` pada `<html>` sebelum CSS dirender agar tidak berkedip.
- **`/scene`**: hanya canvas 3D + vignette + efek alarm + loading; seluruh elemen HUD (`brand`, `prompt-ribbon`, `top-stats`, `house-cup`, `board`, `decision-card`, `gate-stamp`, `celebration-banner`, `offline-note`) disembunyikan. Presentasi & pesta 3D tetap berjalan penuh. Audio dianjurkan hanya di satu sumber OBS.
- **`/hud`**: latar `transparent` (html, body, `.viewport`), canvas/vignette/loading/alarm disembunyikan, **tidak membuat scene WebGL** (hemat GPU), tetapi tetap menerima WebSocket, menjalankan HUD, stempel, banner pesta, TTS/SFX (bila audio aktif). `gate-stamp` & `celebration-banner` ikut layer HUD sehingga menimpa `/scene` di bawahnya.
- **Layout portrait** (`?layout=portrait` atau `?ratio=9:16`, alias `vertical`, `9x16`):
  - Stage virtual **1080×1920**; `fitStage()` menskalakan ke jendela.
  - Kanvas CSS 1080×1920; `renderer.setSize(1080, 1920, false)` dengan pixel ratio sama seperti landscape (buffer internal 885×1574 non-preview, rasio tetap 9:16). Kamera `fov 42`, aspect `1080/1920`.
  - **HUD di bagian atas (default, `?hud=top`)**: brand + stats sebaris di atas, ribbon lebar penuh, papan Penyihir Hogwarts grid 3 kolom (penyihir | peta tim + panduan | Hall of Shame), Piala Asrama 6 tim sebaris di bawahnya, kartu keputusan di bawah; area 3D penuh dari bawah Piala Asrama sampai kartu keputusan. Kamera wide portrait-atas memakai lebar penuh (tanpa geser): Kepala Hogwarts + tongkat di kiri, portal & panggung Sortir di tengah-kanan; close-up di tengah.
  - `?hud=right` (alias `kanan`) mempertahankan tata letak lama (papan di kolom kanan 376px, kamera digeser ke kiri).
- **Kriteria terima**: ketiga endpoint 200 & tanpa error console; `/hud` tidak punya `window.__hogwarts3d`; `/scene` menyembunyikan HUD tetapi tetap memutar presentasi; portrait default (`hudLayout: top`): papan & Piala Asrama di atas (tidak ada panel di kolom kanan area 3D), area 3D tengah bebas, `debug().projected.headmasterFace`, `staffOrb`, `dais`, `sign` `onScreen` di lebar penuh, HUD tidak tumpang tindih/tidak overflow, close-up bicara memakai kamera close-up; `?hud=right` tetap berfungsi untuk tata letak lama.

### 8.3 Klip 15 detik terakhir (CL-01) & fanfare tim (AU-01)

- **Rolling recorder** di halaman overlay (tidak aktif di `/hud`): `canvas.captureStream(30)` → `MediaRecorder` (WebM VP9/VP8) merekam segmen berdurasi `clip` detik (default 15, query `?clip=3..30`), berotasi otomatis; segmen selesai terakhir disimpan di memori sebagai `{ blob, durationMs }`.
- **Permintaan klip**: control room mengirim `window.postMessage({ type: 'hogwarts:clip-request', requestId }, origin)` ke iframe preview. Overlay membalas `{ type: 'hogwarts:clip-ready', requestId, ok, blob, filename, durationMs, size }` (Blob dikirim via structured clone). Control room mengunduh file `hogwarts-<timestamp>.webm` + toast durasi/ukuran.
- Bila segmen berjalan sudah ≥ separuh durasi, overlay memfinalisasi segmen itu agar klip paling baru; bila belum ada segmen (baru buka), balas `ok:false` dengan pesan "tunggu beberapa detik".
- **API debug**: `window.__hogwartsClip = { supported, seconds, state(), requestClip() }`.
- **Rekaman hanya berisi kanvas 3D** (HUD DOM tidak ikut) — cocok dipadukan dengan layer `/scene` atau untuk klip cepat; audio belum disertakan. **Diperbarui di CL-02 (Fase 2):** klip kini memakai kanvas komposisi **3D + HUD + audio** (lihat §8.4).
- **Fanfare per tim** (AU-01): verifikasi `audio.playAllow(team)` memakai arpeggio berbeda untuk 6 tim; ditambah aksen portal (chime naik) — sudah aktif di reveal.
- **Kriteria terima**: tombol `#btnClip` ada di header preview; setelah overlay dimuat ≥ `clip` detik, permintaan klip menghasilkan Blob WebM bersize > 0 dan terunduh; pesan gagal yang ramah saat belum siap; tanpa error console. **CL-02:** `state()` melaporkan `composited: true`, `hud: true`, `audioTracks ≥ 1`, `mimeType` memuat `opus`; `snapshot()` menghasilkan PNG berisi HUD; klip WebM berisi video HUD + trek audio.

### 8.4 Fase 2 — Gift kecil, Duel Penyihir, Voting/Prediksi & Klip HUD+audio

#### A. Gift kecil berefek (GF-01…GF-03)

- **Modul:** `src/giftfx.js` — `classifyGiftEffect({ giftName, repeatCount, tier })` → `null` bila `tier` pesta ada; `repeatCount ≥ 5` → `meteor`; pola bunga/hati (`bunga|mawar|hati|heart|love|rose|flower|tulip|matahari|sunflower|kiss|cium|peluk|hug|bouquet|buket`) → `stars`; pola petir (`petir|kilat|lightning|thunder|badai|storm|flash|geledek|halilintar`) → `lightning`; selainnya → `sparkle`.
- **Cooldown:** `createGiftEffectGate({ cooldownMs })` dari `GIFT_EFFECT_COOLDOWN_MS` (default 1500); kunci username lowercase tanpa `@`; pengirim lain tidak terpengaruh.
- **Alur `handleGift`:** Royal Champion + markCitizenRoyal + poin Royal → bila `tier` pesta: `celebration`; bila gift duel: `duel` (bagian B); selain itu bila gate mengizinkan: `giftEffect` → broadcast `{ type: 'giftEffect', effect }` + log `[giftfx]`. Bila gate menolak: `giftEffectSuppressed: true` (gift tetap memberi poin & Royal).
- **Payload effect:** `{ id, kind: 'stars'|'lightning'|'meteor'|'sparkle', category: 'flower'|'lightning'|'combo'|'default', label, icon, color, username, giftName, repeatCount, amountIdr, description, ts }`; `description = "<icon> @user kirim <gift> → <label> (+poin Royal)"`.
- **3D:** `scene.playGiftEffect(effect)` — `stars`: 38 sprite bintang (`createStarTexture`) jatuh dari langit; `lightning`: 3 pasang sambaran `spawnLightning` biru-putih + puff; `meteor`: 24 meteor glow memanjang + 10 kepala terang melesat diagonal, tiap meteor meledak kecil saat habis (`onEnd`); `sparkle`: 2 glow burst ungu–emas + burst di panggung. Debug: `debug().giftFx = { count, lastKind, lastLabel, lastUsername, active }`; `debug().fxCount`.
- **Overlay/control:** overlay memanggil `playGiftEffect`, `audio.playGiftEffect(kind)`, toast `#eventToast`; control room menampilkan toast dari broadcast `giftEffect`; panel control punya tombol tes Bunga/Petir/Combo 5× (`POST /api/test/gift` 1 diamond).
- **Kriteria terima:** Bunga → `giftEffect.kind='stars'`; Petir → `lightning`; combo 5× → `meteor`; default → `sparkle`; efek kedua dari pengirim sama dalam < 1,5 dtk → `giftEffect: null, giftEffectSuppressed: true` dan `debug().giftFx.count` tidak bertambah; gift 300 diamond → `celebration: 'spell'`, `giftEffect: null`; tanpa error console.

#### B. Duel Penyihir (DU-01, DU-03)

- **Modul:** `src/duel.js` — `isDuelGiftName` (pola `duel|tinju|boxing|sarung tangan|glove|pedang|sword|perisai|shield|tarung|battle`), `computeDuelScore({ teamPoints, giftIdr }) = max(0, poin tim) + max(0, round(giftIdr/5000))`, `resolveDuel({ id, challenger, opponent, teamA, teamB, weekPoints, giftIdrA, giftIdrB, reason, durationMs })`.
- **Tim:** `teamA` valid atau deterministik via hash; `teamB` valid, atau pemimpin mingguan standar (gift duel, bila ada poin), atau rival standar berbeda tim; nama lawan default `juara_/kapten_/prefect_/penjaga_<tim>`. `winner`: skor lebih tinggi; seri → `pickBySeed`. Durasi 2000–20000 ms; `winnerAtMs = round(durationMs × 0.72)`.
- **Pemicu:** (1) `handleGift` bila `isDuelGiftName(giftName)` atau `duel: true` → `runDuel({ username, teamA: 'royal', opponentTeam, giftIdrA: amountIdr, reason: 'gift:<gift>' })`; (2) `!duel` (cooldown 30 dtk/pengguna) → `runDuel({ username, teamA: preferensi !vote, reason: 'chat:<user>' })`; (3) `POST /api/test/duel` `{ username?, opponent?, teamA?, teamB?, giftIdr?, giftIdrB?, reason? }` (validasi tim 400; `DUEL_ENABLED=false` → 409).
- **Broadcast:** `{ type: 'duel', duel }` ke overlay & control; payload memuat metadata kedua duelis (`username, initial, team, teamLabel, color, accent, emblem, kind, vip, score`), `scores`, pemenang (`winnerUsername, winnerTeam, winnerTeamLabel, winnerColor, winnerAccent, winnerScore`), `loserUsername`, `loserTeam`, `durationMs`, `winnerAtMs`, `reason`, `ts`.
- **Overlay:** `normalizeDuel`, antrean `duelQueue` (maks. 2), `prioritizeDuel` memotong presentasi & `goIdle()` lalu `scene.startDuel(duel)` + banner `#duelBanner` (`stage.dataset.duel='active'`, kartu keputusan disembunyikan via CSS). Polling 60 ms menyinkronkan banner dengan **`scene.getDuelState()`**: saat `phase === 'finish'` → banner emas `🏆 @pemenang MENANG!`, `audio.playDuelWin()`, `postToParent hogwarts:duel phase='win'`; saat `elapsed ≥ duration` → `finishDuel` (banner hilang, `scene.stopDuel(false)`, jeda 420 ms, lanjut antrean/presentasi). Fallback waktu nyata untuk `/hud` (tanpa scene) atau bila scene tersendat. Pesta yang datang saat duel → `cancelDuel()` (pesta prioritas); duel yang datang saat pesta → masuk antrean sampai pesta selesai.
- **3D:** `scene.startDuel(duel)` membuat 2 chibi (tim & nama sesuai payload) di posisi `(-1.25, 0.035, 4.75)` & `(2.05, 0.035, 4.75)` berhadapan; `updateDuel(dt)`: faceoff (< 0,8 dtk, siaga) → cast (bolt bergantian tiap 0,42 dtk; tiap bolt 3 sprite glow + burst di titik start; kena target → `hit` mundur & burst) → finish (bolt pamungkas 1,3 + petir; kalah terlempar, tertunduk, puff; pemenang lompat + `danceSpell` + konfeti + kembang api + glow burst warna tim). `stopDuel(false)` mengecilkan duelis 0,42 dtk lalu membuang chibi; `stopDuel(true)` langsung bersih. Debug `duel` di §8.4-A/atas; API `startDuel`, `stopDuel`, `getDuelState`, `isDuelActive`.
- **Kriteria terima:** `POST /api/test/duel` dengan Slytherin 13 vs Gryffindor 0 → `challenger` menang; `giftIdrB: 100000` membalikkan hasil (23 vs 40 → lawan menang); scene melewati `faceoff → cast → finish` dan `debug().duel` null setelah selesai; banner `DUEL PENYIHIR!` lalu `🏆 @user MENANG!`; presentasi yang masuk saat duel tetap `idle` dan baru `review` setelah duel selesai; gift `Pedang Ajaib` memicu duel tim `royal`; reset membatalkan duel.

#### C. Perintah chat, voting & prediksi (CMD-01…CMD-03)

- **Parser:** `parseChatCommand(comment)` (`src/commands.js`): dimulai `!`, alias `vote/voting/pilih/v`, `predict/prediction/tebak/prediksi`, `duel/tarung`, `patronus/expecto`, `cup/piala/housecup`; tak dikenal → `command: 'unknown'`. Cooldown per pengguna per perintah: vote/predict 0, duel 30.000, patronus 15.000, cup 8.000 ms.
- **Runtime server:** `pollVoters` (username → tim), `pendingVoteTeams` (username → tim untuk komentar berikutnya), `predictions` (username → tim), `pollSnapshot() = { question: 'Tim mana yang menang malam ini?', total, counts, updatedAt }`. Semua direset `/api/reset` + broadcast `poll`.
- **`!vote`:** set suara (ganti suara memindahkan count), set `pendingVoteTeams`, `clear`; broadcast `poll` lalu `chatCommand` (`ok:true, team, teamLabel, poll, text`); log `[chat]`.
- **Preferensi di `processWithAI`:** bila `team` tidak diberikan dan komentar tidak menyebut tim (`detectRequestedTeam`), ambil `pendingVoteTeams` pengguna lalu hapus (sekali pakai); tim `royal` tidak diterapkan sebagai preferensi (Royal Champion tetap khusus sawer/VIP).
- **`!predict`:** simpan prediksi (satu per pengguna, terbaru menang). Di `publishDecision` setelah `store.record`: bila `decision === 'allow'` dan tim valid, kumpulkan prediksi yang cocok, `predictions.clear()`, tambah poin `PREDICTION_POINTS × jumlahBenar` (3 per pemain) ke tim lewat `store.addHouseCupPoints`, broadcast `state` + satu `chatCommand` `correct: true` per pemain benar (`🎯 Prediksi @user benar! <emblem> <tim> menang → +3 poin Piala Asrama!`).
- **`!duel` / `!patronus` / `!cup`:** lihat §8.4-B; `!patronus` memilih tim dari preferensi/poll atau hash standar, broadcast `{ type: 'spell', spell }` (`kind:'patronus'`) → overlay `scene.castPatronus(spell)` (burst perak-biru di posisi rusa patronus + puff halaman, `debug().patronus.castCount`), `audio.playPatronus()`, toast; `!cup` memakai `pickHouseCupLeader` untuk minggu & bulan, broadcast `chatCommand` dengan `houseCup`.
- **Endpoint `POST /api/test/chat`:** `{ username, comment, enqueue? }`; komentar perintah → `handleChatCommand` → `{ ...reply, ok: reply.ok !== false, handled: true, source: 'test', commandResult }`; bukan perintah → 400, atau masukkan antrean live bila `enqueue: true`.
- **HUD & control:** strip `#pollStrip` (`#pollQuestion`, `#pollChips` 6 chip, `#pollTotal`), `renderPoll`, bump saat suara naik; `window.__hogwartsHud.poll()`. Control room: `#pollControlBars` 6 sel + total. Toast overlay `#eventToast` dan toast control dari `chatCommand`/`spell`/`giftEffect`/`duel`.
- **Kriteria terima:** `!vote ravenclaw` → `poll.counts.ravenclaw = 1`, total 1; ganti suara → total tetap, pindah tim; pengguna yang `!vote hufflepuff` lalu komentar ber-analisa Gryffindor tanpa menyebut tim → tim final Hufflepuff; komentar berikutnya kembali normal; `!predict slytherin` + allow Slytherin → +10 + 3 = +13 poin, prediksi direset; `!vote royal` tidak membuat pengguna jadi Royal Champion; cooldown `!duel`/`!patronus` per pengguna; `!cup` memuat juara terkini.

#### D. Klip 15 detik ber-HUD + audio (CL-02)

- **Modul HUD kanvas:** `public/js/cliphud.js` — `drawClipHud(ctx, W, H, view)` menggambar ulang HUD dari snapshot data: brand `HOGWARTS 3D`, 3 statistik (allow/reject/ban), Piala Asrama (6 sel + bar + juara mingguan/bulanan), polling tim, kartu keputusan (avatar, nama, chip sumber & tim, alasan, balasan, kotak putusan `MENILAI…/BERBICARA…/<PUTUSAN>`), banner pesta/duel, toast event, watermark `HOGWARTS 3D • LIVE`. Layout landscape 1920×1080 & portrait 1080×1920.
- **Perekam:** `createClipRecorder()` di `overlay.js`: kanvas komposisi `comp` (STAGE_W×STAGE_H) digambar tiap rAF (`drawImage(canvas)` 3D + `drawClipHud`); `comp.captureStream(30)` + trek audio dari `audio.getRecordStream()` → `MediaStream`; `MediaRecorder` mencoba `video/webm;codecs=vp9,opus` → `vp8,opus` → `vp9` → `vp8` → `webm` (`videoBitsPerSecond 6 Mbps`, `audioBitsPerSecond 128 kbps` bila ada audio); segmen berputar tiap `seconds` (default 15, `?clip=3..30`, `?record=0` mematikan). `requestClip()` memfinalisasi segmen bila ≥ separuh durasi. Scene WebGL memakai `preserveDrawingBuffer: true` agar pembacaan kanvas selalu frame terbaru.
- **Audio:** `createAudioKit({ record, monitor, browserTts })` (`audio.js`): WebAudio `master` (SFX 0.55) + `ttsGain` (1.0) terhubung ke `ctx.destination` bila `monitor` dan ke `MediaStreamDestination` bila `record`; TTS server (`/api/tts`) dirutekan via `createMediaElementSource`; di iframe preview (`?preview=1&audio=0`) `sfx=false, monitor=false, record=true, tts=true (server saja), browserTts=false` → tetap merekam SFX + TTS server tanpa dobel suara; di OBS `monitor=true` → terdengar + terekam. SFX baru: `playGiftEffect`, `playDuelStart`, `playDuelWin`, `playPatronus`.
- **Pesan:** control → overlay `hogwarts:unlock-audio`, `hogwarts:clip-request`; overlay → control `hogwarts:clip-ready` (Blob WebM). `window.__hogwartsClip = { supported, seconds, state(), snapshot(), requestClip() }`; `state()` memuat `composited, hud, audio, audioTracks, width, height, mimeType, lastSize, lastDurationMs`.
- **Kriteria terima:** `state()` → `composited: true, hud: true, audioTracks ≥ 1, width: 1920, height: 1080, mimeType: 'video/webm;codecs=vp9,opus'`; `snapshot()` PNG > 50 KB memuat HUD; `requestClip()` → `size > 1000`, tipe `webm`, durasi > 1 dtk; iframe preview juga melaporkan `composited/hud/audioTracks ≥ 1`; tanpa error console.

## 9. Risiko & mitigasi

| Risiko | Mitigasi |
| --- | --- |
| Perekam kanvas membebani GPU/CPU | Hanya 1 stream 30 fps, bitrate 6 Mbps, segmen 15 dtk di memori; bisa dimatikan `?record=0`. |
| Dua sumber overlay (scene+hud) tidak sinkron | Keduanya memakai timer & pesan WS yang sama; selisih mulai < 1 frame; hindari reload salah satu saat live. |
| Audio ganda di OBS | Dokumentasikan: aktifkan audio hanya di satu Browser Source ("Control audio via OBS"). |
| Rollover periode di tengah live | Dihitung saat event berikutnya; HUD langsung menerima state terbaru; juara lama diarsipkan. |
| Layout portrait menutupi subjek | Komposisi kamera digeser ke kolom kiri + diverifikasi lewat `debug().projected` & screenshot. |
| Gift kecil membanjiri layar | Cooldown 1,5 dtk per pengirim (`GIFT_EFFECT_COOLDOWN_MS`); efek dibatasi 1 per pengirim; pesta/duel prioritas. |
| Duel bentrok dengan presentasi/pesta | Antrean duel & presentasi (DU-03): duel memotong presentasi, presentasi menunggu duel; pesta tidak dipotong (duel menunggu); reset membatalkan semua. |
| FPS drop membuat banner duel tidak sinkron dengan animasi 3D | Banner mengikuti `scene.getDuelState().elapsed/phase` lewat polling 60 ms, dengan fallback waktu nyata (mode `/hud`). |
| Audio klip dobel dengan control room | Iframe preview memakai monitor senyap (`monitor=false`) tetapi bus rekaman tetap aktif; hanya OBS/overlay utama yang audible. |
| Polling/prediksi hilang saat restart | Data polling, prediksi & preferensi adalah runtime (direset saat server restart/`/api/reset`) — sesuai sifat live session; poin Piala Asrama tetap persisten di `state.json`. |

## 10. Rencana pengujian

- Unit backend (`npm test`): 88 tes — `test/housecup.test.js` (poin allow/gift, rollover minggu/bulan dengan jam palsu, persistensi, reset), `test/giftfx.test.js` (4 kategori, deskripsi toast, gerbang cooldown), `test/duel.test.js` (skor tim + gift, pemenang, tie-break, clamp durasi), `test/commands.test.js` (parser + alias + cooldown), `test/engagement.test.js` (API + WS: polling, preferensi `!vote`, prediksi +3 poin, `!patronus`/`!duel`/`!cup` + cooldown, gift kecil 4 kategori + cooldown + gift besar, gift duel, `/api/test/duel`, gift lawan membalikkan hasil, reset), `test/api.test.js`, `test/theme.test.js`, `test/celebration.test.js`, `test/store.test.js`, `test/judge.test.js`, `test/teams.test.js`, `test/queue.test.js`, `test/tts.test.js`.
- Browser (Chrome/Playwright, folder sementara hingga Fase 4 E2E-01): overlay 69/69 cek (alur review/speaking/reveal, 6 tim, tema, pesta, portrait, reset), control room 21/21 cek, dan **engagement 43/43 cek** (polling HUD, prediksi + Piala Asrama, 4 efek gift kecil + cooldown, `!patronus`, `!cup`, duel: pemenang, fase faceoff→cast→finish, banner MENANG, 6 dtk bersih, antrean presentasi, gift `Pedang Ajaib`, reset; klip: state komposisi + audio track, snapshot PNG HUD, WebM VP9+Opus > 1 MB; control room: panel engage, 4 tombol, polling, preview duel/gift, perekam preview).

## 11. Log implementasi

- **18 Des 2026 — Fase 1**: House Cup (poin, rollover, persistensi, HUD bar 6 tim, aksen emas portal), endpoint `/scene` + `/hud`, layout portrait 9:16, tombol klip 15 dtk + rolling recorder, verifikasi fanfare 6 tim. Semua tes backend & browser lulus.
- **18 Des 2026 — Pagi bersih + penyihir sapu + saklar tema topbar**: pada tema pagi/siang ghoul, bulan, dan bintang tidak digambar sama sekali; matahari diberi warna keemasan + mahkota 12 sinar berputar; 4 penyihir Hogwarts (warna 4 tim) terbang melengkung menaiki sapu di langit pagi (hilang saat malam). Saklar tema **Otomatis / Siang / Malam** ditambahkan di topbar control room (pusat control) dan sinkron dengan tombol di panel preview. Tes browser 8/8.
- **18 Des 2026 — Portrait HUD di atas**: layout portrait default (`?hud=top`) memindahkan papan & Piala Asrama ke bagian atas (papan grid 3 kolom), 3D tampil lebar penuh di tengah (kamera baru tanpa geser), `/hud?layout=portrait` transparan tanpa menutupi sisi kanan; `?hud=right` dipertahankan sebagai opsi lama. Tes browser 7/7.
- **18 Des 2026 — Tombol tema live**: control room kini punya tombol **Tema: 🕒 Otomatis / ☀️ Siang / Pagi / 🌙 Malam** yang mengganti tema pagi/siang ↔ malam secara langsung di preview & overlay OBS lewat WebSocket (`theme` message, override tersimpan di server selama proses berjalan, `Otomatis` mengikuti jam lokal). Tes: `test/theme.test.js` (unit/WS) + 8 cek browser; screenshot control room diperbarui.
- **18 Des 2026 — Fase 2 (gelombang rekomendasi) — Backend**: `src/giftfx.js` (klasifikasi + cooldown 1,5 dtk), `src/duel.js` (skor tim + bonus gift, pemenang, durasi), `src/commands.js` (parser `!vote`/`!predict`/`!duel`/`!patronus`/`!cup` + cooldown), integrasi `app.js` (endpoint `/api/test/chat` & `/api/test/duel`, broadcast `poll`, `giftEffect`, `duel`, `spell`, `chatCommand`, prediksi +3 poin, preferensi `!vote` untuk komentar berikutnya, reset runtime) + `config.js` (`GIFT_EFFECT_COOLDOWN_MS`, `DUEL_ENABLED`, `DUEL_DURATION_MS`). Tes baru: `giftfx.test.js`, `duel.test.js`, `commands.test.js`, `engagement.test.js` — total 88 tes backend lulus. Commit `b3efd8d`.
- **18 Des 2026 — Fase 2 (gelombang rekomendasi) — Frontend & klip**: scene 3D (taburan bintang, kilat langit, hujan meteor, percikan Royal; Duel Penyihir 2 karakter + bolt + perayaan pemenang + `preserveDrawingBuffer`), HUD overlay (strip polling, banner duel, toast event, handler pesan baru, presentasi mengantre saat duel), control room (panel **Duel, Voting & Gift Kecil**: tombol Mulai Duel, tes Bunga/Petir/Combo 5×, hasil polling real-time), klip 15 dtk ber-HUD + audio (`public/js/cliphud.js`, kanvas komposisi + `MediaStreamDestination`, monitor senyap di iframe preview, SFX `playGiftEffect/playDuelStart/playDuelWin/playPatronus`). Tes browser: overlay 69/69, control room 21/21, engagement 43/43, tanpa error console. Screenshot docs baru: `overlay-duel.png`, `overlay-duel-win.png`, `overlay-giftfx.png`, `overlay-poll.png`, `clip-hud.png`; README & `.env.example` diperbarui. Commit `93fbe9a` (+ dokumentasi).
