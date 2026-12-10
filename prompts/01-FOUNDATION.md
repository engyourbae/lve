# STAGE 01 — REPOSITORY FOUNDATION

Before starting, read `prompts/00-GLOBAL-RULES.md` and all project docs. Follow its ZIP, test, and progress-log protocol.

Set up the project foundation only. Create a clean TypeScript + Vite + Phaser 3 application with strict TS, lint/format conventions if practical, Vitest, and an initial Playwright smoke-test configuration if supported. Verify the latest stable Phaser release and compatible Node LTS at implementation time; pin exact dependency versions and commit the lockfile. Do not guess versions.

Create the repository structure from `docs/ARCHITECTURE.md`. Configure Vite `base: '/lve/'` for GitHub Pages. Add `.gitignore`, `.env.example` only if genuinely needed, README scripts, a minimal accessible DOM shell, Phaser boot scene, error boundary/fallback screen, and GitHub Actions deployment workflow. Add `public/branding/engyourbae-logo-original.png` without modifying it. Set HTML title, description, theme-color, Open Graph and Twitter metadata for “LvE — Luti'o vs Everybody”. Add a visible copyright line `© 2026 engyourbae`.

Create a simple working boot/title placeholder, not gameplay. Ensure assets resolve under `/lve/` and local development. Add a dropdown settings panel shell with functional keyboard/pointer open-close behavior, focus handling, and outside-click/Escape close. Settings can initially contain volume, reduced motion, and language-ready options but must persist only when the persistence stage implements it.

Acceptance: clean install, dev server, typecheck, tests, production build, preview route, no broken assets, no secrets, Pages workflow syntactically valid. Produce `LvE-Stage-01.zip` containing full repo and all prompt files.


---
**Amendment 2026-12-09:** Phaser version verified as 4.2.1 (not 3.x); see `docs/ARCHITECTURE.md`.
