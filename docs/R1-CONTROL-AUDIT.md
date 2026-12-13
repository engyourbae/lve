# R1 — Audit kontrol (otomatis)

Dibuat oleh `e2e/stage10-r1-controls.spec.ts` pada 844×350 (sentuh). 149 kontrol di 28 layar/dialog; **baris merah: 0**.
Kriteria: nama aksesibel; target sentuh ≥ 44px (aksi dialog tinggi ≥ 48px); tidak mati tanpa alasan (terkunci / tidak didukung sah); fokus keyboard terlihat (outline ≥ 2px atau bayangan).

| Layar | Elemen | Nama aksesibel | Fungsi | Ukuran (px) | Fokus | Hasil |
|---|---|---|---|---|---|---|
| Judul | `button.settings__trigger` | Pengaturan | membuka dialog | 157.5×44 | outline 3px + bayangan dalam (5.8:1) | OK |
| Judul | `button.btn.btn--primary` | Main · Adventure | tombol | 344.5×44.4 | outline 3px + bayangan dalam (15.3:1) | OK |
| Judul | `button.btn` | Survival | tombol | 344.5×44.4 | outline 3px + bayangan dalam (16.8:1) | OK |
| Judul | `button.btn` | Challenge | tombol | 344.5×44.4 | outline 3px + bayangan dalam (8.9:1) | OK |
| Judul | `button.btn` | Ensiklopedia | tombol | 344.5×44.4 | outline 3px + bayangan dalam (8.9:1) | OK |
| Judul | `button.btn` | Pemain Lokal | tombol | 344.5×44.4 | outline 3px + bayangan dalam (99:1) | OK |
| Judul | `button.btn` | Pengaturan | tombol | 344.5×44.4 | outline 3px + bayangan dalam (99:1) | OK |
| Judul | `button.btn` | Kredit | tombol | 344.5×44.4 | outline 3px + bayangan dalam (99:1) | OK |
| Dialog Pemain Lokal | `button.btn.btn--primary` | Tutup | aksi dialog | 508×48 | outline 3px + bayangan dalam (16.4:1) | OK |
| Dialog Ensiklopedia (progres baru) | `button.btn.btn--primary` | Tutup | aksi dialog | 508×48 | outline 3px + bayangan dalam (16.4:1) | OK |
| Pengaturan (panel) | `input` | Volume utama | slider | 312×88.8 | outline 3px + bayangan dalam (16.4:1) | OK |
| Pengaturan (panel) | `input` | Volume musik | slider | 312×88.8 | outline 3px + bayangan dalam (16.4:1) | OK |
| Pengaturan (panel) | `input` | Volume efek | slider | 312×88.8 | outline 3px + bayangan dalam (8.9:1) | OK |
| Pengaturan (panel) | `input` | Kurangi gerakan | sakelar | 312×44 | outline 3px + bayangan dalam (99:1) | OK |
| Pengaturan (panel) | `input` | Getar layar | sakelar | 312×44 | outline 3px + bayangan dalam (99:1) | OK |
| Pengaturan (panel) | `input` | Bisukan suara | sakelar | 312×44 | outline 3px + bayangan dalam (99:1) | OK |
| Pengaturan (panel) | `button.btn` | Nyalakan/matikan | tombol | 182.9×44.4 | outline 3px + bayangan dalam (99:1) | OK |
| Pengaturan (panel) | `select` | Bahasa | pilih nilai | 223×44 | outline 3px + bayangan dalam (99:1) | OK |
| Pengaturan (panel) | `button.btn` | Ekspor | tombol | 93.3×44.4 | outline 3px + bayangan dalam (99:1) | OK |
| Pengaturan (panel) | `button.btn` | Impor | tombol | 84.2×44.4 | outline 3px + bayangan dalam (99:1) | OK |
| Pengaturan (panel) | `button.btn.btn--danger` | Reset progres | tombol | 148.1×44.4 | outline 3px + bayangan dalam (99:1) | OK |
| Pengaturan (panel) | `button.btn.settings__close` | Tutup | tombol | 84.3×44.4 | outline 3px + bayangan dalam (99:1) | OK |
| Dialog Ekspor | `textarea.save-text` | Teks progres untuk disalin | isian teks | 508×93.6 | outline 3px + bayangan dalam (16.4:1) | OK |
| Dialog Ekspor | `button.btn.btn--primary` | Salin teks | aksi dialog | 265.3×48 | outline 3px + bayangan dalam (14.1:1) | OK |
| Dialog Ekspor | `button.btn.btn--ghost` | Tutup | aksi dialog | 234.7×48 | outline 3px + bayangan dalam (15:1) | OK |
| Dialog Impor | `textarea.save-text` | Tempel teks progres | isian teks | 508×93.6 | outline 3px + bayangan dalam (16.4:1) | OK |
| Dialog Impor | `button.btn.btn--ghost` | Batal | aksi dialog | 247×48 | outline 3px + bayangan dalam (14.1:1) | OK |
| Dialog Impor | `button.btn.btn--primary` | Impor | aksi dialog | 253×48 | outline 3px + bayangan dalam (14.1:1) | OK |
| Dialog Reset progres | `button.btn.btn--ghost` | Batal | aksi dialog | 198.9×48 | outline 3px + bayangan dalam (14.1:1) | OK |
| Dialog Reset progres | `button.btn.btn--danger` | Ya, hapus progres | aksi dialog | 301.1×48 | outline 3px + bayangan dalam (14.1:1) | OK |
| Kredit | `button.settings__trigger` | Pengaturan | membuka dialog | 157.5×44 | outline 3px + bayangan dalam (5.8:1) | OK |
| Kredit | `button.btn` | ← Kembali | tombol | 121.2×48 | outline 3px + bayangan dalam (12.7:1) | OK |
| Peta level (progres baru, banyak terkunci) | `button.settings__trigger` | Pengaturan | membuka dialog | 157.5×44 | outline 3px + bayangan dalam (5.8:1) | OK |
| Peta level (progres baru, banyak terkunci) | `button.btn` | ← Menu | tombol | 101.8×48 | outline 3px + bayangan dalam (13.6:1) | OK |
| Peta level (progres baru, banyak terkunci) | `button.stage-card.stage-card--open` | Level 1-1 Pagi Pertama, Halaman Rumah Wak We. Terbuka, baru | pilih kartu/level | 172×138 | outline 3px + bayangan dalam (16.9:1) | OK |
| Peta level (progres baru, banyak terkunci) | `button.stage-card.stage-card--locked` | Level 1-2 Sore yang Santai, Kebun Belakang. Terkunci | pilih kartu/level | 172×138 | n/a | OK |
| Peta level (progres baru, banyak terkunci) | `button.stage-card.stage-card--locked` | Level 1-3 Tanah Basah, Area Tanah Basah. Terkunci | pilih kartu/level | 172×138 | n/a | OK |
| Peta level (progres baru, banyak terkunci) | `button.stage-card.stage-card--locked` | Level 1-4 Malam Berkunang, Halaman Malam. Terkunci | pilih kartu/level | 172×138 | n/a | OK |
| Peta level (progres baru, banyak terkunci) | `button.stage-card.stage-card--locked` | Level 1-5 Kabut Pagi, Kebun Berkabut. Terkunci | pilih kartu/level | 172×138 | n/a | OK |
| Peta level (progres baru, banyak terkunci) | `button.stage-card.stage-card--locked` | Level 1-6 Hujan Deras, Area Hujan. Terkunci | pilih kartu/level | 172×138 | n/a | OK |
| Peta level (progres baru, banyak terkunci) | `button.stage-card.stage-card--locked` | Level 1-7 Arena Bos Kampung, Arena Bos Kampung. Terkunci | pilih kartu/level | 172×138 | n/a | OK |
| Peta level (progres baru, banyak terkunci) | `button.stage-card.stage-card--locked` | Level 2-1 Malam yang Panjang, Halaman Malam. Terkunci | pilih kartu/level | 172×138 | n/a | OK |
| Peta level (progres baru, banyak terkunci) | `button.stage-card.stage-card--locked` | Level 2-2 Hujan Datang Lebih Awal, Area Hujan. Terkunci | pilih kartu/level | 172×138 | n/a | OK |
| Peta level (progres baru, banyak terkunci) | `button.stage-card.stage-card--locked` | Level 2-3 Sore Berbahaya, Kebun Belakang. Terkunci | pilih kartu/level | 172×138 | n/a | OK |
| Peta level (progres baru, banyak terkunci) | `button.stage-card.stage-card--locked` | Level 2-4 Kabut Tebal, Kebun Berkabut. Terkunci | pilih kartu/level | 172×138 | n/a | OK |
| Peta level (progres baru, banyak terkunci) | `button.stage-card.stage-card--locked` | Level 2-5 Tanah Licin, Area Tanah Basah. Terkunci | pilih kartu/level | 172×138 | n/a | OK |
| Peta level (progres baru, banyak terkunci) | `button.stage-card.stage-card--locked` | Level 2-6 Siang Terik, Pak RT Datang, Halaman Rumah Wak We.  | pilih kartu/level | 172×138 | n/a | OK |
| Peta level (progres baru, banyak terkunci) | `button.stage-card.stage-card--locked` | Level 2-7 Bos Kampung Kembali, Arena Bos Kampung. Terkunci | pilih kartu/level | 172×138 | n/a | OK |
| Dialog Briefing | `button.btn.btn--ghost` | Batal | aksi dialog | 230.1×48 | outline 3px + bayangan dalam (14.1:1) | OK |
| Dialog Briefing | `button.btn.btn--primary` | Pilih kartu | aksi dialog | 269.9×48 | outline 3px + bayangan dalam (18.5:1) | OK |
| Pilih kartu | `button.settings__trigger` | Pengaturan | membuka dialog | 157.5×44 | outline 3px + bayangan dalam (5.8:1) | OK |
| Pilih kartu | `button.btn` | ← Peta | tombol | 92.3×48 | outline 3px + bayangan dalam (12.7:1) | OK |
| Pilih kartu | `button.pick.is-picked` | SuryaSprout, 50 Sun. Menghasilkan Sun | pilih kartu/level | 97.3×78.7 | outline 3px + bayangan dalam (13.3:1) | OK |
| Pilih kartu | `button.pick.is-picked` | BaraBiji, 100 Sun. Penyerang cepat | pilih kartu/level | 97.3×78.7 | outline 3px + bayangan dalam (12.7:1) | OK |
| Pilih kartu | `button.pick.is-picked` | PakuPerisai, 50 Sun. Penahan serangan | pilih kartu/level | 97.3×78.7 | outline 3px + bayangan dalam (13.1:1) | OK |
| Pilih kartu | `button.btn.btn--primary` | Mulai | tombol | 140×48 | outline 3px + bayangan dalam (17.1:1) | OK |
| Dialog Kenalan Dulu | `button.btn.btn--ghost` | Lewati | aksi dialog | 160.9×48 | outline 3px + bayangan dalam (14.1:1) | OK |
| Dialog Kenalan Dulu | `button.btn` | Kembali | aksi dialog | 173.1×48 | outline 3px + bayangan dalam (14.1:1) | OK |
| Dialog Kenalan Dulu | `button.btn.btn--primary` | Lanjut | aksi dialog | 158×48 | outline 3px + bayangan dalam (14.1:1) | OK |
| Survival (progres baru) | `button.settings__trigger` | Pengaturan | membuka dialog | 157.5×44 | outline 3px + bayangan dalam (5.8:1) | OK |
| Survival (progres baru) | `button.btn` | ← Menu | tombol | 101.8×48 | outline 3px + bayangan dalam (12.7:1) | OK |
| Survival (progres baru) | `button.stage-card.stage-card--open` | Survival Halaman Rumah Wak We. Belum ada rekor | pilih kartu/level | 172×184 | outline 3px + bayangan dalam (13.5:1) | OK |
| Survival (progres baru) | `button.stage-card.stage-card--locked` | Survival Kebun Belakang. Terkunci. Buka dengan menyelesaikan | pilih kartu/level | 172×184 | n/a | OK |
| Survival (progres baru) | `button.stage-card.stage-card--locked` | Survival Area Tanah Basah. Terkunci. Buka dengan menyelesaik | pilih kartu/level | 172×184 | n/a | OK |
| Survival (progres baru) | `button.stage-card.stage-card--locked` | Survival Halaman Malam. Terkunci. Buka dengan menyelesaikan  | pilih kartu/level | 172×184 | n/a | OK |
| Survival (progres baru) | `button.stage-card.stage-card--locked` | Survival Kebun Berkabut. Terkunci. Buka dengan menyelesaikan | pilih kartu/level | 172×184 | n/a | OK |
| Survival (progres baru) | `button.stage-card.stage-card--locked` | Survival Area Hujan. Terkunci. Buka dengan menyelesaikan lev | pilih kartu/level | 172×184 | n/a | OK |
| Survival (progres baru) | `button.stage-card.stage-card--locked` | Survival Arena Bos Kampung. Terkunci. Buka dengan menyelesai | pilih kartu/level | 172×184 | n/a | OK |
| Challenge (terkunci) | `button.settings__trigger` | Pengaturan | membuka dialog | 157.5×44 | outline 3px + bayangan dalam (5.8:1) | OK |
| Challenge (terkunci) | `button.btn` | ← Menu | tombol | 101.8×48 | outline 3px + bayangan dalam (13.7:1) | OK |
| Challenge (terkunci) | `button.stage-card.stage-card--locked` | Tantangan 1 Kartu Terkunci, Halaman Rumah Wak We. Terkunci.  | pilih kartu/level | 172×184 | n/a | OK |
| Challenge (terkunci) | `button.stage-card.stage-card--locked` | Tantangan 2 Langit Mendung, Kebun Belakang. Terkunci. Selesa | pilih kartu/level | 172×184 | n/a | OK |
| Challenge (terkunci) | `button.stage-card.stage-card--locked` | Tantangan 3 Hanya Abdul, Halaman Rumah Wak We. Terkunci. Sel | pilih kartu/level | 172×184 | n/a | OK |
| Challenge (terkunci) | `button.stage-card.stage-card--locked` | Tantangan 4 Pasukan Berbaja, Area Tanah Basah. Terkunci. Sel | pilih kartu/level | 172×184 | n/a | OK |
| Challenge (terkunci) | `button.stage-card.stage-card--locked` | Tantangan 5 Modal Cekak, Kebun Belakang. Terkunci. Selesaika | pilih kartu/level | 172×184 | n/a | OK |
| Challenge (terkunci) | `button.stage-card.stage-card--locked` | Tantangan 6 Serbuan Kilat, Kebun Berkabut. Terkunci. Selesai | pilih kartu/level | 172×184 | n/a | OK |
| Challenge (terkunci) | `button.stage-card.stage-card--locked` | Tantangan 7 Malam Tanpa Cahaya, Halaman Malam. Terkunci. Sel | pilih kartu/level | 172×184 | n/a | OK |
| Challenge (terkunci) | `button.stage-card.stage-card--locked` | Tantangan 8 Hujan Petir, Area Hujan. Terkunci. Selesaikan se | pilih kartu/level | 172×184 | n/a | OK |
| Challenge (terkunci) | `button.stage-card.stage-card--locked` | Tantangan 9 Raksasa Kampung, Arena Bos Kampung. Terkunci. Se | pilih kartu/level | 172×184 | n/a | OK |
| Challenge (terkunci) | `button.stage-card.stage-card--locked` | Tantangan 10 Duel Luti'o, Halaman Rumah Wak We. Terkunci. Se | pilih kartu/level | 172×184 | n/a | OK |
| Survival (bab 2 terbuka) | `button.settings__trigger` | Pengaturan | membuka dialog | 157.5×44 | outline 3px + bayangan dalam (5.8:1) | OK |
| Survival (bab 2 terbuka) | `button.btn` | ← Menu | tombol | 101.8×48 | outline 3px + bayangan dalam (12.7:1) | OK |
| Survival (bab 2 terbuka) | `button.stage-card.stage-card--open` | Survival Halaman Rumah Wak We. Belum ada rekor | pilih kartu/level | 172×184 | outline 3px + bayangan dalam (13:1) | OK |
| Survival (bab 2 terbuka) | `button.stage-card.stage-card--open` | Survival Kebun Belakang. Belum ada rekor | pilih kartu/level | 172×184 | outline 3px + bayangan dalam (13.1:1) | OK |
| Survival (bab 2 terbuka) | `button.stage-card.stage-card--open` | Survival Area Tanah Basah. Belum ada rekor | pilih kartu/level | 172×184 | outline 3px + bayangan dalam (14.9:1) | OK |
| Survival (bab 2 terbuka) | `button.stage-card.stage-card--open` | Survival Halaman Malam. Belum ada rekor | pilih kartu/level | 172×184 | outline 3px + bayangan dalam (16.7:1) | OK |
| Survival (bab 2 terbuka) | `button.stage-card.stage-card--open` | Survival Kebun Berkabut. Belum ada rekor | pilih kartu/level | 172×184 | outline 3px + bayangan dalam (17.1:1) | OK |
| Survival (bab 2 terbuka) | `button.stage-card.stage-card--open` | Survival Area Hujan. Belum ada rekor | pilih kartu/level | 172×184 | outline 3px + bayangan dalam (99:1) | OK |
| Survival (bab 2 terbuka) | `button.stage-card.stage-card--open` | Survival Arena Bos Kampung. Belum ada rekor | pilih kartu/level | 172×184 | outline 3px + bayangan dalam (99:1) | OK |
| Challenge (terbuka) | `button.settings__trigger` | Pengaturan | membuka dialog | 157.5×44 | outline 3px + bayangan dalam (5.8:1) | OK |
| Challenge (terbuka) | `button.btn` | ← Menu | tombol | 101.8×48 | outline 3px + bayangan dalam (12.7:1) | OK |
| Challenge (terbuka) | `button.stage-card.stage-card--open` | Tantangan 1 Kartu Terkunci, Halaman Rumah Wak We. Terbuka | pilih kartu/level | 172×184 | outline 3px + bayangan dalam (13.5:1) | OK |
| Challenge (terbuka) | `button.stage-card.stage-card--locked` | Tantangan 2 Langit Mendung, Kebun Belakang. Terkunci. Selesa | pilih kartu/level | 172×184 | n/a | OK |
| Challenge (terbuka) | `button.stage-card.stage-card--locked` | Tantangan 3 Hanya Abdul, Halaman Rumah Wak We. Terkunci. Sel | pilih kartu/level | 172×184 | n/a | OK |
| Challenge (terbuka) | `button.stage-card.stage-card--locked` | Tantangan 4 Pasukan Berbaja, Area Tanah Basah. Terkunci. Sel | pilih kartu/level | 172×184 | n/a | OK |
| Challenge (terbuka) | `button.stage-card.stage-card--locked` | Tantangan 5 Modal Cekak, Kebun Belakang. Terkunci. Selesaika | pilih kartu/level | 172×184 | n/a | OK |
| Challenge (terbuka) | `button.stage-card.stage-card--locked` | Tantangan 6 Serbuan Kilat, Kebun Berkabut. Terkunci. Selesai | pilih kartu/level | 172×184 | n/a | OK |
| Challenge (terbuka) | `button.stage-card.stage-card--locked` | Tantangan 7 Malam Tanpa Cahaya, Halaman Malam. Terkunci. Sel | pilih kartu/level | 172×184 | n/a | OK |
| Challenge (terbuka) | `button.stage-card.stage-card--locked` | Tantangan 8 Hujan Petir, Area Hujan. Terkunci. Selesaikan ta | pilih kartu/level | 172×184 | n/a | OK |
| Challenge (terbuka) | `button.stage-card.stage-card--locked` | Tantangan 9 Raksasa Kampung, Arena Bos Kampung. Terkunci. Se | pilih kartu/level | 172×184 | n/a | OK |
| Challenge (terbuka) | `button.stage-card.stage-card--locked` | Tantangan 10 Duel Luti'o, Halaman Rumah Wak We. Terkunci. Se | pilih kartu/level | 172×184 | n/a | OK |
| Dialog Briefing Challenge | `button.btn.btn--ghost` | Batal | aksi dialog | 227.6×48 | outline 3px + bayangan dalam (14.1:1) | OK |
| Dialog Briefing Challenge | `button.btn.btn--primary` | Lihat kartu | aksi dialog | 272.4×48 | outline 3px + bayangan dalam (15:1) | OK |
| Peta level (bab 1 selesai, bab 2 terbuka) | `button.settings__trigger` | Pengaturan | membuka dialog | 157.5×44 | outline 3px + bayangan dalam (5.8:1) | OK |
| Peta level (bab 1 selesai, bab 2 terbuka) | `button.btn` | ← Menu | tombol | 101.8×48 | outline 3px + bayangan dalam (13.6:1) | OK |
| Peta level (bab 1 selesai, bab 2 terbuka) | `button.stage-card.stage-card--done` | Level 1-1 Pagi Pertama, Halaman Rumah Wak We. Selesai, 3 bin | pilih kartu/level | 172×138 | outline 3px + bayangan dalam (99:1) | OK |
| Peta level (bab 1 selesai, bab 2 terbuka) | `button.stage-card.stage-card--done` | Level 1-2 Sore yang Santai, Kebun Belakang. Selesai, 3 binta | pilih kartu/level | 172×138 | outline 3px + bayangan dalam (99:1) | OK |
| Peta level (bab 1 selesai, bab 2 terbuka) | `button.stage-card.stage-card--done` | Level 1-3 Tanah Basah, Area Tanah Basah. Selesai, 3 bintang | pilih kartu/level | 172×138 | outline 3px + bayangan dalam (99:1) | OK |
| Peta level (bab 1 selesai, bab 2 terbuka) | `button.stage-card.stage-card--done` | Level 1-4 Malam Berkunang, Halaman Malam. Selesai, 3 bintang | pilih kartu/level | 172×138 | outline 3px + bayangan dalam (99:1) | OK |
| Peta level (bab 1 selesai, bab 2 terbuka) | `button.stage-card.stage-card--done` | Level 1-5 Kabut Pagi, Kebun Berkabut. Selesai, 3 bintang | pilih kartu/level | 172×138 | outline 3px + bayangan dalam (99:1) | OK |
| Peta level (bab 1 selesai, bab 2 terbuka) | `button.stage-card.stage-card--done` | Level 1-6 Hujan Deras, Area Hujan. Selesai, 3 bintang | pilih kartu/level | 172×138 | outline 3px + bayangan dalam (99:1) | OK |
| Peta level (bab 1 selesai, bab 2 terbuka) | `button.stage-card.stage-card--done` | Level 1-7 Arena Bos Kampung, Arena Bos Kampung. Selesai, 3 b | pilih kartu/level | 172×138 | outline 3px + bayangan dalam (99:1) | OK |
| Peta level (bab 1 selesai, bab 2 terbuka) | `button.stage-card.stage-card--done` | Level 2-1 Malam yang Panjang, Halaman Malam. Selesai, 2 bint | pilih kartu/level | 172×138 | outline 3px + bayangan dalam (99:1) | OK |
| Peta level (bab 1 selesai, bab 2 terbuka) | `button.stage-card.stage-card--done` | Level 2-2 Hujan Datang Lebih Awal, Area Hujan. Selesai, 2 bi | pilih kartu/level | 172×138 | outline 3px + bayangan dalam (99:1) | OK |
| Peta level (bab 1 selesai, bab 2 terbuka) | `button.stage-card.stage-card--done` | Level 2-3 Sore Berbahaya, Kebun Belakang. Selesai, 2 bintang | pilih kartu/level | 172×138 | outline 3px + bayangan dalam (15.8:1) | OK |
| Peta level (bab 1 selesai, bab 2 terbuka) | `button.stage-card.stage-card--done` | Level 2-4 Kabut Tebal, Kebun Berkabut. Selesai, 2 bintang | pilih kartu/level | 172×138 | outline 3px + bayangan dalam (15.4:1) | OK |
| Peta level (bab 1 selesai, bab 2 terbuka) | `button.stage-card.stage-card--done` | Level 2-5 Tanah Licin, Area Tanah Basah. Selesai, 2 bintang | pilih kartu/level | 172×138 | outline 3px + bayangan dalam (15.5:1) | OK |
| Peta level (bab 1 selesai, bab 2 terbuka) | `button.stage-card.stage-card--done` | Level 2-6 Siang Terik, Pak RT Datang, Halaman Rumah Wak We.  | pilih kartu/level | 172×138 | outline 3px + bayangan dalam (15.6:1) | OK |
| Peta level (bab 1 selesai, bab 2 terbuka) | `button.stage-card.stage-card--open` | Level 2-7 Bos Kampung Kembali, Arena Bos Kampung. Terbuka | pilih kartu/level | 172×138 | outline 3px + bayangan dalam (15.6:1) | OK |
| Dialog Cara Bermain | `button.btn.btn--ghost` | Lewati | aksi dialog | 160.9×48 | outline 3px + bayangan dalam (14.1:1) | OK |
| Dialog Cara Bermain | `button.btn` | Kembali | aksi dialog | 173.1×48 | outline 3px + bayangan dalam (14.1:1) | OK |
| Dialog Cara Bermain | `button.btn.btn--primary` | Lanjut | aksi dialog | 158×48 | outline 3px + bayangan dalam (14.1:1) | OK |
| Main (HUD) | `button.card` | SuryaSprout, Ekonomi, 50 Sun | tombol | 44×47 | outline 3px + bayangan dalam (5.3:1) | OK |
| Main (HUD) | `button.card` | BaraBiji, Penyerang, 100 Sun | tombol | 44×47 | outline 3px + bayangan dalam (5.3:1) | OK |
| Main (HUD) | `button.btn.shovel` | Cabut (X) | tombol | 50×47 | outline 3px + bayangan dalam (5.3:1) | OK |
| Main (HUD) | `button.btn.btn--tool` | Ambil Sun (S) | tombol | 48×44 | outline 3px + bayangan dalam (5:1) | OK |
| Main (HUD) | `button.btn.btn--tool` | Ensiklopedia | tombol | 48×44 | outline 3px + bayangan dalam (5.1:1) | OK |
| Main (HUD) | `button.btn.btn--tool` | Bisukan suara | tombol | 48×44 | outline 3px + bayangan dalam (6.3:1) | OK |
| Main (HUD) | `button.btn.hud__pause` | Jeda permainan | tombol | 89.1×44 | outline 3px + bayangan dalam (8.8:1) | OK |
| Dialog Jeda | `button.btn.btn--danger` | Keluar ke menu | aksi dialog | 206.6×48 | outline 3px + bayangan dalam (14.1:1) | OK |
| Dialog Jeda | `button.btn` | Ulangi | aksi dialog | 134.9×48 | outline 3px + bayangan dalam (14.1:1) | OK |
| Dialog Jeda | `button.btn` | Bantuan | aksi dialog | 150.5×48 | outline 3px + bayangan dalam (14.1:1) | OK |
| Dialog Jeda | `button.btn` | Pengaturan | aksi dialog | 271.3×48 | outline 3px + bayangan dalam (14.1:1) | OK |
| Dialog Jeda | `button.btn.btn--primary` | Lanjut | aksi dialog | 228.8×48 | outline 3px + bayangan dalam (14.1:1) | OK |
| Dialog Konfirmasi ulang | `button.btn.btn--ghost` | Batal | aksi dialog | 244.8×48 | outline 3px + bayangan dalam (14.1:1) | OK |
| Dialog Konfirmasi ulang | `button.btn.btn--primary` | Ulangi | aksi dialog | 255.2×48 | outline 3px + bayangan dalam (14.1:1) | OK |
| Dialog Konfirmasi keluar | `button.btn.btn--ghost` | Batal | aksi dialog | 244.3×48 | outline 3px + bayangan dalam (14.1:1) | OK |
| Dialog Konfirmasi keluar | `button.btn.btn--danger` | Keluar | aksi dialog | 255.7×48 | outline 3px + bayangan dalam (14.1:1) | OK |
| Dialog Bantuan (Cara Bermain dari Jeda) | `button.btn.btn--ghost` | Lewati | aksi dialog | 160.9×48 | outline 3px + bayangan dalam (14.1:1) | OK |
| Dialog Bantuan (Cara Bermain dari Jeda) | `button.btn` | Kembali | aksi dialog | 173.1×48 | outline 3px + bayangan dalam (14.1:1) | OK |
| Dialog Bantuan (Cara Bermain dari Jeda) | `button.btn.btn--primary` | Lanjut | aksi dialog | 158×48 | outline 3px + bayangan dalam (14.1:1) | OK |
| Hasil menang | `button.btn.btn--ghost` | Menu | aksi dialog | 225.3×48 | outline 3px + bayangan dalam (14.1:1) | OK |
| Hasil menang | `button.btn.btn--ghost` | Ulangi | aksi dialog | 225.3×48 | outline 3px + bayangan dalam (14.1:1) | OK |
| Hasil menang | `button.btn.btn--primary` | Level berikutnya | aksi dialog | 225.3×48 | outline 3px + bayangan dalam (17.7:1) | OK |
| Hasil kalah | `button.btn.btn--ghost` | Menu | aksi dialog | 344×48 | outline 3px + bayangan dalam (14.1:1) | OK |
| Hasil kalah | `button.btn.btn--primary` | Ulangi | aksi dialog | 344×48 | outline 3px + bayangan dalam (18.5:1) | OK |
| Hasil Survival (kalah) | `button.btn.btn--ghost` | Menu | aksi dialog | 344×48 | outline 3px + bayangan dalam (14.1:1) | OK |
| Hasil Survival (kalah) | `button.btn.btn--primary` | Ulangi | aksi dialog | 344×48 | outline 3px + bayangan dalam (18.5:1) | OK |
| Overlay putar perangkat (360×800) | `div.rotate` | Putar HP-mu ke mode lanskap | pesan (tanpa kontrol) | 0×0 | n/a | OK |
