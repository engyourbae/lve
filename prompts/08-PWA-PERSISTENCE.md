# STAGE 08 — PWA, OFFLINE AND LOCAL SAVES

Before starting, read `prompts/00-GLOBAL-RULES.md` and all project docs. Follow its ZIP, test, and progress-log protocol.

Complete installable PWA using vite-plugin-pwa with a valid manifest, icons, theme colors, service worker, controlled update behavior, and offline precache for app shell and required local assets. Test on HTTPS GitHub Pages and localhost. Keep the repository subpath `/lve/` correct. Handle updates without deleting saved progress or interrupting an active match without warning.

Implement local save repository with schema version, runtime validation, migration, backup/recovery behavior, and graceful storage quota/private-mode failure. Persist settings, unlocked stages, rewards, achievements, and campaign progress. Do not persist transient combat entities unless a deliberate resume feature is specified and tested. Add export/import save JSON with validation and clear user confirmation. No accounts or cloud sync in this phase.

Acceptance: install where supported, offline launch after first successful load, update flow, reload persistence, corrupt save recovery, migration test, export/import test, no broken paths under `/lve/`. ZIP `LvE-Stage-08.zip`.
