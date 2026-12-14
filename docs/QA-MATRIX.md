# QA matrix

| Area | Required check | Status |
|---|---|---|
| Build | `npm run build` succeeds | Pass (Stage 02, vite 8.4.2) |
| Types | `npm run typecheck` succeeds | Pass (Stage 02, TS 5.9.3 strict) |
| Unit tests | Deterministic combat/grid/wave tests pass | Stage 02: 57/57 pass (settings, config/assets, data, layout geometry, animation, WCAG contrast, dialog/cards/screens/router); combat/wave not yet applicable |
| Browser | Latest stable Chrome; exact version recorded | Stage 02: run in headless **Chromium 158.0.8127.0** (npm `@sparticuz/chromium` via playwright-core; NOT Google Chrome Stable — Playwright's own download is blocked here). Re-run on real Chrome Stable: `npx playwright install chromium && npm run test:e2e` |
| Mobile | Touch targets, portrait/landscape, safe areas | Stage 02: 360×800 audited — all visible buttons/cards ≥ 44×44; no horizontal overflow. Real-device touch, safe-area insets and orientation change NOT tested |
| Desktop | Mouse, keyboard, resize | Stage 02: mouse + keyboard flow verified (Tab, Enter, Esc, 1–0 keys, P, arrows). Live window resize not scripted (layout covered by unit tests) |
| PWA | Install prompt/installation where supported | Stage 09 B: manifest (id, lang, ikon 192/512/maskable) dan `sw.js` hasil build diperiksa; dialog pembaruan diuji unit. Pemasangan nyata di HP/Chrome **belum diuji** |
| Offline | Previously loaded app launches offline | Stage 09 B: precache 14 berkas (termasuk chunk Phaser) diverifikasi di `dist/sw.js`; uji e2e offline ditulis (`e2e/stage09-release.spec.ts`), **belum dijalankan** |
| Save | Reload, corrupt save recovery, migration | Stage 09 B: ekspor/impor/reset + simpanan lama/rusak diuji unit (`save-transfer`, `settings-data`, `progress`, `challenges`); e2e bolak-balik ditulis, belum dijalankan |
| Audio | Mute, volume, autoplay restrictions, replaceable files | Pending |
| Accessibility | Reduced motion, contrast, keyboard focus, labels | Stage 09 B: kontras token, nama aksesibel semua layar, id unik, Tab berputar di panel (`tests/a11y-release.test.ts`); keyboard e2e ditulis, belum dijalankan. Pembaca layar sungguhan belum diuji |
| Performance | Stable frame pacing on agreed target devices | Pending |
| Security | No secrets in repo; dependency audit | Stage 01: no secrets found; `npm audit`: 4 moderate, all build-time (workbox-build → glob/minimatch), not shipped in `dist/` |

## Stage 01 evidence (2026-12-09)
- Node v22.23.5, npm 10.9.9
- Preview served under `/lve/`: index, manifest, sw.js, icons, logo, audio manifest, JS/CSS bundles all HTTP 200
- Console errors, responsive layout (360×800, 800×600, 1440×900) and PWA install: not verified (no browser available)

## Stage 02 evidence (2026-12-09)
Viewports: 360×800 (touch), 800×600, 1440×900. Flow per viewport: title → settings dropdown → player panel → stage select → briefing → tutorial → gameplay preview → card select → pause → victory panel.
- Console errors: **0** at all viewports. HTTP ≥ 400: **0**.
- Horizontal overflow: none. Clipped single-line text: none detected (DOM scrollWidth audit).
- Touch targets < 44px: none (title menu, HUD, cards).
- Interaction script (800×600): keyboard focus order, tutorial next/skip, `2` selects card, `Esc` cancels, disabled Luti'o card toasts "Sun tidak cukup", ghost + valid-cell highlight follows pointer, placing shows honest "aktif di Stage 03" notice, cooldown overlay animates (scaleY 0.91 at ~0.9 s of 5 s), reduced-motion checkbox sets `data-reduced-motion`, confirm dialog exits to title.
- Contrast (WCAG): 11 text pairs ≥ 4.5:1 and focus ring ≥ 3:1 — automated in `tests/tokens.test.ts`.
- Visual QA screenshots: `docs/qa-screenshots/` (JPG, per viewport).
- Frame rate: only rAF sampled (≈60 in headless software rendering); real device FPS NOT measured.

### Known issues / not verified
1. **WebGL rotation clipping**: in headless Chromium (SwiftShader) rotated Phaser images lose a triangle. Canvas renderer rendered correctly but is too slow at 1440×900 in software. Workaround: no sprite rotation (sway = lateral shift + squash). Re-test on a real GPU in Stage 07.
2. Not tested: real phone, real Chrome Stable, PWA install/offline, live resize/orientation change, screen reader, high-DPI (Phaser canvas renders at 1× DPR → slightly soft on retina).
3. Hurt flash relies on tint FILL mode; visually confirmed only by unit test of pose, not by pixel check.

## Stage 03 evidence (2026-12-10)
- Unit: 92 tests pass (33 simulation: grid bounds/occupancy, placement reasons, cooldown, refund, sky/plant Sun, targeting, swept projectile, death/cleanup, eating, carts, win/lose, waves, pause, clock clamp, RNG, deterministic replay, restart/dispose; bot full-round on 6 seeds both outcomes).
- Browser (headless Chromium 158 via playwright-core, 800×600): tutorial holds the sim at t=0; plant → Sun 150→50 and card disabled; occupied cell toast; pause dialog; Ulangi → Sun back to 150 and card ready. Live bot reached wave 5/5. 0 page errors.
- Mobile 360×800: no horizontal overflow; all visible buttons ≥ 44×44.
- NOT verified: victory/defeat dialog in a live browser, real Chrome Stable, real touch devices, performance on low-end phones (no FPS measurement), sound (Stage 07), keyboard-only board placement (no keyboard board cursor yet — Stage 10 accessibility), e2e spec `e2e/gameplay.spec.ts` written but not run with @playwright/test (browser download blocked; same flow run via playwright-core).
- Known limits: all environments use the same test map; environment effects (night/rain/fog) not applied; only 3 of 10 plants and 3 of 12 zombies have behaviour.

## Stage 08 Bagian 0 (2026-12-12) — bukti nyata (renderer perangkat lunak, bukan HP)
| Area | Bukti |
|---|---|
| typecheck / unit / build | lulus; 228 tes (21 berkas) |
| e2e 844×350 (phone) | 19 lulus: alur, kontrol tidak menutupi papan + target ≥ 44px (844×350, 800×360, 915×412, 1280×720), reduced motion, partikel ≤ 120, peta/briefing/pilih kartu ≥ 48px (stage08), perf, screenshot |
| e2e 360×800, 800×600, 1440×900 | smoke + gameplay lulus |
| FPS di HP | **belum diukur** (15 fps di renderer perangkat lunak tidak mewakili) |
| Audio/musik di perangkat | **belum diuji** |


## Stage 08 Bagian B — Survival (2026-12-12)
| Area | Bukti |
|---|---|
| Simulasi tanpa akhir, generator, progres rekor | `tests/survival.test.ts` (25 tes) dan `tests/progress.test.ts` (15 tes) **dijalankan** lewat tsx + shim vitest; hasil lulus semua |
| Bot balance 7 lingkungan × 6 seed | seimbang ≥ 8 gelombang: 6,6,6,6,6,5,6 dari 6; idle kalah 6/6 di semua (BALANCE.md) |
| Sim lama (`sim`, `levels`) setelah perubahan Simulation/waves | 33 dan 11 tes lulus |
| typecheck strict | hanya galat artefak stub (tanpa Phaser/Vite/@types/node asli); nol galat di berkas yang diubah |
| jsdom `tests/ui.test.ts` (judul, layar Survival, pilih kartu Survival, router) | ditulis, **belum dijalankan** (jsdom/vitest asli tidak ada di sandbox ini) |
| e2e Survival 844×350 (`e2e/stage08.spec.ts`, `e2e/screenshots.spec.ts`) | ditulis, **belum dijalankan** (tanpa Playwright/Chromium/Phaser) |
| Screenshot asli Survival | **belum ada** (`stage08-survival-*.png` dibuat oleh `screenshots.spec.ts`) |
| FPS / musik / sentuhan di HP | belum diuji |

## Stage 09-V4 — lingkungan, NPC, logo (2026-12-13)
| Area | Bukti |
|---|---|
| typecheck / unit / build | lulus; 380 tes (33 berkas) |
| Latar 7 lingkungan × 4 ukuran, cache, NPC 3×5, logo, pemandangan | `tests/stage09v4-environment.test.ts` (13 tes) |
| Gambar render kode (bukan layar game) | `docs/qa-screenshots/stage09v4-render-*.png` |
| e2e V4 (judul, peta, 7 lingkungan, cache saat resize, porch) | `e2e/stage09v4-environment.spec.ts` ditulis, **belum dijalankan** |
| Tangkapan layar asli `stage09v-*` | **belum ada** (dibuat oleh e2e) |
| FPS / HP asli / pembaca layar | belum diuji |

## Stage 09-V5 — UI, ikon, efek (2026-12-13)
| Area | Cara uji | Status |
|---|---|---|
| Ikon SVG (HUD, dialog, peta, kartu, hasil) | `tests/stage09v5-ui.test.ts`, `e2e/stage09v5-ui.spec.ts` | lulus (renderer perangkat lunak) |
| Kontras palet kayu/kertas ≥ 4.5:1 | unit (token) | lulus |
| Target sentuh ≥ 44px HUD, ≥ 48px aksi dialog (844×350) | e2e | lulus |
| Efek tiap tanaman (`?qa=fx`), partikel ≤ 120, jatah burst 48+8 | unit + e2e | lulus (maks teramati 59) |
| Reduced motion: tanpa partikel/efek berbentuk/konfeti | unit + e2e | lulus |
| Layar menang/kalah (`?qa=win`, `?qa=lose`), kartu pilih tidak terpotong | e2e | lulus |
| FPS di HP | langkah manual di PROGRESS-LOG | BELUM diukur |

## Stage 10 R1 — kontrol, keyboard, kontras
| Area | Bukti | Status |
|---|---|---|
| Semua kontrol: nama, target sentuh, fokus (844×350) | `e2e/stage10-r1-controls.spec.ts` → `docs/R1-CONTROL-AUDIT.md` | Lulus, 0 merah |
| Alur keyboard-saja + fokus terjebak + Esc | `e2e/stage10-r1-keyboard.spec.ts` | Lulus |
| Kontras teks DOM piksel nyata ≥ 4.5:1 | `e2e/stage10-r1-contrast.spec.ts` → `docs/R1-CONTRAST-AUDIT.md` | Lulus, 0 pelanggaran |
| Cincin fokus dua-nada, Esc konfirmasi, opsi bahasa | `tests/stage10-r1.test.ts` | Lulus |
| Tanam di papan lewat keyboard | — | Belum ada fitur |
| HP nyata / pembaca layar | — | Belum diuji |

## Stage 10 R4 — ikon, manifest, metadata
| Pemeriksaan | Bukti | Status |
|---|---|---|
| Manifest, nama, tautan ikon ada di dist/, jalur /lve/ | `e2e/stage10-r4.spec.ts` | Lulus |
| Maskable di zona aman; ikon tersedia offline; scope SW /lve/ | `e2e/stage10-r4.spec.ts` | Lulus |
| Pasang PWA dan pratinjau tautan di HP | manual oleh pemilik | Belum diuji |

## Stage 10 R5 — performa
| Pemeriksaan | Bukti | Status |
|---|---|---|
| Keluar-masuk level 6×: pendengar/simpul DOM/kanvas tidak bertambah | `e2e/stage10-r5.spec.ts` | Lulus |
| Phaser dimuat malas, chunk di dist dan precache | `e2e/stage10-r5.spec.ts` | Lulus |
| WebGL tanpa MSAA bawaan; `?aagl=1` hanya dengan `qa` | `e2e/stage10-r5.spec.ts` | Lulus |
| Partikel ≤ 120, objek scene stabil (?qa=perf) | `e2e/stage10-r5.spec.ts` | Lulus |
| Tangkap/lepas pendengar document | `tests/stage10-r5.test.ts` | Lulus |
| FPS/memori di HP | docs/PERFORMANCE.md | Belum diuji |

## Stage 10 R6 — suara, ensiklopedia, peta, transisi, onboarding
| Pemeriksaan | Bukti | Status |
|---|---|---|
| Kenyaringan efek/musik, pembatas, ducking (Web Audio nyata) | `e2e/stage10-r6-audio.spec.ts` → `docs/AUDIO-MIX-measured.md` | Lulus |
| Ensiklopedia: saring, urut, terkunci tanpa bocor, 5 ukuran | `e2e/stage10-r6.spec.ts`, `tests/stage10-r6.test.ts` | Lulus |
| Peta: meteran, Lanjut, CLS < 0,01, posisi stabil | `e2e/stage10-r6.spec.ts` | Lulus |
| Transisi layar + reduced motion | `e2e/stage10-r6.spec.ts` | Lulus |
| Onboarding pemain baru ≤ 6 ketukan | `e2e/stage10-r6.spec.ts` | Lulus |
| Kenyaringan di speaker/earphone HP | — | Belum diuji |
