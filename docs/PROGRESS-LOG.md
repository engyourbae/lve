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
