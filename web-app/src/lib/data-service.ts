import { isSupabaseConfigured, supabase } from "./supabase";
import {
  DEFAULT_PETUGAS,
  INITIAL_AUDIT_LOGS,
  INITIAL_BI_FACTS,
  INITIAL_PAKET_SOAL,
  INITIAL_SESI_KUNJUNGAN,
} from "./mock-data";
import type {
  AuditAksi,
  AuditLogItem,
  BankSoal,
  BiFactRow,
  JenisKegiatan,
  KategoriTopik,
  LeaderboardRow,
  PaketSoal,
  PlatformAkses,
  SesiKunjungan,
  StatusPaket,
  StatusSesi,
  TargetJenjang,
} from "./types";

const LS_PAKET = "bmkg_edu_paket_soal_v1";
const LS_SESI = "bmkg_edu_sesi_kunjungan_v1";
const LS_AUDIT = "bmkg_edu_audit_log_v1";
const LS_ANSWERS = "bmkg_edu_quiz_answers_v1";
const LS_PETUGAS = "bmkg_edu_active_petugas_v1";
const LS_LOBBY = "bmkg_edu_lobby_participants_v1";

export interface LobbyParticipant {
  nama: string;
  platform: PlatformAkses;
  joined_at: string;
}

export function registerLobbyParticipant(
  sesiId: string,
  nama: string,
  platform: PlatformAkses
): LobbyParticipant[] {
  const all = readLS<Record<string, LobbyParticipant[]>>(LS_LOBBY, {});
  const list = all[sesiId] ?? [];
  const cleanName = nama.trim();
  if (!cleanName) return list;

  const exists = list.some(
    (p) => p.nama.toLowerCase() === cleanName.toLowerCase()
  );
  const next = exists
    ? list
    : [
        ...list,
        { nama: cleanName, platform, joined_at: new Date().toISOString() },
      ];
  writeLS(LS_LOBBY, { ...all, [sesiId]: next });
  return next;
}

export async function fetchLobbyParticipants(
  sesiId: string
): Promise<LobbyParticipant[]> {
  const map = new Map<string, LobbyParticipant>();

  // 1. Peserta lokal (Ruang Tunggu lintas tab)
  const localMap = readLS<Record<string, LobbyParticipant[]>>(LS_LOBBY, {});
  for (const p of localMap[sesiId] ?? []) {
    map.set(p.nama.toLowerCase(), p);
  }

  // 2. Peserta yang sudah pernah mengirim jawaban pada sesi ini (Supabase / lokal)
  if (isSupabaseConfigured) {
    try {
      const { data } = await supabase
        .from("log_jawaban_kuis")
        .select("nama_peserta, platform_akses, created_at")
        .eq("sesi_id", sesiId);
      for (const row of data ?? []) {
        const nama = String(row.nama_peserta ?? "").trim();
        if (!nama) continue;
        if (!map.has(nama.toLowerCase())) {
          map.set(nama.toLowerCase(), {
            nama,
            platform: (row.platform_akses as PlatformAkses) ?? "web_browser",
            joined_at: String(row.created_at ?? new Date().toISOString()),
          });
        }
      }
    } catch {
      // ignore offline
    }
  }

  return Array.from(map.values());
}

export async function fetchSessionStatusById(
  sesiId: string
): Promise<StatusSesi | null> {
  if (isSupabaseConfigured) {
    try {
      const { data } = await supabase
        .from("sesi_kunjungan")
        .select("status_sesi")
        .eq("id", sesiId)
        .maybeSingle();
      if (data?.status_sesi) return data.status_sesi as StatusSesi;
    } catch {
      // fallback lokal
    }
  }
  const sessions = readLS<SesiKunjungan[]>(LS_SESI, INITIAL_SESI_KUNJUNGAN);
  return sessions.find((s) => s.id === sesiId)?.status_sesi ?? null;
}

function readLS<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLS<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

export function normalizeRoomCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function formatRoomCodeDisplay(code: string): string {
  const clean = normalizeRoomCode(code);
  if (clean.length === 6) return `${clean.slice(0, 3)}-${clean.slice(3)}`;
  return clean;
}

export function getActivePetugas() {
  return readLS(LS_PETUGAS, DEFAULT_PETUGAS);
}

export function setActivePetugas(petugas: typeof DEFAULT_PETUGAS) {
  writeLS(LS_PETUGAS, petugas);
}

// =============================================================================
// AUDIT LOG SISTEM (COBIT 2019 — Append-Only)
// =============================================================================

export async function recordAuditLog(params: {
  aksi: AuditAksi;
  entitas_target: string;
  detail_aktivitas: Record<string, unknown>;
}): Promise<AuditLogItem> {
  const petugas = getActivePetugas();
  const entry: AuditLogItem = {
    id: crypto.randomUUID(),
    petugas_id: petugas.id,
    petugas_nama: petugas.nama,
    aksi: params.aksi,
    entitas_target: params.entitas_target,
    detail_aktivitas: params.detail_aktivitas,
    created_at: new Date().toISOString(),
  };

  if (isSupabaseConfigured) {
    try {
      await supabase.from("audit_log_sistem").insert({
        petugas_id: petugas.id,
        aksi: params.aksi,
        entitas_target: params.entitas_target,
        detail_aktivitas: params.detail_aktivitas,
      });
    } catch {
      // fallback tetap simpan lokal
    }
  }

  const current = readLS<AuditLogItem[]>(LS_AUDIT, INITIAL_AUDIT_LOGS);
  writeLS(LS_AUDIT, [entry, ...current].slice(0, 50));
  return entry;
}

export async function fetchAuditLogs(): Promise<AuditLogItem[]> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase
        .from("audit_log_sistem")
        .select("id, petugas_id, aksi, entitas_target, detail_aktivitas, created_at, users_petugas(nama)")
        .order("created_at", { ascending: false })
        .limit(20);
      if (!error && data && data.length > 0) {
        return data.map((row) => {
          const u = row.users_petugas as unknown as { nama?: string } | null;
          return {
            id: row.id as string,
            petugas_id: row.petugas_id as string | null,
            petugas_nama: u?.nama ?? "Petugas BMKG",
            aksi: row.aksi as AuditAksi,
            entitas_target: row.entitas_target as string,
            detail_aktivitas:
              (row.detail_aktivitas as Record<string, unknown>) ?? {},
            created_at: row.created_at as string,
          };
        });
      }
    } catch {
      // fallback lokal
    }
  }
  return readLS<AuditLogItem[]>(LS_AUDIT, INITIAL_AUDIT_LOGS);
}

// =============================================================================
// PAKET SOAL & BANK SOAL (CRUD + Audit Otomatis)
// =============================================================================

export async function fetchPaketList(): Promise<PaketSoal[]> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase
        .from("paket_soal")
        .select(
          "id, judul_paket, deskripsi, kategori_topik, target_jenjang, status, created_by, created_at, bank_soal(*)"
        )
        .order("created_at", { ascending: false });

      if (!error && data && data.length > 0) {
        return data.map((p) => ({
          id: p.id as string,
          judul_paket: p.judul_paket as string,
          deskripsi: (p.deskripsi as string) ?? "",
          kategori_topik: p.kategori_topik as KategoriTopik,
          target_jenjang: p.target_jenjang as TargetJenjang,
          status: p.status as StatusPaket,
          created_by: p.created_by as string | null,
          created_at: p.created_at as string,
          soal: ((p.bank_soal as unknown as BankSoal[]) ?? []).sort(
            (a, b) => (a.urutan ?? 0) - (b.urutan ?? 0)
          ),
        }));
      }
    } catch {
      // fallback lokal
    }
  }
  return readLS<PaketSoal[]>(LS_PAKET, INITIAL_PAKET_SOAL);
}

export async function savePaketSoal(params: {
  id?: string;
  judul_paket: string;
  deskripsi: string;
  kategori_topik: KategoriTopik;
  target_jenjang: TargetJenjang;
  status: StatusPaket;
  soal: Omit<BankSoal, "id" | "paket_id">[];
  hadAiGenerated?: boolean;
}): Promise<PaketSoal> {
  const petugas = getActivePetugas();
  const isNew = !params.id;
  const paketId = params.id ?? crypto.randomUUID();
  const now = new Date().toISOString();

  const normalizedSoal: BankSoal[] = params.soal.map((s, idx) => ({
    ...s,
    id: crypto.randomUUID(),
    paket_id: paketId,
    urutan: idx + 1,
  }));

  const saved: PaketSoal = {
    id: paketId,
    judul_paket: params.judul_paket,
    deskripsi: params.deskripsi,
    kategori_topik: params.kategori_topik,
    target_jenjang: params.target_jenjang,
    status: params.status,
    created_by: petugas.id,
    created_at: now,
    updated_at: now,
    soal: normalizedSoal,
  };

  if (isSupabaseConfigured) {
    try {
      await supabase.from("paket_soal").upsert({
        id: paketId,
        judul_paket: saved.judul_paket,
        deskripsi: saved.deskripsi,
        kategori_topik: saved.kategori_topik,
        target_jenjang: saved.target_jenjang,
        status: saved.status,
        created_by: petugas.id,
      });

      await supabase.from("bank_soal").delete().eq("paket_id", paketId);
      if (normalizedSoal.length > 0) {
        await supabase.from("bank_soal").insert(
          normalizedSoal.map((q) => ({
            id: q.id,
            paket_id: paketId,
            kode_alat_terkait: q.kode_alat_terkait,
            kategori_topik: q.kategori_topik,
            pertanyaan: q.pertanyaan,
            opsi_a: q.opsi_a,
            opsi_b: q.opsi_b,
            opsi_c: q.opsi_c,
            opsi_d: q.opsi_d,
            jawaban_benar: q.jawaban_benar,
            penjelasan_edukasi: q.penjelasan_edukasi,
            sumber_input: q.sumber_input,
            urutan: q.urutan,
          }))
        );
      }
    } catch {
      // tetap simpan ke localStorage
    }
  }

  const list = readLS<PaketSoal[]>(LS_PAKET, INITIAL_PAKET_SOAL);
  const nextList = isNew
    ? [saved, ...list]
    : list.map((item) => (item.id === paketId ? saved : item));
  writeLS(LS_PAKET, nextList);

  // Pencatatan otomatis ke audit_log_sistem sesuai COBIT 2019
  await recordAuditLog({
    aksi: isNew ? "CREATE_PAKET" : "UPDATE_PAKET",
    entitas_target: `paket_soal:${saved.judul_paket}`,
    detail_aktivitas: {
      paket_id: paketId,
      kategori: saved.kategori_topik,
      jumlah_soal: normalizedSoal.length,
      status: saved.status,
    },
  });

  if (params.hadAiGenerated) {
    await recordAuditLog({
      aksi: "AI_GENERATE_SOAL",
      entitas_target: `paket_soal:${saved.judul_paket}`,
      detail_aktivitas: {
        paket_id: paketId,
        jumlah_soal_ai: normalizedSoal.filter(
          (q) => q.sumber_input === "ai_generated"
        ).length,
      },
    });
  }

  if (params.status === "terbit") {
    await recordAuditLog({
      aksi: "PUBLISH_PAKET",
      entitas_target: `paket_soal:${saved.judul_paket}`,
      detail_aktivitas: {
        paket_id: paketId,
        jumlah_soal: normalizedSoal.length,
        verifikasi_petugas: true,
        stasiun: petugas.kode_stasiun,
      },
    });
  }

  return saved;
}

// =============================================================================
// SESI KUNJUNGAN & KUIS REAL-TIME
// =============================================================================

export async function fetchSessions(): Promise<SesiKunjungan[]> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase
        .from("sesi_kunjungan")
        .select("*, paket_soal(judul_paket)")
        .order("created_at", { ascending: false });
      if (!error && data && data.length > 0) {
        return data.map((s) => {
          const pk = s.paket_soal as unknown as { judul_paket?: string } | null;
          return {
            id: s.id as string,
            room_code: s.room_code as string,
            paket_id: s.paket_id as string,
            judul_paket: pk?.judul_paket ?? "Paket Soal BMKG",
            kode_stasiun: s.kode_stasiun as string,
            nama_instansi_sekolah: s.nama_instansi_sekolah as string,
            jenjang: s.jenjang as SesiKunjungan["jenjang"],
            jenis_kegiatan: s.jenis_kegiatan as JenisKegiatan,
            tanggal_kegiatan: s.tanggal_kegiatan as string,
            status_sesi: s.status_sesi as StatusSesi,
          };
        });
      }
    } catch {
      // fallback
    }
  }
  return readLS<SesiKunjungan[]>(LS_SESI, INITIAL_SESI_KUNJUNGAN);
}

export async function createSesiKunjungan(params: {
  paket_id: string;
  judul_paket: string;
  kode_stasiun: string;
  nama_instansi_sekolah: string;
  jenjang: SesiKunjungan["jenjang"];
  jenis_kegiatan: JenisKegiatan;
}): Promise<SesiKunjungan> {
  const petugas = getActivePetugas();
  const suffix = Math.floor(100 + Math.random() * 899);
  const prefix = params.kode_stasiun === "WAML" ? "PLU" : "BMK";
  const room_code = `${prefix}${suffix}`;
  const today = new Date().toISOString().slice(0, 10);

  const sesi: SesiKunjungan = {
    id: crypto.randomUUID(),
    room_code,
    paket_id: params.paket_id,
    judul_paket: params.judul_paket,
    kode_stasiun: params.kode_stasiun,
    nama_instansi_sekolah: params.nama_instansi_sekolah,
    jenjang: params.jenjang,
    jenis_kegiatan: params.jenis_kegiatan,
    tanggal_kegiatan: today,
    status_sesi: "menunggu",
    peserta_terdaftar: [],
  };

  if (isSupabaseConfigured) {
    try {
      await supabase.from("sesi_kunjungan").insert({
        id: sesi.id,
        room_code: sesi.room_code,
        paket_id: sesi.paket_id,
        kode_stasiun: sesi.kode_stasiun,
        nama_instansi_sekolah: sesi.nama_instansi_sekolah,
        jenjang: sesi.jenjang,
        jenis_kegiatan: sesi.jenis_kegiatan,
        tanggal_kegiatan: sesi.tanggal_kegiatan,
        status_sesi: sesi.status_sesi,
        created_by: petugas.id,
      });
    } catch {
      // fallback lokal
    }
  }

  const current = readLS<SesiKunjungan[]>(LS_SESI, INITIAL_SESI_KUNJUNGAN);
  writeLS(LS_SESI, [sesi, ...current]);

  await recordAuditLog({
    aksi: "CREATE_SESI",
    entitas_target: `sesi_kunjungan:${room_code}`,
    detail_aktivitas: {
      room_code,
      instansi: sesi.nama_instansi_sekolah,
      jenjang: sesi.jenjang,
      jenis_kegiatan: sesi.jenis_kegiatan,
    },
  });

  return sesi;
}

export async function updateSesiStatus(
  sesiId: string,
  roomCode: string,
  status: StatusSesi
): Promise<void> {
  if (isSupabaseConfigured) {
    try {
      await supabase
        .from("sesi_kunjungan")
        .update({ status_sesi: status })
        .eq("id", sesiId);
    } catch {
      // fallback
    }
  }
  const list = readLS<SesiKunjungan[]>(LS_SESI, INITIAL_SESI_KUNJUNGAN);
  writeLS(
    LS_SESI,
    list.map((s) => (s.id === sesiId ? { ...s, status_sesi: status } : s))
  );

  if (status === "selesai") {
    await recordAuditLog({
      aksi: "END_SESI",
      entitas_target: `sesi_kunjungan:${roomCode}`,
      detail_aktivitas: { status_sesi: "selesai" },
    });
  }
}

export async function findSessionForStudent(rawCode: string): Promise<{
  session: SesiKunjungan;
  questions: BankSoal[];
} | null> {
  const code = normalizeRoomCode(rawCode);
  if (code.length < 4) return null;

  if (isSupabaseConfigured) {
    try {
      const { data: sRow } = await supabase
        .from("sesi_kunjungan")
        .select("*, paket_soal(judul_paket)")
        .eq("room_code", code)
        .maybeSingle();

      if (sRow) {
        const { data: qRows } = await supabase
          .from("bank_soal")
          .select("*")
          .eq("paket_id", sRow.paket_id)
          .order("urutan", { ascending: true });

        if (qRows && qRows.length > 0) {
          const pk = sRow.paket_soal as unknown as {
            judul_paket?: string;
          } | null;
          return {
            session: {
              id: sRow.id as string,
              room_code: sRow.room_code as string,
              paket_id: sRow.paket_id as string,
              judul_paket: pk?.judul_paket ?? "Kuis BMKG Edu",
              kode_stasiun: sRow.kode_stasiun as string,
              nama_instansi_sekolah: sRow.nama_instansi_sekolah as string,
              jenjang: sRow.jenjang as SesiKunjungan["jenjang"],
              jenis_kegiatan: sRow.jenis_kegiatan as JenisKegiatan,
              tanggal_kegiatan: sRow.tanggal_kegiatan as string,
              status_sesi: sRow.status_sesi as StatusSesi,
            },
            questions: qRows as BankSoal[],
          };
        }
      }
    } catch {
      // fallback lokal
    }
  }

  const sessions = readLS<SesiKunjungan[]>(LS_SESI, INITIAL_SESI_KUNJUNGAN);
  const found = sessions.find(
    (s) => normalizeRoomCode(s.room_code) === code
  );
  if (!found) return null;

  const packets = readLS<PaketSoal[]>(LS_PAKET, INITIAL_PAKET_SOAL);
  const paket =
    packets.find((p) => p.id === found.paket_id) ?? packets[0];

  return {
    session: { ...found, judul_paket: paket.judul_paket },
    questions: paket.soal,
  };
}

interface StoredAnswer {
  sesi_id: string;
  nama_peserta: string;
  platform_akses: PlatformAkses;
  soal_id: string;
  jawaban_dipilih: string;
  is_correct: boolean;
  waktu_jawab_detik: number;
}

export async function submitStudentAnswer(params: StoredAnswer): Promise<void> {
  if (isSupabaseConfigured) {
    try {
      await supabase.from("log_jawaban_kuis").upsert(params, {
        onConflict: "sesi_id,nama_peserta,soal_id",
      });
    } catch {
      // fallback lokal
    }
  }

  const all = readLS<StoredAnswer[]>(LS_ANSWERS, []);
  const filtered = all.filter(
    (a) =>
      !(
        a.sesi_id === params.sesi_id &&
        a.nama_peserta.toLowerCase() === params.nama_peserta.toLowerCase() &&
        a.soal_id === params.soal_id
      )
  );
  writeLS(LS_ANSWERS, [...filtered, params]);
}

export async function fetchSessionLeaderboard(
  sesiId: string,
  currentUserName?: string,
  localScore = 0,
  localCorrect = 0
): Promise<LeaderboardRow[]> {
  const map = new Map<string, LeaderboardRow>();

  if (isSupabaseConfigured) {
    try {
      const { data } = await supabase
        .from("log_jawaban_kuis")
        .select("nama_peserta, platform_akses, is_correct, waktu_jawab_detik")
        .eq("sesi_id", sesiId);

      if (data && data.length > 0) {
        for (const row of data) {
          const name = row.nama_peserta as string;
          const ok = Boolean(row.is_correct);
          const sec = Number(row.waktu_jawab_detik ?? 20);
          const pts = ok ? 200 + Math.max(0, Math.min(15, 20 - sec)) * 5 : 0;
          const prev = map.get(name.toLowerCase()) ?? {
            nama_peserta: name,
            platform_akses: (row.platform_akses as PlatformAkses) ?? "web_browser",
            total_skor: 0,
            jumlah_benar: 0,
            total_jawab: 0,
          };
          prev.total_skor += pts;
          prev.jumlah_benar += ok ? 1 : 0;
          prev.total_jawab += 1;
          map.set(name.toLowerCase(), prev);
        }
      }
    } catch {
      // fallback ke lokal di bawah
    }
  }

  // Jika belum ada data dari Supabase, cek jawaban nyata yang tersimpan di localStorage untuk sesi ini
  if (map.size === 0) {
    const localAnswers = readLS<StoredAnswer[]>(LS_ANSWERS, []).filter(
      (a) => a.sesi_id === sesiId
    );
    for (const row of localAnswers) {
      const ok = Boolean(row.is_correct);
      const sec = Number(row.waktu_jawab_detik ?? 20);
      const pts = ok ? 200 + Math.max(0, Math.min(15, 20 - sec)) * 5 : 0;
      const key = row.nama_peserta.toLowerCase();
      const prev = map.get(key) ?? {
        nama_peserta: row.nama_peserta,
        platform_akses: row.platform_akses,
        total_skor: 0,
        jumlah_benar: 0,
        total_jawab: 0,
      };
      prev.total_skor += pts;
      prev.jumlah_benar += ok ? 1 : 0;
      prev.total_jawab += 1;
      map.set(key, prev);
    }
  }

  // Sertakan skor peserta yang sedang aktif bermain bila belum tersinkron
  if (currentUserName) {
    const key = currentUserName.toLowerCase();
    const existing = map.get(key);
    if (!existing || localScore > existing.total_skor) {
      map.set(key, {
        nama_peserta: currentUserName,
        platform_akses: existing?.platform_akses ?? "web_browser",
        total_skor: localScore,
        jumlah_benar: localCorrect,
        total_jawab: Math.max(existing?.total_jawab ?? 0, localCorrect),
      });
    }
  }

  return Array.from(map.values()).sort((a, b) => b.total_skor - a.total_skor);
}

export async function submitStudentSurvey(params: {
  sesi_id: string;
  nama_peserta: string;
  rating_kepuasan: number;
  komentar?: string;
}): Promise<void> {
  if (isSupabaseConfigured) {
    try {
      await supabase.from("log_survei_kepuasan").upsert(
        {
          sesi_id: params.sesi_id,
          nama_peserta: params.nama_peserta,
          platform_akses: "web_browser",
          rating_kepuasan: params.rating_kepuasan,
          komentar: params.komentar ?? null,
        },
        { onConflict: "sesi_id,nama_peserta" }
      );
    } catch {
      // ignore offline
    }
  }
}

// =============================================================================
// DASHBOARD BI (STAR SCHEMA — PRD 5.3)
// =============================================================================

export async function fetchBiFactRows(): Promise<{
  rows: BiFactRow[];
  source: "supabase" | "demo";
}> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase
        .from("fact_literasi_edukasi")
        .select(
          `
          fact_id,
          jumlah_peserta,
          total_percobaan,
          total_jawaban_benar,
          skor_persentase,
          rating_kepuasan,
          dim_waktu(tahun, bulan, nama_bulan, tanggal),
          dim_instansi(kode_stasiun, nama_sekolah_instansi, jenjang_pendidikan, jenis_kegiatan),
          dim_topik_materi(kategori_topik, nama_alat_terkait),
          dim_platform(nama_platform)
        `
        );

      if (!error && data && data.length > 0) {
        const mapped: BiFactRow[] = data.map((r) => {
          const w = r.dim_waktu as unknown as Record<string, unknown>;
          const i = r.dim_instansi as unknown as Record<string, unknown>;
          const t = r.dim_topik_materi as unknown as Record<string, unknown>;
          const p = r.dim_platform as unknown as Record<string, unknown>;
          return {
            fact_id: Number(r.fact_id),
            tahun: Number(w?.tahun ?? 2026),
            bulan: Number(w?.bulan ?? 1),
            nama_bulan: String(w?.nama_bulan ?? "Januari"),
            tanggal: String(w?.tanggal ?? "2026-01-01"),
            kode_stasiun: String(i?.kode_stasiun ?? "WAML"),
            nama_sekolah_instansi: String(i?.nama_sekolah_instansi ?? "-"),
            jenjang_pendidikan: String(
              i?.jenjang_pendidikan ?? "SMA"
            ) as BiFactRow["jenjang_pendidikan"],
            jenis_kegiatan: String(
              i?.jenis_kegiatan ?? "Kunjungan Kantor"
            ) as JenisKegiatan,
            kategori_topik: String(
              t?.kategori_topik ?? "Instrumen"
            ) as KategoriTopik,
            nama_alat_terkait: String(t?.nama_alat_terkait ?? "Umum"),
            nama_platform: String(
              p?.nama_platform ?? "Web Instant Quiz"
            ) as BiFactRow["nama_platform"],
            jumlah_peserta: Number(r.jumlah_peserta ?? 0),
            total_percobaan: Number(r.total_percobaan ?? 0),
            total_jawaban_benar: Number(r.total_jawaban_benar ?? 0),
            skor_persentase: Number(r.skor_persentase ?? 0),
            rating_kepuasan: Number(r.rating_kepuasan ?? 4.8),
          };
        });
        return { rows: mapped, source: "supabase" };
      }
    } catch {
      // fallback demo
    }
  }
  return { rows: INITIAL_BI_FACTS, source: "demo" };
}
