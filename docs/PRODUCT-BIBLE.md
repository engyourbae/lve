# PRODUCT BIBLE — LvE

## 1. Product vision
Build a premium-feeling, original lane-defense game with the readability and strategic clarity of classic lane-defense games, but with its own world, character silhouettes, UI language, animations, sound identity, progression, and tactical systems. Quality must come from tested implementation, not claims such as “100% perfect”.

## 2. Story premise
The game takes place around **Wak We's house and garden**. Strange Indonesian-named zombies approach through garden lanes. The player protects the house by planting defenders, managing energy, responding to enemy traits, and upgrading a team. Wak We is the homeowner and narrative guide, not a copyrighted character analogue.

## 3. Original visual direction
- Art direction: polished, playful, expressive 2.5D illustration; clean silhouettes; tactile garden materials; rich but controlled color; readable at phone size.
- Avoid copying Plants vs. Zombies exact grid proportions, lawn art, UI composition, plant/zombie silhouettes, animation timing, sound cues, typography, iconography, or level layouts.
- Create a distinct garden environment: tropical Indonesian yard, mixed soil beds, bamboo/wood fencing, roofline and porch cues, local plants, weather variation.
- UI must be original: clear resource strip, plant-card tray, lane status, pause/settings panels, onboarding and results screen.
- Ensure visual hierarchy and touch targets work at 360px-wide screens and larger.
- All assets must be original, user-owned, public-domain, or appropriately licensed. Track source and license in `docs/ASSET-REGISTER.md`.

## 4. Core loop
1. Start a stage and inspect the enemy preview.
2. Accumulate garden energy over time or through specific plant actions.
3. Select a plant card and place it in a valid cell.
4. Plants attack, defend, generate resources, support allies, or alter terrain.
5. AI-controlled waves adapt within transparent, fair rules.
6. Survive the final wave, receive rewards, unlock content, and prepare the next stage.

## 5. Initial roster — plants
Names are working original names; visual and mechanical identities must be distinct.

| Plant | Role | Core identity |
|---|---|---|
| SuryaSprout | Energy generator | Stores sunlight-like garden charge |
| BaraBiji | Fast attacker | Fires short-range ember seeds |
| PakuPerisai | Defender | Layered fern shield |
| EmbunMadu | Support/healer | Restores nearby plant vitality |
| AkarJerat | Control | Roots and slows a target |
| PetirPandan | Chain attacker | Sends brief electric arcs |
| MeriamNangka | Heavy artillery | Slow, high-impact fruit pods |
| KabutMelati | Area control | Confuses and weakens groups |
| RotanRanger | Long-range | Piercing vine darts |
| Luti'o | Ultimate / highest tier | Signature guardian; multi-phase skill, high cost, long cooldown, powerful but balanced |

**Luti'o** must feel earned, not an automatic win button. Its ultimate ability needs clear telegraphing, counterplay, resource cost, cooldown, and a measurable role in the balance model.

## 6. Initial roster — zombies
Use Indonesian personal names as fictional character names. Do not depict or imply that real people with those names are zombies. Each enemy must have a distinct readable silhouette, movement, armor/health profile, audio cue, and counter strategy.

| Zombie | Archetype |
|---|---|
| Abdul | Basic walker |
| Udin | Fast runner, low durability |
| Budi | Shield carrier |
| Joko | Heavy bruiser |
| Siti | Support caller who buffs nearby units |
| Roni | Lane-switch feinter |
| Dedi | Burrower / temporary underground movement |
| Agus | Ranged nuisance |
| Tono | Armored elite |
| Pak RT | Wave captain / miniboss |
| Bang Jago | High-pressure champion |
| Bos Kampung | Stage boss with readable phases |

Names are fictional labels only. Keep character writing light-hearted and non-stereotypical.

## 7. Game systems
- Grid/lane placement with explicit cell occupancy rules.
- Deterministic fixed-step simulation or a carefully controlled update loop.
- Plant targeting, projectile travel, collision, damage, status effects, health, death and cleanup.
- Zombie wave scheduler and spawn director.
- AI director with difficulty profiles; no cheating or hidden resource generation.
- Pause, resume, restart, speed options if balance-safe, and stage selection.
- Tutorial and accessibility options.
- Save progress locally with schema versioning and migration.
- Audio manager with replaceable asset manifest.
- Settings: master/music/SFX volume, mute, reduced motion, screen shake, language-ready strings.
- Responsive PWA layout and offline behavior.

## 8. Fairness and balance
- Every enemy special ability must have a visible tell and at least one counter.
- Every plant must have a meaningful use case or be removed.
- No unavoidable damage without a clear warning and counterplay.
- Use data-driven stats, not magic numbers scattered through scene code.
- Test early, mid, and late-game difficulty.
- Maintain a balance spreadsheet or `docs/BALANCE.md` with cost, cooldown, DPS, effective range, durability, and role.
- Do not claim “perfect balance”; document measured results and known limitations.

## 9. Audio direction
Initial audio can be generated procedurally using Web Audio API: soft seed plinks, leaf rustles, wooden taps, squishy impacts, wind, low garden ambience, UI clicks. Keep sound original and non-derivative. Use `public/audio/manifest.json` as the single mapping source so the owner can replace placeholder files with MP3/OGG/WAV without editing gameplay logic. Provide licensing notes for all uploaded replacement audio.

## 10. Branding and copyright
- Display “© 2026 engyourbae” in the title screen, settings/about panel, and credits.
- Use the supplied `public/branding/engyourbae-logo-original.png` as the brand source.
- Do not redraw, distort, crop destructively, or claim ownership of third-party assets.
- Keep game title “LvE — Luti'o vs Everybody” visible in title metadata and share cards.
- The brand mark is separate from the game title and must remain legible on light and dark surfaces.

## 11. Definition of done
A stage is complete only when:
- TypeScript typecheck passes.
- Unit tests pass.
- Production build succeeds.
- No console errors in the tested core flow.
- Mobile touch and desktop pointer input work.
- No blocking layout overflow at target viewport sizes.
- PWA manifest and service worker behave correctly on HTTPS/localhost.
- Acceptance criteria for that stage are demonstrated in a short QA note.
- ZIP snapshot is created and verified.
