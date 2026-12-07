export type KategoriTopik =
  | "Instrumen"
  | "Cuaca Penerbangan"
  | "Cuaca Maritim"
  | "Mitigasi";

export type TargetJenjang =
  | "SD"
  | "SMP"
  | "SMA"
  | "SMA/SMK"
  | "Mahasiswa"
  | "Umum"
  | "SD / SMP"
  | "SMP / SMA"
  | "SMA / Umum";

export type StatusPaket = "draft" | "terbit";
export type SumberInput = "ai_generated" | "import_csv" | "manual";
export type StatusSesi = "menunggu" | "berlangsung" | "selesai";
export type JenisKegiatan = "Kunjungan Kantor" | "Goes to School";
export type PlatformAkses = "mobile_android" | "web_browser";
export type AuditAksi =
  | "CREATE_PAKET"
  | "AI_GENERATE_SOAL"
  | "PUBLISH_PAKET"
  | "CREATE_SESI"
  | "UPDATE_PAKET"
  | "END_SESI";

export interface UserPetugas {
  id: string;
  nama: string;
  nip_username: string;
  kode_stasiun: string;
  role: "admin_datin" | "pemateri";
}

export interface BankSoal {
  id: string;
  paket_id: string;
  kode_alat_terkait: string | null;
  kategori_topik: KategoriTopik;
  pertanyaan: string;
  opsi_a: string;
  opsi_b: string;
  opsi_c: string;
  opsi_d: string;
  jawaban_benar: "A" | "B" | "C" | "D";
  penjelasan_edukasi: string;
  sumber_input: SumberInput;
  urutan: number;
  sumber_label?: string;
}

export interface PaketSoal {
  id: string;
  judul_paket: string;
  deskripsi: string;
  kategori_topik: KategoriTopik;
  target_jenjang: TargetJenjang;
  status: StatusPaket;
  created_by: string | null;
  created_at: string;
  updated_at?: string;
  soal: BankSoal[];
}

export interface SesiKunjungan {
  id: string;
  room_code: string;
  paket_id: string;
  judul_paket?: string;
  kode_stasiun: string;
  nama_instansi_sekolah: string;
  jenjang: "SD" | "SMP" | "SMA" | "SMA/SMK" | "Mahasiswa" | "Umum";
  jenis_kegiatan: JenisKegiatan;
  tanggal_kegiatan: string;
  status_sesi: StatusSesi;
  peserta_terdaftar?: { nama: string; platform: PlatformAkses }[];
}

export interface LeaderboardRow {
  nama_peserta: string;
  platform_akses: PlatformAkses;
  total_skor: number;
  jumlah_benar: number;
  total_jawab: number;
}

export interface AuditLogItem {
  id: string;
  petugas_id: string | null;
  petugas_nama?: string;
  aksi: AuditAksi;
  entitas_target: string;
  detail_aktivitas: Record<string, unknown>;
  created_at: string;
}

export interface BiFactRow {
  fact_id: number;
  tahun: number;
  bulan: number;
  nama_bulan: string;
  tanggal: string;
  kode_stasiun: string;
  nama_sekolah_instansi: string;
  jenjang_pendidikan: "SD" | "SMP" | "SMA" | "SMA/SMK" | "Mahasiswa" | "Umum";
  jenis_kegiatan: JenisKegiatan;
  kategori_topik: KategoriTopik;
  nama_alat_terkait: string;
  nama_platform: "Web Instant Quiz" | "Mobile Android Quiz" | "Mobile Virtual Tour";
  jumlah_peserta: number;
  total_percobaan: number;
  total_jawaban_benar: number;
  skor_persentase: number;
  rating_kepuasan: number;
}

export interface RecentSessionSummary {
  room_code: string;
  sekolah: string;
  jenjang: string;
  jenis_kegiatan: JenisKegiatan;
  peserta: number;
  skor_rata: number;
  kepuasan: number;
  tanggal: string;
}
