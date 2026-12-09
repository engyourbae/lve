# LvE — Luti'o vs Everybody

**Original lane-defense strategy game · PWA · Single-player vs AI**

LvE is an original game project inspired by the broad lane-defense/tower-defense genre. It is not a Plants vs. Zombies asset, character, sound, UI, or level clone. All expressive assets and game identity must be original.

## Project identity

- Repository: `lve`
- GitHub Pages: `https://engyourbae.github.io/lve/`
- Brand / copyright: `engyourbae`
- House owner / story anchor: **Wak We**
- Ultimate plant: **Luti'o**
- Initial game mode: **single-player against deterministic, configurable AI**
- Platform: installable PWA, optimized for current stable Google Chrome and responsive mobile/desktop browsers.
- Audio: original procedural/organic placeholder sounds; replaceable by user-uploaded MP3/OGG/WAV files.

## Start here

1. Read `docs/PRODUCT-BIBLE.md`.
2. Read `docs/ARCHITECTURE.md`.
3. Execute prompts in `prompts/` strictly from `01` through `10`.
4. Do not start the next stage until the current stage's acceptance checklist passes.
5. Every completed stage must produce a ZIP snapshot named `LvE-Stage-XX.zip`. Each snapshot must contain the complete project state and all prompt files, including this stage and the previous stages. Never overwrite the previous snapshot.
6. Keep `docs/PROGRESS-LOG.md` updated after each stage.

## Development

Recommended stack:
- TypeScript
- Phaser 4.2.1 (latest stable, pinned in Stage 01)
- Vite
- `vite-plugin-pwa`
- Vitest for unit tests
- Playwright for browser smoke/e2e tests where environment permits

```bash
npm install
npm run dev
npm run typecheck
npm run test
npm run build
npm run preview
npm run test:e2e   # needs: npx playwright install chromium
```

Requires Node >= 22.12.

Use the latest stable Chrome available at the time of testing. Do not hard-code a guessed Chrome version. Record the exact Chrome version and OS/device in the QA report.

## GitHub Pages deployment

Set Vite `base` to `/lve/` for the repository URL above. Deploy `dist/` with GitHub Actions. See `.github/workflows/deploy.yml`.

No backend secrets are required for the offline-first single-player version. Never commit credentials, API keys, tokens, or `.env` files.

## Current scope

The initial release is offline-capable single-player. Do not add multiplayer, accounts, remote matchmaking, or server infrastructure until the owner explicitly approves a later phase.

## Status
Stage 03 (core simulation) complete: a playable test map with Sun economy, 3 plants, 3 zombies, 5 waves, lane carts, win/lose, pause and restart. Other plants/zombies, special abilities and real levels come in Stages 04–06. See `docs/PROGRESS-LOG.md` and `docs/QA-MATRIX.md`.
