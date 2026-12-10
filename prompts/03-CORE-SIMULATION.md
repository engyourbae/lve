# STAGE 03 — CORE GAME SIMULATION

Before starting, read `prompts/00-GLOBAL-RULES.md` and all project docs. Follow its ZIP, test, and progress-log protocol.

Implement the playable foundation: lane/grid model, cell occupancy, plant placement validation, resource accounting, game clock, projectile lifecycle, collision, damage, health, defeat cleanup, wave timeline, pause/resume, win/loss state. Use data-driven configs and a deterministic seeded RNG. Separate simulation rules from Phaser rendering. Use a fixed or bounded timestep and prevent large delta spikes after tab switching. Define typed domain events and avoid circular dependencies.

Provide a test map with multiple lanes and enough placeholder entities to prove the complete loop. Implement clear telegraphs and feedback for invalid placement, insufficient resources, hit, defeat, wave start, and wave end. Add keyboard shortcuts only where discoverable and avoid interfering with browser controls. Ensure restart fully resets all state, timers, tweens, projectiles, subscriptions, and entities.

Acceptance: unit tests for grid boundaries, occupancy, cost deduction/refund rules, targeting, projectile hit, damage, death, wave schedule, pause, restart, deterministic replay. Play a complete test round. ZIP `LvE-Stage-03.zip`.
