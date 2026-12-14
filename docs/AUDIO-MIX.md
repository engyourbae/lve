# Campuran suara (Stage 10 · R6)

Semua suara LvE dibangkitkan kode (Web Audio, tanpa berkas pihak ketiga). Angka di bawah **diukur**, bukan ditebak:
`e2e/stage10-r6-audio.spec.ts` merender mesin `SfxEngine`/`MusicEngine` asli di Chromium lewat `OfflineAudioContext` lalu mengukur dBFS.
Mengulang ukur dan menulis tabel: `LVE_WRITE_MIX=1 LVE_CHROME_EXE=<chrome> npx playwright test e2e/stage10-r6-audio.spec.ts --project=phone-844x350` → `docs/AUDIO-MIX-measured.md`.

## Rantai suara
`efek → gain per nada × SFX_TRIM → bus efek (utama × efek × 0,6) → pembatas lembut tanh → keluaran`
`musik → gain per suara × mix lagu → bus musik (utama × musik × 0,155) → keluaran`

## Nilai (sumber kebenaran: kode; berkas ini hanya dokumentasi)
| Nilai | Letak | Isi |
|---|---|---|
| Skala bus efek | `sfxGain` (sfx.ts) | 0,6 × utama × efek |
| Skala bus musik | `musicGain` (music.ts) | **0,155** × utama × musik (sebelumnya 0,22; ±3 dB lebih pelan agar efek terdengar) |
| Penyetelan per efek (dB) | `SFX_TRIM_DB` | place −0,7 · sun −1 · attack **+3,7** · hit **+4,2** · defeat **+4,4** · warning +1,8 · guard +3,4 · win 0 · lose 0 |
| Campuran lagu bos | `TRACKS.boss.mix` | lead 0,75 · bass 1,0 · pad 0,37 (sebelumnya 0,45/0,6/0,22; bos terukur 4 dB lebih pelan daripada lagu tenang) |
| Ducking jeda/dialog | `DUCK` | ×0,25 (−12 dB); semua dialog dalam permainan menjeda ronde, jadi otomatis meredam musik |
| Ducking fanfare/peringatan | `STINGER_DUCK`, `STINGER_MS` | ×0,5 (−6 dB) selama 1,7 dtk (gelombang besar) / 1,3 dtk (menang, kalah); pemanggilan berulang memperpanjang, tidak menumpuk |
| Pembatas | `softClipCurve` | tanh: ≈ linear di level normal, puncak mutlak < 0,77 (−2,3 dBFS) |
| Batas suara serentak | `MAX_VOICES` | 10 (jeda minimum antar-id sama: `SFX_MIN_GAP_MS`) |
| Volume dan senyap | Pengaturan | utama/musik/efek 0–100, tombol senyap menurunkan kedua bus ke 0 |

## Hasil ukur (master 80 · efek 80 · musik 70 = bawaan)
Sebelum penyetelan (baseline R6, RMS selama bunyi): efek terkeras −32,7 dBFS (kalah) vs terpelan −40,2 (kena) → **selisih 7,5 dB**; puncak tembakan −24,1 dan kena −27,2 dBFS, jadi terbenam di bawah puncak musik (−19,5). Lagu bos 4–5 dB di bawah lagu tenang.

Sesudah (hasil e2e; angka lengkap di `docs/AUDIO-MIX-measured.md`):
- RMS-bunyi efek: −32,7 … −36,4 dBFS (selisih 3,7 dB; efek sesekali −32,7 … −34,3 = 1,6 dB). Efek yang sering berulang (tembakan, kena) sengaja ≤ efek sesekali.
- Puncak efek: −23,1 … −15,2 dBFS.
- Musik: RMS 400 ms terkeras −36,5 … −37,9 dBFS untuk semua tujuh lagu (selisih ≤ 1,5 dB, bos termasuk), ≥ 4 dB di bawah efek sesekali.
- Stres: 3 putaran semua efek serentak pada utama 100 · efek 100 → puncak −7,8 dBFS (tanpa klip), 12 suara aktif.

## Ambang yang dijaga tes (`stage10-r6-audio.spec.ts`)
selisih RMS-bunyi semua efek ≤ 4,5 dB · efek sesekali ≤ 2 dB · puncak efek −30…−12 dBFS · musik antar-lagu ≤ 3 dB dan ≥ 2 dB di bawah efek sesekali · stres < −1 dBFS · ducking ×0,25 / ×0,5 / yang terkecil menang.

## Cara menyetel
Ubah `SFX_TRIM_DB` (efek), `mix` pada `TRACKS` (lagu), atau `0.155` pada `musicGain`; jalankan perintah ukur di atas; tes akan gagal bila keluar ambang. Perbarui tabel ini bila angka berubah.

## Keterbatasan
- Pengukuran memakai Chromium (SwiftShader tidak relevan untuk audio) dan keluaran digital mono; **speaker/earphone HP belum didengarkan** — kenyaringan subjektif perlu dicek pemilik (musik terlalu pelan/keras? ubah `0.155`).
- `public/audio/manifest.json` saat ini hanya daftar kunci yang dijaga tes; **pemuat berkas audio belum ada di kode** (semua suara tetap prosedural walau kunci diisi). `SFX_TRIM_DB` hanya berlaku untuk suara prosedural. Bila nanti berkas dipasang, normalkan ke RMS ≈ −33 dBFS (efek) dan ≈ −37 dBFS (musik) agar cocok dengan campuran ini.
- Ducking tidak dibedakan per dialog; semua dialog dalam permainan menjeda ronde, sedangkan layar di luar permainan (judul, peta) tidak memutar musik.
