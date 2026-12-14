# LvE — Luti'o vs Everybody

**Game strategi lane-defense orisinal · PWA · satu pemain melawan AI**
© 2026 engyourbae · Situs: <https://engyourbae.github.io/lve/>

LvE terinspirasi dari genre lane-defense secara umum. Seluruh karakter, gambar, suara, UI, dan level dibuat orisinal; tidak ada aset, karakter, atau logo game lain. Aturan proyek: `prompts/00-GLOBAL-RULES.md`.

## Isi game
- **Adventure**: 2 bab × 7 level di 6 lingkungan (halaman, belakang, tanah basah, malam, kabut, hujan), 10 tanaman, 12 zombie, bos.
- **Survival**: gelombang tanpa akhir per lingkungan, rekor tersimpan.
- **Challenge**: 10 tantangan dengan aturan khusus, terbuka bertahap setelah Bab 1 selesai, bintang 1–3.
- Campuran suara terukur: docs/AUDIO-MIX.md.
- Ensiklopedia, pemandu Wak We, musik dan efek suara prosedural (tanpa berkas audio), opsi kurangi gerakan.

## Menjalankan
Butuh Node.js **>= 22.12**.

```bash
npm ci            # pasang dependensi persis sesuai package-lock.json
npm run dev       # server pengembangan (http://localhost:5173/lve/)
```

## Menguji
```bash
npm run typecheck                 # TypeScript strict
npm test                          # uji unit/komponen (Vitest + jsdom)
npx playwright install chromium   # sekali saja
npm run test:e2e                  # uji browser; otomatis build + preview di port 4173
```
Uji e2e berjalan di empat ukuran layar. Uji landscape pendek **844×350** (`stage06`–`stage10`, `perf`, `screenshots`) juga menghasilkan screenshot di `docs/qa-screenshots/`. Bila Chromium bawaan Playwright tidak bisa diunduh, arahkan ke Chrome/Chromium yang ada: `LVE_CHROME_EXE=/path/ke/chrome npm run test:e2e`.

Workflow `.github/workflows/e2e.yml` menjalankan semuanya di GitHub dan mengunggah screenshot sebagai artefak.

## Build dan pratinjau produksi
```bash
npm run build      # tsc -b + vite build → dist/
npm run preview    # layani dist/ di http://localhost:4173/lve/
```
Service worker hanya aktif pada build produksi (bukan di `npm run dev`).

## Deploy ke GitHub Pages
1. Repositori bernama **`lve`** di akun/organisasi `engyourbae` (Vite `base` = `/lve/`, lihat `vite.config.ts`).
2. Di GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Push ke cabang `main`. `.github/workflows/deploy.yml` menjalankan `npm ci`, typecheck, uji unit, build, lalu mempublikasikan `dist/`.
4. Hasilnya muncul di <https://engyourbae.github.io/lve/>. Tidak ada rahasia/token yang dibutuhkan; jangan pernah memasukkan kunci atau berkas `.env` ke repo.

Uji e2e tidak menjadi syarat deploy; jalankan lewat workflow **E2E** atau lokal sebelum merilis.

## Memasang dan offline (PWA)
- Buka situs di Chrome → menu **Pasang aplikasi / Add to Home screen**. Orientasi disarankan landscape.
- Setelah dimuat sekali online, game berjalan **tanpa internet** (halaman, kode game, dan ikon disimpan di cache service worker).
- **Pembaruan**: bila ada versi baru, muncul dialog "Versi baru tersedia" dengan pilihan *Muat ulang* atau *Nanti*. Dialog tidak muncul di tengah permainan. Versi baru tidak mengambil alih sendiri.
- Progres dan pengaturan disimpan di `localStorage`, terpisah dari cache service worker, sehingga pembaruan atau pembersihan cache tidak menghapusnya.

## Progres: simpan, pulihkan, reset
Di **Pengaturan → Data progres**:
- **Ekspor**: menampilkan teks satu baris diawali `LVE1.` (dengan checksum). Salin dan simpan di tempat aman.
- **Impor**: tempel teks tadi; teks rusak/terpotong ditolak, teks sah meminta konfirmasi sebelum **mengganti** progres sekarang. Isi disaring ketat (`parseProgress`), id atau bintang asing dibuang.
- **Reset progres**: menghapus bintang, rekor Survival, hasil Challenge, dan penanda "sudah dilihat" setelah konfirmasi. Pengaturan suara/tampilan tidak ikut terhapus.

Skema simpanan tetap **v1** dengan kunci opsional (`survival`, `seen`, `challenges`); simpanan lama dari tahap sebelumnya terbaca utuh. Bila penyimpanan browser diblokir (mode privat), game tetap jalan tetapi progres hilang saat halaman ditutup.

## Struktur singkat
```text
src/app/        layar DOM, pengaturan, router, progres, penyimpanan, PWA
src/game/       simulasi (deterministik), data (level, tanaman, zombie, tantangan), gambar kode, audio
tests/          uji Vitest      e2e/  uji Playwright      docs/  dokumen dan screenshot QA
prompts/        prompt tahap    .github/workflows/  deploy + e2e
```
Dokumen penting: `docs/ARCHITECTURE.md`, `docs/BALANCE.md`, `docs/ASSET-REGISTER.md` (kredit dan lisensi), `docs/QA-MATRIX.md`, `docs/PROGRESS-LOG.md` (apa yang sudah dan belum diuji).

## Panduan pemilik
- **UI & efek (V5)**: ikon SVG orisinal di `src/app/ui/icons.ts`; palet kayu+kertas di `tokens.css` + `styles/stage09v5.css`; efek per tanaman di `views/WorldView.ts` + `views/FxShapes.ts`. Asset Pack hanya acuan gaya dan tidak dikirim.
- **Mengganti gambar**: taruh PNG 256×256 bernama sesuai pola di `docs/ASSET-REGISTER.md` ke `public/art/`; yang tidak ada tetap digambar dari kode. Catat setiap aset baru di register.
- **Mengganti audio**: isi jalur berkas di `public/audio/manifest.json` (kunci sudah ada); `null` = suara prosedural. Catat sumber dan lisensi per berkas.
- **Menambah tanaman/zombie/level/tantangan**: ubah data di `src/game/data/` (`plants.ts`, `zombies.ts`, `levels.ts`, `challenges.ts`); balance lewat data, lalu jalankan `npm test` (bot balance menjaga kemenangan/kekalahan).
- **Membuat rilis**: pastikan `npm run typecheck`, `npm test`, `npm run test:e2e` hijau, perbarui `docs/PROGRESS-LOG.md`, lalu push ke `main`.

## Status dan keterbatasan
Status terverifikasi dan daftar yang belum diuji ada di `docs/PROGRESS-LOG.md`. Secara ringkas: balance baru diuji dengan bot (belum oleh banyak pemain di HP), FPS di perangkat nyata belum diukur, dan belum ada mode multipemain/online (di luar cakupan sampai disetujui pemilik).
