-- =============================================================================
-- Migrasi Tambahan: Tabel users_peserta untuk Portal Pelajar & Umum (Web & Mobile)
-- Jalankan di Supabase SQL Editor bila schema.sql sebelumnya sudah dijalankan.
-- =============================================================================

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

COMMENT ON TABLE public.users_peserta IS 'Profil opsional Pelajar & Umum yang login untuk menyimpan avatar cuaca, asal sekolah, progres eksplorasi 7 alat, dan koleksi lencana.';

CREATE INDEX IF NOT EXISTS idx_users_peserta_email ON public.users_peserta(email_or_username);

ALTER TABLE public.users_peserta ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public' AND tablename = 'users_peserta' AND policyname = 'Peserta kelola profil sendiri'
    ) THEN
        CREATE POLICY "Peserta kelola profil sendiri"
            ON public.users_peserta FOR ALL
            USING (TRUE)
            WITH CHECK (TRUE);
    END IF;
END $$;
