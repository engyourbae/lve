# Balance worksheet

Track every gameplay number here or in validated data files.

| Unit | Cost | HP | Damage | Attack interval | Range | Cooldown | Counter / weakness |
|---|---:|---:|---:|---:|---:|---:|---|
| SuryaSprout | TBD | TBD | — | — | — | TBD | TBD |
| BaraBiji | TBD | TBD | TBD | TBD | TBD | TBD | TBD |
| PakuPerisai | TBD | TBD | — | — | — | TBD | TBD |
| Luti'o | TBD | TBD | TBD | TBD | TBD | TBD | Must have counterplay |

| Enemy | HP | Speed | Armor | Special ability | Visible tell | Counter |
|---|---:|---:|---:|---|---|---|
| Abdul | TBD | TBD | None | None | Standard approach | Basic attacker |
| Udin | TBD | High | None | Sprint | Wind-up animation | Slow/root |
| Pak RT | TBD | TBD | TBD | Captain aura | Pulsing badge/aura | Focus fire |

Do not invent final numbers without playtesting. Record test build, stage, difficulty, player strategy, win/loss, and observed failure points.

## Provisional values used by the Stage 02 UI (NOT balance decisions)
Card costs/cooldowns in `src/game/data/plants.ts` (`provisionalCost`, `provisionalCooldown`) exist only so the card UI has realistic content. They will be replaced by validated data in Stage 03/04 and playtested in Stage 09.

| Plant | Provisional cost | Provisional cooldown (s) |
|---|---:|---:|
| SuryaSprout | 50 | 7 | 
| BaraBiji | 100 | 7 |
| PakuPerisai | 50 | 20 |
| EmbunMadu | 75 | 10 |
| AkarJerat | 75 | 10 |
| PetirPandan | 125 | 10 |
| MeriamNangka | 175 | 12 |
| KabutMelati | 100 | 10 |
| RotanRanger | 125 | 10 |
| Luti'o | 350 | 45 |

Invariant tested in `tests/data.test.ts`: Luti'o has the highest cost and cooldown. The preview HUD fixes Sun at 200, so Luti'o's card shows the disabled state.

## Stage 03 test-map values (PROVISIONAL — all in `src/game/data/combat.ts`, `data/testmap.ts`)
Units: columns, seconds, HP. Card cost/cooldown come from `data/plants.ts` (single source).
| Entity | HP | Behaviour |
|---|---|---|
| SuryaSprout | 300 | +25 Sun first at 6 s, then every 12 s |
| BaraBiji | 300 | 20 dmg / 1.4 s, projectile 5.5 col/s, 0.6 s arm time |
| PakuPerisai | 1200 | blocks; ≈ 40 s vs one Abdul |
| Abdul | 200 | 0.22 col/s, bite 15 / 0.5 s |
| Udin | 120 | 0.46 col/s, bite 15 / 0.5 s |
| Joko | 640 | 0.14 col/s, bite 40 / 0.6 s |
Economy: start 150 Sun, sky Sun 25 every 7–10 s (first 5 s), ground life 9 s, cap 9990, remove refund 50%. Lane cart: one per lane, 7 col/s, kills everything it touches.
Evidence: scripted bot wins 8/8 seeds (~200 s); idle loses 8/8. Not tuned for fun — only for "winnable and losable". Real balance is Stage 09.

## Stage 04
Statistik tanaman baru di src/game/data/combat.ts bersifat SEMENTARA (belum diuji balance).

## Stage 04B
Uji dominasi hanya membandingkan statistik (biaya, HP, DPS, jangkauan, multi-target), bukan hasil permainan. Angka masih sementara.

## Stage 05A
Tidak ada perubahan angka balance. Hanya geometri tampilan (topPad 0.9 -> 0.3).
