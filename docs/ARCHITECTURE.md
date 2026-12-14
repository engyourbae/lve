# Architecture and repository layout

```text
lve/
├── .github/
│   └── workflows/
│       └── deploy.yml
├── docs/
│   ├── PRODUCT-BIBLE.md
│   ├── ARCHITECTURE.md
│   ├── ASSET-REGISTER.md
│   ├── BALANCE.md
│   ├── QA-MATRIX.md
│   └── PROGRESS-LOG.md
├── prompts/
│   ├── 00-GLOBAL-RULES.md
│   ├── 01-FOUNDATION.md
│   ├── 02-ART-UI.md
│   ├── 03-CORE-SIMULATION.md
│   ├── 04-PLANTS.md
│   ├── 05-ZOMBIES-AI.md
│   ├── 06-LEVELS-PROGRESSION.md
│   ├── 07-AUDIO-FX.md
│   ├── 08-PWA-PERSISTENCE.md
│   ├── 09-QA-BALANCING.md
│   └── 10-POLISH-RELEASE.md
├── public/
│   ├── branding/
│   │   └── engyourbae-logo-original.png
│   ├── audio/
│   │   ├── manifest.json
│   │   ├── music/
│   │   └── sfx/
│   ├── icons/
│   └── favicon.svg
├── src/
│   ├── app/                 # DOM UI, menus, settings, overlays
│   ├── audio/               # Audio manifest, procedural audio, mixer
│   ├── game/
│   │   ├── scenes/          # Boot, preload, title, gameplay, results
│   │   ├── systems/         # Grid, waves, combat, targeting, AI director
│   │   ├── entities/
│   │   │   ├── plants/
│   │   │   └── zombies/
│   │   └── data/            # Typed balance/config data
│   ├── persistence/         # Save schema, migration, repository
│   ├── styles/
│   └── main.ts
├── tests/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── .gitignore
└── README.md
```

## Boundaries
- `game/` owns simulation and rendering. It must not directly read/write localStorage.
- `persistence/` owns serialization, schema validation, migrations, and save recovery.
- `audio/` owns playback and asset fallback. Gameplay emits semantic audio events; it does not reference file paths.
- `app/` owns DOM menus and accessibility semantics. Phaser canvas is not the only way to access settings.
- `data/` owns plant/zombie/wave configuration and must be validated at startup/tests.
- Scene files orchestrate systems; they must not become monoliths.

## Core interfaces (target contracts)
- `EntityId`: stable unique ID for runtime entity.
- `GridCell`: `{ row: number; lane: number }`.
- `Combatant`: health, maxHealth, team, active state.
- `PlantDefinition` and `ZombieDefinition`: immutable typed configuration.
- `GameEvent`: discriminated union for plant placed, projectile fired, hit, entity defeated, wave started/completed, resource changed, stage completed/failed.
- `SaveData`: versioned schema with settings, unlocked stages, currency, achievements, and selected loadout.

## Technical choices
- Phaser 3 with TypeScript for the game canvas; confirm latest stable compatible version and pin it in the lockfile.
- Vite for development/build.
- `vite-plugin-pwa` for manifest and service worker.
- Vitest for deterministic unit tests; Playwright for browser flows if available.
- Use Chrome's current stable release for primary QA. Chrome is the runtime target, not a bundled custom Chromium binary.
- Avoid browser-only experimental APIs unless feature-detected with a fallback.

## Amendment 2026-12-09 (Stage 01)
- Phaser **4.2.1** (npm `latest` dist-tag, verified) replaces the earlier "Phaser 3" wording. Phaser 3 final is 3.90.0 if a downgrade is ever needed.
- Added: `src/app/{shell,SettingsPanel,settings,fallback,pwa}.ts`, `src/game/createGame.ts`, `src/game/scenes/BootScene.ts`, `src/game/data/config.ts`.
- Service worker registers in production only, mode `prompt` (update waits until tabs close; update UI = Stage 08).

## Amendment 2026-12-09 (Stage 02)
- **UI in DOM, battlefield in Phaser.** `src/app/` = router + screens (`title`, `stages`, `play`, `credits`) + `ui/` (dialog, PlantCard, Toast, dom helper). `src/game/` = data, art pipeline, scenes, systems. Bridge: `src/game/bridge.ts` (`PreviewBridge`, typed events) is the only DOM↔Phaser channel.
- **Art pipeline:** Canvas2D drawers (`art/drawPlants.ts`, `drawZombies.ts`, `background.ts`) → `art/sprites.ts` caches 128×128@2× canvases → used both as DOM card images (`toDataURL`) and Phaser textures (`textures.addCanvas` in `BootScene`). Replacing with PNG files later only touches `sprites.ts`/`BootScene`.
- **Animation foundation:** pure pose functions in `art/animation.ts` (idle/walk/hurt/attack/die, reduced-motion aware) applied by `entities/Actor.ts`. No tweens → deterministic and testable.
- **Layout:** `systems/layout.ts` pure geometry (9×5 grid, house + spawn margins), rebuilt on resize; background re-rendered per size.
- **Weather:** `systems/weather.ts` fixed-size pools (rain ≤ 90, fireflies 16, mist 6, leaves 10); frozen under reduced motion/pause.
- **Phaser lifecycle:** game created lazily via dynamic import when entering gameplay; destroyed on leaving (`game.destroy(true)`); Phaser stays in the main bundle chunk graph as a lazy chunk.
- **Preview mode:** gameplay screen is explicitly labelled "Pratinjau visual"; Sun (200), wave (0/N), house (100%) are static placeholders; card placement shows a notice instead of placing. Real implementation: Stage 03.
- **Rotation rule:** do not rotate Phaser images (see QA-MATRIX known issue 1).

## Amendment 2026-12-10 (Stage 03)
- `src/game/bridge.ts` removed. Replaced by `src/game/session.ts` (`GameSession`): owns the `Simulation`, the fixed-step clock and UI state (selection, tool, pause); the only DOM↔Phaser channel (`change`, `sim`, `notice`, `frame`, `restart`, `ready`).
- `src/game/sim/` is pure TS (no Phaser/DOM): `Simulation.step(dt)` advances rules in a fixed order (cooldowns → sky Sun → waves → plants → projectiles → zombies → guards → Sun → cleanup → win check). Time is a fixed 1/60 s step; per-frame delta clamped to 0.25 s and ≤ 6 steps (no spiral of death after a hidden tab). Deterministic for (map, seed, command order); `stateHash()` is used by replay tests.
- Views never hold rules: `views/WorldView.ts` reconciles sim entities → Phaser objects from `GameEvent`s; `systems/fxPool.ts` is a fixed-size particle pool.
- Restart = new `Simulation` (old one disposed) + `WorldView.reset`; resize rebuilds views from sim state.

## Amendment 2026-12-14 (Stage 10 R5)
Phaser berada di chunk `phaser-*.js` terpisah (dimuat malas). `createGame.ts` memasang `captureDocumentListeners` selama konstruksi Phaser dan melepasnya saat `DESTROY` (Phaser tidak melepas `visibilitychange`). Konteks WebGL dibuat tanpa MSAA (`antialiasGL: false`); hanya `?qa=…&aagl=1` yang menyalakannya.
