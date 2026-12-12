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


## Survival (Stage 08 Bagian B; data: `src/game/data/survival.ts`)
Gelombang tanpa akhir, satu lingkungan terbuka pilihan pemain, kartu dipilih seperti biasa (maks 8, hanya tanaman yang sudah terbuka di kampanye), Sun awal 250. Skor = **gelombang dilewati** (`wavesCompleted`), seri dipecah jumlah zombie dikalahkan; rekor per lingkungan di progres (`survival.<idLingkungan>`).

**Rumus (semua di `SURVIVAL`, tanpa cabang per id):**
- Waktu gelombang n: `24 + Σ jeda`; jeda = `max(22, 34 − 0,6·(n−1))` detik.
- Anggaran gelombang n: `round((1,2 + 1,1·n + 0,11·n²) × (n kelipatan 5 ? 1,5 : 1))`. Contoh: g1 = 2, g5 (besar) = 14, g10 (besar) = 35, g15 (besar) = 64, g20 (besar) = 101, g30 (besar) = 200.
- Zombie dipilih acak berbobot (RNG berbiji dari n → deterministik) selama anggaran cukup. Harga (anggaran): Abdul 1, Udin 1, Budi 2, Roni 2, Siti 2, Dedi 2, Agus 2, Joko 4 (maks 2/gelombang), Tono 5 (maks 1), Pak RT 5 (maks 1), Bang Jago 8 (maks 2), Bos Kampung 22 (maks 1). Muncul sejak gelombang: 1, 2, 3, 4, 5, 6, 6, 7, 9, 11, 14, 20.
- Jeda spawn dalam gelombang = `0,7 × jeda gelombang ÷ jumlah zombie`, dijepit 0,9–4 detik. Gelombang besar tiap 5 (peringatan 3 detik sebelumnya, seperti kampanye).

**Hasil bot (6 seed, kartu: SuryaSprout, BaraBiji, PakuPerisai, PetirPandan, EmbunMadu, KabutMelati, AkarJerat, MeriamNangka; `tests/survival.test.ts`):**
| Lingkungan | Bot seimbang ≥ 8 gelombang dilewati | Gelombang dilewati per seed (terurut) | Rata-rata bertahan (dtk) | Bot idle |
|---|---|---|---|---|
| s1 Halaman Rumah Wak We | 6/6 | 14, 22, 23, 23, 23, 23 | 701 | kalah 6/6, selesai ≤ 2 gel. |
| s2 Kebun Belakang | 6/6 | 19, 22, 22, 23, 23, 23 | 709 | kalah 6/6, selesai ≤ 2 gel. |
| s3 Area Tanah Basah | 6/6 | 22, 22, 22, 22, 22, 23 | 735 | kalah 6/6, selesai ≤ 2 gel. |
| s4 Halaman Malam | 6/6 | 8, 14, 14, 21, 22, 23 | 593 | kalah 6/6, selesai ≤ 2 gel. |
| s5 Kebun Berkabut | 6/6 | 14, 14, 21, 22, 22, 22 | 665 | kalah 6/6, selesai ≤ 2 gel. |
| s6 Area Hujan | 5/6 | 4, 15, 18, 21, 21, 23 | 586 | kalah 6/6, selesai ≤ 2 gel. |
| s7 Arena Bos Kampung | 6/6 | 8, 10, 22, 23, 23, 23 | 616 | kalah 6/6, selesai ≤ 2 gel. |
Bot seimbang selalu akhirnya kalah (tidak ada kemenangan di mode tanpa akhir; dites).

**Keputusan balance (dicatat sesuai aturan):**
1. Versi pertama (anggaran dasar 3 + 1,8·n, jeda 30 detik) membunuh bot di gelombang 3–6 karena gelombang awal terlalu padat dibanding level kampanye; diturunkan sampai gelombang 1 = 2 Abdul dan jeda awal 34 detik. Versi terlalu ringan (dasar 0,5) membuat bot bertahan ±28 gelombang; kini ±22–23 dengan suku kuadrat 0,11.
2. "Bot idle kalah sebelum gelombang 3": dipenuhi sebagai **kalah dengan paling banyak 2 gelombang selesai** (selalu pada 6 seed yang dites; saat gelombang 3 atau 4 sudah dimulai). Pada 12 seed, 2 dari 84 run idle menyelesaikan 3 gelombang (gerobak pengaman menyapu gelombang kecil). Dasar anggaran dinaikkan ke 1,4 sempat menutup celah itu tetapi membuat bot kalah dini di Arena Bos/Malam/Hujan, jadi 1,2 dipilih.
3. s6 (Hujan) 5/6 dan beberapa seed rendah di s4/s7 berasal dari bot sederhana (hanya 4 SuryaSprout, pola tanam tetap); **utamakan temuan main Anda di HP** untuk menyetel `SURVIVAL` (satu tempat).

## Stage 09 Bagian 0 — batas aman Survival (2026-12-12)
- `SURVIVAL.maxAlive = 48` (src/game/data/survival.ts): zombie hidup bersamaan di papan Survival. Bila tercapai, spawn berikutnya DITUNDA (urutan jadwal tetap, tidak ada yang dibuang) sampai ada zombie mati. Kampanye tidak terpengaruh (peta tanpa `maxAlive`).
- Alasan: zombie di sim sebelumnya tidak dibatasi; gelombang tinggi bisa menumpuk ratusan entitas dan menurunkan FPS di HP. Angka 48 masih PROVISIONAL (±10 per lajur), belum diukur di HP.
- Bot Survival (6 seed, 7 lingkungan): semua syarat lama tetap lulus setelah perubahan. Tes baru memastikan puncak zombie hidup ≤ batas.
- Tidak ada perubahan lain pada balance, musik, volume, atau PARTICLE_BUDGET (belum ada angka FPS/temuan main dari HP).

## Stage 09 Bagian A — Mode Challenge (2026-12-12)
Semua angka ada di `src/game/data/challenges.ts` (data, bukan cabang per id). Bot seimbang (`tests/bot.ts`, 6 seed) memakai kartu bawaan tiap tantangan; idle diuji 3 seed.
| Tantangan | Lingkungan | Aturan khusus | Bot menang (seed 1-6) | Idle |
|---|---|---|---:|---|
| T1 Kartu Terkunci | s1 | 3 kartu ditentukan | 5/6 | kalah |
| T2 Langit Mendung | s2 | tanpa Sun langit, Sun awal 300, maks 4 kartu | 5/6 | kalah |
| T3 Hanya Abdul | s1 | hanya Abdul, Sun awal 150, maks 4 kartu | 6/6 | kalah |
| T4 Pasukan Berbaja | s3 | hanya Tono (berlapis baja), Sun awal 200 | 6/6 | kalah |
| T5 Modal Cekak | s2 | Sun awal 50, maks 3 kartu | 6/6 | kalah |
| T6 Serbuan Kilat | s5 | gelombang rapat (jeda ±18 dtk) | 6/6 | kalah |
| T7 Malam Tanpa Cahaya | s4 | 5 kartu ditentukan (jamur) | 4/6 | kalah |
| T8 Hujan Petir | s6 | 5 kartu ditentukan | 5/6 | kalah |
| T9 Raksasa Kampung | s7 | hanya Joko, tanpa Sun langit, Sun awal 300 | 6/6 | kalah |
| T10 Duel Luti'o | s1 | 4 kartu ditentukan termasuk Luti'o | 4/6 (tidak disyaratkan: `botWinnable: false`) | kalah |
Catatan penyetelan: T3 awalnya Sun awal 100 dan hanya menang 2-4/6; dinaikkan ke 150 dan gelombang diperingan. T6 awalnya 0/6 (gelombang terlalu rapat/banyak); diperingan menjadi 6/6. T8 diperingan dari 3/6. T7 pas di batas (4/6): jangan dipersulit tanpa bermain di HP.
Bintang: 1 = menang; 2 = memenuhi `two`; 3 = memenuhi `two` dan `three` (gerobak terpakai, tanaman hilang, batas waktu, tergantung tantangan). Semua angka PROVISIONAL, belum dimainkan di HP.
