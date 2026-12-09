# Stage progress log

| Stage | Scope | Status | Build/test evidence | ZIP snapshot |
|---|---|---|---|---|
| 01 | Foundation and repo setup | Complete with caveat (browser smoke test not run: Chromium download blocked in sandbox) | typecheck ✓, 14 unit tests ✓, build ✓, preview asset check ✓ (HTTP 200); see `docs/QA-MATRIX.md` | `LvE-Stage-01.zip` |
| 02 | Art direction and UI shell | Complete with caveats (see QA-MATRIX) | typecheck ✓, 57 unit/UI tests ✓, build ✓, headless Chromium 158 flow at 3 viewports ✓ (0 console errors) | `LvE-Stage-02.zip` |
| 03 | Core simulation | Not started | — | — |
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
