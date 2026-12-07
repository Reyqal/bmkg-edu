# PRODUCT REQUIREMENTS DOCUMENT (PRD)

**Nama Produk:** BMKG Edu (Platform Edukasi Interaktif, Simulasi Cuaca, & Analitik Literasi Meteorologi)  
**Instansi Percontohan (*Pilot Project*):** Stasiun Meteorologi Kelas I Mutiara SIS Al-Jufri Palu (BMKG) — *Arsitektur Multi-Stasiun (Scalable)*  
**Versi Dokumen:** 3.0 (Final — *Static Instrument Data, Cross-Platform Quiz, AI Question Generator, & BI Star Schema*)  
**Target Akademik:** Konversi 5 Mata Kuliah Magang (Pemrograman Mobile, Transformasi Digital, Kecerdasan Bisnis, Penjaminan Mutu Sistem Informasi, dan Audit Sistem Informasi)

---

## 1. Latar Belakang & Tujuan Produk

### 1.1 Permasalahan di Lapangan
1. **Pemanduan Kunjungan yang Berulang & Keterbatasan Akses Jarak Jauh:** Saat menerima kunjungan edukasi dari sekolah, kampus, maupun masyarakat umum, petugas *Observer* atau Tim *DATIN* harus menjelaskan fungsi instrumen meteorologi secara lisan dan berulang-ulang, sementara pengunjung tidak dapat menyentuh sensor secara langsung demi menjaga akurasi pengamatan. Selain itu, pelajar di luar kota yang belum sempat berkunjung ke stasiun belum memiliki media simulasi lapangan yang interaktif.
2. **Hambatan Teknis saat Sosialisasi Sekolah (*BMKG Goes to School*):** Meminta siswa mengunduh aplikasi (`.apk`) secara serentak di tengah sesi kelas memakan waktu dan terkendala kuota/memori perangkat. Sebaliknya, pelajar yang sudah menginstal aplikasi *mobile* juga membutuhkan akses langsung untuk mengikuti sesi kuis kelas.
3. **Beban Pembuatan Materi Evaluasi & Ketiadaan Analitik Literasi:** Pemateri BMKG memerlukan cara cepat untuk menyusun soal kuis dari bahan presentasi sosialisasi (`PPTX`/`PDF`/`DOCX`), serta stasiun belum memiliki *dashboard* analitik untuk memetakan tingkat pemahaman publik terhadap instrumen dan fenomena cuaca lokal.

### 1.2 Solusi & Arsitektur Ekosistem
Membangun ekosistem pembelajaran dan analitik terpadu bernama **BMKG Edu** berbasis **satu backend terpusat (Supabase/PostgreSQL)** dengan konsep *"Build for One, Ready for Many"* (dapat diterapkan di Stamet Palu maupun dikembangkan ke UPT/stasiun BMKG lainnya):
* **Aplikasi Mobile Android (Flutter):** Mendukung pembelajaran mandiri jarak jauh maupun saat berada di lokasi melalui **Game Tur Virtual Taman Alat Isometrik** (data alat bersifat statis agar 100% *offline-ready*), pemindaian QR Code fisik taman alat, simulator keputusan cuaca lokal, serta **akses langsung ke Sesi Kuis Kelas** melalui *Room Code* atau *Scan QR*.
* **Aplikasi Web (Next.js / React):** Menyediakan akses kuis instan lewat *browser* (tanpa instalasi) bagi siswa di kelas, serta **Panel Petugas BMKG** dengan 3 menu utama yang ringkas: **Dashboard BI**, **Sesi Kuis**, dan **Paket Soal** (dilengkapi fitur **Generate Soal Otomatis dengan AI** dari dokumen PDF/PPTX/DOCX).

---

## 2. Pemetaan Konversi 5 Mata Kuliah

| Mata Kuliah | Fokus Implementasi dalam Sistem | Luaran (*Deliverable*) |
| :--- | :--- | :--- |
| **1. Pemrograman Mobile** | Aplikasi Android Flutter dengan kanvas *game* isometrik (*pan & zoom*, animasi *sprite*, *Text-to-Speech* Audio Guide), pemindai QR Code (alat & sesi kuis), integrasi kuis *real-time*, dan penyimpanan lokal (*offline-first*). | Aplikasi Android (`.apk`) & *Source Code*. |
| **2. Transformasi Digital** | Digitalisasi layanan edukasi publik dari pemanduan manual menjadi tur virtual mandiri, serta otomasi penyusunan bank soal evaluasi sosialisasi menggunakan **AI Document-to-Quiz Generator** dari file presentasi pemateri. | Dokumen Analisis Proses Bisnis (*As-Is* vs *To-Be*). |
| **3. Kecerdasan Bisnis (BI)** | Perancangan proses ETL dari log kuis lintas platform (Mobile & Web) dan log eksplorasi alat ke dalam *Data Warehouse* (*Star Schema*), serta visualisasi *drill-down* analisis kesenjangan literasi (*Knowledge Gap*). | Skema *Data Warehouse* & *Web Dashboard BI* interaktif. |
| **4. Penjaminan Mutu SI** | Pengujian fungsional (*Black-Box Testing*) untuk alur tur virtual, generator soal AI, dan sinkronisasi kuis *real-time*, serta evaluasi kegunaan menggunakan *System Usability Scale* (SUS). | Dokumen *Test Plan*, *Test Case*, & Laporan Evaluasi SUS. |
| **5. Audit Sistem Informasi** | Penerapan kontrol akses berbasis peran (*RBAC*), alur verifikasi soal (`Draft` hasil AI $\rightarrow$ `Terbit`), pencatatan *Audit Log* perubahan paket soal & sesi kuis, serta minimisasi data pribadi pelajar mengacu pada **COBIT 2019**. | Laporan Audit Tata Kelola & Keamanan Informasi. |

---

## 3. Sistem Desain Visual & Tipografi (*Design System*)
Seluruh antarmuka Mobile maupun Web mengacu pada identitas visual hangat dan ramah pelajar yang telah dirancang di Figma/Stitch:
* **Gaya Visual:** *Cozy Pastel Hand-Drawn* (terinspirasi dari *game Cats & Soup*), *full-bleed* tanpa bingkai hitam (*letterbox*) di tepi layar.
* **Palet Warna:**
  * Latar Utama / Kartu: Krem Hangat (`#FFFDF7`) dan Krem Lembut (`#F7F1E5`).
  * Garis Tepi (*Border*) & Teks Utama: Cokelat Tua Hangat (`#5C4B3B`).
  * Aksen Utama (Tombol Aksi / Progres): Hijau Pastel (`#74A868`) dan Biru Langit Lembut (`#E3F1FA`).
* **Tipografi (Google Fonts):**
  * **Fredoka** (*SemiBold / Bold*): Judul layar, tombol utama, label HUD, dan lencana (*badge*).
  * **Plus Jakarta Sans** (*Regular / Medium / SemiBold*): Paragraf deskripsi alat, opsi soal kuis, tabel, dan angka analitik.
* **Bahasa Antarmuka:** Menggunakan **Bahasa Indonesia** yang konsisten di seluruh tombol dan navigasi (contoh: *Kembali*, *Lihat Detail*, *Deskripsi*, *Cara Kerja*, *Mulai Tur*).

---

## 4. Spesifikasi Fitur Fungsional

### Modul A: Aplikasi Mobile Android (Flutter)

#### A.1 Layar Masuk & Beranda Edukasi (*Hub Screen*)
* **Opsi Peran Akun:** Menyediakan pilihan masuk untuk **Pelajar & Umum** (atau mode cepat **Lanjut sebagai Tamu / Tanpa Akun**) dan **Petugas BMKG**.
* **Beranda Utama (*Hub*):**
  * Kartu utama menonjol **"Tur Virtual Taman Alat"** dengan ilustrasi mini Sangkar Meteorologi, bilah progres eksplorasi (`X/7 Alat Dieksplorasi`), dan tombol **"Mulai Tur"**.
  * Tiga kartu akses cepat sejajar: **"Gabung Kuis"** (input *Room Code* / *Scan QR* sesi kelas), **"Simulasi Cuaca"** (studi kasus cuaca lokal *offline*), dan **"Lencana Saya"**.

#### A.2 Game Tur Virtual Taman Alat (*Isometric Interactive Map*)
* **Data Statis & *Offline-Ready*:** Seluruh data 7 instrumen utama (deskripsi, cara kerja berpoin, fakta lokal, koordinat *sprite*, dan teks narasi suara) disimpan sebagai **data statis terstruktur (`JSON`/aset lokal)** di dalam aplikasi sehingga tidak memerlukan CMS admin dan berjalan mulus tanpa internet.
* **Kanvas & Sistem Layering (`16:9` *Full-Bleed*):**
  * Dibungkus dalam `InteractiveViewer` agar pengguna dapat melakukan *pinch-to-zoom* dan menggeser peta taman alat tanpa memotong area pagar.
  * Susunan lapisan (`Stack` + `Positioned` berbasis persentase koordinat):
    1. *Layer 1 (Base):* Ilustrasi latar taman alat bersih resolusi tinggi (`bg_taman_kosong.png`).
    2. *Layer 2 (Ambient Motion):* Awan bergerak perlahan secara horizontal di bagian langit.
    3. *Layer 3 (Tool Sprites):* Potongan PNG transparan untuk 7 instrumen utama (Sangkar Meteorologi, Penangkar Hujan Hellmann & OBS, Panci Penguapan, Campbell-Stokes, Tiang & Mangkuk Anemometer yang berotasi $360^\circ$ mengikuti perspektif isometrik `scaleY(0.55)`, AWS, serta Gedung Operasional & Radar Cuaca).
    4. *Layer 4 (Visual Cues):* Titik cahaya kuning berdenyut (*pulsing hotspot*) pada alat yang belum dieksplorasi.
* **Interaksi & Modal Detail 2 Tab:**
  * Saat alat diklik, muncul efek sorotan bercahaya (*glow*) dan *mini-tooltip* mengambang tepat di dekat alat berisi nama alat, tombol **"Lihat Detail"**, dan tombol putar **Audio Guide**.
  * **Modal Detail Alat** memiliki 2 tab interaktif:
    * **Tab Deskripsi:** Menampilkan ilustrasi/foto alat di kiri, penjelasan fungsi utama, parameter yang diukur, serta tombol pemutar **Audio Guide** (*Text-to-Speech* Bahasa Indonesia).
    * **Tab Cara Kerja (*Split View*):** Kolom kiri menampilkan ilustrasi mekanisme kerja alat (contoh: pintu sangkar terbuka dengan panah pantulan matahari, tetesan hujan, dan aliran udara) dilengkapi pin angka interaktif `(1, 2, 3)` yang terhubung dengan 3 kartu langkah singkat di kolom kanan.
* **HUD Progres & Gamifikasi:** Penghitung progres di pojok kiri atas (`Alat Dieksplorasi: X/7`), laci **"Daftar Alat"** (*quick-jump drawer*) di bawah layar, serta *pop-up* penghargaan lencana **"Junior Observer BMKG Edu"** saat ke-7 alat selesai dieksplorasi.

#### A.3 Akses Kuis Kelas Langsung (*Room Code & QR Scanner*)
* Pengguna aplikasi Android dapat langsung menekan menu **"Gabung Kuis"** dari Beranda atau memindai QR Code proyektor menggunakan kamera ponsel (`mobile_scanner`) untuk bergabung ke dalam sesi kuis kelas secara *real-time* bersama peserta dari *browser* web.

#### A.4 Simulator Keputusan Cuaca Lokal (*Offline-Ready*)
* Menyajikan studi kasus interaktif berbasis fenomena cuaca nyata (seperti analisis arah/kecepatan angin untuk potensi *windshear* pendaratan pesawat di Lembah Palu atau tinggi gelombang bagi nelayan di Teluk Palu), dilengkapi umpan balik edukatif pada setiap pilihan keputusan.

---

### Modul B: Aplikasi Web (Next.js / React)

#### B.1 Akses Kuis Siswa via Browser (Tanpa Login/Instalasi)
* Siswa cukup membuka tautan web atau memindai QR Code layar proyektor $\rightarrow$ memasukkan 6 digit **Room Code** dan nama panggilan (*nickname*) $\rightarrow$ mengerjakan soal pilihan ganda cuaca berbatas waktu $\rightarrow$ melihat peringkat langsung (*Live Leaderboard*) dan mengisi survei kepuasan singkat (skala 1–5) di akhir sesi.

#### B.2 Panel Petugas BMKG (Disederhanakan Menjadi 3 Menu Inti)
Navigasi atas (*Top Navbar*) panel petugas difokuskan hanya pada **3 menu utama** (tanpa CMS edit materi alat):
1. **Menu 1 — Paket Soal (Alur 3 Tahap + AI Question Generator):**
   * **Tahap 1 (Daftar Paket Soal):** Menampilkan kartu paket soal yang tersedia beserta status (`Draft` atau `Terbit`), jumlah butir soal, dan tombol cepat *"Gunakan di Sesi Kuis"*.
   * **Tahap 2 (Info Dasar Paket):** Formulir pengisian Nama Paket Soal, Kategori Topik (`Instrumen`, `Cuaca Penerbangan`, `Cuaca Maritim`, `Mitigasi`), dan Target Jenjang (`SD`, `SMP`, `SMA/SMK`, `Mahasiswa`, `Umum`).
   * **Tahap 3 (Editor Soal dengan 3 Mode Input):**
     * **Tab Generate AI (Utama):** Petugas mengunggah dokumen sumber materi (`PDF`, `PPTX`, `DOCX`) atau menempelkan teks ringkasan, memilih jumlah soal (`5` / `10` / `15`) dan tingkat kesulitan, lalu sistem memanggil API LLM (`/api/generate-quiz`) untuk menghasilkan draf soal pilihan ganda beserta kunci jawaban dan penjelasan edukasi secara otomatis.
     * **Tab Import Soal:** Unggah file template `CSV` / `Excel` berisi daftar soal.
     * **Tab Input Manual:** Form tambah/edit soal satuan untuk menyunting soal hasil *generate* AI sebelum menekan tombol **"Terbitkan Paket Soal"**.
2. **Menu 2 — Sesi Kuis (*Host Lobby Proyektor*):**
   * Petugas memilih paket soal berstatus `Terbit`, mengisi nama sekolah/instansi, jenjang pendidikan, dan jenis kegiatan (`Kunjungan Kantor` atau `BMKG Goes to School`).
   * Sistem menghasilkan **Room Code** dan **QR Code besar** untuk ditampilkan di proyektor kelas, memantau daftar peserta yang masuk (baik dari Web maupun Mobile Android), serta mengendalikan jalannya kuis dan *Live Leaderboard*.
3. **Menu 3 — Dashboard Kecerdasan Bisnis (BI) untuk Tim DATIN:**
   * Visualisasi analitik berbasis *Star Schema* dengan filter *drill-down* (Tahun $\rightarrow$ Bulan $\rightarrow$ Jenjang Pendidikan $\rightarrow$ Asal Sekolah/Instansi):
     * **4 Kartu KPI:** Total Peserta Edukasi, Jumlah Sekolah/Instansi Teredukasi, Rata-Rata Skor Pemahaman (%), dan Indeks Kepuasan Layanan (skala 5.0).
     * **Analisis Kesenjangan Pemahaman (*Knowledge Gap Analysis*):** Grafik batang yang mengurutkan kategori topik atau instrumen cuaca dengan persentase jawaban salah tertinggi sebagai dasar evaluasi materi sosialisasi berikutnya.
     * **Distribusi Demografi & Tren:** Grafik distribusi peserta per jenjang pendidikan dan perbandingan performa antar kanal akses (`Mobile App` vs `Web Browser`).

---

## 5. Arsitektur Data & Skema Database (PostgreSQL / Supabase)

### 5.1 Data Statis Lokal di Mobile (`assets/data/instruments.json`)
Menyimpan 7 objek instrumen taman alat (`id`, `kode_qr`, `nama_alat`, `parameter_ukur`, `deskripsi`, `langkah_cara_kerja[]`, `fakta_lokal`, `narasi_audio`, `koordinat_x`, `koordinat_y`, `sprite_path`, `diagram_cara_kerja_path`) sehingga aplikasi Android langsung memuat taman alat secara instan dan *offline*.

### 5.2 Tabel Operasional Terpusat (OLTP — Supabase)
* `users_petugas`: `id`, `nama`, `nip_username`, `kode_stasiun` (default: `'WAML'`), `role` (`admin_datin`, `pemateri`), `created_at`
* `paket_soal`: `id`, `judul_paket`, `kategori_topik`, `target_jenjang`, `status` (`draft`, `terbit`), `created_by` (FK), `created_at`
* `bank_soal`: `id`, `paket_id` (FK), `kode_alat_terkait` (nullable), `kategori_topik`, `pertanyaan`, `opsi_a`, `opsi_b`, `opsi_c`, `opsi_d`, `jawaban_benar`, `penjelasan_edukasi`, `sumber_input` (`ai_generated`, `import_csv`, `manual`)
* `sesi_kunjungan`: `id`, `room_code` (6 karakter unik), `paket_id` (FK), `kode_stasiun`, `nama_instansi_sekolah`, `jenjang` (`SD`, `SMP`, `SMA`, `Mahasiswa`, `Umum`), `jenis_kegiatan` (`Kunjungan Kantor`, `Goes to School`), `tanggal_kegiatan`, `status_sesi` (`menunggu`, `berlangsung`, `selesai`)
* `log_jawaban_kuis`: `id`, `sesi_id` (FK), `nama_peserta`, `platform_akses` (`mobile_android`, `web_browser`), `soal_id` (FK), `jawaban_dipilih`, `is_correct` (boolean), `waktu_jawab_detik`, `created_at`
* `log_eksplorasi_mobile`: `id`, `device_hash`, `kode_alat`, `metode_akses` (`virtual_game`, `scan_qr`), `is_completed_all` (boolean), `created_at`
* `audit_log_sistem`: `id`, `petugas_id` (FK), `aksi` (`CREATE_PAKET`, `AI_GENERATE_SOAL`, `PUBLISH_PAKET`, `CREATE_SESI`), `entitas_target`, `detail_aktivitas`, `created_at`

### 5.3 Skema Bintang (*Star Schema* untuk Kecerdasan Bisnis / OLAP)
* **Tabel Fakta (`fact_literasi_edukasi`):**
  * `fact_id` (PK)
  * `waktu_id` (FK ke `dim_waktu`)
  * `instansi_id` (FK ke `dim_instansi`)
  * `topik_id` (FK ke `dim_topik_materi`)
  * `platform_id` (FK ke `dim_platform`)
  * `total_percobaan` (Measure)
  * `total_jawaban_benar` (Measure)
  * `skor_persentase` (Measure)
  * `rating_kepuasan` (Measure)
* **Tabel Dimensi:**
  * `dim_waktu`: `waktu_id`, `tanggal`, `bulan`, `nama_bulan`, `kuartal`, `tahun`
  * `dim_instansi`: `instansi_id`, `kode_stasiun`, `nama_sekolah_instansi`, `jenjang_pendidikan`, `jenis_kegiatan`
  * `dim_topik_materi`: `topik_id`, `kategori_topik`, `nama_alat_terkait`
  * `dim_platform`: `platform_id`, `nama_platform` (`Web Instant Quiz`, `Mobile Android Quiz`, `Mobile Virtual Tour`)

---

## 6. Kebutuhan Non-Fungsional (Acuan SQA & Audit SI)
1. **Performa & Ketersediaan *Offline*:**
   * *Game* Tur Virtual Taman Alat dan Simulator Cuaca di Android harus dapat dijalankan 100% tanpa koneksi internet setelah instalasi.
   * Sinkronisasi skor kuis *real-time* antara peserta Web dan Mobile Android harus memiliki latensi di bawah 2 detik untuk 50–100 peserta serentak dalam satu kelas.
2. **Tata Kelola AI & Keamanan Data (COBIT 2019):**
   * *Human-in-the-Loop AI Governance:* Soal yang dihasilkan oleh fitur **AI Question Generator** wajib berstatus `Draft` dan tidak dapat digunakan dalam sesi kuis sekolah sebelum ditinjau dan diterbitkan (`Terbit`) oleh petugas BMKG.
   * *Data Minimization:* Pelajar peserta kuis maupun pengguna mode Tamu tidak diwajibkan mengisi NIK, email, atau nomor telepon pribadi guna melindungi privasi data anak/pelajar.
3. **Kegunaan (*Usability*):**
   * Target skor *System Usability Scale* (SUS) minimal $\ge 75$ saat diujikan kepada kelompok pelajar/mahasiswa dan petugas BMKG.

---

## 7. Panduan Eksekusi Bertahap untuk AI Coding (Antigravity)

Gunakan struktur folder *workspace* berikut sebelum membuka proyek di Antigravity:
```text
bmkg-edu/
├── docs/
│   └── prd_bmkg_edu.md          <-- File PRD versi 3.0 ini
├── ui_references/               <-- Screenshot Figma & draf Stitch
└── assets_sprites/              <-- Aset PNG transparan Taman Alat & diagram Cara Kerja
```

### Prompt Tahap 1 — Inisialisasi Proyek & Database Supabase
> *"Baca spesifikasi lengkap di `@docs/prd_bmkg_edu.md`. Mari kita kerjakan proyek **BMKG Edu** secara bertahap dimulai dari **Fase 1: Struktur Workspace & Database**.*
> 1. *Buat struktur monorepo dengan folder `mobile-app` (Flutter) dan `web-app` (Next.js + Tailwind CSS).*
> 2. *Buat file `supabase/schema.sql` berisi seluruh tabel OLTP, tabel `audit_log_sistem`, serta tabel Star Schema (BI) pada Bagian 5.2 dan 5.3 PRD.*
> 3. *Buat file `mobile-app/assets/data/instruments.json` berisi data statis lengkap untuk 7 instrumen Taman Alat (termasuk deskripsi, 3 langkah cara kerja, fakta lokal, teks Audio Guide, dan koordinat sprite) serta `supabase/seed.sql` untuk contoh paket soal dan data analitik awal.*
> *Susun rencana implementasinya terlebih dahulu dan tunggu konfirmasi saya sebelum mengeksekusi perintah instalasi."*

### Prompt Tahap 2 — Aplikasi Mobile Android (Game Tur Virtual & Gabung Kuis)
> *"Sekarang kita masuk ke **Fase 2: Aplikasi Mobile Android (Flutter)** di folder `mobile-app`, mengacu pada Bagian 3 & Bagian 4.A di `@docs/prd_bmkg_edu.md` serta referensi visual di `@ui_references/`.*
> 1. *Terapkan sistem desain pastel hangat (`#FFFDF7` background, `#5C4B3B` border, font Google Fonts `Fredoka` & `Plus Jakarta Sans`).*
> 2. *Bangun Layar Masuk (opsi 'Pelajar & Umum', 'Lanjut sebagai Tamu', dan 'Petugas BMKG') serta Layar Beranda/Hub.*
> 3. *Bangun Halaman **Game Tur Virtual Taman Alat** menggunakan aset dari `@assets_sprites/` dan data lokal `instruments.json`: kanvas 16:9 full-bleed dengan `InteractiveViewer` (pan & zoom), animasi awan bergerak, rotasi 360 derajat perspektif isometrik pada mangkuk Anemometer, titik pulsing hotspot, modal detail 2 tab ('Deskripsi' dan 'Cara Kerja' dengan pin angka interaktif 1-3), Audio Guide menggunakan `flutter_tts` Bahasa Indonesia, HUD progres, dan pop-up lencana 'Junior Observer BMKG Edu'.*
> 4. *Tambahkan fitur **Gabung Kuis** langsung di aplikasi Android (input Room Code & pemindai QR Code kamera) serta **Simulator Cuaca Lokal** mode offline."*

### Prompt Tahap 3 — Website Kuis Siswa & Panel Petugas (AI Generator + Dashboard BI)
> *"Sekarang kita kerjakan **Fase 3: Aplikasi Web (Next.js)** di folder `web-app` yang terhubung ke Supabase, mengacu pada Bagian 4.B di `@docs/prd_bmkg_edu.md` dan `@ui_references/`.*
> 1. *Bangun halaman **Gabung Kuis Siswa** tanpa login (Room Code/QR Code, soal interaktif, Live Leaderboard, dan rating kepuasan).*
> 2. *Bangun **Panel Petugas BMKG** dengan top navbar berisi hanya 3 menu: **Dashboard BI**, **Sesi Kuis**, dan **Paket Soal**.*
> 3. *Pada menu **Paket Soal**, buat alur 3 tahap dengan 3 mode input soal: **Generate AI** (endpoint API `/api/generate-quiz` yang menerima unggahan dokumen PDF/PPTX/DOCX atau teks dan menghasilkan draf soal terstruktur), **Import CSV/Excel**, dan **Input Manual**, lengkap dengan pencatatan otomatis ke `audit_log_sistem` saat paket soal diterbitkan.*
> 4. *Pada menu **Dashboard BI**, tampilkan grafik interaktif dari Star Schema (`Knowledge Gap Analysis`, distribusi jenjang sekolah, filter drill-down, dan perbandingan kanal Mobile vs Web)."*