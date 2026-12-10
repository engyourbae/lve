# STAGE 09 — QUALITY ASSURANCE AND BALANCE

Before starting, read `prompts/00-GLOBAL-RULES.md` and all project docs. Follow its ZIP, test, and progress-log protocol.

Conduct a systematic QA and balancing pass. Expand Vitest coverage and browser E2E tests for boot, title, dropdowns, stage selection, tutorial, placement, combat, pause/resume, victory, defeat, save/load, audio controls, PWA shell and offline fallback. Test touch, mouse and keyboard. Test portrait and landscape. Test reduced motion, muted audio, low storage, reload during match, tab background/foreground, resize and corrupted save.

Run balance simulations with seeded AI and record win rates across plant compositions, difficulty profiles and stages. Do not fabricate metrics. Use actual repeated test runs and show sample sizes. Find exploits, dominant strategies, unwinnable stages, excessive waiting, unclear enemy tells, and performance bottlenecks. Add regression tests for every fixed defect. Record current stable Chrome exact version and device/OS used.

Acceptance: all blocking bugs fixed; no critical console errors; tests/build pass; QA matrix filled with evidence; known limitations documented. ZIP `LvE-Stage-09.zip`.
