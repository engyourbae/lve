# QA matrix

| Area | Required check | Status |
|---|---|---|
| Build | `npm run build` succeeds | Pass (Stage 01, vite 8.4.2) |
| Types | `npm run typecheck` succeeds | Pass (Stage 01, TS 5.9.3 strict) |
| Unit tests | Deterministic combat/grid/wave tests pass | Stage 01: 14/14 pass (settings, config, assets); combat/grid/wave not yet applicable |
| Browser | Latest stable Chrome; exact version recorded | NOT RUN in Stage 01 (Playwright Chromium download blocked in build sandbox). `e2e/smoke.spec.ts` ready; run `npx playwright install chromium && npm run test:e2e` locally |
| Mobile | Touch targets, portrait/landscape, safe areas | Pending |
| Desktop | Mouse, keyboard, resize | Pending |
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
