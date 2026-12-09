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
