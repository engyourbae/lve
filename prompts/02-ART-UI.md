# STAGE 02 — ORIGINAL ART DIRECTION AND UI

Before starting, read `prompts/00-GLOBAL-RULES.md` and all project docs. Follow its ZIP, test, and progress-log protocol.

Implement the original visual system and full interface shell, without implementing full combat. Follow Product Bible and asset register. Build a polished tropical Indonesian garden around Wak We's house, with original vector/CSS/Canvas or commissioned/generated assets that are not derived from PvZ artwork. Design a distinct title screen, profile-free local player panel, stage select, tutorial overlay, gameplay HUD, plant-card tray, resource indicator, pause menu, settings dropdown, confirmation dialogs, victory/defeat panels, and credits.

Use the supplied engyourbae logo as a separate brand mark. Keep `© 2026 engyourbae` visible in title/about/credits. Define tokens for color, typography, spacing, shadows, borders, focus rings, motion, and responsive breakpoints. Dropdowns must work on touch and desktop, be accessible, and not obscure essential gameplay. Include safe-area insets and orientation handling. Add reduced-motion mode and screen-shake toggle. Use temporary original geometric art only when final illustrations are unavailable; document every placeholder and its replacement dimensions.

Acceptance: responsive layouts at 360x800, 800x600, 1440x900; keyboard navigation; dropdown behavior; no clipped text; contrast and touch target review; visual QA screenshots. ZIP `LvE-Stage-02.zip`.

---
**Stage 02 note (2026-12-09):** implemented as DOM UI + Phaser preview battlefield; no combat. See `docs/PROGRESS-LOG.md`.
