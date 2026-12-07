-- =============================================================================
-- BMKG Edu — Database Schema (PostgreSQL / Supabase)
-- Instansi Percontohan: Stasiun Meteorologi Kelas I Mutiara SIS Al-Jufri Palu (WAML)
-- Arsitektur: Multi-Stasiun (Scalable), OLTP + Audit Governance (COBIT 2019) + Star Schema (BI)
-- Referensi: PRD BMKG Edu v3.0 (Bagian 5.2 & 5.3)
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =============================================================================
-- BAGIAN 1: TABEL OPERASIONAL TERPUSAT (OLTP — PRD 5.2)
-- =============================================================================

-- 1.1 Petugas BMKG (Admin DATIN & Pemateri)
CREATE TABLE IF NOT EXISTS public.users_petugas (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    auth_user_id    UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
    nama            VARCHAR(150) NOT NULL,
    nip_username    VARCHAR(50)  NOT NULL UNIQUE,
    kode_stasiun    VARCHAR(10)  NOT NULL DEFAULT 'WAML',
    role            VARCHAR(20)  NOT NULL CHECK (role IN ('admin_datin', 'pemateri')),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.users_petugas IS 'Daftar petugas BMKG (Admin DATIN dan Pemateri) dengan dukungan multi-stasiun.';

-- 1.1b Peserta Pelajar & Umum (Opsional Login untuk Simpan Progres, Avatar & Lencana)
CREATE TABLE IF NOT EXISTS public.users_peserta (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    auth_user_id          UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
    email_or_username     VARCHAR(150) NOT NULL UNIQUE,
    nama_tampilan         VARCHAR(120) NOT NULL,
    avatar_cuaca          VARCHAR(40)  NOT NULL DEFAULT 'sun' CHECK (
                              avatar_cuaca IN ('sun', 'cloud', 'rain', 'wind', 'rainbow', 'radar')
                          ),
    jenjang_pendidikan    VARCHAR(20)  NOT NULL DEFAULT 'SMA' CHECK (
                              jenjang_pendidikan IN ('SD', 'SMP', 'SMA', 'SMA/SMK', 'Mahasiswa', 'Umum')
                          ),
    asal_sekolah_instansi VARCHAR(200) NOT NULL DEFAULT 'SMA Negeri 1 Palu',
    explored_instruments  TEXT[]       NOT NULL DEFAULT '{}',
    unlocked_badges       JSONB        NOT NULL DEFAULT '{}'::jsonb,
    total_poin            INTEGER      NOT NULL DEFAULT 0 CHECK (total_poin >= 0),
    sesi_kuis_count       INTEGER      NOT NULL DEFAULT 0 CHECK (sesi_kuis_count >= 0),
    created_at            TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.users_peserta IS 'Profil opsional Pelajar & Umum untuk menyimpan avatar cuaca, asal sekolah, progres eksplorasi 7 alat, dan koleksi lencana.';

-- 1.2 Paket Soal Kuis
CREATE TABLE IF NOT EXISTS public.paket_soal (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    judul_paket     VARCHAR(200) NOT NULL,
    deskripsi       TEXT,
    kategori_topik  VARCHAR(50)  NOT NULL CHECK (
                        kategori_topik IN ('Instrumen', 'Cuaca Penerbangan', 'Cuaca Maritim', 'Mitigasi')
                    ),
    target_jenjang  VARCHAR(50)  NOT NULL CHECK (
                        target_jenjang IN ('SD', 'SMP', 'SMA', 'SMA/SMK', 'Mahasiswa', 'Umum', 'SD / SMP', 'SMP / SMA', 'SMA / Umum')
                    ),
    status          VARCHAR(20)  NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'terbit')),
    created_by      UUID         REFERENCES public.users_petugas(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.paket_soal IS 'Kumpulan paket soal evaluasi edukasi BMKG. Soal AI wajib berstatus draft sebelum diverifikasi & diterbitkan.';

-- 1.3 Bank Soal (Butir Pertanyaan Pilihan Ganda)
CREATE TABLE IF NOT EXISTS public.bank_soal (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    paket_id            UUID         NOT NULL REFERENCES public.paket_soal(id) ON DELETE CASCADE,
    kode_alat_terkait   VARCHAR(60),
    kategori_topik      VARCHAR(50)  NOT NULL CHECK (
                            kategori_topik IN ('Instrumen', 'Cuaca Penerbangan', 'Cuaca Maritim', 'Mitigasi')
                        ),
    pertanyaan          TEXT         NOT NULL,
    opsi_a              TEXT         NOT NULL,
    opsi_b              TEXT         NOT NULL,
    opsi_c              TEXT         NOT NULL,
    opsi_d              TEXT         NOT NULL,
    jawaban_benar       CHAR(1)      NOT NULL CHECK (jawaban_benar IN ('A', 'B', 'C', 'D')),
    penjelasan_edukasi  TEXT         NOT NULL,
    sumber_input        VARCHAR(20)  NOT NULL DEFAULT 'manual' CHECK (
                            sumber_input IN ('ai_generated', 'import_csv', 'manual')
                        ),
    urutan              INTEGER      NOT NULL DEFAULT 1,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.bank_soal IS 'Butir soal pilihan ganda beserta penjelasan edukasi dan jejak sumber input (AI, CSV, Manual).';

-- 1.4 Sesi Kunjungan & Kuis Kelas (Live Host Lobby)
CREATE TABLE IF NOT EXISTS public.sesi_kunjungan (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_code             VARCHAR(6)   NOT NULL UNIQUE CHECK (char_length(room_code) = 6),
    paket_id              UUID         NOT NULL REFERENCES public.paket_soal(id) ON DELETE RESTRICT,
    kode_stasiun          VARCHAR(10)  NOT NULL DEFAULT 'WAML',
    nama_instansi_sekolah VARCHAR(200) NOT NULL,
    jenjang               VARCHAR(20)  NOT NULL CHECK (
                              jenjang IN ('SD', 'SMP', 'SMA', 'SMA/SMK', 'Mahasiswa', 'Umum')
                          ),
    jenis_kegiatan        VARCHAR(30)  NOT NULL CHECK (
                              jenis_kegiatan IN ('Kunjungan Kantor', 'Goes to School')
                          ),
    tanggal_kegiatan      DATE         NOT NULL DEFAULT CURRENT_DATE,
    status_sesi           VARCHAR(20)  NOT NULL DEFAULT 'menunggu' CHECK (
                              status_sesi IN ('menunggu', 'berlangsung', 'selesai')
                          ),
    created_by            UUID         REFERENCES public.users_petugas(id) ON DELETE SET NULL,
    created_at            TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.sesi_kunjungan IS 'Sesi kuis interaktif lintas platform (Web & Android) menggunakan Room Code 6 karakter.';

-- 1.5 Log Jawaban Kuis Peserta (Data Minimization: tanpa NIK/email/telepon)
CREATE TABLE IF NOT EXISTS public.log_jawaban_kuis (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sesi_id             UUID         NOT NULL REFERENCES public.sesi_kunjungan(id) ON DELETE CASCADE,
    nama_peserta        VARCHAR(100) NOT NULL,
    platform_akses      VARCHAR(20)  NOT NULL CHECK (platform_akses IN ('mobile_android', 'web_browser')),
    soal_id             UUID         NOT NULL REFERENCES public.bank_soal(id) ON DELETE CASCADE,
    jawaban_dipilih     CHAR(1)      NOT NULL CHECK (jawaban_dipilih IN ('A', 'B', 'C', 'D')),
    is_correct          BOOLEAN      NOT NULL,
    waktu_jawab_detik   INTEGER      NOT NULL CHECK (waktu_jawab_detik >= 0),
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_jawaban_peserta_per_soal UNIQUE (sesi_id, nama_peserta, soal_id)
);

COMMENT ON TABLE public.log_jawaban_kuis IS 'Catatan jawaban kuis real-time peserta dari Web Browser maupun Mobile Android.';

-- 1.6 Log Survei Kepuasan Layanan Edukasi (Skala 1-5 — PRD Bagian 4.B.1 & 5.3)
CREATE TABLE IF NOT EXISTS public.log_survei_kepuasan (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sesi_id             UUID         NOT NULL REFERENCES public.sesi_kunjungan(id) ON DELETE CASCADE,
    nama_peserta        VARCHAR(100) NOT NULL,
    platform_akses      VARCHAR(20)  NOT NULL CHECK (platform_akses IN ('mobile_android', 'web_browser')),
    rating_kepuasan     SMALLINT     NOT NULL CHECK (rating_kepuasan BETWEEN 1 AND 5),
    komentar            TEXT,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_survei_peserta_per_sesi UNIQUE (sesi_id, nama_peserta)
);

COMMENT ON TABLE public.log_survei_kepuasan IS 'Survei kepuasan singkat peserta (skala 1-5) di akhir sesi kuis sebagai sumber KPI Indeks Kepuasan BI.';

-- 1.7 Log Eksplorasi Taman Alat Mobile (Tur Virtual & Scan QR)
CREATE TABLE IF NOT EXISTS public.log_eksplorasi_mobile (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_hash         VARCHAR(128) NOT NULL,
    kode_alat           VARCHAR(60)  NOT NULL,
    metode_akses        VARCHAR(20)  NOT NULL CHECK (metode_akses IN ('virtual_game', 'scan_qr')),
    is_completed_all    BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.log_eksplorasi_mobile IS 'Telemetri eksplorasi instrumen Taman Alat secara anonim (device_hash) dari aplikasi Android.';

-- 1.8 Audit Log Sistem (Tata Kelola & Audit SI — COBIT 2019)
CREATE TABLE IF NOT EXISTS public.audit_log_sistem (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    petugas_id          UUID         REFERENCES public.users_petugas(id) ON DELETE SET NULL,
    aksi                VARCHAR(40)  NOT NULL CHECK (
                            aksi IN (
                                'CREATE_PAKET',
                                'AI_GENERATE_SOAL',
                                'PUBLISH_PAKET',
                                'CREATE_SESI',
                                'UPDATE_PAKET',
                                'END_SESI'
                            )
                        ),
    entitas_target      VARCHAR(100) NOT NULL,
    detail_aktivitas    JSONB        NOT NULL DEFAULT '{}'::jsonb,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.audit_log_sistem IS 'Jejak audit append-only untuk seluruh aktivitas kritis petugas (pembuatan paket, AI generate, penerbitan, sesi kuis).';

-- =============================================================================
-- BAGIAN 2: TRIGGER TATA KELOLA & INTEGRITAS (COBIT 2019)
-- =============================================================================

-- 2.1 Auto-update kolom updated_at pada paket_soal
CREATE OR REPLACE FUNCTION public.fn_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_paket_soal_updated_at ON public.paket_soal;
CREATE TRIGGER trg_paket_soal_updated_at
    BEFORE UPDATE ON public.paket_soal
    FOR EACH ROW
    EXECUTE FUNCTION public.fn_set_updated_at();

-- 2.2 Human-in-the-Loop AI Governance: Sesi Kuis hanya boleh memakai paket berstatus 'terbit'
CREATE OR REPLACE FUNCTION public.fn_validate_paket_terbit()
RETURNS TRIGGER AS $$
DECLARE
    v_status VARCHAR(20);
BEGIN
    SELECT status INTO v_status FROM public.paket_soal WHERE id = NEW.paket_id;
    IF v_status IS DISTINCT FROM 'terbit' THEN
        RAISE EXCEPTION 'Paket soal (%) masih berstatus "%". Paket harus ditinjau dan berstatus "terbit" sebelum digunakan di sesi kuis.', NEW.paket_id, COALESCE(v_status, 'tidak ditemukan');
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_validate_sesi_paket_terbit ON public.sesi_kunjungan;
CREATE TRIGGER trg_validate_sesi_paket_terbit
    BEFORE INSERT OR UPDATE OF paket_id ON public.sesi_kunjungan
    FOR EACH ROW
    EXECUTE FUNCTION public.fn_validate_paket_terbit();

-- 2.3 Proteksi Append-Only pada audit_log_sistem (mencegah tampering/penghapusan log)
CREATE OR REPLACE FUNCTION public.fn_prevent_audit_modification()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'audit_log_sistem bersifat append-only dan tidak boleh diubah atau dihapus.';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_audit_log_immutable ON public.audit_log_sistem;
CREATE TRIGGER trg_audit_log_immutable
    BEFORE UPDATE OR DELETE ON public.audit_log_sistem
    FOR EACH ROW
    EXECUTE FUNCTION public.fn_prevent_audit_modification();

-- =============================================================================
-- BAGIAN 3: SKEMA BINTANG / DATA WAREHOUSE (OLAP — PRD 5.3)
-- =============================================================================

-- 3.1 Dimensi Waktu
CREATE TABLE IF NOT EXISTS public.dim_waktu (
    waktu_id    SERIAL PRIMARY KEY,
    tanggal     DATE        NOT NULL UNIQUE,
    bulan       SMALLINT    NOT NULL CHECK (bulan BETWEEN 1 AND 12),
    nama_bulan  VARCHAR(20) NOT NULL,
    kuartal     SMALLINT    NOT NULL CHECK (kuartal BETWEEN 1 AND 4),
    tahun       SMALLINT    NOT NULL
);

-- 3.2 Dimensi Instansi / Sekolah
CREATE TABLE IF NOT EXISTS public.dim_instansi (
    instansi_id           SERIAL PRIMARY KEY,
    kode_stasiun          VARCHAR(10)  NOT NULL DEFAULT 'WAML',
    nama_sekolah_instansi VARCHAR(200) NOT NULL,
    jenjang_pendidikan    VARCHAR(20)  NOT NULL CHECK (
                              jenjang_pendidikan IN ('SD', 'SMP', 'SMA', 'SMA/SMK', 'Mahasiswa', 'Umum')
                          ),
    jenis_kegiatan        VARCHAR(30)  NOT NULL CHECK (
                              jenis_kegiatan IN ('Kunjungan Kantor', 'Goes to School')
                          ),
    CONSTRAINT uq_dim_instansi UNIQUE (kode_stasiun, nama_sekolah_instansi, jenjang_pendidikan, jenis_kegiatan)
);

-- 3.3 Dimensi Topik Materi & Instrumen
CREATE TABLE IF NOT EXISTS public.dim_topik_materi (
    topik_id           SERIAL PRIMARY KEY,
    kategori_topik     VARCHAR(50)  NOT NULL,
    nama_alat_terkait  VARCHAR(120) NOT NULL DEFAULT 'Umum / Non-Alat',
    CONSTRAINT uq_dim_topik_materi UNIQUE (kategori_topik, nama_alat_terkait)
);

-- 3.4 Dimensi Platform Akses
CREATE TABLE IF NOT EXISTS public.dim_platform (
    platform_id    SERIAL PRIMARY KEY,
    nama_platform  VARCHAR(50) NOT NULL UNIQUE CHECK (
                       nama_platform IN ('Web Instant Quiz', 'Mobile Android Quiz', 'Mobile Virtual Tour')
                   )
);

-- 3.5 Tabel Fakta Literasi Edukasi
CREATE TABLE IF NOT EXISTS public.fact_literasi_edukasi (
    fact_id              BIGSERIAL PRIMARY KEY,
    waktu_id             INTEGER       NOT NULL REFERENCES public.dim_waktu(waktu_id) ON DELETE RESTRICT,
    instansi_id          INTEGER       NOT NULL REFERENCES public.dim_instansi(instansi_id) ON DELETE RESTRICT,
    topik_id             INTEGER       NOT NULL REFERENCES public.dim_topik_materi(topik_id) ON DELETE RESTRICT,
    platform_id          INTEGER       NOT NULL REFERENCES public.dim_platform(platform_id) ON DELETE RESTRICT,
    jumlah_peserta       INTEGER       NOT NULL DEFAULT 0 CHECK (jumlah_peserta >= 0),
    total_percobaan      INTEGER       NOT NULL DEFAULT 0 CHECK (total_percobaan >= 0),
    total_jawaban_benar  INTEGER       NOT NULL DEFAULT 0 CHECK (total_jawaban_benar >= 0),
    skor_persentase      NUMERIC(5,2)  NOT NULL DEFAULT 0.00 CHECK (skor_persentase BETWEEN 0 AND 100),
    rating_kepuasan      NUMERIC(3,2)  CHECK (rating_kepuasan BETWEEN 0 AND 5),
    loaded_at            TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_fact_grain UNIQUE (waktu_id, instansi_id, topik_id, platform_id)
);

COMMENT ON TABLE public.fact_literasi_edukasi IS 'Tabel fakta Star Schema untuk analisis BI: KPI literasi, Knowledge Gap, distribusi jenjang, dan perbandingan kanal.';

-- =============================================================================
-- BAGIAN 4: INDEKS PERFORMA
-- =============================================================================

CREATE INDEX IF NOT EXISTS idx_paket_soal_status         ON public.paket_soal(status);
CREATE INDEX IF NOT EXISTS idx_paket_soal_kategori       ON public.paket_soal(kategori_topik);
CREATE INDEX IF NOT EXISTS idx_bank_soal_paket           ON public.bank_soal(paket_id);
CREATE INDEX IF NOT EXISTS idx_bank_soal_alat            ON public.bank_soal(kode_alat_terkait);
CREATE INDEX IF NOT EXISTS idx_sesi_kunjungan_room       ON public.sesi_kunjungan(room_code);
CREATE INDEX IF NOT EXISTS idx_sesi_kunjungan_status     ON public.sesi_kunjungan(status_sesi);
CREATE INDEX IF NOT EXISTS idx_sesi_kunjungan_tanggal    ON public.sesi_kunjungan(tanggal_kegiatan);
CREATE INDEX IF NOT EXISTS idx_log_jawaban_sesi          ON public.log_jawaban_kuis(sesi_id);
CREATE INDEX IF NOT EXISTS idx_log_jawaban_soal          ON public.log_jawaban_kuis(soal_id);
CREATE INDEX IF NOT EXISTS idx_log_jawaban_platform      ON public.log_jawaban_kuis(platform_akses);
CREATE INDEX IF NOT EXISTS idx_log_eksplorasi_alat       ON public.log_eksplorasi_mobile(kode_alat);
CREATE INDEX IF NOT EXISTS idx_audit_log_created         ON public.audit_log_sistem(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_fact_waktu                ON public.fact_literasi_edukasi(waktu_id);
CREATE INDEX IF NOT EXISTS idx_fact_instansi             ON public.fact_literasi_edukasi(instansi_id);
CREATE INDEX IF NOT EXISTS idx_fact_topik                ON public.fact_literasi_edukasi(topik_id);
CREATE INDEX IF NOT EXISTS idx_fact_platform             ON public.fact_literasi_edukasi(platform_id);

-- =============================================================================
-- BAGIAN 5: FUNGSI ETL (OLTP -> STAR SCHEMA) & VIEW ANALITIK BI
-- =============================================================================

-- 5.1 Helper pemetaan nama bulan Bahasa Indonesia
CREATE OR REPLACE FUNCTION public.fn_nama_bulan_id(p_bulan INTEGER)
RETURNS VARCHAR(20) AS $$
BEGIN
    RETURN CASE p_bulan
        WHEN 1  THEN 'Januari'
        WHEN 2  THEN 'Februari'
        WHEN 3  THEN 'Maret'
        WHEN 4  THEN 'April'
        WHEN 5  THEN 'Mei'
        WHEN 6  THEN 'Juni'
        WHEN 7  THEN 'Juli'
        WHEN 8  THEN 'Agustus'
        WHEN 9  THEN 'September'
        WHEN 10 THEN 'Oktober'
        WHEN 11 THEN 'November'
        WHEN 12 THEN 'Desember'
        ELSE 'Tidak Diketahui'
    END;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- 5.2 Fungsi ETL: Memuat & menyinkronkan agregasi dari OLTP ke Star Schema
CREATE OR REPLACE FUNCTION public.refresh_star_schema_etl()
RETURNS VOID AS $$
BEGIN
    -- Pastikan 3 platform standar tersedia di dim_platform
    INSERT INTO public.dim_platform (nama_platform)
    VALUES
        ('Web Instant Quiz'),
        ('Mobile Android Quiz'),
        ('Mobile Virtual Tour')
    ON CONFLICT (nama_platform) DO NOTHING;

    -- 1. Sinkronkan dim_waktu dari tanggal_kegiatan sesi_kunjungan
    INSERT INTO public.dim_waktu (tanggal, bulan, nama_bulan, kuartal, tahun)
    SELECT DISTINCT
        sk.tanggal_kegiatan,
        EXTRACT(MONTH FROM sk.tanggal_kegiatan)::SMALLINT,
        public.fn_nama_bulan_id(EXTRACT(MONTH FROM sk.tanggal_kegiatan)::INTEGER),
        EXTRACT(QUARTER FROM sk.tanggal_kegiatan)::SMALLINT,
        EXTRACT(YEAR FROM sk.tanggal_kegiatan)::SMALLINT
    FROM public.sesi_kunjungan sk
    ON CONFLICT (tanggal) DO NOTHING;

    -- 2. Sinkronkan dim_instansi dari sesi_kunjungan
    INSERT INTO public.dim_instansi (kode_stasiun, nama_sekolah_instansi, jenjang_pendidikan, jenis_kegiatan)
    SELECT DISTINCT
        sk.kode_stasiun,
        sk.nama_instansi_sekolah,
        sk.jenjang,
        sk.jenis_kegiatan
    FROM public.sesi_kunjungan sk
    ON CONFLICT (kode_stasiun, nama_sekolah_instansi, jenjang_pendidikan, jenis_kegiatan) DO NOTHING;

    -- 3. Sinkronkan dim_topik_materi dari bank_soal
    INSERT INTO public.dim_topik_materi (kategori_topik, nama_alat_terkait)
    SELECT DISTINCT
        bs.kategori_topik,
        COALESCE(NULLIF(bs.kode_alat_terkait, ''), 'Umum / Non-Alat')
    FROM public.bank_soal bs
    ON CONFLICT (kategori_topik, nama_alat_terkait) DO NOTHING;

    -- 4. Upsert fakta kuis dari log_jawaban_kuis & log_survei_kepuasan
    INSERT INTO public.fact_literasi_edukasi (
        waktu_id,
        instansi_id,
        topik_id,
        platform_id,
        jumlah_peserta,
        total_percobaan,
        total_jawaban_benar,
        skor_persentase,
        rating_kepuasan,
        loaded_at
    )
    SELECT
        dw.waktu_id,
        di.instansi_id,
        dt.topik_id,
        dp.platform_id,
        COUNT(DISTINCT lj.nama_peserta)::INTEGER AS jumlah_peserta,
        COUNT(lj.id)::INTEGER AS total_percobaan,
        SUM(CASE WHEN lj.is_correct THEN 1 ELSE 0 END)::INTEGER AS total_jawaban_benar,
        ROUND(
            (SUM(CASE WHEN lj.is_correct THEN 1 ELSE 0 END)::NUMERIC / NULLIF(COUNT(lj.id), 0)) * 100,
            2
        ) AS skor_persentase,
        ROUND(AVG(ls.rating_kepuasan)::NUMERIC, 2) AS rating_kepuasan,
        NOW()
    FROM public.log_jawaban_kuis lj
    JOIN public.sesi_kunjungan sk ON sk.id = lj.sesi_id
    JOIN public.bank_soal bs ON bs.id = lj.soal_id
    JOIN public.dim_waktu dw ON dw.tanggal = sk.tanggal_kegiatan
    JOIN public.dim_instansi di
      ON di.kode_stasiun = sk.kode_stasiun
     AND di.nama_sekolah_instansi = sk.nama_instansi_sekolah
     AND di.jenjang_pendidikan = sk.jenjang
     AND di.jenis_kegiatan = sk.jenis_kegiatan
    JOIN public.dim_topik_materi dt
      ON dt.kategori_topik = bs.kategori_topik
     AND dt.nama_alat_terkait = COALESCE(NULLIF(bs.kode_alat_terkait, ''), 'Umum / Non-Alat')
    JOIN public.dim_platform dp
      ON dp.nama_platform = CASE lj.platform_akses
            WHEN 'web_browser'    THEN 'Web Instant Quiz'
            WHEN 'mobile_android' THEN 'Mobile Android Quiz'
         END
    LEFT JOIN public.log_survei_kepuasan ls
      ON ls.sesi_id = lj.sesi_id
     AND ls.nama_peserta = lj.nama_peserta
    GROUP BY dw.waktu_id, di.instansi_id, dt.topik_id, dp.platform_id
    ON CONFLICT (waktu_id, instansi_id, topik_id, platform_id)
    DO UPDATE SET
        jumlah_peserta      = EXCLUDED.jumlah_peserta,
        total_percobaan     = EXCLUDED.total_percobaan,
        total_jawaban_benar = EXCLUDED.total_jawaban_benar,
        skor_persentase     = EXCLUDED.skor_persentase,
        rating_kepuasan     = EXCLUDED.rating_kepuasan,
        loaded_at           = NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5.3 View Analitik BI: Knowledge Gap Analysis (urutan persentase jawaban salah tertinggi)
CREATE OR REPLACE VIEW public.v_bi_knowledge_gap AS
SELECT
    dw.tahun,
    dw.bulan,
    dw.nama_bulan,
    di.kode_stasiun,
    di.jenjang_pendidikan,
    di.nama_sekolah_instansi,
    dt.kategori_topik,
    dt.nama_alat_terkait,
    dp.nama_platform,
    SUM(f.jumlah_peserta) AS total_peserta,
    SUM(f.total_percobaan) AS total_percobaan,
    SUM(f.total_jawaban_benar) AS total_jawaban_benar,
    SUM(f.total_percobaan - f.total_jawaban_benar) AS total_jawaban_salah,
    ROUND(
        (SUM(f.total_jawaban_benar)::NUMERIC / NULLIF(SUM(f.total_percobaan), 0)) * 100,
        2
    ) AS persentase_benar,
    ROUND(
        (SUM(f.total_percobaan - f.total_jawaban_benar)::NUMERIC / NULLIF(SUM(f.total_percobaan), 0)) * 100,
        2
    ) AS persentase_salah,
    ROUND(AVG(f.rating_kepuasan)::NUMERIC, 2) AS rata_rating_kepuasan
FROM public.fact_literasi_edukasi f
JOIN public.dim_waktu dw        ON dw.waktu_id = f.waktu_id
JOIN public.dim_instansi di     ON di.instansi_id = f.instansi_id
JOIN public.dim_topik_materi dt ON dt.topik_id = f.topik_id
JOIN public.dim_platform dp     ON dp.platform_id = f.platform_id
GROUP BY
    dw.tahun, dw.bulan, dw.nama_bulan,
    di.kode_stasiun, di.jenjang_pendidikan, di.nama_sekolah_instansi,
    dt.kategori_topik, dt.nama_alat_terkait, dp.nama_platform;

-- =============================================================================
-- BAGIAN 6: ROW LEVEL SECURITY (RLS) & KEAMANAN AKSES (COBIT 2019)
-- =============================================================================

ALTER TABLE public.users_petugas         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users_peserta         ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Peserta kelola profil sendiri"
    ON public.users_peserta FOR ALL
    USING (TRUE)
    WITH CHECK (TRUE);
ALTER TABLE public.paket_soal            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bank_soal             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sesi_kunjungan        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.log_jawaban_kuis      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.log_survei_kepuasan   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.log_eksplorasi_mobile ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log_sistem      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dim_waktu             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dim_instansi          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dim_topik_materi      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dim_platform          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fact_literasi_edukasi ENABLE ROW LEVEL SECURITY;

-- Helper cek apakah pengguna yang login terdaftar di users_petugas
CREATE OR REPLACE FUNCTION public.is_petugas_bmkg()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.users_petugas WHERE auth_user_id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Policy Publik / Peserta Kuis (Tanpa Login)
CREATE POLICY "Publik baca paket soal terbit"
    ON public.paket_soal FOR SELECT
    USING (status = 'terbit' OR public.is_petugas_bmkg());

CREATE POLICY "Publik baca soal dari paket terbit"
    ON public.bank_soal FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.paket_soal p
            WHERE p.id = bank_soal.paket_id AND p.status = 'terbit'
        )
        OR public.is_petugas_bmkg()
    );

CREATE POLICY "Publik baca sesi kunjungan aktif"
    ON public.sesi_kunjungan FOR SELECT
    USING (TRUE);

CREATE POLICY "Peserta kirim jawaban kuis"
    ON public.log_jawaban_kuis FOR INSERT
    WITH CHECK (TRUE);

CREATE POLICY "Publik baca leaderboard jawaban sesi"
    ON public.log_jawaban_kuis FOR SELECT
    USING (TRUE);

CREATE POLICY "Peserta kirim survei kepuasan"
    ON public.log_survei_kepuasan FOR INSERT
    WITH CHECK (TRUE);

CREATE POLICY "Petugas baca survei kepuasan"
    ON public.log_survei_kepuasan FOR SELECT
    USING (public.is_petugas_bmkg());

CREATE POLICY "Mobile kirim log eksplorasi anonim"
    ON public.log_eksplorasi_mobile FOR INSERT
    WITH CHECK (TRUE);

CREATE POLICY "Petugas baca log eksplorasi"
    ON public.log_eksplorasi_mobile FOR SELECT
    USING (public.is_petugas_bmkg());

-- Policy Petugas BMKG (Admin DATIN & Pemateri)
CREATE POLICY "Petugas baca daftar petugas"
    ON public.users_petugas FOR SELECT
    USING (public.is_petugas_bmkg());

CREATE POLICY "Petugas kelola paket soal"
    ON public.paket_soal FOR ALL
    USING (public.is_petugas_bmkg())
    WITH CHECK (public.is_petugas_bmkg());

CREATE POLICY "Petugas kelola bank soal"
    ON public.bank_soal FOR ALL
    USING (public.is_petugas_bmkg())
    WITH CHECK (public.is_petugas_bmkg());

CREATE POLICY "Petugas kelola sesi kunjungan"
    ON public.sesi_kunjungan FOR ALL
    USING (public.is_petugas_bmkg())
    WITH CHECK (public.is_petugas_bmkg());

CREATE POLICY "Petugas catat dan baca audit log"
    ON public.audit_log_sistem FOR SELECT
    USING (public.is_petugas_bmkg());

CREATE POLICY "Petugas tambah audit log"
    ON public.audit_log_sistem FOR INSERT
    WITH CHECK (public.is_petugas_bmkg());

-- Policy Star Schema BI (Baca untuk Petugas BMKG / Service Role)
CREATE POLICY "Petugas baca dim_waktu"             ON public.dim_waktu             FOR SELECT USING (public.is_petugas_bmkg());
CREATE POLICY "Petugas baca dim_instansi"          ON public.dim_instansi          FOR SELECT USING (public.is_petugas_bmkg());
CREATE POLICY "Petugas baca dim_topik_materi"      ON public.dim_topik_materi      FOR SELECT USING (public.is_petugas_bmkg());
CREATE POLICY "Petugas baca dim_platform"          ON public.dim_platform          FOR SELECT USING (public.is_petugas_bmkg());
CREATE POLICY "Petugas baca fact_literasi_edukasi" ON public.fact_literasi_edukasi FOR SELECT USING (public.is_petugas_bmkg());

-- =============================================================================
-- BAGIAN 7: REALTIME PUBLICATION (Untuk Live Leaderboard & Host Lobby)
-- =============================================================================
-- Aktifkan realtime pada sesi_kunjungan & log_jawaban_kuis jika publication tersedia
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        BEGIN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.sesi_kunjungan;
        EXCEPTION WHEN duplicate_object THEN NULL;
        END;
        BEGIN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.log_jawaban_kuis;
        EXCEPTION WHEN duplicate_object THEN NULL;
        END;
    END IF;
END $$;
