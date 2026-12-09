# Asset register

| Asset | Path | Source / owner | License | Status |
|---|---|---|---|---|
| engyourbae logo original | `public/branding/engyourbae-logo-original.png` | Supplied by project owner | Owner-supplied; use only for LvE branding | Included |
| PWA icons (192/512/maskable/apple-touch) | `public/icons/` | Derived by resizing the owner logo onto `#101b35` background | Same as logo | Included |
| Favicon | `public/favicon.svg` | Original text mark "LvE" created in Stage 01 | Original | Included |
| Plant sprites (10) | `src/game/art/drawPlants.ts` | Original procedural Canvas2D, Stage 02 | Original (engyourbae) | **PLACEHOLDER** — replace with final art |
| Zombie sprites (12, +dead variant) | `src/game/art/drawZombies.ts` | Original procedural Canvas2D, Stage 02 | Original (engyourbae) | **PLACEHOLDER** |
| Battlefield backgrounds (7 envs) | `src/game/art/background.ts` | Original procedural Canvas2D, Stage 02 | Original (engyourbae) | **PLACEHOLDER** |
| FX textures (rain, glow, mist, cloud, leaf) | `src/game/art/background.ts` | Original procedural | Original | **PLACEHOLDER** |
| Audio | `public/audio/` | Procedural placeholders / owner uploads | Record source and license | Pending |

Do not add an asset to production without recording its source and license.

## Sprite standard (pipeline)
- Logical canvas **128×128 px**, rendered at **2× (256×256 px)**; PNG with alpha when replaced by files.
- Anchor/pivot: **(0.5, 118/128)** = ground-contact point. Characters face **left** (zombies walk left; plants shown facing left/front).
- Variants: plants `normal` + `blink`; zombies `normal` + `dead`. Key format `kind:id:variant`.
- Hitbox per unit (in 128-space) lives in `src/game/data/plants.ts` / `zombies.ts`.
- Display size in battlefield = `cell × 1.12 × displayScale`.

## Placeholder replacement table
| Placeholder | Replacement dimensions | Notes |
|---|---|---|
| Each plant sprite | 256×256 PNG per variant (`normal`, `blink`) | keep anchor at (128, 236) |
| Each zombie sprite | 256×256 PNG (`normal`, `dead`); boss may use 256×256 scaled by `displayScale` 1.8 | keep anchor at (128, 236) |
| Background per environment | ≥ 1920×1080 PNG/WebP layered (sky, far, ground, house, props) | board geometry in `systems/layout.ts` |
| Rain/glow/mist/cloud/leaf | 4×22, 32×32, 256×96, 160×64, 14×8 | tileable where relevant |
| Plant-card art | reuse 256×256 sprite, shown at 48–60 px | |
