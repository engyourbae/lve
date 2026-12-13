# R1 — Audit kontras teks DOM (piksel nyata)

Dibuat oleh `e2e/stage10-r1-contrast.spec.ts` pada 844×350. 358 potong teks di 30 layar/keadaan; **di bawah ambang: 0**. Ambang 4.5:1 (teks besar ≥ 24px, atau ≥ 18.66px tebal: 3:1). Rasio = persentil ke-15 terburuk piksel latar di bawah teks. Teks di dalam canvas Phaser tidak diukur.

| Layar / keadaan | Potongan teks | Rasio terendah | Di bawah ambang |
|---|---|---|---|
| Pemberitahuan aplikasi (offline siap) | 1 | 13.26 | 0 |
| Judul | 6 | 6.41 | 0 |
| Ensiklopedia (semua terbuka) | 10 | 6.20 | 0 |
| Ensiklopedia (gulir ke bawah) | 7 | 6.20 | 0 |
| Dialog Pemain Lokal | 7 | 6.19 | 0 |
| Pengaturan (panel) | 6 | 13.26 | 0 |
| Dialog Ekspor (setelah salin) | 5 | 6.20 | 0 |
| Dialog Impor (galat) | 5 | 6.10 | 0 |
| Dialog Reset progres | 4 | 6.07 | 0 |
| Kredit | 10 | 6.41 | 0 |
| Peta level (progres baru, ada pita Baru) | 25 | 2.56 | 0 |
| Dialog Briefing | 8 | 6.19 | 0 |
| Pilih kartu | 14 | 6.41 | 0 |
| Dialog Kenalan Dulu | 8 | 6.03 | 0 |
| Peta level (bab 2 terbuka) | 22 | 5.70 | 0 |
| Peta level (gulir ke akhir) | 22 | 5.70 | 0 |
| Survival (terkunci sebagian) | 26 | 3.76 | 0 |
| Challenge (terkunci) | 26 | 3.76 | 0 |
| Survival (terbuka) | 26 | 5.70 | 0 |
| Challenge (terbuka) | 26 | 3.76 | 0 |
| Dialog Briefing Challenge | 8 | 6.20 | 0 |
| Dialog Cara Bermain | 5 | 6.20 | 0 |
| HUD (main) | 10 | 5.06 | 0 |
| Toast dalam game | 1 | 13.26 | 0 |
| Dialog Jeda | 13 | 6.19 | 0 |
| Banner menang (ok) | 1 | 4.95 | 0 |
| Hasil menang + banner ok | 16 | 5.03 | 0 |
| Hasil kalah + banner bahaya | 18 | 7.52 | 0 |
| Hasil Survival (kalah) | 17 | 6.03 | 0 |
| Layar galat fatal | 5 | 4.98 | 0 |
