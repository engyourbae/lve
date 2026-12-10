# STAGE 05 — ZOMBIE ROSTER AND AI OPPONENT

Before starting, read `prompts/00-GLOBAL-RULES.md` and all project docs. Follow its ZIP, test, and progress-log protocol.

Implement fictional Indonesian-named enemies: Abdul, Udin, Budi, Joko, Siti, Roni, Dedi, Agus, Tono, Pak RT, Bang Jago, and Bos Kampung. Each must have unique visual identity, stats, movement, sound cues, attack/armor/special behavior, visible telegraph, and counter strategy. Names are fictional character labels, not claims about real people.

Implement a fair AI wave director with named difficulty profiles. AI may choose wave compositions and timing from authored constraints; it may not cheat, create hidden resources, or react with impossible knowledge. Add transparent enemy preview and readable boss phases. Ensure lane-switching, burrowing, support aura, armor, ranged attacks and boss abilities are clearly telegraphed and counterable. Include anti-stunlock and status-effect stacking rules.

Acceptance: tests for each enemy trait, target interactions, lane transitions, boss phases, spawn caps, AI fairness and seeded repeatability. Playtest multiple strategies and record failures. ZIP `LvE-Stage-05.zip`.
