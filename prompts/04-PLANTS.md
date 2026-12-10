# STAGE 04 — PLANT ROSTER AND ABILITIES

Before starting, read `prompts/00-GLOBAL-RULES.md` and all project docs. Follow its ZIP, test, and progress-log protocol.

Implement the plant roster from Product Bible: SuryaSprout, BaraBiji, PakuPerisai, EmbunMadu, AkarJerat, PetirPandan, MeriamNangka, KabutMelati, RotanRanger, and ultimate Luti'o. Each needs a unique silhouette/art placeholder, card icon, cost, cooldown, health, range, attack/utility behavior, animation states, sound event IDs, tooltip, and counter/role description.

Make all stats data-driven and typed. Create clear plant selection/placement states and feedback. Ensure plant placement cannot overlap invalid cells. Define upgrade rules only if they do not destabilize the initial economy. Luti'o is the highest-tier unlockable guardian: make its ability powerful, readable, expensive, limited by cooldown/resource, and counterbalanced. It must not automatically win every stage. Add plant encyclopedia/compendium entries and show costs before placement.

Acceptance: tests for every plant's core behavior, cost, cooldown, target selection, ability effect and cleanup. Confirm no plant is strictly useless or universally dominant in test scenarios; document provisional balance data. ZIP `LvE-Stage-04.zip`.
