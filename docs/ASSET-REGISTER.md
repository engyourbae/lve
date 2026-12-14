# Asset register

| Asset | Path | Source / owner | License | Status |
|---|---|---|---|---|
| engyourbae logo original | `public/branding/engyourbae-logo-original.png` | Supplied by project owner | Owner-supplied; use only for LvE branding | Included |
| Ilustrasi ikon/sampul "Luti'o vs Everybody" (sumber 1254×1254) | `tools/assets/lve-icon-source.png` (tidak dikirim ke pemain), turunan `public/branding/lve-art.webp` | Diberikan pemilik proyek (Stage 10, setelah R6). **Asal pembuatan dan lisensi dicatat pemilik** — jika gambar ini berasal dari Asset Pack, aturan C (jangan taruh di public/) berlaku | Owner-supplied; hanya untuk branding LvE | Included (turunan webp 960px) |
| PWA icons (192/512/maskable/apple-touch) | `public/icons/` | Diturunkan dari ilustrasi di atas: skala seragam tanpa peregangan; maskable = 76% di tengah, tepi memudar ke latar gelap yang sama; `tools/make-brand-assets.mjs` | Same as ilustrasi | Included |
| Favicon | `public/favicon.svg`, `public/icons/favicon-32.png` | Potongan persegi kepala Luti'o dari ilustrasi pemilik (gambar penuh tidak terbaca pada 16–32 px) | Same as ilustrasi | Included |
| Gambar pratinjau tautan 1200×630 | `public/branding/og-preview.png` | Ilustrasi pemilik di tengah latar gelap polos, tepi memudar; `tools/make-brand-assets.mjs` | Same as ilustrasi | Included |
| Plant sprites (10 × 5 ekspresi) | `src/game/art/drawPlants.ts`, toolkit di `src/game/art/primitives.ts` (`cel`, `faceV2`) | Original procedural Canvas2D; Stage 09-V2: cel-shading (bayangan tegas, cahaya kiri-atas, rim light, garis tepi tebal), desain ulang 10 tanaman | Original (engyourbae) | Code-drawn; PNG override supported |
| Zombie sprites (12 × ekspresi/tahap armor) | `src/game/art/drawZombies.ts`, wajah `zface` di `src/game/art/primitives.ts` | Original procedural Canvas2D; Stage 09-V3: cel-shading (sama dengan tanaman V2), desain ulang 12 zombie, ekspresi eat/hurt/dead. Acuan gaya hanya uraian prompt; asset pack TIDAK dipakai/dikirim | Original (engyourbae) | Code-drawn; PNG override supported |
| Battlefield (lawn, porch, fence, path, sky) | `src/game/art/background.ts` | Original procedural; Stage 05C rewrite, rendered at devicePixelRatio | Original | Code-drawn |
| Game FX (Sun, seed, puff, cart, danger) | `src/game/art/gameFx.ts` | Original procedural; Stage 05C: bolder Sun & projectile | Original | Code-drawn; PNG override supported |
| HUD (wooden seed bar, shovel, buttons, progress) | `src/styles/play.css` | Original CSS + inline SVG icons | Original | Included |
| Audio | `public/audio/` | Hanya `manifest.json` (daftar kunci). Semua bunyi dibangkitkan dari kode (`sfx.ts`, `music.ts`); tidak ada berkas audio | Original (engyourbae) | Included; berkas MP3/OGG/WAV baru WAJIB dicatat per berkas di sini (dijaga `tests/asset-audit.test.ts`) |

Do not add an asset to production without recording its source and license. Dilarang meniru karakter, logo, atau aset game lain.

## Sistem aset PNG opsional (Stage 05C)
Letakkan PNG di `public/art/`. Saat build/dev, plugin Vite `virtual:art-list` memindai folder itu: file yang ada dipakai, yang tidak ada digambar dari kode (tanpa permintaan jaringan untuk file yang tidak ada). Gambar yang gagal dimuat otomatis jatuh kembali ke gambar kode.

**Standar sprite (PNG pengganti):** kanvas **256×256 px** (= kotak logis 128 × render 2×), PNG transparan, titik pijak (kaki) di **(128, 236)**. Zombie menghadap **kiri**; sejak Stage 09-V2 **tanaman menghadap kanan** (ke arah zombie). Ukuran tampil dihitung dari kotak batas gambar (bingkai per karakter, Stage 09-V1), bukan dari angka tetap; kode otomatis memperbesar bingkai bila figur melewati kotak 128.

**Stage 09-V2 — ekspresi tanaman.** Selain `plant-<id>.png` dan `plant-<id>-blink.png`, kode kini memakai `plant-<id>-happy.png` (menyerang/senang), `plant-<id>-scared.png` (terkena serangan), dan `plant-<id>-dead.png` (layu). Ketiganya **opsional**: bila tidak ada, dipakai `plant-<id>.png` (PNG lama tetap bisa dimuat); bila PNG sama sekali tidak ada, digambar dari kode.

### Tanaman — `plant-<id>.png` (normal) dan `plant-<id>-blink.png` (mata tertutup), 256×256
- `plant-suryasprout.png`, `plant-suryasprout-blink.png`
- `plant-barabiji.png`, `plant-barabiji-blink.png`
- `plant-pakuperisai.png`, `plant-pakuperisai-blink.png`
- `plant-embunmadu.png`, `plant-embunmadu-blink.png`
- `plant-akarjerat.png`, `plant-akarjerat-blink.png`
- `plant-petirpandan.png`, `plant-petirpandan-blink.png`
- `plant-meriamnangka.png`, `plant-meriamnangka-blink.png`
- `plant-kabutmelati.png`, `plant-kabutmelati-blink.png`
- `plant-rotanranger.png`, `plant-rotanranger-blink.png`
- `plant-lutio.png`, `plant-lutio-blink.png`

**Stage 09-V3 — ekspresi zombie.** Zombie tanpa armor kini juga memakai `zombie-<id>-eat.png` (menggigit/mengunyah) dan `zombie-<id>-hurt.png` (terkena serangan). Keduanya **opsional**: bila tidak ada, dipakai `zombie-<id>.png` (PNG lama tetap bisa dimuat). Zombie berarmor (Budi, Tono) tidak punya eat/hurt; mereka memakai tahap armor di bawah.

### Zombie — `zombie-<id>.png` dan `zombie-<id>-dead.png`, 256×256
- `zombie-abdul.png`, `zombie-abdul-dead.png`
- `zombie-udin.png`, `zombie-udin-dead.png`
- `zombie-budi.png`, `zombie-budi-dead.png`, `zombie-budi-crack1.png`, `zombie-budi-crack2.png`, `zombie-budi-bare.png` (tahap armor: retak, retak parah, lepas)
- `zombie-joko.png`, `zombie-joko-dead.png`
- `zombie-siti.png`, `zombie-siti-dead.png`
- `zombie-roni.png`, `zombie-roni-dead.png`
- `zombie-dedi.png`, `zombie-dedi-dead.png`
- `zombie-agus.png`, `zombie-agus-dead.png`
- `zombie-tono.png`, `zombie-tono-dead.png`, `zombie-tono-crack1.png`, `zombie-tono-crack2.png`, `zombie-tono-bare.png` (tahap armor: retak, retak parah, lepas)
- `zombie-pakrt.png`, `zombie-pakrt-dead.png`
- `zombie-bangjago.png`, `zombie-bangjago-dead.png`
- `zombie-boskampung.png`, `zombie-boskampung-dead.png`

### Efek — nama `fx-<nama>.png`
| File | Ukuran | Isi |
|---|---|---|
| `fx-sun.png` | 96×96 | Sun yang dikumpulkan |
| `fx-seed.png` | 48×28 | proyektil penembak (menghadap kanan) |
| `fx-puff.png` | 48×48 | partikel debu/benturan (putih lembut, di-tint kode) |
| `fx-cart.png` | 112×72 | gerobak pengaman |
| `fx-danger.png` | 40×40 | tanda bahaya lajur |
| `fx-cloud.png` / `fx-glow.png` / `fx-mist.png` / `fx-rain.png` / `fx-leaf.png` | 160×64 / 32×32 / 256×96 / 4×22 / 14×8 | cuaca & awan |

Pecahan armor (`part:budi`, `part:tono`) dan bayangan tanah selalu dari kode. Latar medan tidak memakai PNG (dihitung dari layout agar pas di semua ukuran layar).

## Stage 06
### Karakter Rumah Wak We (dekorasi) — nama `npc-<id>.png`, 256×256, potret setengah badan, dasar rata di ≈92% tinggi
| File | Karakter | Keterangan |
|---|---|---|
| `npc-wakwe.png` | Wak We — pemilik rumah (caping, kumis putih) | dipakai untuk semua ekspresi bila hanya ini yang ada |
| `npc-nia.png` | Nia — cucu (kuncir dua, baju merah muda) | idem |
| `npc-belang.png` | Belang — kucing belang jingga-putih | idem |
Ekspresi opsional: `npc-<id>-happy.png`, `npc-<id>-scared.png`, `npc-<id>-sad.png`. Sumber: gambar kode orisinal (`src/game/art/drawNpcs.ts`), tanpa aset pihak ketiga.
### Efek baru (selalu dari kode; dapat diganti PNG `fx-<nama>.png`)
`fx-ripple` 48×24 (riak hujan), `fx-cloudshadow` 160×64 (bayangan awan), `fx-fogveil` 256×8 (selubung kabut gradien horizontal).
### Audio
| Sumber | Lisensi |
|---|---|
| Efek suara prosedural (`src/game/audio/sfx.ts`: osilator + derau Web Audio, 9 efek) | Orisinal, dibuat dari kode proyek; tidak ada berkas audio, tidak ada pihak ketiga |
Musik latar: belum ada (Stage 07).
### Fixture uji (bukan aset game)
`tests/fixtures/art/plant-barabiji.png` (nyata, 256×256, gambar sederhana buatan skrip) dan `plant-rotanranger.png` (sengaja terpotong/rusak). Tidak dikirim ke `public/art/`.

## Stage 07
### Audio — musik latar
| Sumber | Lisensi |
|---|---|
| 7 loop musik prosedural (`src/game/audio/music.ts`: osilator Web Audio, pola dibangkitkan dari biji tetap; 6 tenang per lingkungan + 1 tegang untuk bos) | Orisinal, dibuat dari kode proyek; tanpa berkas audio, tanpa pihak ketiga |
Kunci audio (efek + musik) satu daftar: `public/audio/manifest.json` (dijaga `tests/music.test.ts`).


## Stage 09 Bagian B — audit kredit dan lisensi (2026-12-12)
Dijaga otomatis oleh `tests/asset-audit.test.ts`: setiap berkas di `public/` harus tercatat, tidak ada URL eksternal/font web/CDN di sumber, dependensi produksi harus berlisensi permisif dan tercatat, ukuran ikon PWA sesuai manifest.

### Perangkat lunak pihak ketiga yang ikut terkirim ke pemain
| Paket | Versi | Lisensi | Dipakai untuk |
|---|---|---|---|
| Phaser | 4.2.1 | MIT | Mesin render/game (di-bundle ke `assets/createGame-*.js`) |
| workbox-window | 7.4.1 | MIT | Pendaftaran service worker (dibawa `vite-plugin-pwa`) |
| workbox-core / -precaching / -routing | 7.4.1 | MIT | Isi `sw.js` hasil build (cache offline) |

Alat build/uji yang **tidak** terkirim ke pemain: Vite, TypeScript, Vitest, jsdom, Playwright, vite-plugin-pwa (semua berlisensi permisif; lihat `package-lock.json`). Bila lisensi paket diubah/ditambah, perbarui tabel ini.

### Aset non-kode
| Kategori | Status audit |
|---|---|
| Gambar karakter, zombie, latar, efek | Semua dibuat dari kode (Canvas2D); tidak ada berkas gambar pihak ketiga. `public/art/` tidak ada saat audit. PNG pengganti di masa depan wajib dicatat di sini |
| Audio | Semua prosedural (Web Audio); tidak ada berkas audio |
| Font | Tidak ada font web. UI memakai tumpukan font sistem (`--font-ui`); nama "Inter" hanya preferensi bila terpasang di perangkat |
| Ikon HUD (sekop, matahari, buku, suara) | SVG inline orisinal di CSS |
| Logo engyourbae | Diberikan pemilik; hanya dipakai untuk branding LvE. Logo asli tidak diubah; tampil di footer, menu judul, dan Kredit. Ikon PWA/favicon sejak setelah R6 diturunkan dari ilustrasi "Luti'o vs Everybody" milik pemilik |

### Yang BELUM bisa dipastikan oleh audit ini
- Kepemilikan/hak atas logo engyourbae dicatat sebagai "diberikan pemilik"; audit tidak bisa memverifikasi bukti hak cipta di luar pernyataan itu.
- Kemiripan tidak sengaja dengan karakter game lain tidak bisa diaudit otomatis; aturan `00-GLOBAL-RULES.md` (tidak meniru karakter/logo/aset game lain) tetap berlaku dan perlu ditinjau manusia.


## Stage 09-V — acuan gaya (Asset Pack)
- `Lutio_vs_Everybody_Asset_Pack.zip` = **acuan gaya saja**: lembar konsep beresolusi rendah berlatar buram, bukan sprite. **Tidak** ditaruh di `public/`, **tidak** dikirim ke pemain, dan tidak disalin piksel demi piksel.
- Semua gambar produksi (tanaman V2, dan seterusnya) **orisinal, dibuat dari kode** (Canvas2D). Identitas LvE (nama, peran, data) tidak diubah; desain tidak meniru karakter game lain.
- Catatan V2: pada sesi pengerjaan V2 berkas pack itu tidak ikut terlampir (hanya `lve-main.zip`), sehingga arah gaya diambil dari deskripsi di prompt (2D bervolume, cel-shading, garis tepi tebal gelap, rim light, material jelas, cahaya konsisten), bukan dari melihat lembar konsepnya.

### Stage 09-V4 — lingkungan, NPC, logo judul
- Pada sesi V4 `Lutio_vs_Everybody_Asset_Pack.zip` **terlampir dan dilihat** (lembar tile/lahan, environment/props, NPC, background, logo). Dipakai hanya sebagai **acuan arah gaya**: tile bervolume dengan tepi miring, pagar kayu berpaku, rumah batu-plester beratap genteng merah, sumur/lampu/kotak/semak berbunga, pencahayaan per waktu, NPC berproporsi konsisten. Tidak ada piksel pack yang disalin; pack **tidak** ada di `public/` dan tidak dikirim ke pemain.
- Semua gambar V4 orisinal dari kode Canvas2D/SVG: `src/game/art/scenery.ts` (props), `sky.ts` (langit/pencahayaan/lanskap), `background.ts` (papan), `scenes.ts` (judul, peta, thumbnail), `drawNpcs.ts` (NPC), `src/app/ui/titleLogo.ts` (logo judul SVG). Tanpa font web: logo memakai tumpukan font sistem dengan `textLength`.
- Logo judul baru **bukan** salinan logo pack (pack: kepala Luti'o mengintip di antara daun; V4: tunas daun + permata mahkota, pita "VS", tipografi sendiri). Logo engyourbae (`public/branding/engyourbae-logo-original.png`) tidak diubah.
- Tidak ada berkas baru di `public/`. Standar sprite NPC tidak berubah (128 logis, render 2×, bingkai otomatis); PNG pengganti `npc-<id>.png` tetap dimuat.

### Stage 09-V5 — UI, ikon, efek, item (2026-12-13)
- **Ikon** (`src/app/ui/icons.ts`): 25 ikon SVG inline orisinal (sun, sekop, buku, suara/senyap, jeda/main, gear, bintang menyala/redup, kunci, centang, rumah, ulang, lanjut, kembali, tutup, gerobak, zombie, koin, piala, daun, bantuan, bendera, simpan), digambar dari kode; dekoratif (`aria-hidden`), nama aksesibel tetap dari teks/label tombol. Menggantikan ikon data-URI CSS, karakter ★/☆ dan emoji 🔒.
- **Tema UI**: palet kayu + kertas sebagai token (`--c-paper*`, `--c-wood*`, `--c-leaf*`, `--c-win*`, `--c-lose*`, `--c-rose*`) di `tokens.css`; gaya di `styles/stage09v5.css`. Pasangan teks/latar diuji ≥ 4.5:1 di `tests/stage09v5-ui.test.ts`.
- **Efek** (`art/gameFx.ts`): tekstur kode baru: debu, kerlip, tetes, kelopak, pecahan, bintang, koin, es, tanda sembuh (partikel 48×48), ledakan, akar, tebasan, kabut (bentuk), sumpit RotanRanger; Sun, biji BaraBiji, riak dirombak. Efek berbentuk dikelola `views/FxShapes.ts` dengan slot tetap yang diambil dari jatah `burst` (bukan tambahan).
- **Asset Pack**: tetap acuan gaya saja; tidak ada berkas pack di `public/` atau dikirim ke pemain. Semua gambar V5 orisinal dari kode. Tidak ada PNG baru; sistem `public/art/` tidak berubah.
- **Pemeriksaan kemiripan V5**: ikon dan efek adalah bentuk generik (bintang, koin, kunci, gear, petir, ledakan bintang bergerigi, tetes). Sumpit RotanRanger (bambu runcing berbulu) dan biji bara BaraBiji (telur bara berekor api) berbeda dari proyektil "kacang polong" game lain. Tata letak HUD tidak diubah dari V1–V4.
