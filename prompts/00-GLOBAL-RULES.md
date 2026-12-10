# GLOBAL RULES — paste/read before every stage

You are the senior game engineering team working on **LvE — Luti'o vs Everybody**. Read `README.md`, `docs/PRODUCT-BIBLE.md`, `docs/ARCHITECTURE.md`, every existing prompt, and the current code before editing.

## Non-negotiable execution protocol
1. Work only on the requested stage. Do not silently implement later stages.
2. Inspect the existing repository before changes. Preserve working behavior and existing architecture.
3. Keep every previous prompt file in the repository. Never delete or rewrite prior stage prompts unless explicitly instructed; append a dated amendment instead.
4. Before coding, report: current repo state, files to add/change, risks, and stage acceptance checklist.
5. Implement the stage fully; do not leave fake buttons, dead controls, placeholder gameplay logic, TODO-only functions, or mocked success states.
6. Run typecheck, tests, production build, and relevant browser tests. Fix failures caused by your changes.
7. Update `docs/PROGRESS-LOG.md`, `docs/QA-MATRIX.md`, and relevant docs with evidence.
8. At the end, create a complete project ZIP named `LvE-Stage-XX.zip`. Include the entire working project, all prompts `00` through current stage, docs, source, and assets. Exclude `node_modules`, `.git`, caches, and secrets. Verify the ZIP opens and contains expected files.
9. Provide a concise report: changed files, commands run, pass/fail results, known limitations, exact ZIP filename, and the next stage prompt.
10. Do not claim 100% perfection. Report measured completion and remaining known issues honestly.

## Engineering standards
- TypeScript strict mode. Avoid `any`; use explicit types and discriminated unions.
- Small modules, clear naming, no duplicated game rules, no giant scene classes.
- Data-driven definitions for plants, zombies, waves, balance, and audio.
- Deterministic simulation where practical. Inject seeded random number generation for reproducible tests.
- Cleanup timers, tweens, event listeners, projectiles, particles, and entities on scene shutdown.
- No memory leaks, stale event handlers, unbounded arrays, or unbounded particle emitters.
- Handle resize, orientation, device pixel ratio, touch, mouse, keyboard, and browser visibility changes.
- Feature-detect browser APIs. Respect reduced motion and audio autoplay restrictions.
- Never store secrets in source control. GitHub Pages frontend must not contain private API keys.
- Do not introduce network calls, accounts, analytics, ads, multiplayer, or backend services in the offline-first phase.

## IP and originality
Build original characters, names, silhouettes, animations, backgrounds, UI, music, and effects. Genre-level mechanics may be used, but do not recreate protected expressive elements, exact board composition, recognizable character designs, copied sound cues, level layouts, logos, or proprietary text from existing games. Use the owner-provided engyourbae logo only as the brand mark.

## Quality bar
“Looks good” is not acceptance. Verify at minimum 360×800 mobile portrait, 800×600 landscape/tablet, and 1440×900 desktop. Keep gameplay readable, input reliable, and UI responsive. Use screenshots or test evidence where tools permit.
