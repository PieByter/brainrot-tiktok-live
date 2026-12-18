# PRD — Overlay TikTok Live Kota Receh (Fokus v3 Hogwarts)

| | |
| --- | --- |
| Versi dokumen | 1.0 |
| Tanggal | 18 Desember 2026 |
| Produk aktif | `v3-hogwarts/` (port `3200`) — versi lain (`v1-2d`, `v2-3d`) tetap stabil & tidak diubah kecuali disebutkan |
| Dokumen terkait | [`README.md`](README.md), [`v3-hogwarts/README.md`](v3-hogwarts/README.md) |
| Status | Fase 1 (Quick Wins) selesai diimplementasikan; Fase 2–4 belum dimulai |

## 1. Ringkasan

Hogwarts 3D adalah overlay OBS/TikTok LIVE Studio untuk live Kota Receh: Kepala Hogwarts menilai komentar penonton (Sorting Hat memilih salah satu dari 6 tim), menerima/menolak/ban, dan bereaksi terhadap gift lewat Pesta Sihir & Royal Ball. Versi ini sudah stabil secara alur inti; PRD ini merangkum pengembangan lanjutan yang berfokus pada **engagement penonton**, **kualitas konten/audio**, **fleksibilitas produksi (OBS & klip)**, dan **ketahanan teknis**.

## 2. Masalah & peluang

1. **Penonton kecil belum terlihat.** Gift di bawah Rp 50.000 saat ini hanya membuat pengirim jadi Royal Champion 15 menit (tanpa efek panggung). Penonton yang memberi gift kecil/repeat cepat jarang merasa dihargai.
2. **Tidak ada alasan untuk kembali.** Setelah disortir, tidak ada target jangka panjang (skor tim, piala mingguan/bulanan).
3. **Produksi konten manual.** Streamer harus merekam sendiri momen reveal/pesta; belum ada tombol klip cepat.
4. **Overlay masih monolitik 16:9.** `/overlay` menggabungkan 3D + HUD, sulit dilapisi kamera/facecam atau dipakai untuk klip vertikal TikTok.
5. **Interaksi lanjutan belum ada.** Duel, raid Death Eaters, voting, foto profil, musim/tema, bilingual, dan panel moderasi belum tersedia.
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

### E2 — Gift kecil tetap berefek (P1)
- **GF-01** gift < ambang pesta memicu efek 3D singkat sesuai kategori: bunga/hati → taburan bintang; petir → kilat langit; combo `repeatCount ≥ 5` → hujan meteor; default → percikan warna tim Royal.
- **GF-02** filter cooldown per pengirim (maks. 1 efek / 1,5 dtk) agar tidak membanjiri layar.
- **GF-03** toast control room "✨ @user kirim Bunga → taburan bintang (+poin Royal)".

### E3 — Duel Penyihir & Serangan Death Eaters (P1)
- **DU-01** gift bertipe pemicu duel (atau tombol control room) memunculkan 2 karakter di halaman, saling menembak sihir; pemenang ditentukan nilai gift/poin tim, animasi ±6 dtk, lalu pemenang dirayakan.
- **DU-02** event berkala "Serangan Death Eaters" (interval dapat diatur): portal Death Eaters menyala, kabut ungu, penghuni bertahan; penonton membantu lewat komentar/gift.
- **DU-03** selama duel/raid, presentasi keputusan mengantre seperti pesta.

### E4 — Perintah chat & voting (P1/P2)
- **CMD-01** `!vote <tim>` menambah suara polling HUD "Tim mana yang akan menang?" dan memilih tim untuk komentar berikutnya bila belum disebut.
- **CMD-02** `!duel`, `!patronus`, `!cup` sebagai perintah chat dengan cooldown per pengguna.
- **CMD-03** prediksi tim untuk komentar berikutnya & hadiah kecil untuk prediksi benar (poin House Cup).

### E5 — Profil & Sorting Hat (P1)
- **AV-01** foto profil TikTok (dari event live, di-proxy & di-cache lokal) tampil di kartu keputusan, papan penyihir, dan billboard/medali 3D; fallback inisial.
- **SH-01** Sorting Hat memiliki suara/voice TTS sendiri (pitch/kecepatan beda) yang membacakan teka-teki singkat sebelum balasan Kepala Hogwarts; bisa dimatikan.

### E6 — Paket musim/tema v3 (P1)
- **SN-01** Halloween: labu jack-o'-lantern, kelelawar, kabut ungu, lilin oranye.
- **SN-02** Natal Hogwarts: pohon besar di halaman, salju turun, topi Sinterklas opsional, lampu kelap-kelip.
- **SN-03** Yule Ball / tema lain; otomatis berdasarkan tanggal lokal + override `?theme=halloween|christmas|off|auto` (pola sama seperti v2).

### E7 — Audio, kamera, dunia, bilingual (P1/P2)
- **AU-01** fanfare berbeda per tim saat reveal (sudah ada `TEAM_ARPEGGIOS`; ditingkatkan dengan instrumen/ritme khas & opsi volume).
- **AU-02** whoosh portal, langkah kaki, hoot burung hantu malam, ambient angin, *ducking* musik saat TTS bicara, pitch suara per tim.
- **CAM-01** kamera sinematik opsional: orbit pelan saat idle, cut-in dekat portal saat reveal, slow-mo kilat ban (`?camera=cinematic|off`).
- **WD-01** detail dunia: lukisan bergerak, lilin melayang raksasa, patronus per tim, kucing/kodok bereaksi ke Kepala Hogwarts.
- **BI-01** deteksi bahasa komentar → balasan + TTS mengikuti bahasa (Indonesia/Inggris), HUD dapat berganti bahasa.

### E8 — OBS, produksi & kontrol (P0/P1)
| ID | Kebutuhan | Prioritas |
| --- | --- | --- |
| OB-01 | Endpoint terpisah: `/overlay` (lengkap), `/scene` (3D saja), `/hud` (HUD saja, latar transparan). Semua mendengarkan WebSocket yang sama sehingga sinkron. | P0 |
| OB-02 | Layout **9:16 vertikal** (`?layout=portrait`): stage 1080×1920, kamera 3D portrait, HUD ditata ulang untuk kolom 3D + panel kanan. Berlaku untuk `/overlay`, `/scene`, dan `/hud`. | P0 |
| OB-03 | Dokumentasi OBS: `/scene` sebagai layer bawah + `/hud` di atasnya, atau `/overlay?layout=portrait` untuk klip vertikal. | P0 |
| CL-01 | Tombol **"🎬 Rekam klip 15 dtk"** di control room meminta klip 15 detik terakhir dari preview (rolling buffer `canvas.captureStream` + `MediaRecorder` WebM) lalu mengunduh file `.webm`. | P0 |
| OS-01 | Integrasi OBS WebSocket untuk auto ganti scene/replay saat pesta (opsional, `.env`). | P2 |
| SEC-01 | Auth control room (PIN/token) + rate limit `/api/test/*` + opsi bind non-lokal aman. | P1 |
| MOD-01 | Panel moderasi dari UI: daftar kata kasar/blokir, cooldown per penonton, whitelist; tanpa edit `.env`. | P1 |
| DS-01 | Dashboard statistik: rasio diterima, top sawer, tim favorit, ekspor CSV, Hall of Fame. | P2 |

### E9 — Teknis & operasional (P1)
- **E2E-01** pindahkan tes browser (Puppeteer) ke `test/e2e` repo + `npm run test:e2e` + GitHub Actions + screenshot regression.
- **Q-01** quality preset (`?quality=low|high`) & auto-low (turunkan pixel ratio/FPS saat frame drop) untuk GPU kelas GT 710.
- **BK-01** backup & rotasi `state.json` (mis. 5 salinan terakhir) + pemulihan otomatis bila file rusak.
- **DIAG-01** panel diagnosa koneksi TikTok di control room (status, reconnect manual, log error terakhir).

## 7. Roadmap fase

| Fase | Isi | Status |
| --- | --- | --- |
| **Fase 1 — Quick Wins** | E1 House Cup (HC-01…HC-05), E8 split endpoint (OB-01…OB-03), CL-01 klip 15 dtk, AU-01 verifikasi/poles fanfare per tim | **Selesai** |
| Fase 2 — Engagement | E2 gift kecil, E3 duel & raid, E4 chat/voting, E5 avatar & Sorting Hat voice | Belum |
| Fase 3 — Produksi & musim | E6 paket musim, E7 audio/kamera/dunia/bilingual, SEC-01, MOD-01, DS-01, OS-01 | Belum |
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
- **Rekaman hanya berisi kanvas 3D** (HUD DOM tidak ikut) — cocok dipadukan dengan layer `/scene` atau untuk klip cepat; audio belum disertakan.
- **Fanfare per tim** (AU-01): verifikasi `audio.playAllow(team)` memakai arpeggio berbeda untuk 6 tim; ditambah aksen portal (chime naik) — sudah aktif di reveal.
- **Kriteria terima**: tombol `#btnClip` ada di header preview; setelah overlay dimuat ≥ `clip` detik, permintaan klip menghasilkan Blob WebM bersize > 0 dan terunduh; pesan gagal yang ramah saat belum siap; tanpa error console.

## 9. Risiko & mitigasi

| Risiko | Mitigasi |
| --- | --- |
| Perekam kanvas membebani GPU/CPU | Hanya 1 stream 30 fps, bitrate 6 Mbps, segmen 15 dtk di memori; bisa dimatikan `?record=0`. |
| Dua sumber overlay (scene+hud) tidak sinkron | Keduanya memakai timer & pesan WS yang sama; selisih mulai < 1 frame; hindari reload salah satu saat live. |
| Audio ganda di OBS | Dokumentasikan: aktifkan audio hanya di satu Browser Source ("Control audio via OBS"). |
| Rollover periode di tengah live | Dihitung saat event berikutnya; HUD langsung menerima state terbaru; juara lama diarsipkan. |
| Layout portrait menutupi subjek | Komposisi kamera digeser ke kolom kiri + diverifikasi lewat `debug().projected` & screenshot. |

## 10. Rencana pengujian

- Unit backend (`npm test`): `test/housecup.test.js` (poin allow/gift, rollover minggu/bulan dengan jam palsu, persistensi, reset), tes API (`/scene`, `/hud`, `/overlay` 200; `/api/test/gift` mengembalikan poin).
- Browser (Puppeteer, folder sementara hingga Fase 4 E2E-01): split view, portrait (buffer + proyeksi + screenshot), House Cup HUD + portal emas, klip WebM, regresi alur bicara/pesta/VIP/burung hantu.

## 11. Log implementasi

- **18 Des 2026 — Fase 1**: House Cup (poin, rollover, persistensi, HUD bar 6 tim, aksen emas portal), endpoint `/scene` + `/hud`, layout portrait 9:16, tombol klip 15 dtk + rolling recorder, verifikasi fanfare 6 tim. Semua tes backend & browser lulus.
- **18 Des 2026 — Pagi bersih + penyihir sapu + saklar tema topbar**: pada tema pagi/siang ghoul, bulan, dan bintang tidak digambar sama sekali; matahari diberi warna keemasan + mahkota 12 sinar berputar; 4 penyihir Hogwarts (warna 4 tim) terbang melengkung menaiki sapu di langit pagi (hilang saat malam). Saklar tema **Otomatis / Siang / Malam** ditambahkan di topbar control room (pusat control) dan sinkron dengan tombol di panel preview. Tes browser 8/8.
- **18 Des 2026 — Portrait HUD di atas**: layout portrait default (`?hud=top`) memindahkan papan & Piala Asrama ke bagian atas (papan grid 3 kolom), 3D tampil lebar penuh di tengah (kamera baru tanpa geser), `/hud?layout=portrait` transparan tanpa menutupi sisi kanan; `?hud=right` dipertahankan sebagai opsi lama. Tes browser 7/7.
- **18 Des 2026 — Tombol tema live**: control room kini punya tombol **Tema: 🕒 Otomatis / ☀️ Siang / Pagi / 🌙 Malam** yang mengganti tema pagi/siang ↔ malam secara langsung di preview & overlay OBS lewat WebSocket (`theme` message, override tersimpan di server selama proses berjalan, `Otomatis` mengikuti jam lokal). Tes: `test/theme.test.js` (unit/WS) + 8 cek browser; screenshot control room diperbarui.
