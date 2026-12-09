# QA matrix

| Area | Required check | Status |
|---|---|---|
| Build | `npm run build` succeeds | Pass (Stage 02, vite 8.4.2) |
| Types | `npm run typecheck` succeeds | Pass (Stage 02, TS 5.9.3 strict) |
| Unit tests | Deterministic combat/grid/wave tests pass | Stage 02: 57/57 pass (settings, config/assets, data, layout geometry, animation, WCAG contrast, dialog/cards/screens/router); combat/wave not yet applicable |
| Browser | Latest stable Chrome; exact version recorded | Stage 02: run in headless **Chromium 158.0.8127.0** (npm `@sparticuz/chromium` via playwright-core; NOT Google Chrome Stable — Playwright's own download is blocked here). Re-run on real Chrome Stable: `npx playwright install chromium && npm run test:e2e` |
| Mobile | Touch targets, portrait/landscape, safe areas | Stage 02: 360×800 audited — all visible buttons/cards ≥ 44×44; no horizontal overflow. Real-device touch, safe-area insets and orientation change NOT tested |
| Desktop | Mouse, keyboard, resize | Stage 02: mouse + keyboard flow verified (Tab, Enter, Esc, 1–0 keys, P, arrows). Live window resize not scripted (layout covered by unit tests) |
| PWA | Install prompt/installation where supported | Pending |
| Offline | Previously loaded app launches offline | Pending |
| Save | Reload, corrupt save recovery, migration | Pending |
| Audio | Mute, volume, autoplay restrictions, replaceable files | Pending |
| Accessibility | Reduced motion, contrast, keyboard focus, labels | Pending |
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
