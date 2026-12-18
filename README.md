# 🏙️ Kota Receh — TikTok Live Overlay (Multi-Versi)

Repo ini menampung beberapa **versi** overlay TikTok Live Kota Receh. Setiap versi berdiri sendiri di foldernya masing-masing (backend, frontend, tes, docs, dan data sendiri), memakai **port berbeda**, sehingga bisa dicoba atau dijalankan bersamaan tanpa saling mengganggu.

## Daftar versi

| Versi | Folder | Port | Gaya | Status | Dokumentasi |
| --- | --- | --- | --- | --- | --- |
| **v1** | [`v1-2d/`](v1-2d/) | `3000` | 2D — SVG/CSS, gerbang & Pak Mayor datar, portal kota bercahaya | Stabil | [v1-2d/README.md](v1-2d/README.md) |
| **v2** | [`v2-3d/`](v2-3d/) | `3100` | 3D — Three.js/WebGL, Pak Mayor 3D yang bicara (zoom wajah + **teks ngobrol muncul per kata**) sebelum gerbang terbuka, kota hidup + warga accepted, **sistem VIP (crown untuk pengirim gift)**, **Pesta Joget & Pesta Raya** (panggung khusus + Mayor berkacamata hitam) yang memotong ucapan, langit & matahari real-time + **bintang kelap-kelip**, **tema Natal** (otomatis malam Natal 20:30 saat musim Natal 1 Des–6 Jan: salju turun, tumpukan salju di atap, Mayor Sinterklas dengan topi melengkung + kumis & jenggot putih lebat, rusa idle beranimasi, pohon Natal + tumpukan kado, lampu hias kelap-kelip di atas pintu masuk; bisa dimatikan `?theme=off`) | Stabil | [v2-3d/README.md](v2-3d/README.md) |
| **v3 Hogwarts** | [`v3-hogwarts/`](v3-hogwarts/) | `3200` | 3D sihir — **Kepala Hogwarts** berjubah & topi sihir putih, **6 portal tim berbeda warna berderet membentuk setengah lingkaran** (Gryffindor, Hufflepuff, Slytherin, Ravenclaw, **Royal Champion** khusus penyawer & **Death Eaters**), **panggung Sortir** + **Sorting Hat 3D**, **tema pagi & malam otomatis**, **Piala Asrama** (poin 6 tim dari komentar diterima + gift, juara mingguan/bulanan, portal pemimpin beraksen emas & bermahkota), **ghoul melayang seperti hantu**, **1 burung hantu di kayu T** (melek saat malam, tidur + Zzzz saat pagi), kucing/kodok/rusa patronus, **Pesta Sihir & Royal Ball**, **`/scene` + `/hud` terpisah**, **layout 9:16**, **Rekam klip 15 dtk** | Stabil | [v3-hogwarts/README.md](v3-hogwarts/README.md) |

> **PRD & roadmap pengembangan lanjutan:** [`PRD.md`](PRD.md) — Fase 1 (Quick Wins: Piala Asrama, split `/scene` + `/hud`, layout 9:16, klip 15 dtk) sudah selesai; Fase 2–4 (gift kecil berefek, duel/raid, voting, avatar TikTok, musim/tema, auth/moderasi, E2E repo, quality preset, dll.) tercatat di sana.

```text
tiktok-live/
├─ README.md        # indeks versi (file ini)
├─ PRD.md           # PRD & roadmap pengembangan (fokus v3 Hogwarts)
├─ .gitignore       # ignore node_modules, .env, data state & cache TTS semua versi
├─ v1-2d/           # versi 1 (2D) — port 3000
├─ v2-3d/           # versi 2 (3D) — port 3100
└─ v3-hogwarts/     # versi 3 (3D Hogwarts) — port 3200
```

Setiap folder versi punya `src/`, `public/`, `test/`, `docs/`, `.env.example`, `package.json`, dan `README.md` sendiri.

## Menjalankan

Butuh **Node.js 20+**.

### Versi 1 (2D, port 3000)

```powershell
cd D:\personal\tiktok-live\v1-2d
npm install
npm run dev
```

- Control room: `http://localhost:3000/`
- Overlay OBS: `http://localhost:3000/overlay`

### Versi 2 (3D, port 3100)

```powershell
cd D:\personal\tiktok-live\v2-3d
npm install
npm run dev
```

- Control room: `http://localhost:3100/`
- Overlay OBS: `http://localhost:3100/overlay` (butuh WebGL 2)

### Versi 3 — Hogwarts 3D (port 3200)

```powershell
cd D:\personal\tiktok-live\v3-hogwarts
npm install
npm run dev
```

- Control room: `http://localhost:3200/`
- Overlay OBS: `http://localhost:3200/overlay` (butuh WebGL 2)

Ketiganya bisa dijalankan bersamaan. Konfigurasi ada di `.env` masing-masing folder (salin dari `.env.example`); tanpa `.env` semua tetap jalan dengan aturan lokal + Edge TTS.

## Menambah versi baru (mis. `v4-...`)

Supaya rapi ke depannya:

1. **Buat folder baru** dengan pola `vN-nama`, misalnya `v4-eksperimen/` — jangan menaruh file versi baru di root atau mencampurnya dengan versi lama.
2. **Beri port default unik** (v1 `3000`, v2 `3100`, v3 `3200`, berikutnya `3300`, `3400`, …) di `src/config.js` dan `.env.example`.
3. **Buat mandiri** — salin struktur `src/`, `public/`, `test/`, `docs/`, `package.json`, `.env.example`, `.gitignore`, `README.md`; data tersimpan di `data/` folder itu sendiri.
4. **Perbarui tabel Daftar versi** di README ini dan tulis README versi baru (cara jalan, fitur, konfigurasi, catatan).
5. Jalankan `npm test` di folder versi baru sebelum dipakai.

## Catatan umum

- **Jangan ekspos control room ke internet publik tanpa autentikasi** — default `HOST=127.0.0.1` hanya untuk komputer sendiri.
- "Banned" di game hanya efek visual; ban/mute asli di TikTok tetap lewat fitur moderator.
- `tiktok-live-connector` dan `msedge-tts` adalah library tidak resmi; API Claude bersifat opsional (fallback aturan lokal).
- Data runtime (`data/state.json`, `data/tts-cache/`, `node_modules/`, `.env`) tidak ikut di-commit.
