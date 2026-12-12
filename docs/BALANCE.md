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

## Stage 05B zombie (angka awal, belum playtest)
```
{ id: 'abdul', sfx: 'zombie_abdul', hp: 200, speed: 0.22, biteDamage: 15, biteInterval: 0.5 },
{ id: 'udin', sfx: 'zombie_udin', hp: 120, speed: 0.46, biteDamage: 15, biteInterval: 0.5, slowPower: 1.8 },
{ id: 'budi', sfx: 'zombie_budi', hp: 200, speed: 0.2, biteDamage: 15, biteInterval: 0.5, ability: { kind: 'shield', hp: 250 } },
{ id: 'joko', sfx: 'zombie_joko', hp: 640, speed: 0.14, biteDamage: 40, biteInterval: 0.6, slowPower: 1.5 },
{ id: 'siti', sfx: 'zombie_siti', hp: 150, speed: 0.18, biteDamage: 10, biteInterval: 0.6, ability: { kind: 'summon', zid: 'abdul', every: 9, max: 2 } },
{ id: 'roni', sfx: 'zombie_roni', hp: 220, speed: 0.24, biteDamage: 15, biteInterval: 0.5, ability: { kind: 'switch', atX: 6 } },
{ id: 'dedi', sfx: 'zombie_dedi', hp: 240, speed: 0.2, biteDamage: 20, biteInterval: 0.5, ability: { kind: 'burrow', stun: 1.5 } },
{ id: 'agus', sfx: 'zombie_agus', hp: 160, speed: 0.2, biteDamage: 10, biteInterval: 0.6, areaMult: 1.5, ability: { kind: 'ranged', range: 3, damage: 20, every: 2 } },
{ id: 'tono', sfx: 'zombie_tono', hp: 220, speed: 0.16, biteDamage: 20, biteInterval: 0.5, areaMult: 2, ability: { kind: 'armor', hp: 400 } },
{ id: 'pakrt', sfx: 'zombie_pakrt', hp: 420, speed: 0.17, biteDamage: 20, biteInterval: 0.5, ability: { kind: 'aura', range: 2, speed: 1.35 } },
{ id: 'bangjago', sfx: 'zombie_bangjago', hp: 700, speed: 0.2, biteDamage: 30, biteInterval: 0.5, slowPower: 1.8, ability: { kind: 'rage', below: 0.5, mult: 1.5 } },
{ id: 'boskampung', sfx: 'zombie_boskampung', hp: 1800, speed: 0.09, biteDamage: 40, biteInterval: 0.8, ability: { kind: 'slam', every: 8, damage: 150, stun: 2.5, openMult: 1.5 } },
```

## Efek lingkungan Stage 06 (data: `src/game/data/envEffects.ts`)
| Lingkungan | Sun langit | Tanaman | Zombie | Lain |
|---|---|---|---|---|
| Halaman (siang) | normal | — | — | — |
| Belakang (sore) | jeda ×1,25 | — | — | bayangan lajur atas (visual) |
| Tanah basah | normal | — | −20% kecepatan di petak genangan (8 petak) | — |
| Malam | jeda ×2,4 | jamur: biaya ×0,8, damage ×1,25 | — | cahaya dari SuryaSprout/Luti'o |
| Kabut | normal | bidik ≤ 4,5 petak; +3 bila ada tanaman cahaya radius 1 | samar di luar jangkauan | proyektil tetap mengenai |
| Hujan | normal | api (BaraBiji) ×0,7; ledakan (MeriamNangka) ×0,85; petir (PetirPandan) ×1,3 | −22% di petak genangan (10 petak) | — |
| Arena bos | tidak ada | — | — | +200 Sun awal (kompensasi) |
Genangan: posisi deterministik dari id lingkungan, kolom 0 selalu kering. Bot seimbang 6 seed menang: siang 6, sore 6, basah 6, malam 5, kabut 6, hujan 5, bos 5 (tes `environment.test.ts`).

## Kampanye bab 1 (Stage 07; data: `src/game/data/levels.ts`)
| Level | Lingkungan | Kartu terbuka / maks | Sun awal | Gelombang | Zombie baru | Bot menang (6 seed) |
|---|---|---|---|---|---|---|
| 1-1 Pagi Pertama | Halaman (siang) | 2 / 2 | 150 | 5 | Abdul | 6 |
| 1-2 Sore yang Santai | Belakang (sore) | 3 / 3 | 150 | 6 | Udin | 6 |
| 1-3 Tanah Basah | Tanah basah | 4 / 4 | 150 | 6 | Budi | 6 |
| 1-4 Malam Berkunang | Malam | 6 / 5 | 175 | 7 | Joko | 6 |
| 1-5 Kabut Pagi | Kabut | 7 / 6 | 175 | 7 | Siti, Roni | 6 |
| 1-6 Hujan Deras | Hujan | 9 / 7 | 200 | 8 | Dedi, Agus | 5 |
| 1-7 Arena Bos Kampung | Arena bos (+200 Sun awal dari efek) | 10 / 8 | 150 | 8 | Tono, Pak RT, Bang Jago, Bos Kampung | 4 (10/12 pada 12 seed) |
Bintang: 3 = menang tanpa gerobak terpakai dan ≤3 tanaman hilang; 2 = menang dengan ≤2 gerobak; 1 = menang. Bot idle kalah di semua level (dijaga `tests/levels.test.ts`).

## Kampanye bab 2 (Stage 08 Bagian A; data: `src/game/data/levels.ts`)
Semua 10 tanaman terbuka di setiap level bab 2 (tanpa tanaman/zombie "baru"), maks 8 kartu. Lingkungan sama dengan bab 1 tetapi **susunan baru**: malam dan hujan datang lebih awal (2-1, 2-2), bos tetap terakhir. Total zombie rata-rata ±1,3× lebih banyak dari bab 1 (dijaga tes), 8 gelombang, gelombang besar di akhir (2-7 juga di gelombang 5).
| Level | Lingkungan | Sun awal | Gelombang | Zombie menonjol | Bot menang (6 seed) | Bot idle |
|---|---|---|---|---|---|---|
| 2-1 Malam yang Panjang | Malam | 250 | 8 | Joko, Siti, Budi | 5 | kalah 3/3 |
| 2-2 Hujan Datang Lebih Awal | Hujan | 250 | 8 | Roni, Agus, Dedi, Joko | 6 | kalah 3/3 |
| 2-3 Sore Berbahaya | Sore | 250 | 8 | Tono (mini bos), Bang Jago ×2 | 6 | kalah 3/3 |
| 2-4 Kabut Tebal | Kabut | 250 | 8 | Tono (mini bos), Bang Jago | 5 | kalah 3/3 |
| 2-5 Tanah Licin | Tanah basah | 250 | 8 | Udin ×5, Bang Jago ×2 | 6 | kalah 3/3 |
| 2-6 Siang Terik, Pak RT Datang | Siang | 250 | 8 | Pak RT (mini bos, 2× di akhir), Tono | 6 | kalah 3/3 |
| 2-7 Bos Kampung Kembali | Arena bos (+200 Sun awal dari efek) | 175 | 8 | Tono, Pak RT, Bang Jago, Bos Kampung | 5 | kalah 3/3 |

Keputusan balance (dicatat sesuai aturan): (1) Sun awal bab 2 = 250 (bab 1: 150–200) karena kartu murah dibawa lebih banyak; 2-7 = 175 (+200 dari arena = 375). (2) Gelombang awal (1–4) sengaja dibuat ringan: versi pertama yang rapat sejak gelombang 1 hanya dimenangkan bot 1–3 dari 6 seed karena kalah sebelum ekonomi Sun terbentuk; kesulitan dipindah ke gelombang akhir. (3) Bot hanya memakai SuryaSprout, BaraBiji, PetirPandan, PakuPerisai (tanpa 6 tanaman lain, tanpa menyiram/menyusun ulang), jadi 6/6 di beberapa level BUKAN bukti mudah bagi manusia; angka manusia perlu uji main nyata. (4) Bintang bab 2 memakai aturan yang sama dengan bab 1.

