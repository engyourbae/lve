# Stage progress log

| Stage | Scope | Status | Build/test evidence | ZIP snapshot |
|---|---|---|---|---|
| 01 | Foundation and repo setup | Complete with caveat (browser smoke test not run: Chromium download blocked in sandbox) | typecheck ✓, 14 unit tests ✓, build ✓, preview asset check ✓ (HTTP 200); see `docs/QA-MATRIX.md` | `LvE-Stage-01.zip` |
| 02 | Art direction and UI shell | Complete with caveats (see QA-MATRIX) | typecheck ✓, 57 unit/UI tests ✓, build ✓, headless Chromium 158 flow at 3 viewports ✓ (0 console errors) | `LvE-Stage-02.zip` |
| 03 | Core simulation | Complete with caveats (see QA-MATRIX) | typecheck ✓, 92 unit tests ✓ (33 sim + bot full-round), build ✓, headless Chromium UI flow ✓ (0 page errors), 360×800 no overflow/targets ≥44 | `LvE-Stage-03.zip` |
| 04 | Plant roster and abilities | Not started | — | — |
| 05 | Zombie roster and AI | Not started | — | — |
| 06 | Levels and progression | Not started | — | — |
| 07 | Audio and effects | Not started | — | — |
| 08 | PWA and persistence | Not started | — | — |
| 09 | QA and balancing | Not started | — | — |
| 10 | Polish and release | Not started | — | — |

Update only with verifiable outcomes. Never mark a stage complete merely because code was generated.

## Stage 01 — 2026-12-09
Audit: `docs/STAGE-01-AUDIT.md`. Dependencies pinned and verified against npm registry on 2026-12-09. Phaser 4.2.1 chosen (latest stable); Stage 00 docs still said Phaser 3 — amended in `docs/ARCHITECTURE.md`.

## Stage 02 — 2026-12-09
Visual system + UI shell. Scope: title, stage select + briefing, gameplay HUD, plant-card tray, pause/confirm/victory/defeat dialogs, tutorial, credits, local-player panel, settings dropdown (adds screen shake + fullscreen), design tokens, procedural original sprites for 10 plants and 12 zombies, layered battlefield for 7 environments, weather, animation foundation. NOT included (by design): combat, real Sun economy, placement, waves — Stage 03+.
Decisions: DOM for UI / Phaser only for the battlefield; Canvas2D sprite pipeline shared by DOM cards and Phaser textures; sprite rotation disabled (WebGL clipping under SwiftShader, see ARCHITECTURE); `Pratinjau` labels wherever data is not yet real.
Bug found and fixed during QA: `diePose` alpha floating-point residue (1e-16) → clamped.

## Stage 03 — 2026-12-10
Core simulation. New pure-TS `src/game/sim/` (Simulation, Grid, FixedStepClock, seeded Rng, wave compiler) with typed `GameEvent`s; `GameSession` replaces the Stage 02 preview bridge; `WorldView` + `FxPool` render sim state in Phaser. Playable test map (`data/testmap.ts`): 5 lanes × 9 cols, 3 plants (SuryaSprout, BaraBiji, PakuPerisai), 3 placeholder zombies (Abdul, Udin, Joko), 5 waves. Implemented: Sun economy (sky + plant, collect, expiry, cap), card cooldowns, placement validation with exact failure reasons, remove tool (50% refund), targeting, swept projectile collision, damage/death/cleanup, zombie eating, lane carts (one-use emergency defense), wave schedule + big-wave warning, win/lose, pause (incl. auto-pause on hidden tab), restart (fresh Simulation), deterministic replay hash.
Decisions: lane cart named "Gerobak pengaman" (original); values in `data/combat.ts` are provisional test-map numbers (BALANCE.md). Removed the Stage 02 "Pratinjau UI" menu entries that were not real.
Bugs found by tests/QA: (1) win triggered while last zombie still `dying` → cleanup skipped after win (accepted: instant victory; view owns death animation); (2) pause menu close unpaused before a follow-up confirm dialog → fixed with re-pause + `onCancel`; (3) banner animation overrode its centering transform → dedicated keyframes.
Playtest: bot wins 8/8 seeds in ~200 s; idle player loses 8/8 (~115–150 s). Live UI run reached wave 5/5 with HUD, hits, eating, carts and toasts all working; the final victory dialog was NOT observed in the browser (the background run was killed by the sandbox before the end) — victory/defeat dialogs are covered by unit tests of the event flow only.

## Stage 04 — Plant roster (sebagian) — 2026-12-10
- Selesai: perilaku 10 tanaman (data di combat.ts), slow, heal, splash, chain, ultimate Luti'o otomatis (cd 30 dtk, min. 3 zombie), Luti'o terbuka mulai gelombang 3.
- Diuji: tests/plants.test.ts lewat tsx + shim vitest. Vitest asli, suite lama, build, dan browser BELUM dijalankan (tanpa node_modules/jaringan).
- Belum: ensiklopedia, art/animasi khusus kemampuan, sound event ID, indikator cooldown ultimate, uji dominasi/balance.

## Stage 04B
- Ditambah: ensiklopedia, ID suara, efek cincin kemampuan, tanda lambat, indikator ultimate, tray geser di HP, tes per tanaman.
- Belum: animasi sprite khusus per kemampuan, simulasi balance penuh, uji di perangkat.

## Stage 05A (2026-12-10): layout landscape
- Satu baris atas 56px, papan mengisi sisa layar, overlay "Putar HP kamu", manifest landscape, safe area.
- Amandemen: pada perangkat sentuh, portrait 360x800 kini menampilkan overlay, bukan permainan.
- Bukti: typecheck dan build lolos; 124/125 tes (gagal: folder prompts/ tidak ada di repo). Belum diuji di browser/HP.
- Belum: Stage 05B (12 zombie dan AI).

## Stage 05B (2026-12-10)
12 zombie data-driven + kemampuan, kelemahan, ID suara (file audio di Stage 07). Siluet/animasi memakai yang sudah ada. Peta uji menjadi 8 gelombang.

## Perbaikan 05 (2026-12-10)
Header aplikasi disembunyikan saat bermain (bentrok kelas .topbar), kanvas dirender sesuai devicePixelRatio. Diverifikasi lewat screenshot Chromium 844x350 dpr 2.75.

## Stage 05C (2026-12-10): visual overhaul + landscape fleksibel
- **Layout:** kanvas mengisi seluruh layar; HUD hanya lapisan di atasnya (bar kartu kayu kiri atas + sekop, Jeda/Ambil Sun/Ensiklopedia kanan atas, progres level kanan bawah dengan penanda gelombang besar). Petak tidak harus persegi (`cw`×`ch`, rasio ≤ 1.32) sehingga papan memenuhi lebar & tinggi; sisa lebar jadi teras Wak We (gerobak pengaman per lajur) dan halaman kanan. Aturan sim/balance TIDAK diubah.
- **Medan:** rumput cerah 5×9 selang-seling bertekstur + bunga, teras kayu, pagar kayu, jalan setapak batu, langit/bukit; latar dirender pada devicePixelRatio (sebelumnya 1x → buram).
- **Karakter:** gradasi otomatis + garis tepi 1.4×, mata besar berkilau, bayangan tanah lembut, sprite ~16% lebih besar. Armor Budi/Tono: utuh → retak → retak parah → lepas (pecahan terbang). Animasi napas/langkah/serang/kena/mati lebih jelas; kemampuan: Roni lompat lajur, Dedi menggali, Siti cincin seruan, Agus lempar batu, Pak RT lingkaran aura, Bang Jago marah (merah+uap), Bos hentakan (aba-aba+gelombang kejut), stun berbintang.
- **Aset:** PNG opsional di `public/art/` (plugin `virtual:art-list`), daftar nama & ukuran di `docs/ASSET-REGISTER.md`.
- **Bukti:** typecheck ✓, 155 tes ✓ (termasuk layout 844×350/800×360/915×412/1280×720 dan tes 05C baru), build ✓, screenshot Chromium (SwiftShader) di 4 ukuran, 0 error konsol: `docs/qa-screenshots/stage05c-*.png`.
- **Catatan teknis:** rotasi sprite tetap dimatikan (terpotong di WebGL, dikonfirmasi ulang); goyang = geser lateral + squash.
- **Belum diuji:** perangkat HP sungguhan (GPU asli), reduced motion di browser (hanya kode: partikel/gerak dinonaktifkan), PNG override dengan file nyata, animasi lompat/seruan/hentak dalam alur permainan penuh (diuji statis + unit), e2e Playwright, performa FPS di HP menengah.

## Stage 06 (2026-12-11): efek lingkungan, cuaca, penutup 05C
**Dikerjakan (urutan 0 → A → B → C → D → E; semua bagian dikerjakan):**
- **Bagian 0 (penutup 05C)** — Temuan dari screenshot HP 844×350: (1) bar progres kanan-bawah menimpa ±4 px lajur terbawah → `bottomPadFor` kini = tinggi bar + 2 px (`progressBarHeightFor`, rumus sama dengan CSS); (2) kartu tanaman lebih sempit dari 44 px (≈40 px) → `min-width:44px`; (3) kilatan merah penolakan tanam membeku saat Jeda (terlihat di screenshot: 3 petak merah) → kilatan memakai waktu nyata. Reduced motion kini benar-benar nol partikel (`FxPool.burst` keluar lebih awal; sebelumnya masih ≤2), lompat lajur Roni seketika, tanpa getar/denyut; Sun dan proyektil tetap tampil. Sistem PNG: fixture nyata `tests/fixtures/art/plant-barabiji.png` (256×256) + berkas rusak `plant-rotanranger.png`; loader juga menolak gambar `naturalWidth=0`. FPS: skenario `?qa=perf` (5 lajur × 6 tanaman + 12 zombie) + `e2e/perf.spec.ts`.
- **Bagian A (efek lingkungan, semua berbasis data `src/game/data/envEffects.ts`, tanpa `if` per ID di sim)** — lihat tabel di `docs/BALANCE.md`. Siang: tanpa efek. Sore: Sun langit 25% lebih jarang (+ bayangan visual). Tanah basah: genangan, zombie −20% di genangan. **Malam: Sun langit ≈2,4× lebih jarang (berkurang, tidak hilang — sesuai spesifikasi Stage 06; sebelumnya teks briefing menulis "tidak ada")**, KabutMelati (tag jamur) −20% biaya & +25% damage, SuryaSprout/Luti'o memancarkan cahaya. Hujan: BaraBiji (api) −30%, MeriamNangka (ledakan) −15%, PetirPandan (petir) +30%, genangan −22% kecepatan. Kabut: bidik tanaman dibatasi 4,5 petak (+3 jika ada tanaman bertag cahaya dalam radius 1), zombie di luar jangkauan tampak samar tapi tetap terkena. Arena bos: tanpa Sun langit, **diganti +200 Sun awal (keputusan balance, lihat di bawah)**, tanah retak. Teks briefing/ensiklopedia memakai data yang sama; kalimat "belum diterapkan" dihapus (dijaga tes).
- **Bagian B (visual)** — hujan 2 lapis (belakang kecil-lambat / depan besar-cepat), kabut berlapis + selubung gradien, awan + bayangan awan menyapu rumput, daun jatuh berayun, kunang-kunang, bara naik di arena bos, riak hujan (di genangan lebih sering), cipratan saat zombie melangkah di genangan, retakan tanah, genangan di latar = petak yang sama dengan aturan sim (`puddleCells`). Transisi: fade-in dari warna langit lingkungan + layar muat berwarna lingkungan lalu memudar (tanpa kedip). Anggaran partikel aktif: 56 (ledakan) + 56 (cuaca) + 8 (riak) = 120 (`motion.ts`, diuji untuk 4 ukuran layar × 7 lingkungan).
- **Bagian C (umpan balik)** — banner gelombang besar berbendera + getar ringan (CSS & kamera; mati saat reduced motion/getar off); pita lajur berdenyut (kuning = ada zombie, jingga = sedang digigit, merah = dekat rumah) dengan versi statis saat reduced motion; gerobak pengaman: ledakan debu awal, goyang, jejak debu; layar menang/kalah: ringkasan + pemeran + tombol ≥48 px, tata letak 2 kolom di landscape pendek.
- **Bagian D (audio)** — `src/game/audio/sfx.ts`: efek prosedural Web Audio (tanam, ambil Sun, tembak, kena, zombie mati, gelombang besar, gerobak, menang, kalah). AudioContext TIDAK dibuat sebelum gestur pertama (diuji). Volume = utama × efek; tombol bisu di HUD + pilihan di Pengaturan. Tanpa berkas audio → tanpa lisensi pihak ketiga (dicatat di ASSET-REGISTER). Musik latar ditunda ke Stage 07 (slider musik masih belum berfungsi).
- **Bagian E (karakter)** — Wak We (pemilik, caping & kumis putih), Nia (cucu, kuncir dua), Belang (kucing). Mengintip dari jendela/pintu teras (naik-turun pelan, kedip; kaget saat gelombang besar/gerobak; senang/sedih saat menang/kalah), tampil di briefing (Wak We berbicara sesuai efek lingkungan yang benar), layar menang/kalah (ekspresi beda), dan ensiklopedia. Murni dekorasi (PorchView hanya membaca peristiwa). PNG opsional `npc-<id>.png` 256×256 (+ `npc-<id>-happy|scared|sad.png`).

**Keputusan balance (dicatat sesuai aturan):** (1) Malam: Sun langit berkurang ×2,4 (bukan hilang). (2) Arena bos tanpa Sun langit dikompensasi +200 Sun awal: bot sederhana hanya menang 1/6 seed tanpa kompensasi, 5/6 dengan +200. (3) Hasil bot (6 seed, strategi seimbang): siang 6/6, sore 6/6, tanah basah 6/6, malam 5/6, kabut 6/6, hujan 5/6, bos 5/6; pemain idle kalah di semua. Dijaga tes (≥4/6 per lingkungan).

**Bukti yang SUDAH dijalankan (sandbox tanpa jaringan/node_modules):**
- Tes unit via `tsx` + shim vitest minimal: sim 33, plants 9, plants-04b 21, zombies 22, data 6, round 2, layout 10, layout-landscape 4, animation 4, tokens 13 + BARU environment 19, audio 8, stage06-motion 13, art-override 4 — semua lulus. Tes berbasis jsdom (settings/UI/project) TIDAK bisa dijalankan di sini.
- Typecheck `tsc --strict` terhadap seluruh src+tests+e2e dengan stub tipe Phaser/Vite (bukan tipe asli): tidak ada galat selain artefak stub.
- Komposit QA 844×350 per lingkungan: `docs/qa-screenshots/stage06-<lingkungan>-komposit.png` (dibuat `tools/qa-composite/entry.ts`).

**BELUM diuji / tertunda (jujur):**
- Phaser, Vite, Vitest asli, Playwright TIDAK terpasang di sandbox ini → `npm run typecheck`, `npm test`, `npm run build`, dan **e2e tidak dijalankan**. Spec e2e baru ditulis tapi belum pernah dieksekusi: `e2e/stage06.spec.ts` (alur 844×350, target sentuh ≥44 px & tidak menutupi papan di 4 ukuran, bukti reduced motion, batas partikel) dan `e2e/perf.spec.ts`. Mohon jalankan: `npm ci && npm run typecheck && npm test && npm run build && npx playwright test --project=phone-844x350`.
- **Screenshot permainan sungguhan (Phaser) per lingkungan BELUM ada.** File `stage06-*-komposit.png` adalah komposit lapisan seni (latar+sprite+tekstur efek) tanpa HUD/Phaser; bukan tangkapan layar game. Ambil yang asli dengan `npx playwright test` + `page.screenshot` atau dari HP.
- FPS ≥ 50 di HP menengah BELUM diukur. Mitigasi sudah masuk: anggaran partikel keras 120, selubung/awan/cahaya terbatas (≤12 kolam cahaya, 3 bayangan awan). Bila kurang: kurangi dulu `PARTICLE_BUDGET.weather` dan kilap, bukan jumlah unit.
- Uji nyata di HP (Chrome Android) untuk 4 ukuran landscape; reduced motion dan PNG override di browser sungguhan (hanya diuji dengan Image/kanvas palsu yang mendekode berkas fixture sungguhan).
- Audio belum didengar di perangkat sungguhan (hanya logika/aturan yang diuji dengan AudioContext palsu).
- Posisi/ukuran NPC di jendela teras hanya divalidasi lewat komposit; perlu mata manusia di 844×350 (jendela kecil, NPC sengaja sedikit melebihi bingkai).
- Slider Volume musik belum berfungsi (tidak ada musik).

## Stage 07 (2026-12-12): level kampanye, musik, progres, polish — Bagian 0 BELUM bisa dibuktikan
**Penting (jujur):** sandbox pengerjaan Stage 07 juga tanpa jaringan (`npm ci` gagal ENOTFOUND), jadi **Bagian 0 (verifikasi nyata dengan Phaser/Vite/Vitest/Playwright asli) TIDAK dijalankan**. Yang saya siapkan agar Anda bisa menjalankannya dengan satu perintah: `tools/verify-stage07.sh` (npm ci → typecheck → npm test → build → e2e semua proyek → FPS → screenshot game asli ke `docs/qa-screenshots/stage06-<lingkungan>.png` dan `stage07-*.png`). Mohon jalankan lalu tempel hasilnya di bagian "Hasil verifikasi" di bawah.

**Dikerjakan:**
- **Bagian 0 (yang bisa tanpa alat asli):** (5) kunci audio disatukan: `SFX_IDS` di `sfx.ts` = kunci `public/audio/manifest.json` (dan `MUSIC_IDS` = kunci `music`), dijaga tes `music.test.ts`. Skrip verifikasi + `e2e/screenshots.spec.ts` ditulis. Spec e2e Stage 06 disesuaikan ke alur baru (peta level → briefing → pilih kartu); helper `unlockAll` mengisi progres agar semua level terbuka saat uji per lingkungan.
- **Bagian A (musik):** `src/game/audio/music.ts` — 7 lagu prosedural (6 tenang per lingkungan + 1 tegang untuk bos), pola dibangkitkan deterministik (motif A/B), pergantian lagu memudar silang 1,6 dtk, slider Volume musik di Pengaturan berfungsi (utama × musik), bisu mematikan musik dan efek, Jeda mengecilkan musik ke 25%, tab tersembunyi → suspend, tidak ada autoplay (AudioContext dibuat setelah gestur pertama), musik memudar saat menang/kalah dan mulai lagi saat Ulangi. Tes dengan AudioContext palsu (`tests/music.test.ts`, 12 tes).
- **Bagian B (level):** `src/game/data/levels.ts` — 1-1 … 1-7 memakai 7 lingkungan Stage 06 berurutan. 1-1 hanya SuryaSprout + BaraBiji + Abdul; tiap level menambah tanaman/zombie baru (semua 10 tanaman terbuka di 1-7, 12 zombie diperkenalkan bertahap, dijaga tes). Tiap level: kartu terbuka (kumulatif), `maxCards` (2→8), Sun awal, jadwal gelombang dengan gelombang besar di akhir. Layar pilih kartu baru (`screens/cards.ts`, target ≥56 px, tata letak landscape). Peta uji lama (`testmap.ts`) tetap dipakai hanya oleh tes/bot.
- **Bagian C (progres/menu):** `progress.ts` + `storage.ts` — progres (level selesai, bintang, waktu terbaik) dan **Pengaturan** tersimpan di localStorage; aman bila penyimpanan tidak ada/melempar galat/data rusak (fallback ke progres baru, per kolom untuk pengaturan). Bintang: 3 = tanpa gerobak terpakai & ≤3 tanaman hilang; 2 = ≤2 gerobak; 1 = menang. Peta level (`screens/stages.ts`) menampilkan terkunci/terbuka/selesai + bintang + komentar Wak We. Layar menang: bintang, "Level berikutnya" / "Ulangi" / "Menu". Panel "Pemain Lokal" dan menu Ensiklopedia di judul kini berfungsi.
- **Bagian D (polish):** (1) Belang saja yang terkejut dan melompat saat gerobak meluncur (tidak ada lompatan saat reduced motion); NPC lain tetap tenang. (2) Kilatan merah beku saat Jeda sudah diperbaiki di Stage 06 (waktu nyata); Ulangi membersihkan kilatan, partikel, dan NPC. (3) Teks "peta uji/Stage 0x" yang basi dibersihkan; catatan Pengaturan diperbarui.

**Balance (kampanye, bot seimbang 6 seed menang / idle):** 1-1 6/6, 1-2 6/6, 1-3 6/6, 1-4 6/6, 1-5 6/6, 1-6 5/6, 1-7 4/6 (12 seed: 10/12); idle selalu kalah di semua. Catatan: bot sederhana (hanya SuryaSprout/BaraBiji/PetirPandan/PakuPerisai), sangat sensitif terhadap Sun awal (1-7 menang 6/12 pada 100, 10/12 pada 150, 6/12 pada 200 — bukan monoton, itu perilaku bot) — angka manusia perlu uji nyata. Level 1-7 mendapat +200 Sun awal tambahan dari efek arena bos.

**Bukti yang SUDAH dijalankan:** tes unit via `tsx` + shim vitest: levels 7, progress 7, music 12, audio 8, environment 19, stage06-motion 14, art-override 4, sim 33, layout 10 dst — semua lulus. `tsc --strict` (stub tipe Phaser/Vite) tanpa galat selain artefak stub.

**BELUM diuji / tertunda:**
- Semua yang membutuhkan alat asli: `npm run typecheck`, `npm test` (termasuk **tes jsdom yang diubah: `tests/ui.test.ts` — peta level & pilih kartu — belum pernah dijalankan**), `npm run build`, seluruh e2e (spec lama yang diubah + `stage06.spec.ts` + `perf.spec.ts` + `screenshots.spec.ts`).
- Screenshot game asli (Stage 06 per lingkungan, Stage 07 peta level/pilih kartu/level per lingkungan): belum ada; dihasilkan oleh `screenshots.spec.ts`.
- FPS ≥ 50 di HP menengah; pemeriksaan visual NPC/efek di game asli; uji reduced motion & PNG override di browser sungguhan.
- Suara/musik belum didengar di perangkat sungguhan (keseimbangan volume musik vs efek, kenyamanan loop). Kualitas musik prosedural adalah titik awal; mungkin perlu disetel setelah didengar.
- Layar pilih kartu dan peta level belum dilihat di 844×350 (CSS landscape ditulis tanpa render).

### Hasil verifikasi
Diisi pada Stage 08 Bagian 0 (di bawah): semua langkah sudah dijalankan dengan alat asli.


## Stage 08 — Bagian 0: penutup 06/07 (2026-12-12)
Jaringan sandbox tersedia, jadi seluruh langkah dijalankan dengan Phaser 4.2.1, Vite 8.4.2, Vitest 5.1.2, dan Playwright 1.65.2 asli. Template hasil CI pemilik belum diisi, jadi tidak ada log CI eksternal yang dipakai; temuan di bawah berasal dari run sandbox ini.

### Hasil verifikasi
| Langkah | Hasil |
|---|---|
| `npm ci` | berhasil |
| typecheck (`tsc -b --force`, tsbuildinfo dihapus) | **lulus** (tanpa galat) |
| `npm test` | **21 berkas, 228 tes lulus** (termasuk `tests/ui.test.ts` jsdom, bot level 1-1…1-7 ≥ 4/6 seed, idle kalah) |
| `npm run build` | **lulus** |
| e2e proyek `phone-844x350` | **19 lulus** (stage06, stage08, perf, screenshots) |
| e2e `mobile-360x800`, `tablet-800x600`, `desktop-1440x900` | **6 lulus** (smoke + gameplay) |

Catatan lingkungan: Playwright 1.65.2 butuh Chromium build 1255; sandbox hanya punya 1243 dan tidak bisa mengunduh. `playwright.config.ts` kini mendukung env opsional `LVE_CHROME_EXE` (tanpa env = perilaku default). `tools/verify-stage07.sh` **tidak dijalankan utuh**; langkah-langkahnya dijalankan satu per satu dengan perintah yang sama. Renderer headless adalah WebGL perangkat lunak.

### Galat yang ditemukan dan perbaikannya
1. **Tombol "Pilih kartu" di dialog briefing keluar layar di 844×350** (bug nyata; 6 tes e2e Stage 06 timeout karenanya). Penyebab: `.overlay` grid dengan satu baris `auto`, sehingga `max-height:100%` pada `.dialog` tidak pernah membatasi tinggi; dialog melebihi layar dan body tidak sempat menggulung. Perbaikan: `grid-template-rows:minmax(0,1fr)` (+ kolom) pada `.overlay` di `src/styles/ui.css`.
2. **Kartu tanaman dan sekop 43px** (< 44px) di 844×350. Penyebab: padding/margin vertikal 4px di `seedbar` dan `.shovel`. Perbaikan: 2px di `src/styles/play.css` (tinggi jadi 47px; rumus tata letak papan tidak berubah).
3. **Tes smoke gagal di mobile**: `getByText('© 2026 engyourbae').first()` mengenai span di panel Pengaturan yang tersembunyi. Bug tes; locator diarahkan ke `.footer`.
4. **Tombol peta level/briefing/pilih kartu 44px** (target ≥ 48px). Perbaikan: `min-height:48px` di `src/styles/stage07.css`.
5. **Peta level di landscape pendek menggulung 675px dalam area 272px** (kartu terpotong). Perbaikan: satu baris geser-horizontal dengan scroll-snap, kartu ringkas (komentar Wak We tetap di dialog briefing). Susunan ini siap menampung bab 2 di baris yang sama.
6. **Bintang yang sudah diraih tampil abu-abu**: `.stage-card__body p` menimpa `.stars--N`. Perbaikan: selektor lebih spesifik, warna emas.
Tes baru: `e2e/stage08.spec.ts` (844×350, 800×360, 915×412: tombol ≥ 48px, tanpa gulir vertikal di peta, kartu level, "Pilih kartu" dan "Mulai" di dalam layar).

### Pencarian galat sejenis `lights` (bentrok dengan Phaser)
Seluruh kelas yang `extends` di `src` diperiksa lewat TypeScript compiler API terhadap anggota `Phaser.Scene` asli (25 anggota) dan `scene/InjectionMap.js` Phaser. Hanya `BootScene` dan `BattlefieldScene` yang mewarisi Phaser.Scene. Satu-satunya irisan adalah `update` (override siklus hidup yang disengaja). Tidak ada `as any`/`@ts-` dan tidak ada properti buatan yang ditempel ke objek Phaser.

### Screenshot game asli 844×350
Dibuat ulang oleh `screenshots.spec.ts` ke `docs/qa-screenshots/stage06-*.png` dan `stage07-*.png` (peta level, briefing, pilih kartu, 7 lingkungan). Diperiksa: NPC teras proporsional, malam dan kabut terbaca, genangan dan kabut tidak menutupi zombie, HUD tidak menutupi petak. Tidak ada perubahan visual di dalam game. File `*-komposit.png` lama (hasil sandbox tanpa jaringan) dibiarkan.

### FPS
Terukur **15,0–15,1 fps** (5 lajur penuh + 12 zombie, hujan) pada renderer perangkat lunak tanpa GPU: **tidak mewakili HP**. Belum ada angka dari perangkat nyata, sehingga `PARTICLE_BUDGET` **tidak diubah**. Ukur di HP: `LVE_MIN_FPS=50 npx playwright test --project=phone-844x350 perf`.

### Belum diuji / tertunda dari Bagian 0
- Item 5 (FPS) dan item 6 (volume musik/efek, tempo, balance dari main nyata): menunggu temuan HP pemilik; kolom temuan pada prompt belum diisi. Balance tidak diubah; bot tetap lulus.
- Suara dan musik belum didengar di perangkat sungguhan.
- Bagian A, B, C Stage 08 belum dikerjakan.

## Stage 08 — Bagian A: Bab 2, level 2-1 sampai 2-7 (2026-12-12)
Bagian 0 dinyatakan selesai oleh pemilik; hanya Bagian A yang dikerjakan di sini (B dan C belum disentuh).

**Dikerjakan:**
- `src/game/data/levels.ts`: `LevelDef` mendapat `chapter: 1 | 2`; `number` tetap 1..7 di dalam bab. Bab 1 dipertahankan apa adanya (`CHAPTER_1`), bab 2 = `CHAPTER_2` (2-1…2-7) dengan 10 tanaman terbuka, maks 8 kartu, Sun awal, 8 gelombang, gelombang besar di akhir, mini bos Tono/Pak RT (2-3, 2-4, 2-6) dan Bos Kampung di 2-7. Ditambah `CHAPTERS` (judul bab). Urutan lingkungan bab 2: malam, hujan, sore, kabut, tanah basah, siang, bos.
- `src/app/progress.ts`: **skema progres TETAP v1** (kunci `lve.progress.v1`): level disimpan per id, id bab 2 otomatis dikenali karena diturunkan dari `LEVELS`; 2-1 terbuka setelah 1-7 selesai lewat aturan urutan yang sama. Jadi tidak perlu migrasi; simpanan lama Stage 07 terbaca utuh (dites). Ditambah `chapterStats()` (bintang/maks/selesai per bab).
- `src/app/screens/stages.ts` + `src/styles/stage07.css`: peta level menampilkan dua bab dengan pemisah dan judul bab; badge bintang per bab (+ total di kepala halaman). Di landscape pendek tetap satu baris geser-horizontal (tanpa gulir vertikal), kepala bab menjadi penanda vertikal di antara bab. Kartu terkunci 2-1 menulis "Selesaikan level 1-7 untuk membuka Bab 2." Briefing bab 2 menampilkan "Zombie yang datang" (semua jenis di jadwal) dan menyebut gelombang besar di tengah bila ada.
- `src/app/screens/play.ts`: "Level berikutnya" kini berdasarkan urutan global (1-7 → 2-1; setelah 2-7 tidak ada tombol).

**Tes:** `tests/levels.test.ts` (bab 1 disaring `chapter===1`; blok baru bab 2: struktur, urutan lingkungan baru, 10 tanaman, tanpa zombie yang belum dikenal, urutan waktu, lebih padat ≥1,3× bab 1, ada mini bos; balance bot ≥4/6 dan idle kalah kini untuk 14 level), `tests/progress.test.ts` (kunci bab 2, kompatibilitas simpanan lama, bintang per bab), `tests/ui.test.ts` (peta 14 kartu, dua bab, bab 2 terkunci/terbuka, bintang per bab). e2e: `e2e/stage08.spec.ts` (+3 tes), `e2e/screenshots.spec.ts` (+2), helper `unlockAll(page, 2)` dan `startLevel`.

**Hasil yang dijalankan (Phaser 4.2.1, Vite, Vitest, Playwright asli; Chromium 1243 lewat `LVE_CHROME_EXE`):**
| Langkah | Hasil |
|---|---|
| typecheck (`tsc -b --force`) | lulus |
| `npm test` | 21 berkas, 236 tes lulus |
| `npm run build` | lulus |
| e2e semua proyek (phone-844x350 24, mobile 2, tablet 2, desktop 2) | **30 lulus** (termasuk `perf`, FPS renderer perangkat lunak, bukan HP) |
Balance bot (6 seed / idle): lihat tabel di `docs/BALANCE.md` (bab 2: 5,6,6,5,6,6,5 dari 6; idle kalah di semua).

**Screenshot asli 844×350:** `docs/qa-screenshots/stage08-peta-bab1.png`, `stage08-peta-bab2.png`, `stage08-briefing-bab2.png`, `stage08-pilih-kartu.png`, `stage08-level-2-2.png`.

**BELUM diuji / catatan jujur:**
- Hanya bot sederhana yang menguji balance; tidak ada uji main manusia di HP. Beberapa level 6/6 bisa lebih mudah dari yang diinginkan; setel setelah Anda main.
- Layar pilih kartu dengan 10 tanaman memakai gulir di dalam grid (baris kedua terpotong sampai digulir) — perilaku sama dengan 1-7.
- FPS di HP, musik/suara di perangkat nyata: belum diuji.
- Bagian B (Survival) dan C (polish) belum dikerjakan; tombol "Segera" tetap.


## Stage 08 — Bagian B: Mode Survival (2026-12-12)
Bagian 0 dan A dinyatakan selesai oleh pemilik; hanya Bagian B yang dikerjakan (C belum disentuh). Tombol "Segera" Survival diganti mode sungguhan.

**Dikerjakan:**
- `src/game/sim/waves.ts`, `src/game/sim/Simulation.ts`: `SimMapDef.endless` (fungsi gelombang ke-n). Simulasi menjadwalkan 3 gelombang di depan (`appendWave`, spawn digabung berurutan stabil), tidak pernah menang, `totalWaves` = 0, spawn terpakai dibuang tiap >256 (jadwal tidak tumbuh tanpa batas), `wavesCompleted` O(1). Mode kampanye tidak berubah perilaku.
- `src/game/data/survival.ts` (BARU): seluruh kesulitan di tabel `SURVIVAL` (rumus anggaran, jeda, daftar zombie dengan harga/bobot/`from`/`cap`); generator murni deterministik; `survivalLevel`/`survivalMap` (level semu `S-<lingkungan>`, `LevelDef.mode: 'survival'`); `unlockedStageIds` (lingkungan terbuka = dipakai level kampanye yang tidak terkunci).
- `src/app/progress.ts`: skema **tetap v1**; kunci opsional `survival` ({id lingkungan: {waves, kills}}), divalidasi ketat (nilai rusak dibuang), `recordSurvival`, `ProgressStore.survival()`; `recordWin` mempertahankan rekor. Simpanan Stage 07/Bagian A terbaca utuh.
- `src/app/screens/survival.ts` (BARU) + `title.ts`/`router.ts`/`main.ts`: menu Survival → pilih lingkungan (terkunci dinonaktifkan dengan petunjuk, rekor tampil) → layar pilih kartu yang sama (judul dan tombol kembali menyesuaikan) → bermain.
- `src/app/screens/play.ts`: HUD Survival (gelombang + zombie dikalahkan, bar menuju gelombang besar tiap 5, tanpa "x / total"), spanduk tanpa total, layar kalah Survival (skor, rekor baru/terbaik, statistik; tombol **Ulangi** dan **Menu** 48px+). Skor dicatat sekali per percobaan: saat kalah, saat "Keluar ke menu", saat "Ulangi", atau saat layar ditutup.
- `src/app/qa.ts`: skenario `?qa=lose` (gerobak habis + satu zombie dekat rumah) agar e2e layar kalah tidak menunggu ±2 menit.
- `src/styles/stage07.css`: gaya layar Survival dan layar kalah.
- Tes: `tests/survival.test.ts` (baru), `tests/progress.test.ts` (+5), `tests/ui.test.ts` (judul, layar Survival, pilih kartu Survival, router), `e2e/stage08.spec.ts` (+3), `e2e/screenshots.spec.ts` (+2).

**Hasil yang dijalankan di sandbox ini** (tanpa jaringan: tidak ada Phaser/Vite/Vitest/jsdom/Playwright asli; tes murni dijalankan dengan tsx + shim vitest sederhana):
| Langkah | Hasil |
|---|---|
| `tests/survival.test.ts` | 25 lulus (generator, level semu, sim tanpa akhir, balance bot 7 lingkungan × 6 seed) |
| `tests/progress.test.ts` | 15 lulus |
| `tests/sim.test.ts`, `tests/levels.test.ts` | 33 dan 11 lulus (tidak ada regresi di sim/level 14 kampanye) |
| typecheck strict | nol galat di berkas yang diubah; sisa hanya artefak stub |

**BELUM diuji / catatan jujur:**
- `npm run typecheck`, `npm test` penuh (termasuk jsdom `tests/ui.test.ts` yang diubah), `npm run build`, dan **seluruh e2e** belum dijalankan di sini; jalankan `npm ci && npm run typecheck && npm test && npm run build && npx playwright test` di komputer/CI Anda dan tempel galatnya bila ada.
- Screenshot asli `stage08-survival-pilih.png`, `-kartu.png`, `-main.png`, `-kalah.png` **belum ada**; dibuat oleh `npx playwright test --project=phone-844x350 screenshots`.
- Interpretasi "bot idle kalah sebelum gelombang 3": kalah dengan ≤ 2 gelombang selesai (lihat BALANCE.md; 2 dari 84 run pada 12 seed menyelesaikan 3).
- Balance hanya diuji bot sederhana; stel `SURVIVAL` setelah Anda memainkannya di HP. Layar kalah Survival di 844×350 belum dilihat (dialog menggulir di dalam badan, tombol di footer).
- FPS pada gelombang akhir (zombie sangat banyak), musik/suara di perangkat: belum diukur. Entitas zombie di sim tidak dibatasi; kesulitan tinggi (>gelombang 25) tidak dites untuk performa di HP.
- Bagian C (polish) belum dikerjakan.


## Stage 08 — Bagian C: polish (2026-12-12)
Bagian 0, A, dan B dinyatakan selesai oleh pemilik; hanya Bagian C yang dikerjakan. Alat asli (Phaser 4.2.1, Vite, Vitest, Playwright; Chromium 1243 lewat `LVE_CHROME_EXE`) tersedia dan dijalankan.

**Dikerjakan:**
- **C1 Peta level.** Level yang baru terbuka (belum pernah tampil di peta) mendapat pita "Baru" + animasi pop dan cincin berdenyut 3 kali (`.stage-card.is-new`); animasi mati oleh aturan reduced motion yang sudah ada (pita tetap tampil, diuji e2e: `animationName` = `none`). Sekali tampil langsung ditandai dilihat, jadi tidak berulang. Level terbuka digulir ke tengah di landscape pendek. Komentar Wak We per progres (`src/game/data/wakwe.ts`, murni dan diuji): belum main, tengah bab 1, bintang kurang, bab 1 selesai, tengah bab 2, semua selesai (3 bintang / belum), maksimal 110 karakter.
- **C2 Pengenalan tanaman/zombie baru.** `src/game/data/tips.ts` (tip per tanaman dan zombie; angka dijaga tes terhadap `combat.ts`) + `src/app/ui/intro.ts`. Muncul di layar pilih kartu saat menekan Mulai, jadi **papan belum ada dan tidak ada yang tertutup**; satu kartu per langkah (Lewati / Kembali / Lanjut), sekali saja per item (tersimpan), Escape membatalkan tanpa menandai. Level 1-1 dilewati (sudah ada "Cara Bermain"), bab 2 dan Survival tidak mengenalkan apa pun.
- **C3 Teks dan aria.** Tutorial: "kartu di bawah / angka 1–3" → "bar kiri atas / angka 1–8" (kartu memang di kiri atas, maksimal 8). Panel Pemain Lokal: "Tanaman terbuka" kini dari progres (sebelumnya selalu menghitung level terdepan), tambah rekor Survival, kalimat penyimpanan dirapikan. Kredit: kata "Stage 02" dihapus. Overlay putar HP, tombol layar penuh ("Nyalakan/matikan"), alt potret NPC berbahasa Indonesia (tenang/senang/kaget/sedih; sebelumnya "calm"). Pilih kartu: petunjuk "Kartu penuh (N)". Layar baru: komentar Wak We berlabel dan potretnya dekoratif; dialog pengenalan `aria-labelledby` + status "Kenalan X dari Y"; bagian ensiklopedia `aria-labelledby`, gambar dekoratif.
- **C4 Ensiklopedia sesuai progres.** Hanya tanaman terbuka, zombie dikenal, dan lingkungan terbuka yang tampil, dengan hitungan "X dari Y" dan tanpa menyebut nama yang masih terkunci. Bagian Zombie baru (sebelumnya ensiklopedia hanya memuat tanaman): HP, gigitan, kemampuan, kelemahan. Aturan: tanaman = kartu level kampanye yang tidak terkunci; zombie = yang diperkenalkan level terbuka atau muncul di jadwal level selesai; lingkungan = yang dipakai level terbuka.
- **Progres:** skema **tetap v1**; kunci opsional baru `seen` (daftar `plant:/zombie:/level:`), divalidasi ketat (id tak dikenal dan duplikat dibuang), simpanan lama terbaca utuh, aman bila penyimpanan rusak. Tidak ada perubahan balance.

**Hasil yang dijalankan (sandbox ini):**
| Langkah | Hasil |
|---|---|
| typecheck (`tsc -b --force`) | lulus |
| `npm test` | 23 berkas, 285 tes lulus (baru: `tests/polish.test.ts` 17 tes) |
| `npm run build` | lulus |
| e2e semua proyek | **41 lulus** (baru: `e2e/stage08-polish.spec.ts` 6 tes, 844×350) |

**Screenshot asli 844×350:** `docs/qa-screenshots/stage08c-peta-level-baru.png`, `stage08c-kenalan.png`, `stage08c-ensiklopedia-awal.png`; `stage08-*.png` diperbarui (peta kini memuat komentar Wak We) dan layar Survival (`stage08-survival-*.png`) kini ada.

**BELUM diuji / catatan jujur:**
- Semua dari renderer perangkat lunak; tidak ada uji di HP sungguhan (sentuhan, kenyamanan teks kecil di jendela 844×350, FPS, suara).
- Ensiklopedia di 844×350 hanya menyisakan ±100 px area gulir (dialog + tombol Tutup 48px); bisa digulir tetapi terasa sempit, perlu penilaian di HP.
- Pengenalan memakai dialog di layar pilih kartu, bukan kartu mengambang di papan; ini disengaja agar tidak menutup papan. Jika ingin tip kontekstual di dalam permainan, itu perubahan terpisah.
- Level pertama kali muncul tidak otomatis menandai "Baru" untuk level yang dimuat dari simpanan lama (level terbuka yang belum pernah tampil di peta akan bertanda "Baru" sekali).
- `e2e/helpers06.ts` kini mengisi `seen` penuh pada `unlockAll` agar dialog pengenalan/animasi tidak mengganggu uji lain.
- Berkas Survival B yang masih tertunda dari log sebelumnya sudah ada; Challenge tetap "Segera" (di luar Stage 08).


## Stage 09 — Bagian 0: penutup 08 (2026-12-12)
Hanya Bagian 0 yang dikerjakan; Bagian A (Challenge) dan B (rilis) menyusul bertahap.

**Masukan dari pemilik:** kolom hasil CI, FPS HP, temuan main, dan pendapat Ensiklopedia pada prompt masih berisi templat kosong, jadi tidak ada galat CI, angka FPS, atau temuan balance yang bisa dipakai.

**Dikerjakan:**
- Item 1 (CI): tidak ada log merah yang ditempel. Dijalankan ulang di sini: lihat tabel.
- Item 2 (FPS/Survival): batas aman zombie hidup `SURVIVAL.maxAlive = 48`; spawn ditunda, bukan dibuang (`SimMapDef.maxAlive`, `Simulation.updateWaves`). Tes baru di `tests/survival.test.ts`. PARTICLE_BUDGET tidak diubah karena belum ada angka FPS di bawah 50.
- Item 3 (balance) dan 4 (tampilan HP/Ensiklopedia): tidak diubah, menunggu temuan main dari HP.

| Langkah | Hasil |
|---|---|
| typecheck | lulus |
| `npm test` | 23 berkas, 286 tes lulus |
| `npm run build` | lulus |
| e2e | **TIDAK dijalankan** (unduhan Chromium Playwright diblokir jaringan di sandbox ini); jalankan di komputer/CI Anda |

**BELUM diuji:** e2e; FPS dan angka 48 di HP sungguhan; Ensiklopedia 844x350.


## Stage 09 — Bagian A: Mode Challenge (2026-12-12)
Tombol "Segera" diganti layar Challenge yang berfungsi.

**Dikerjakan:**
- Data `src/game/data/challenges.ts`: 10 tantangan (T1-T10), tiap tantangan satu level pendek (5 gelombang) dengan target, aturan khusus (kartu ditentukan, tanpa Sun langit, Sun awal kecil, satu jenis zombie, gelombang rapat), briefing Wak We, dan syarat bintang 2 dan 3 sendiri. Tidak ada `if` per id; tantangan dipakai ulang lewat `LevelDef` semu (`mode: 'challenge'`, `skySun`, `fixedCards`, `challengeId`), jadi simulasi, layar kartu, dan layar main tetap sama.
- Terbuka bertahap: T1 setelah semua level Bab 1 selesai, tiap tantangan berikutnya setelah yang sebelumnya selesai.
- Progres: skema **tetap v1**, kunci opsional `challenges` (validasi ketat; simpanan lama terbaca utuh; tes kompatibilitas di `tests/challenges.test.ts`).
- Layar `src/app/screens/challenge.ts`: kartu tantangan (tombol sentuh besar, `aria-label`, status terkunci/terbuka/selesai, bintang), briefing (target, aturan, syarat bintang, kartu, zombie). Layar kartu: kartu tetap tidak bisa diganti. Layar hasil: bintang, syarat bintang 2 dan 3, tombol "Tantangan berikutnya".
- Balance: lihat tabel di BALANCE.md (bot menang >= 4/6 seed di 9 tantangan yang dirancang bisa dimenangkan, idle selalu kalah di semua).
- `tests/ui.test.ts` diubah: menu Challenge kini aktif.

**Hasil yang dijalankan (sandbox ini):**
| Langkah | Hasil |
|---|---|
| typecheck | lulus |
| `npm test` | 25 berkas, 301 tes lulus (baru: `challenges.test.ts` 10, `challenge-screen.test.ts` 5) |
| `npm run build` | lulus |
| e2e | **TIDAK dijalankan** (Chromium Playwright tidak bisa diunduh di sandbox) |

**BELUM diuji / catatan jujur:**
- Screenshot asli 844x350 (`docs/qa-screenshots/stage09-*.png`) **belum ada**: butuh browser. Layar Challenge hanya diuji lewat jsdom, tata letaknya di 844x350 belum dilihat. Memakai kelas CSS peta level yang sudah ada (menggulir horizontal di landscape pendek).
- Tidak ada e2e keyboard untuk layar Challenge (Bagian B).
- Semua angka balance diuji bot saja, belum dimainkan manusia di HP; T7 tepat di batas 4/6.
- Syarat bintang 3 belum dibuktikan bisa dicapai (bot tidak diukur untuk bintang).


## Stage 09 — Bagian B: persiapan rilis (2026-12-12)
Bagian 0 dan A sudah selesai (menurut pemilik); hanya Bagian B yang dikerjakan di sini.

**Dikerjakan:**
1. **PWA.** `src/app/pwa.ts` + `src/app/updatePrompter.ts`: versi baru memunculkan dialog "Versi baru tersedia" (*Muat ulang* / *Nanti*), tidak pernah di tengah permainan (ditunda sampai keluar dari layar main), tidak ganda; pesan "Siap dimainkan tanpa internet"; cek pembaruan tiap jam saat online. Mode `prompt` dipertahankan (tanpa `clientsClaim`; `skipWaiting` hanya lewat pesan dari dialog). Manifest ditambah `id`, `lang`, `categories`; `cleanupOutdatedCaches` dan `navigateFallback` eksplisit. `index.html`: `og:url/og:image/og:site_name`, `twitter:card=summary` (gambar persegi), judul app iOS. Progres ada di `localStorage`, terpisah dari Cache Storage.
2. **Penyimpanan.** Pengaturan → "Data progres": **Ekspor** (teks `LVE1.<base64url>.<checksum>`), **Impor** (validasi checksum + `parseProgress`, konfirmasi sebelum mengganti, pesan galat `role=alert`), **Reset progres** (konfirmasi, fokus awal di Batal). `src/app/saveTransfer.ts`, `ProgressStore.replace`, peristiwa `lve:progress-changed` → kembali ke judul + toast. Skema tetap v1.
3. **Aksesibilitas.** `#app aria-live="polite"` dihapus dari `index.html` (membuat setiap perubahan layar dibacakan). Token baru `--c-field-border` (kontras ≥ 3:1) untuk select/textarea. Uji otomatis: kontras token, nama aksesibel + id unik + tanpa tabindex positif di judul/peta/Survival/Challenge/kredit/pilih kartu/Pengaturan, Tab berputar di panel, Escape mengembalikan fokus (`tests/a11y-release.test.ts`). E2E keyboard: `e2e/stage09-release.spec.ts`.
4. **Audit kredit/lisensi.** `docs/ASSET-REGISTER.md` diperbarui (baris Audio yang masih "Pending" diperbaiki; tabel Phaser/Workbox MIT; kategori aset non-kode; batas audit). `tests/asset-audit.test.ts` menggagalkan build bila ada berkas `public/` tak tercatat, URL eksternal/font web/CDN, lisensi dependensi produksi non-permisif, atau ukuran ikon PWA salah. Tidak ditemukan aset pihak ketiga yang belum tercatat.
5. **README** ditulis ulang (jalankan, uji, build, deploy GitHub Pages, PWA, progres, panduan pemilik, keterbatasan). Workflow baru `.github/workflows/e2e.yml` menjalankan Playwright di GitHub dan mengunggah screenshot QA. `playwright.config.ts`: spesifikasi `stage09*` ikut proyek 844×350.

**Hasil yang dijalankan (sandbox ini):**
| Langkah | Hasil |
|---|---|
| `npm ci` | lulus |
| typecheck (`tsc -b`) | lulus |
| `npm test` | 30 berkas, **340 tes lulus** (baru 39: `save-transfer` 10, `settings-data` 7, `pwa-update` 4, `a11y-release` 10, `asset-audit` 8) |
| `npm run build` | lulus; `dist/sw.js` memprecache 14 berkas (termasuk chunk Phaser), tanpa `clientsClaim` |
| e2e | **TIDAK dijalankan**: Chromium Playwright tidak bisa diunduh di sandbox. Spesifikasi sudah lolos typecheck: `e2e/stage09-release.spec.ts` (keyboard, Pengaturan, reset, ekspor/impor, offline, cache dibersihkan) dan `e2e/stage09-screens.spec.ts` (layar Challenge) |

**BELUM diuji / catatan jujur:**
- Semua e2e Bagian B belum pernah dijalankan; bisa jadi ada selektor yang perlu disesuaikan. Jalankan `npm run test:e2e` atau workflow **E2E** dan kirim log merahnya.
- Screenshot `docs/qa-screenshots/stage09-challenge.png` dan `stage09-challenge-main.png` **belum ada**: dibuat otomatis oleh `stage09-screens.spec.ts` saat dijalankan. Syarat "screenshot asli 844×350" dari prompt belum terpenuhi sampai itu dijalankan.
- Pemasangan PWA di Chrome HP, mode offline sungguhan, dan alur pembaruan versi (butuh dua build berurutan di server) belum dicoba. Uji "cache dibersihkan" hanya mensimulasikan pembaruan.
- Dialog pembaruan hanya diuji sebagai logika (`updatePrompter`); tampilannya di 844×350 belum dilihat.
- Tombol Salin memakai `navigator.clipboard`; di perangkat/browser yang menolaknya jatuh ke seleksi manual, belum dicoba di HP.
- Pembaca layar (TalkBack/VoiceOver) belum diuji; kontras hanya diaudit untuk token desain, bukan semua warna di CSS tahap lama atau gambar canvas.
- Kepemilikan hak atas logo engyourbae hanya "diberikan pemilik" (tidak bisa diverifikasi otomatis).
- Prompt `10-POLISH-RELEASE.md` juga meminta halaman privasi/tentang, changelog, daftar periksa rilis, dan `LvE-Stage-10.zip`; itu di luar lima butir Bagian B dan belum dikerjakan.

## Stage 09-V1 — Karakter terpotong

Akar masalah: figur digambar di kotak logis 128×128 (kanvas 256 = render 2×) dan melewati tepinya. `GRID.topPad` sebelumnya tidak dipakai layout.

Perbaikan: bingkai persegi per karakter dari gabungan kotak batas alpha semua pose (titik pijak tetap 64,118); skala per px logis tidak berubah; tinggi tampil dibatasi ruang di bawah HUD; `topPad` = 0.15 kini dipakai. Data sim/balance tidak diubah. `Actor.contains` ikut ukuran tampil.

Diagnosis (px logis melewati kotak 128; sebelum → sesudah margin tepi 8px kanvas):

| Karakter (semua posenya) | Lewat | Bingkai |
|---|---|---|
| boskampung | 19 | 174 |
| akarjerat | 9.5 | 155 |
| dedi | 6.5 | 149 |
| meriamnangka | 2.5 | 141 |
| rotanranger | 2.5 | 137 |
| lutio | 1.5 | 136 |
| roni | 1 | 133 |

Karakter lain: 0 px melewati kotak. Sesudah perbaikan: nol pose dengan margin < 2px.

Hasil: typecheck bersih, 340/340 unit, build berhasil, 50/50 e2e (Chromium headless 1243, bukan versi bawaan Playwright 1.65.2).

BELUM diuji / dikerjakan: pemeriksaan visual & screenshot sebelum/sesudah; tes papan penuh baris 1 dan 5; ukuran 915×412, 800×360, 360×800, 1280×720 di browser; HP asli; batas tepi kanan saat zombie baru muncul; pecahan armor (`part:`).


## Stage 09-V2 — Tanaman (10)
Hanya V2 yang dikerjakan. Simulasi, balance, hitbox, level, progres (skema v1), PWA, dan logo engyourbae tidak disentuh.

**Catatan jujur tentang acuan:** `Lutio_vs_Everybody_Asset_Pack.zip` tidak ikut terlampir pada sesi ini (hanya `lve-main.zip`), jadi lembar konsepnya tidak saya lihat. Arah gaya diambil dari uraian di prompt. Bila ingin disesuaikan dengan lembar konsep, lampirkan lagi dan sebutkan tanaman yang mau diselaraskan.

**Dikerjakan**
- Toolkit gambar baru di `src/game/art/primitives.ts` (primitif lama untuk zombie/NPC tidak diubah): `cel()` = warna dasar + bayangan tegas (kanan-bawah) + cahaya (kiri-atas) + rim light + garis tepi tebal; `celE/celR/celP/celLeaf`, `stemV2`, `moundV2`, `glint`, `faceV2` (mata besar mengilap, alis, mulut per suasana). Bila `Path2D` tidak ada, `cel()` jatuh ke bentuk datar tanpa shading (tidak melempar galat).
- `src/game/art/drawPlants.ts` ditulis ulang: 10 tanaman orisinal, semua menghadap kanan. Siluet: bola-cahaya bertunas (SuryaSprout), telur berjambul api + moncong terompet (BaraBiji), kubah pakis lebar (PakuPerisai), tetes kristal bertutup sarang madu (EmbunMadu), umbi + sulur akar menjalar (AkarJerat), kipas bilah berujung petir (PetirPandan), nangka bersisik + laras kayu bergelang (MeriamNangka), payung jamur + melati + kabut (KabutMelati), tiang rotan beruas + topi ranger + sumpit (RotanRanger), penjaga visor bermahkota permata + inti dada + cincin runik (Luti'o).
- Ekspresi: tiap tanaman kini punya 5 gambar: `normal`, `blink`, `happy` (menyerang), `scared` (terkena serangan), `dead` (layu: terkulai + warna kusam). `Actor` menukar ekspresi otomatis (serang → senang, kena hit → takut, mati → layu); kedip tidak dipakai saat reduced motion.
- Animasi (`art/animation.ts`): `attackPose` kini punya aba-aba lalu lesatan dan arah (`dir`; zombie tetap ke kiri), pose baru `growPose` (tanam: tumbuh, membal, mantap; reduced motion = hanya memudar masuk), `AnimState` + `'grow'`. Menanam kini memutar `grow` (sebelumnya `attack`).
- Luti'o: aura (`fx:aura`, lapis di belakang tanaman) yang makin terang saat ultimate terisi, emas saat siap, berdenyut kecuali reduced motion; denyut besar saat ultimate dilepas. Tekstur aura hanya satu gambar per Luti'o (tidak masuk anggaran partikel).
- Kartu HUD, layar pilih kartu, ensiklopedia, briefing, judul: otomatis memakai gambar baru (semuanya lewat `spriteDataUrl`).
- Hook QA `?qa=plants` (di `src/app/qa.ts`): menanam ke-10 tanaman di papan, tanpa zombie.
- Sistem PNG pengganti: PNG lama (`plant-<id>.png`, `-blink`) tetap dimuat; ekspresi baru (`-happy`, `-scared`, `-dead`) opsional dan jatuh ke `plant-<id>.png`. Standar sprite didokumentasikan ulang di `ASSET-REGISTER.md`.

**Pengukuran kotak batas (sandbox, memakai `auditSprites()` asli dengan canvas Node)** — 50 baris (10 tanaman × 5 ekspresi): pelanggaran margin < 2px = **0**. Bingkai terbesar: MeriamNangka 151 px logis (figur melewati kotak 128 sejauh 7,5 px, bingkai membesar otomatis), RotanRanger 146, AkarJerat 141; lainnya 131–135.

**Hasil yang dijalankan**
| Langkah | Hasil |
|---|---|
| typecheck (`tsc -b --force`) | lulus, tanpa pesan |
| `npm test` | 31 berkas, **353 tes lulus** (340 lama + 13 baru di `tests/stage09v2-plants.test.ts`) |
| `npm run build` | lulus (PWA precache 14 berkas) |
| e2e | **TIDAK dijalankan**: tidak ada browser di sandbox ini (unduhan Chromium diblokir). Spesifikasi baru `e2e/stage09v2-plants.spec.ts` sudah lolos typecheck tetapi belum pernah jalan |

**Pemeriksaan kemiripan (jujur, berdasarkan pengetahuan saya, bukan perbandingan dengan lembar konsep)**
- SuryaSprout: desain lama berupa bunga-matahari berwajah berkelopak — itu yang terlalu dekat dengan karakter ekonomi game lain. Diubah menjadi umbi cahaya di dalam pelukan daun tanpa lingkaran kelopak. Masih genre "tunas penghasil cahaya", tetapi siluet berbeda.
- BaraBiji: desain lama (badan sudut + laras di samping) mirip penembak biji klasik. Diubah menjadi telur merah berjambul api + moncong terompet. **Risiko sisa sedang:** "tumbuhan dengan tabung penembak di depan" adalah genre umum; yang membedakan adalah bentuk telur, jambul api, warna, dan terompet melebar.
- PakuPerisai: tanaman pelindung berwajah; bentuk kubah berfrond pakis + kipas daun, bukan umbi/kacang. Dinilai aman.
- MeriamNangka: buah dengan laras; laras kayu bergelang dan sisik heksagonal khas nangka. Risiko rendah-sedang (genre "buah-meriam").
- KabutMelati: jamur berwajah juga genre umum; di sini kubah payung besar bergerigi + bunga melati + kabut. Risiko rendah-sedang.
- EmbunMadu, AkarJerat, PetirPandan, RotanRanger, Luti'o: tidak ada padanan dekat yang saya kenali; Luti'o (visor, mahkota, inti dada) sepenuhnya identitas LvE.
- Zombie belum disentuh (V3).

**BELUM diuji / keterbatasan**
- Tidak ada tangkapan layar game asli: e2e belum bisa jalan. Yang ada hanya `docs/qa-screenshots/stage09v2-plants-render-normal.png` dan `...-poses.png`, yaitu hasil render kode gambar yang sama lewat canvas Node (bukan layar game, bukan WebGL/Phaser). `stage09v-plants-844x350.png` dan `stage09v-plants-360x800.png` akan dibuat otomatis oleh `e2e/stage09v2-plants.spec.ts` saat dijalankan di komputer/CI Anda.
- Aura Luti'o, animasi tanam/serang, dan pergantian ekspresi belum dilihat berjalan di Phaser; kode lolos typecheck dan logika pose diuji unit.
- `Path2D.addPath(path, matriks)` dipakai untuk cel-shading; sudah terbukti di canvas Node dan didukung browser modern, tetapi belum dicoba di Safari/Chrome HP Anda.
- Tidak ada "level naik" atau evolusi tahap untuk tanaman karena progres tidak menyimpan level tanaman; "evolusi visual" Luti'o diwujudkan sebagai aura yang mengikuti pengisian ultimate.
- Kontras: harga di kartu HUD diuji otomatis (teks #3a2200 di atas gradasi emas ≥ 4,5:1). Nama di kartu layar pilih memakai token yang sudah diuji; warna di dalam gambar canvas tidak diaudit.
- FPS belum diukur. Tekstur tanaman naik dari 2 ke 5 per tanaman (memori sedikit lebih besar) dan pembuatan bingkai memakai 5 gambar per tanaman (sekitar 1,2 dtk untuk 50 gambar di canvas Node; di HP bisa lebih lama saat boot) — mohon dicek waktu muat di HP.
- Bila sprite terasa kecil di HP (bingkai MeriamNangka/RotanRanger lebih besar dari kotak 128), katakan; ukuran tampil bisa disetel lewat data.


## Stage 09-V3 — Zombie (12) dan Bos
Hanya V3 yang dikerjakan. Simulasi, balance, hitbox, level, progres (skema v1), PWA, dan logo engyourbae tidak disentuh (data zombie dikunci oleh tes).

**Catatan jujur tentang acuan:** `Lutio_vs_Everybody_Asset_Pack.zip` tetap tidak terlampir (hanya `lve-main.zip`), jadi lembar konsepnya tidak saya lihat. Arah gaya mengikuti V2 (cel-shading) dan uraian di prompt.

**Dikerjakan**
- `src/game/art/drawZombies.ts` ditulis ulang: 12 zombie orisinal, cel-shading sama dengan tanaman V2. Satu kerangka tubuh (`base`) + wajah bersama `zface` (primitives.ts) agar proporsi dan ekspresi konsisten; siluet dibedakan: Abdul (kaos robek, jambul) · Udin (kurus jangkung, ikat kepala, sepatu besar) · Budi (tameng bambu bundar) · Joko (perut raksasa, kepala kecil) · Siti (sanggul, rok, pengeras suara) · Roni (tiga balon, baju belang, hidung badut) · Dedi (helm proyek berlampu, cangkul, gundukan tanah) · Agus (ketapel, kantong batu, topi pet) · Tono (zirah kuali + nampan + tutup panci) · Pak RT (peci, kumis, selempang, peluit) · Bang Jago (jambul, kacamata hitam, singlet, gelang berduri) · Bos Kampung (jubah ungu berlis emas, mahkota, mata merah menyala, bahu emas, tongkat berlentera).
- Ekspresi baru: zombie tanpa armor punya `normal`, `eat` (mulut lebar saat menggigit/mengunyah), `hurt` (meringis, mata >< saat terkena serangan), `dead` (mata silang, lidah terjulur, roboh ke belakang, warna kusam). `Actor` menukar ekspresi otomatis; `WorldView` menandai zombie yang sedang mengunyah (`chewing`) sehingga mulut tetap terbuka di sela gigitan. Zombie berarmor (Budi, Tono) tetap memakai tahap armor utuh → retak → retak parah → lepas; pecahan (`part:`) digambar ulang dengan gaya baru.
- Efek status: zombie yang diperlambat diberi tint biru dingin (`Actor.statusTint`, hanya tampilan); amarah Bang Jago tetap merah dan didahulukan. Bintang pusing, gundukan Dedi, cincin seruan Siti, aura Pak RT, hentakan Bos tidak diubah.
- Bos: bar HP lebih lebar (2×) dan bertepi emas, diletakkan DI ATAS kepala figur (tidak menimpa mahkota); zombie besar (displayScale ≥ 1,25) bar 1,3× di atas kepala. Ukuran bos tidak terpotong (bingkai otomatis 162 px logis, V1).
- Hook QA (hanya dengan `?qa=…`): `zombies` (12 jenis berjajar di 5 lajur), `wave` (tanaman + zombie), `fullboard` (10 tanaman + 12 zombie di baris 1 dan 5). `window.__lveQa.boxes()` mengembalikan kotak tampil tiap karakter (piksel layar). Bingkai `Frame` kini menyimpan kotak batas gabungan semua pose (`bx0..by1`).
- Sistem PNG pengganti: `zombie-<id>.png` dan `zombie-<id>-dead.png` lama tetap dimuat; `zombie-<id>-eat.png` / `-hurt.png` opsional dan jatuh ke `zombie-<id>.png`.

**Pengukuran kotak batas (sandbox, `auditSprites()` asli dengan canvas Node)** — 50 baris (12 zombie × pose): pelanggaran margin < 2px = **0**. Margin minimum 8 px kanvas. Bingkai terbesar: Roni 173 (balon), Siti dan Dedi 164, Bos 162 (jubah+tongkat, melewati kotak 128 sejauh 28 px; bingkai membesar otomatis); lainnya 128–138.

**Hasil yang dijalankan**
| Langkah | Hasil |
|---|---|
| typecheck (`tsc -b --force`) | lulus, tanpa pesan |
| `npm test` | 32 berkas, **367 tes lulus** (353 lama + 14 baru di `tests/stage09v3-zombies.test.ts`) |
| `npm run build` | lulus (PWA precache 14 berkas) |
| e2e | **TIDAK dijalankan**: tidak ada browser di sandbox ini (unduhan Chromium diblokir). `e2e/stage09v3-zombies.spec.ts` lolos typecheck tetapi belum pernah jalan |

**Pemeriksaan kemiripan (berdasarkan pengetahuan saya, bukan perbandingan dengan lembar konsep)**
- Abdul: desain lama berdasi (mirip zombie dasar game lain) → diganti kaos robek berkantong + jambul, tanpa dasi. Risiko rendah.
- Tono: helm logam penutup kepala adalah genre "zombie berember". Dikurangi: kuali dangkal bergagang telinga + puncak bergagang yang bertengger di dahi (wajah terbuka), zirah dari nampan/tutup panci. **Risiko sisa sedang.**
- Dedi: helm tambang + alat gali ≈ zombie penggali game lain. Diubah menjadi helm proyek + cangkul (bukan beliung) + gundukan tanah. **Risiko sisa sedang** (peran "penggali" ditetapkan oleh data/desain).
- Roni: balon di atas kepala ≈ zombie balon. Diubah: tiga balon dipegang di tangan, berjalan di tanah, baju belang, hidung badut. Risiko rendah-sedang.
- Bos Kampung: tongkat berat diganti tongkat ramping berlentera (bukan gada raksasa); jubah + mahkota. Joko (raksasa) tanpa tiang/pelempar kecil. Risiko rendah.
- Budi (tameng anyaman), Joko, Siti, Agus, Pak RT, Bang Jago, Udin: tidak ada padanan dekat yang saya kenali.
- Semua nama fiktif; tidak ada yang meniru orang nyata.

**BELUM diuji / keterbatasan**
- Tidak ada tangkapan layar game asli. Yang ada hanya `docs/qa-screenshots/stage09v3-zombies-render-lineup.png` dan `...-render-poses.png` (render kode gambar yang sama lewat canvas Node, bukan layar game/Phaser). `stage09v-zombies-844x350.png`, `stage09v-wave-844x350.png`, `stage09v-fullboard-844x350.png`, `stage09v-zombies-360x800.png` dibuat otomatis oleh `e2e/stage09v3-zombies.spec.ts` saat dijalankan di komputer/CI Anda.
- Tes e2e papan penuh baris 1 dan 5 (844×350, 915×412, 800×360, 1280×720) — memenuhi butir V1 yang sebelumnya belum dikerjakan — belum pernah dijalankan; selektor/waktu tunggu bisa perlu disesuaikan.
- Pergantian ekspresi `eat`/`hurt`, tint dingin, bar HP bos, dan animasi belum dilihat berjalan di Phaser. Dedi saat menggali (setengah terkubur) dan Roni melompat lajur memakai efek lama, belum dilihat dengan sprite baru.
- Catatan: kotak tampil di e2e dihitung dari bingkai gabungan semua pose pada ukuran dasar, tanpa squash/goyang animasi (cadangan 1,08 dari V1).
- Boot: tekstur zombie naik dari 28 ke 50 gambar (10 zombie × 2 ekspresi baru); mohon cek waktu muat di HP. FPS belum diukur.
- Roni (balon) dan Bos pada baris 1 diperkecil otomatis agar tidak menembus HUD (aturan V1), jadi terlihat sedikit lebih kecil di baris teratas.


## Stage 09-V4 — Lingkungan, latar, props, NPC, logo judul
Hanya V4 yang dikerjakan. Simulasi, balance, hitbox, level, progres (skema v1), PWA, tata letak papan (`layout.ts`), dan logo engyourbae tidak disentuh.

**Catatan jujur tentang acuan:** kali ini `Lutio_vs_Everybody_Asset_Pack.zip` terlampir dan lembar tile, environment, NPC, background, serta logo benar-benar dilihat. Dipakai sebagai arah gaya saja (lihat ASSET-REGISTER).

**Dikerjakan**
- **Toolkit pemandangan** baru: `art/scenery.ts` (pohon bulat/pisang/mati, semak berbunga, pagar berpaku, batu, kotak, tong, lampu, sumur, lumpur, genangan, batu pijakan, retakan lava) dan `art/sky.ts` (langit per waktu, matahari/bulan/bintang/sinar, awan bervolume, gunung berkabut, pohon jauh, atap desa). Cahaya selalu dari kiri-atas, sama dengan karakter V2/V3.
- **Latar papan** (`art/background.ts`) ditulis ulang: petak rumput bervolume (gradasi, pita cahaya, tepi miring terang/gelap agar kisi 5×9 jelas, rumput dua-warna, bunga hanya di sudut petak), lis tanah di bawah papan, lumpur di lingkungan basah, genangan berpantulan (tetap = `puddleCells` simulasi), tanah hangus + retak berlava di arena bos, jalur batu pijakan + semak di batas lajur, pagar kayu (rusak di arena bos). Teras/rumah Wak We: lantai papan bersambung, dinding berkerangka kayu + dasar batu, jendela berdaun (menyala hangat di malam/hujan/kabut/bos), pintu lengkung, atap genteng, papan nama yang kini selalu muat (sebelumnya terpotong di dinding sempit), lampu taman. Posisi jendela/pintu sama dengan `PorchView`.
- **Lingkungan**: 6 + arena bos, tiap satu punya pencahayaan sendiri (`lightingFor`): siang, sore (matahari rendah, bayangan dua lajur atas), tanah basah, malam (bulan, bintang, jendela menyala), kabut (matahari pucat, awan putih), hujan (awan gelap), bos (langit merah, pohon mati, bara).
- **Cache latar**: `renderBackground` melukis sekali per (lingkungan, ukuran, dpr) dan mengembalikan salinan; cache 2 entri (kanvas dpr 2,5 di 844×350 ≈ 7 MB). `window.__lveQa.bgCache()` (hanya dengan `?qa=`) melaporkan `paints/hits/size`. Awan Phaser `fx:cloud` kini bervolume.
- **NPC** (`art/drawNpcs.ts`) dirombak: Wak We (caping jerami, jenggot putih, overall biru), Nia (kuncir dua berpita, syal kuning, tali ransel), Belang (kucing putih-jingga, syal merah berlonceng; ekor tegak + telinga rebah saat kaget). Wajah konsisten (mata besar berkilau, alis, mulut) dengan 5 gambar: normal, kedip, senang, kaget, sedih. Porch/briefing/dialog/hasil memakai gambar baru otomatis.
- **Logo judul** (`ui/titleLogo.ts`): SVG orisinal "Luti'o vs Everybody" (+ "LAWAN ZOMBIE"), `<h1 aria-label="LvE: Luti'o vs Everybody">`.
- **Layar judul, peta level, kartu**: `art/scenes.ts` melukis pemandangan penuh dan thumbnail per lingkungan (data URL JPEG, di-cache). Judul memakai latar siang; peta memakai latar sore yang digelapkan; kartu peta/Survival/Challenge memakai thumbnail lingkungan masing-masing (gradasi CSS lama jadi cadangan bila canvas tidak ada).

**Hasil yang dijalankan (sandbox ini)**
| Langkah | Hasil |
|---|---|
| typecheck (`tsc -b --force`) | lulus, tanpa pesan |
| `npm test` | 33 berkas, **380 tes lulus** (367 lama + 13 baru di `tests/stage09v4-environment.test.ts`) |
| `npm run build` | lulus (PWA precache 14 berkas) |
| waktu lukis latar (canvas Node, @2×) | 15–52 ms per lingkungan di 844×350 dan 1280×720 (bukan angka HP) |
| e2e | **TIDAK dijalankan**: tidak ada browser Chromium di sandbox ini (unduhan diblokir). `e2e/stage09v4-environment.spec.ts` lolos typecheck tetapi belum pernah jalan |

**Gambar QA yang ada (BUKAN tangkapan layar game):** `docs/qa-screenshots/stage09v4-render-*.png` = hasil menjalankan kode gambar yang sama lewat canvas Node: 7 latar papan 844×350, satu 1280×720, lembar NPC 3×5, latar judul, thumbnail 7 lingkungan. Tangkapan layar asli (`stage09v-title-*`, `-peta-`, `-briefing-`, `-env-<id>-844x350`, `-porch-1280x720`) dibuat otomatis oleh spesifikasi e2e V4 di komputer/CI Anda.

**Pemeriksaan kemiripan**
- Logo: pack menampilkan kepala berwajah mengintip dari daun di atas tulisan miring. V4 tidak memakai wajah/komposisi itu: tunas daun + permata + pita VS, tipografi sendiri. Risiko rendah.
- Lingkungan/props: rumah beratap genteng, pagar kayu, sumur, lampu adalah motif umum dan juga ada di pack milik proyek ini; tidak ada tata letak papan, level, atau aset game lain yang ditiru. Risiko rendah.
- NPC: petani bercaping berjenggot dan kucing bersyal juga muncul di lembar pack proyek sendiri (konsep LvE, bukan game lain). Nia sengaja berbeda dari pack (kuncir dua, bukan topi). Tidak ada padanan game lain yang saya kenali. Nama dan peran tidak berubah.

**BELUM diuji / keterbatasan**
- Semua e2e V4 belum pernah dijalankan; selektor bisa perlu disesuaikan. Jalankan `npx playwright test e2e/stage09v4-environment.spec.ts` atau workflow E2E dan kirim log merahnya.
- Logo diperiksa lewat render SVG di sandbox dengan font cadangan (bukan Arial Black); tampilannya di HP/browser Anda belum dilihat. Tata letak dikunci `textLength`, jadi lebar aman, tetapi bobot huruf bisa berbeda.
- Tampilan latar dengan sprite tanaman/zombie, HUD, dan NPC di jendela belum dilihat di Phaser; hanya diperiksa terpisah. Kontras tanaman putih/pucat di atas petak kabut perlu dinilai mata di HP (petak kabut sengaja pucat).
- Kontras token tidak berubah; teks di dalam gambar canvas tidak diaudit. Teks kartu peta di atas thumbnail memakai badan kartu gelap yang sama seperti sebelumnya.
- FPS belum diukur (latar statis di-cache, jadi beban per frame tidak bertambah; awan/cuaca Phaser tidak diubah selain tekstur awan). Waktu muat saat boot: thumbnail dilukis malas saat layar peta dibuka (7 × 320×160) dan latar judul 960×540 sekali; mohon dicek di HP.
- Jendela/pintu teras bergantung pada lebar dinding yang sempit di 844×350 (seperti sebelumnya); NPC menutupi jendela persis seperti V3 sebelumnya.
- Efek, proyektil, ikon HUD, dan item belum disentuh (V5).

## Stage 09-V5 — UI, ikon, efek, item, penutup (2026-12-13)

**Yang dikerjakan**
- **Ikon**: `ui/icons.ts` (25 ikon SVG). Dipasang di HUD (Sun, Ambil Sun, sekop, buku, suara/senyap, Jeda/Lanjut, label progres, harga kartu), dialog (kepala + tombol aksi), banner, peta (kunci, bintang), kartu pilih (centang, harga), Pengaturan (gear).
- **Tema**: tombol, panel, dialog, Pengaturan, topbar, badge, banner, toast dalam game, kartu level dan kartu pilih bergaya kayu+kertas bergaris tebal; dialog memakai token lokal supaya isinya terbaca di atas kertas.
- **Hasil menang/kalah**: kepala hijau/merah dengan piala/zombie, bintang SVG "pop" bertahap, 14 bintang+koin berjatuhan (tidak dibuat saat reduced motion), "Rekor baru!" sebagai status terpisah.
- **Efek per tanaman**: BaraBiji (biji bara berekor api), RotanRanger (sumpit + serpihan), PetirPandan (petir bergerigi), AkarJerat (akar menyembul), MeriamNangka (ledakan + cincin + pecahan), KabutMelati (awan ungu + kelopak), Luti'o (tebasan; ultimate: tebasan emas + kerlip + bintang; kerlip saat siap), EmbunMadu (tanda sembuh + tetes), zombie diperlambat (kristal es). Item: Sun dirombak + kerlip saat diambil, hujan bintang saat menang, debu/pecahan/tetes/kelopak bertekstur.
- **Anggaran**: kolam partikel scene 48 + 8 slot efek berbentuk = jatah `burst` 56; total tetap 56+56+8 = 120. Reduced motion mematikan partikel dan efek berbentuk.
- **QA**: `?qa=fx` (semua tanaman beraksi) dan `?qa=win` (menang paksa), hanya aktif dengan `?qa=`.
- Tidak ada perubahan simulasi, balance, hitbox, skema progres, PWA, logo engyourbae. Efek hanya MEMBACA state sim untuk memilih posisi.

**Hasil yang dijalankan (sandbox ini, Chrome sistem + renderer perangkat lunak)**
| Langkah | Hasil |
|---|---|
| typecheck (`tsc -b`) | lulus |
| `npm test` | 34 berkas, **414 tes lulus** (380 lama + 34 baru) |
| `npm run build` | lulus |
| e2e seluruh suite | 77 lulus, 1 gagal (tes HUD V5 mengukur tombol dialog saat animasi buka: 47,3px). Tes diperbaiki (tunggu animasi); berkas V5 dijalankan ulang **7/7 lulus**. Seluruh suite TIDAK dijalankan ulang setelah perbaikan itu. |
| partikel aktif maks teramati (`?qa=fx`) | 59 (batas 120) |
| FPS (`perf.spec`, 5 lajur penuh + 12 zombie, renderer perangkat lunak) | **34,9 fps** — bukan angka HP |

**Screenshot asli**: `docs/qa-screenshots/stage09v5-*.png` (HUD, jeda, efek ×2, menang, kalah, judul, peta, kartu, pengaturan 844×350; judul 360×800).

**Ukur FPS di HP**: buka `/lve/?qa=perf`, mulai level Hujan; sambungkan HP ke Chrome desktop (chrome://inspect) dan jalankan di konsol: `let n=0,t0=performance.now();(function f(t){n++;t-t0<5000?requestAnimationFrame(f):console.log(n*1000/(t-t0))})(t0)`. Ulangi dengan `?qa=fx`.

**Audit konsistensi gaya**: judul, peta, briefing, pilih kartu, HUD, jeda, hasil, Pengaturan seragam. Belum dipotret satu per satu: ensiklopedia, Survival/Challenge, Kenalan Dulu/tutorial (mewarisi gaya tombol/dialog baru).

**Terverifikasi**: tabel di atas, termasuk reduced motion tanpa partikel, kontras token ≥ 4.5:1, target sentuh.
**Belum diuji**: HP nyata (FPS, sentuhan, ukuran ikon di layar kecil); 360×800 hanya judul; dialog hasil di 915×412/800×360/1280×720; ensiklopedia.
**Keterbatasan**: posisi efek berbentuk mencerminkan pemilihan target sim di sisi tampilan, jadi pada kasus tepi (zombie baru mati) bisa meleset sedikit. Konfeti = 14 elemen DOM. Berikutnya: Stage 10 (rilis).

## Stage 10 — R1: verifikasi hutang Stage 09 dan audit kontrol

**Dikerjakan**
- Baseline sebelum perubahan: typecheck bersih, 414 tes unit, build sukses, **e2e seluruh suite 78/78 lulus** (4 project, Chrome sistem `LVE_CHROME_EXE=/usr/bin/google-chrome`, 8,7 mnt). Ini menutup hutang "e2e penuh belum dijalankan ulang".
- Tiga spesifikasi e2e baru (844×350): `stage10-r1-controls` (audit semua kontrol → `docs/R1-CONTROL-AUDIT.md`), `stage10-r1-keyboard` (alur keyboard-saja), `stage10-r1-contrast` (kontras piksel nyata → `docs/R1-CONTRAST-AUDIT.md`). Tes unit baru `tests/stage10-r1.test.ts` (+9).
- Perbaikan yang ditemukan audit:
  1. **Esc di dialog konfirmasi dalam Jeda** (Keluar/Ulangi) menutup dialog tetapi game tertahan tanpa dialog. Kini `onDismiss` mengembalikan ke menu Jeda.
  2. Tombol **Tutup** Pengaturan tanpa gaya (28px) → memakai `.btn` (≥44px).
  3. Opsi bahasa **English** tidak berfungsi dan mengubah `lang` dokumen menjadi `en` untuk teks Indonesia → opsi dinonaktifkan ("belum tersedia"); `lang` tetap `id`.
  4. **Cincin fokus** mint hanya 1.1:1 di atas kertas (dialog, panel) dan ~2:1 di atas papan kayu → cincin dua-nada (putih luar + tinta dalam), selalu ≥ 3:1 di latar apa pun (token `--c-focus-outer/-inner`).
  5. Kontras: peran kartu Kenalan Dulu (kuning di atas kertas, 1.3:1) → `--c-paper-gold`; teks HUD di atas awal gradasi kayu (~3.2:1) → `--wood-1` digelapkan; teks "Cabut" di atas dasar sekop (~4.0:1) → gradasi dasar dicerahkan.
- Tidak ada perubahan sim, balance, hitbox, skema progres, logo, atau PNG.

**Terverifikasi (hasil perintah, akhir R1)**
- `npm run typecheck` bersih; `npm test`: 35 berkas, **423 tes lulus**; `npm run build` sukses.
- `playwright test` (semua project): **100/100 lulus** (12,4 mnt) setelah semua perubahan.
- Audit kontrol: 149 kontrol di 28 layar/dialog → 0 baris merah (nama aksesibel, target ≥44px, aksi dialog ≥48px tinggi, tidak ada tombol mati kecuali kartu terkunci/opsi English yang berlabel, fokus terlihat dan ≥3:1 terhadap latar di pita cincin).
- Keyboard-saja (4 tes): judul→peta→briefing→kartu→Cara Bermain→main (pintasan 1/X/S/Esc)→jeda→konfirmasi→keluar; Pengaturan (slider panah, sakelar Spasi), Ekspor, Impor rusak (alert + fokus kembali), Reset, Ensiklopedia, Pemain Lokal, Kredit, Survival, Challenge, Kenalan Dulu; fokus terjebak di tiap dialog (Tab dan Shift+Tab), latar `inert`, Esc menutup dan fokus kembali ke pemicu.
- Kontras: 358 potong teks DOM di 30 layar/keadaan (ensiklopedia, Survival, Challenge, toast, banner menang/kalah, pemberitahuan offline, layar galat, hasil) → 0 di bawah 4.5:1 (teks besar 3:1).
- Screenshot: `docs/qa-screenshots/stage10-r1-fokus-jeda-844x350.png`, `stage10-r1-fokus-pengaturan-844x350.png`.

**Belum diuji**
- HP nyata (sentuhan, pembaca layar TalkBack/VoiceOver, Safari). Dialog "pembaruan versi" tidak bisa dipicu di e2e (butuh service worker baru); memakai komponen dialog yang sama.
- Kontras teks di dalam canvas Phaser tidak diukur; dialog yang digulir hanya diukur di posisi atas dan bawah.
- Ukuran selain 844×350 untuk audit kontrol/kontras (R2).

**Keterbatasan**
- **Papan permainan (canvas) belum bisa dipakai lewat keyboard**: memilih petak untuk menanam/mengambil Sun hanya dengan penunjuk. Tombol kartu/Sekop/Sun/Jeda sudah ada pintasan. Saran: kursor petak keyboard (panah + Enter) sebagai tugas terpisah karena menyentuh input scene.
- Menu judul 844×350 memuat 7 tombol dan terpotong (bisa digulir/Tab); pemberitahuan "Siap dimainkan tanpa internet" menutup menu 4 detik. Ditangani di R2.
- Kartu level terkunci memakai `disabled` (tidak bisa difokus); nama aksesibelnya tetap membaca alasan kunci.
- `--wood-1` dan dasar sekop sedikit berubah warna (selisih kecil, bukan perubahan gaya).

## Stage 10 — R2 (audit visual semua layar dan ukuran)

**Perubahan (hanya CSS + tes; sim, balance, hitbox, progres, logo, PNG tidak berubah)**
- Banner/toast dalam game tidak pernah hilang: `.play .banner{display:inline-flex}` menimpa atribut `hidden`. Ditambah `.play .banner[hidden],.play .toast[hidden],.app-notice[hidden]{display:none!important}`.
- Ceklis kartu dan bayangan bawah terpotong `overflow:auto` pada `.cards-grid`: diberi padding `12px 10px 10px`.
- Menu judul 844×350 terpotong (hanya ±2,5 dari 7 tombol terlihat): logo diperkecil dan menu 2 kolom pada landscape pendek; target sentuh tetap ≥44px.
- Kartu level di peta (landscape pendek): judul maks 2 baris, lingkungan 1 baris, padding bawah untuk bayangan.
- Tes baru: `e2e/stage10-r2-layout.spec.ts` (kartu/ceklis, HUD, regresi `hidden`), `e2e/stage10-r2-screens.spec.ts` (potret + cek batas; tabel di `docs/R2-VISUAL-AUDIT.md`).

**Terverifikasi (hasil perintah)**
- `tsc --noEmit` bersih; `npm test`: 35 berkas, 423 tes lulus; `npm run build` sukses.
- e2e (Chromium dari paket npm `@sparticuz/chromium` di sandbox): `stage10-r2-layout` 8/8, `stage09v5-ui` lulus (total 15/15 bersama), `stage10-r2-screens` lulus untuk semua kelompok layar di 844×350, 915×412, 800×360, 1280×720. Tabel layar × ukuran: 0 pelanggaran.
- Screenshot: `docs/qa-screenshots/stage10-r2-*.png`. Diperiksa mata: kartu, judul, peta pada 844×350.

**Belum diuji**
- Seluruh suite e2e (semua project) belum dijalankan ulang pada Stage 10 R2; hanya spec di atas.
- Ensiklopedia/Survival/Challenge/dialog diperiksa otomatis (batas layar), bukan satu per satu dengan mata. Layar portrait 360×800, dialog pembaruan versi, Ekspor/Impor, overlay "putar perangkat", tutorial/Kenalan Dulu belum masuk tabel R2. Peta bab 2 dilewati (tombol bab tidak ditemukan oleh locator).
- HP nyata.

**Keterbatasan**
- Pemeriksaan batas otomatis menganggap isi wadah yang bisa digulir sah; kepotongan visual di dalam wadah gulir hanya tertangkap lewat screenshot.
- Chromium sandbox memakai renderer perangkat lunak; hasil piksel bisa sedikit beda dari Chrome HP.

**Perbaikan CI R2 (susulan)**: CI menemukan `stage09v4-environment` gagal (`.brand-plate img` tersembunyi) karena perbaikan menu judul saya menyembunyikan `.title__foot`. Sekarang logo engyourbae tetap tampil (34px, mengisi sel kosong di kanan tombol Kredit pada landscape pendek; teks © hanya di footer aplikasi). Terverifikasi: `stage09v4-environment` (tes yang gagal) lulus, `stage10-r2-screens` menu 4 ukuran lulus, `npm test` lulus. CI sebelumnya: 119/120 lulus dengan 1 kegagalan itu.

## Stage 10 — R3 (Tentang/Privasi/Kredit, loading, galat)

**Perubahan**: dialog Tentang, Privasi, Kredit dan lisensi dari Pengaturan; tanda muat + Coba lagi bila skrip utama gagal; layar/peringatan untuk penyimpanan diblokir atau penuh, Canvas tidak ada, impor rusak; tooltip Pengaturan dan Jeda. Sim, balance, progres v1, logo tidak diubah.

**Terverifikasi**: typecheck bersih; npm test 428 lulus; build sukses; e2e stage10-r3 4/4; hasil suite penuh (Chromium sandbox, 1 worker, 14 bagian) dicatat di pesan pengiriman.

**Belum diuji**: HP nyata, pembaca layar.

**Keterbatasan**: `stage10-r1-contrast` gagal pada "Banner menang" (1.05), sama pada kode sebelum R3. Dugaan (belum dibuktikan): dialog hasil menutupi banner saat tangkapan di mesin lambat.

## Stage 10 — R4 (ikon PWA, manifest, metadata, URL)

**Perubahan** (sim, balance, hitbox, progres v1, berkas logo asli tidak diubah)
- Favicon dan ikon 192/512/maskable/apple-touch diturunkan dari logo engyourbae tanpa peregangan (`tools/make-brand-assets.mjs`). Favicon hanya emblem "e".
- Gambar pratinjau 1200×630 (`public/branding/og-preview.png`) dari layar judul game.
- Metadata Open Graph/Twitter, canonical, application-name; deskripsi berbahasa Indonesia; `dir` di manifest.
- Daftar lisensi di aplikasi dan ASSET-REGISTER diperbarui.
- Tes: `e2e/stage10-r4.spec.ts`. Tes kontras mengukur banner dengan dialog hasil disembunyikan; batas tunggu dialog hasil di `stage10-r2-screens` 40 → 120 dtk (renderer perangkat lunak).

**Terverifikasi**: typecheck bersih, `npm test` 428 lulus, build sukses. e2e 127 tes (Chromium @sparticuz, 12 shard): 125 lulus pada putaran pertama; 2 gagal (bagian 7 kontras banner, bagian 10 batas waktu 1280×720), keduanya lulus saat dijalankan ulang setelah perbaikan tes. Shard 2 memakai 2 worker, lainnya 1. Seluruh suite tidak diulang dari awal setelah perbaikan tes.

**Belum diuji**: HP nyata, pemasangan PWA, tampilan pratinjau di aplikasi chat/media sosial, Safari/iOS, deploy.

**Keterbatasan**: og-preview ±586 KB; PWA yang sudah terpasang bisa lambat mengganti ikon. Membuat ulang aset: `npm run build && LVE_CHROME_EXE=<chrome> node tools/make-brand-assets.mjs && npm run build`.

## Stage 10 — R5 (performa dan pemuatan)

**Perubahan** (sim, balance, hitbox, progres v1, logo tidak diubah)
- `render.antialiasGL: false` (`createGame.ts`): konteks WebGL tanpa MSAA; filter tekstur sprite tidak berubah. `?qa=…&aagl=1` menyalakannya lagi (hanya dengan `qa`).
- Kebocoran nyata diperbaiki: Phaser 4.2.1 `VisibilityHandler` memasang pendengar `visibilitychange` di `document` yang tak pernah dilepas (menahan Game, kanvas, konteks WebGL). `systems/docListeners.ts` menangkap dan melepasnya saat `DESTROY`; ditambah `loseContext()` dan `window.onblur/onfocus = null`.
- Phaser dipisah ke chunk `phaser-*.js` (`vite.config.ts`); kode gim tidak lagi berubah hash bersama Phaser. Judul tetap tidak memuat Phaser.
- Pengait QA: `__lveQa.stats()`/`scene` (hanya `?qa=`), `performance.measure('lve:textures')` di BootScene.
- Alat: `tools/profile-r5.mjs` (perf|fx|boot|leak|layers|floor), `tools/listener-audit-r5.mjs`.

**Angka (SwiftShader, 844×350, Chrome 158; BUKAN angka HP)**
| | Sebelum | Sesudah |
|---|---|---|
| FPS ?qa=perf | 9,8–10,8 | 21–23 |
| FPS ?qa=fx | 14,8–17,1 | 34,1–34,6 |
| Pendengar setelah 20× mulai/keluar | 90 → 110 | 87 → 87 |
| Chunk terbesar (gzip) | createGame 374,9 kB | phaser 356,8 kB + createGame 18,7 kB |

Profil: JS ±1–2 ms/frame; draw call ±9, 52 bindTexture, ±64 KB buffer per frame; tanpa unggah tekstur per frame. Heap 10,28 → 12,07 MB lalu mendatar (putaran 16–21 +0,00). Partikel maks teramati 104 (≤120). Pembuatan tekstur boot 477–583 ms di sandbox (mayoritas unggah tekstur Phaser) — tidak diubah.
Selisih visual tanpa MSAA (adegan statis ?qa=plants): dpr 1 → 0,013% piksel >8 tingkat; dpr 2,5 → 1,09% >8 tetapi 0,001% >40; potongan gambar identik.

**Terverifikasi**: typecheck bersih; `npm test` 433 lulus (37 berkas); build sukses; e2e seluruh 131 tes (4 project, Chrome sistem, dijalankan per kelompok) lulus, termasuk `stage10-r5` 4/4.
**Belum diuji**: FPS/memori di HP nyata; adegan bergerak vs MSAA secara piksel; Safari/iOS.
**Keterbatasan**: bergantung pada perilaku Phaser 4.2.1 (ulangi `listener-audit-r5.mjs` saat naik versi); tekstur boot tetap dibuat semua sekaligus; Phaser belum dipangkas.
**Saran**: buat tekstur varian jarang-pakai secara malas dengan penjaga `ensureTexture`; custom build Phaser; atlas untuk menekan 148 tekstur.

## Stage 10 — R6 (suara, ensiklopedia, peta level, transisi, onboarding)

**Perubahan** (sim, balance, hitbox, progres v1, logo tidak diubah)
- Suara (`docs/AUDIO-MIX.md`): trim per efek `SFX_TRIM_DB`, bus musik 0,22 → 0,155, campuran lagu bos dinaikkan, pembatas lembut tanh, ducking −6 dB singkat saat fanfare/peringatan (`music.duckFor`, `STINGER_MS`). Diukur dengan Web Audio nyata (OfflineAudioContext).
- Ensiklopedia: saring (Semua/Tanaman/Zombie/Lingkungan), urut (Bawaan/A–Z/Biaya·HP), petak gembok untuk entri terkunci (tanpa nama/gambar/angka), dialog lebih lebar di landscape (2 kolom), angka dari data yang sama dengan simulasi.
- Peta: meteran level selesai per bab, lencana ✓ n/14, penanda "Lanjut" (absolut, tanpa menggeser tata letak).
- Transisi layar `screen-enter` (fade-slide 0,22 dtk, mati saat reduced motion). Onboarding: alur pemain baru 5 ketukan; level 1-1 sengaja tanpa Kenalan Dulu.
- Pemeriksa kontras R1 kini melewati teks yang tertutup elemen lain (toolbar menempel saat digulir).

**Terverifikasi (hasil perintah, Chromium 158 dari @sparticuz/chromium; tidak ada Chrome sistem)**
- `tsc -b` bersih; `npm test`: 38 berkas, **446 lulus**; `npm run build` sukses.
- e2e seluruh suite dijalankan per shard (1–10 dari 10, 2 worker): shard 1 20/20, 2 15/15, 3 12/12, 4 18/18, 5 15/16 lalu kontras diperbaiki dan 9/9 lulus, 6 13/13, 7 20/20, 8 7/7, 9 24/24, 10 6/6. Shard 1–5 dijalankan sebelum perbaikan akhir kontras/status; spesifikasi terkait (R6, R6-audio, stage08-polish, R1-keyboard, R1-contrast) dijalankan ulang sesudahnya dan lulus (30/30 dan 9/9).
- Suara: RMS-bunyi efek −32,7…−36,4 dBFS (sebelumnya selisih 7,5 dB); semua lagu dalam ≤ 1,5 dB; stres puncak −7,8 dBFS.
- Screenshot: `docs/qa-screenshots/stage10-r6-*.png` (ensiklopedia 5 ukuran × 2 keadaan, peta, onboarding).

**Belum diuji**: HP nyata (didengarkan lewat speaker/earphone, sentuhan); Safari/iOS; seluruh suite tidak dijalankan sekali jalan sesudah perubahan terakhir (lihat catatan shard).
**Keterbatasan**: `public/audio/manifest.json` hanya daftar kunci; pemuat berkas audio belum ada (README menyebut penggantian audio lewat manifest — perbaiki di R7). Ducking tidak per dialog. Toast "Siap dimainkan tanpa internet" menutup bagian bawah dialog 4 detik pertama.

## Stage 10 — Pembaruan setelah R6: ikon aplikasi, Kredit, menu kaca
**Perubahan (atas permintaan pemilik)**
- Ikon aplikasi (192/512/maskable/apple-touch/favicon) dan gambar pratinjau 1200×630 kini diturunkan dari ilustrasi "Luti'o vs Everybody" kiriman pemilik (`tools/make-brand-assets.mjs`, sumber di `tools/assets/`). Skala seragam; maskable 76% di tengah dengan tepi memudar; favicon = potongan kepala Luti'o. Logo engyourbae asli tidak disentuh (hash dijaga `tests/project.test.ts`).
- Layar Kredit ditulis ulang: hero dengan ilustrasi sampul, angka isi game dari data (level/tanaman/zombie/lingkungan), kartu pengembang, penghuni kebun (Luti'o, Wak We, Nia, Belang), teknologi, sumber dan lisensi, penutup. Gaya kaca. Ilustrasi diprecache (offline).
- Panel menu judul: kaca cair (blur + kilap + tepi terang) di atas pemandangan yang diburamkan; tombol kayu/kertas tetap (retro × modern). Cadangan bila `backdrop-filter` tidak ada, dan untuk `prefers-reduced-transparency`.
- Teks lisensi diperbarui (ikon dan ilustrasi sampul dari pemilik). `e2e/stage10-r4.spec.ts`: uji zona aman maskable disesuaikan dengan gambar gelap (isi terang ≤ radius 40%). Pemeriksa kontras R1 melewati teks yang tertutup.
**Terverifikasi**: `tsc -b` bersih; `npm test` 449 lulus (39 berkas); e2e baru `stage10-brand.spec.ts` 11/11; ulang lulus: R4 3/3, R3, R1 keyboard/kontras/kontrol (18/18), R2 layar + R6 (31/31), smoke/screenshots/stage08/R5 (28/28), stage09v4/v5. Screenshot: `docs/qa-screenshots/stage10-brand-*.png`. Chromium 158 (@sparticuz/chromium).
**Belum diuji**: tampilan kaca di HP nyata (blur berat di perangkat lemah), pemasangan ulang PWA agar ikon baru muncul (hapus PWA lama lalu pasang lagi / cache ikon peramban), shard e2e lain yang tidak menyentuh judul/Kredit tidak dijalankan ulang.
**Keterbatasan**: ikon baru berisi tulisan yang kecil pada ukuran favicon (karena itu favicon hanya kepala Luti'o). Asal-usul gambar ikon dicatat pemilik (lihat ASSET-REGISTER).
