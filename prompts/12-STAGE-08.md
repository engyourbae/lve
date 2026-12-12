# STAGE 08 — PENUTUP 07 LEWAT CI, BAB 2, SURVIVAL, DAN POLISH

Baca prompts/00-GLOBAL-RULES.md, docs/PROGRESS-LOG.md (bagian Stage 06 dan 07),
docs/ASSET-REGISTER.md, dan docs/BALANCE.md.
Lanjutkan dari kode yang sudah berisi LvE-Stage-07-update dan LvE-Stage-07-fix1.
Jangan membangun ulang. Jangan meniru karakter, logo, atau aset game lain.
Setiap perubahan balance dicatat di docs/PROGRESS-LOG.md dan docs/BALANCE.md.

## BAGIAN 0 — PENUTUP 06 DAN 07 (wajib, kerjakan dulu)
1. Perbaiki semua yang gagal di typecheck, npm test (termasuk tes jsdom di tests/ui.test.ts), build, dan e2e. Tulis penyebab dan perbaikan tiap galat.
2. Cari proaktif galat sejenis (properti/metode kelas turunan Phaser yang bentrok dengan Phaser.Scene asli).
3. Jika jaringan tersedia, jalankan tools/verify-stage07.sh dan tampilkan hasilnya apa adanya. Jika tidak, jangan klaim lulus.
4. Periksa screenshot game asli 844x350 dan perbaiki yang janggal (NPC teras, malam/kabut, genangan/selubung kabut, layar peta level dan pilih kartu tidak terpotong, tombol >= 48px).
5. FPS < 50 di HP menengah: kurangi dulu PARTICLE_BUDGET.weather, kilap, kolam cahaya; catat sebelum/sesudah.
6. Setel volume musik/efek, tempo lagu, dan balance level dari temuan main pemilik; uji ulang dengan bot (>= 4 dari 6 seed menang, idle selalu kalah).
7. Tulis di PROGRESS-LOG bagian "Hasil verifikasi".

## BAGIAN A — BAB 2: LEVEL 2-1 SAMPAI 2-7 (data di src/game/data/)
1. 7 level bab 2 yang lebih sulit, 7 lingkungan yang sama dengan susunan baru. Bab 2 terbuka setelah 1-7 selesai.
2. Tiap level: kartu (semua 10 tanaman), Sun awal, jadwal gelombang (besar di akhir), zombie lebih rapat; boleh ada bos mini (Tono atau Pak RT).
3. Peta level menampilkan dua bab dengan pemisah jelas. Skema progres v1 tidak boleh rusak (migrasi + tes jika skema berubah).
4. Balance: bot seimbang menang >= 4 dari 6 seed di setiap level bab 2, bot idle selalu kalah. Catat di BALANCE.md.
5. Bintang bab 2 memakai aturan yang sama; total bintang per bab.

## BAGIAN B — MODE SURVIVAL (menggantikan tombol "Segera")
1. Gelombang tanpa akhir di satu lingkungan pilihan (yang sudah dibuka); pemain memilih kartu seperti biasa.
2. Skor = gelombang dilewati + zombie dikalahkan; rekor per lingkungan di progres (aman jika penyimpanan rusak).
3. Gelombang dibangkitkan dari data (rumus kesulitan di data), gelombang besar tiap 5. Bot seimbang bertahan >= 8 gelombang, bot idle kalah sebelum gelombang 3.
4. Layar kalah Survival: skor + rekor; tombol Ulangi dan Menu >= 48px.

## BAGIAN C — POLISH
1. Peta level: animasi level baru terbuka (mati saat reduced motion) dan komentar Wak We sesuai progres.
2. Tutorial singkat tanaman/zombie baru di level pertama yang memperkenalkannya (bisa dilewati, sekali, tidak menutup papan).
3. Rapikan teks bahasa Indonesia; periksa label aria di layar baru.
4. Ensiklopedia hanya menampilkan yang sudah dibuka di progres.

## PENGIRIMAN
- Berurutan: Bagian 0, A, B, C. Tulis jelas apa yang tertunda.
- Kirim hanya file baru/diubah dalam 1 zip dengan struktur folder asli.
- Jalankan typecheck, tes unit, build, e2e; jangan klaim lulus yang tidak dijalankan.
- Screenshot asli 844x350 di docs/qa-screenshots/stage08-*.png (peta bab 1 dan 2, pilih kartu, satu level bab 2, Survival).
- Perbarui docs/PROGRESS-LOG.md. Pertahankan devicePixelRatio, performa HP, reduced motion, batas partikel 120.
