# Supabase Database — BMKG Edu

Direktori ini berisi definisi skema database terpusat (**PostgreSQL / Supabase**) dan data awal (*seed*) untuk ekosistem **BMKG Edu** (Mobile Flutter & Web Next.js).

## Urutan Eksekusi di Supabase SQL Editor

1. Jalankan [`schema.sql`](./schema.sql) terlebih dahulu untuk membuat:
   - **8 Tabel OLTP** (`users_petugas`, `paket_soal`, `bank_soal`, `sesi_kunjungan`, `log_jawaban_kuis`, `log_survei_kepuasan`, `log_eksplorasi_mobile`, `audit_log_sistem`)
   - **Trigger Tata Kelola COBIT 2019**: validasi paket berstatus `terbit` sebelum dipakai sesi kuis & proteksi *append-only* pada `audit_log_sistem`
   - **5 Tabel Star Schema (BI)**: `dim_waktu`, `dim_instansi`, `dim_topik_materi`, `dim_platform`, dan `fact_literasi_edukasi`
   - **Fungsi ETL** (`refresh_star_schema_etl()`) dan **View BI** (`v_bi_knowledge_gap`)
   - **Row Level Security (RLS)** & publikasi `supabase_realtime` untuk *Live Leaderboard*
2. Jalankan [`seed.sql`](./seed.sql) untuk memuat data awal:
   - 2 petugas sampel Stasiun Meteorologi Kelas I Mutiara SIS Al-Jufri Palu (`WAML`)
   - 4 paket soal (3 `terbit`, 1 `draft` hasil AI — total 33 butir soal)
   - 6 sesi kunjungan (5 riwayat + 1 lobby demo `PALU01`), log jawaban, survei kepuasan, log eksplorasi mobile, dan audit log
   - Data analitik awal pada Star Schema lintas Januari–Juni 2026
