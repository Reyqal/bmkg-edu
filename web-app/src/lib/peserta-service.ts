import { isSupabaseConfigured, supabase } from "./supabase";

export type WeatherAvatarId =
  | "sun"
  | "cloud"
  | "rain"
  | "wind"
  | "rainbow"
  | "radar";

export type PesertaJenjang =
  | "SD"
  | "SMP"
  | "SMA"
  | "SMA/SMK"
  | "Mahasiswa"
  | "Umum";

export interface UserPeserta {
  id: string;
  is_guest: boolean;
  email_or_username: string;
  nama_tampilan: string;
  avatar_cuaca: WeatherAvatarId;
  jenjang_pendidikan: PesertaJenjang;
  asal_sekolah_instansi: string;
  explored_instruments: string[];
  unlocked_badges: Record<string, string>;
  total_poin: number;
  sesi_kuis_count: number;
}

export interface WebBadgeDef {
  id: string;
  title: string;
  shortTitle: string;
  description: string;
  requirementHint: string;
  accentBg: string;
}

export const WEB_BADGE_CATALOG: WebBadgeDef[] = [
  {
    id: "penjelajah_pemula",
    title: "Penjelajah Pemula",
    shortTitle: "Penjelajah",
    description:
      "Berhasil membuka informasi alat pertama di Tur Virtual Taman Alat BMKG Palu.",
    requirementHint: "1/7 Alat",
    accentBg: "bg-bmkg-green-soft",
  },
  {
    id: "pendengar_setia",
    title: "Pendengar Setia",
    shortTitle: "Pendengar",
    description:
      "Memutar Audio Guide Bahasa Indonesia saat mempelajari instrumen meteorologi.",
    requirementHint: "Audio Guide",
    accentBg: "bg-bmkg-sky",
  },
  {
    id: "pawang_angin",
    title: "Pawang Angin",
    shortTitle: "Pawang Angin",
    description:
      "Menjelajahi Anemometer dan memahami risiko windshear di Lembah Palu.",
    requirementHint: "Anemometer",
    accentBg: "bg-bmkg-butter",
  },
  {
    id: "junior_observer",
    title: "Junior Observer BMKG Edu",
    shortTitle: "Junior Observer",
    description:
      "Menuntaskan eksplorasi seluruh 7 instrumen utama Taman Alat Stasiun Meteorologi Palu!",
    requirementHint: "7/7 Alat",
    accentBg: "bg-bmkg-butter",
  },
  {
    id: "siaga_teluk_palu",
    title: "Siaga Teluk Palu",
    shortTitle: "Siaga Cuaca",
    description:
      "Menyelesaikan Simulator Keputusan Cuaca Lokal dengan minimal 3 keputusan tepat.",
    requirementHint: "Simulasi",
    accentBg: "bg-bmkg-peach",
  },
  {
    id: "peserta_kuis_aktif",
    title: "Bintang Kuis Kelas",
    shortTitle: "Bintang Kuis",
    description:
      "Berhasil menyelesaikan sesi Kuis Kelas BMKG Edu bersama teman sekelas.",
    requirementHint: "Kuis Kelas",
    accentBg: "bg-bmkg-sky",
  },
];

export const WEATHER_AVATARS: {
  id: WeatherAvatarId;
  label: string;
  bg: string;
}[] = [
  { id: "sun", label: "Mentari Palu", bg: "bg-bmkg-butter" },
  { id: "cloud", label: "Awan Cumulus", bg: "bg-bmkg-sky" },
  { id: "rain", label: "Hujan Tropis", bg: "bg-[#DCEEFB]" },
  { id: "wind", label: "Angin Lembah", bg: "bg-bmkg-green-soft" },
  { id: "rainbow", label: "Pelangi Teluk", bg: "bg-bmkg-peach" },
  { id: "radar", label: "Pengamat Radar", bg: "bg-[#EFE6FA]" },
];

const LS_PESERTA = "bmkg_edu_user_peserta_v1";
const TOTAL_INSTRUMENTS = 7;

function formatToday(): string {
  return new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function createGuestPeserta(): UserPeserta {
  return {
    id: "guest-local",
    is_guest: true,
    email_or_username: "tamu@bmkg-edu.local",
    nama_tampilan: "Penjelajah Tamu",
    avatar_cuaca: "cloud",
    jenjang_pendidikan: "Umum",
    asal_sekolah_instansi: "Pengunjung Umum Palu",
    explored_instruments: [],
    unlocked_badges: {},
    total_poin: 0,
    sesi_kuis_count: 0,
  };
}

export function readLocalPeserta(): UserPeserta | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LS_PESERTA);
    if (!raw) return null;
    return JSON.parse(raw) as UserPeserta;
  } catch {
    return null;
  }
}

export function writeLocalPeserta(peserta: UserPeserta): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LS_PESERTA, JSON.stringify(peserta));
    window.dispatchEvent(new Event("bmkg-peserta-updated"));
  } catch {
    // ignore storage errors
  }
}

export function clearLocalPeserta(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LS_PESERTA);
    window.dispatchEvent(new Event("bmkg-peserta-updated"));
  } catch {
    // ignore
  }
}

export function getOrInitPeserta(): UserPeserta {
  const existing = readLocalPeserta();
  if (existing) return existing;
  const guest = createGuestPeserta();
  writeLocalPeserta(guest);
  return guest;
}

function deriveDisplayName(identifier: string): string {
  const clean = identifier.split("@")[0].replace(/[._-]+/g, " ").trim();
  if (!clean) return "Sobat BMKG";
  return clean
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

async function syncToSupabase(peserta: UserPeserta): Promise<void> {
  if (peserta.is_guest || !isSupabaseConfigured) return;
  try {
    await supabase.from("users_peserta").upsert(
      {
        id: peserta.id,
        email_or_username: peserta.email_or_username,
        nama_tampilan: peserta.nama_tampilan,
        avatar_cuaca: peserta.avatar_cuaca,
        jenjang_pendidikan: peserta.jenjang_pendidikan,
        asal_sekolah_instansi: peserta.asal_sekolah_instansi,
        explored_instruments: peserta.explored_instruments,
        unlocked_badges: peserta.unlocked_badges,
        total_poin: peserta.total_poin,
        sesi_kuis_count: peserta.sesi_kuis_count,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "email_or_username" }
    );
  } catch {
    // fallback lokal tetap aman jika tabel belum dibuat atau sedang offline
  }
}

export async function loginOrRegisterPeserta(params: {
  emailOrUsername: string;
  namaTampilan?: string;
  jenjang?: PesertaJenjang;
  asalSekolah?: string;
}): Promise<UserPeserta> {
  const key = params.emailOrUsername.trim().toLowerCase();

  // Cek apakah sudah ada profil di Supabase users_peserta
  if (isSupabaseConfigured) {
    try {
      const { data } = await supabase
        .from("users_peserta")
        .select("*")
        .eq("email_or_username", key)
        .maybeSingle();

      if (data) {
        const fetched: UserPeserta = {
          id: String(data.id),
          is_guest: false,
          email_or_username: String(data.email_or_username),
          nama_tampilan: String(data.nama_tampilan),
          avatar_cuaca: (data.avatar_cuaca as WeatherAvatarId) ?? "sun",
          jenjang_pendidikan:
            (data.jenjang_pendidikan as PesertaJenjang) ?? "SMA",
          asal_sekolah_instansi: String(
            data.asal_sekolah_instansi ?? "SMA Negeri 1 Palu"
          ),
          explored_instruments: Array.isArray(data.explored_instruments)
            ? (data.explored_instruments as string[])
            : [],
          unlocked_badges:
            (data.unlocked_badges as Record<string, string>) ?? {},
          total_poin: Number(data.total_poin ?? 0),
          sesi_kuis_count: Number(data.sesi_kuis_count ?? 0),
        };
        writeLocalPeserta(fetched);
        return fetched;
      }
    } catch {
      // lanjutkan buat lokal + upsert
    }
  }

  const prevLocal = readLocalPeserta();
  const reuseLocal =
    prevLocal &&
    !prevLocal.is_guest &&
    prevLocal.email_or_username.toLowerCase() === key;

  const peserta: UserPeserta = reuseLocal
    ? prevLocal
    : {
        id: crypto.randomUUID(),
        is_guest: false,
        email_or_username: key,
        nama_tampilan:
          params.namaTampilan?.trim() || deriveDisplayName(params.emailOrUsername),
        avatar_cuaca: "sun",
        jenjang_pendidikan: params.jenjang ?? "SMA",
        asal_sekolah_instansi: params.asalSekolah?.trim() || "SMA Negeri 1 Palu",
        explored_instruments: prevLocal?.is_guest
          ? prevLocal.explored_instruments
          : [],
        unlocked_badges: prevLocal?.is_guest ? prevLocal.unlocked_badges : {},
        total_poin: prevLocal?.is_guest ? prevLocal.total_poin : 0,
        sesi_kuis_count: prevLocal?.is_guest ? prevLocal.sesi_kuis_count : 0,
      };

  writeLocalPeserta(peserta);
  await syncToSupabase(peserta);
  return peserta;
}

export function enterAsGuest(): UserPeserta {
  const existing = readLocalPeserta();
  if (existing?.is_guest) return existing;
  const guest = createGuestPeserta();
  writeLocalPeserta(guest);
  return guest;
}

export async function updatePesertaProfile(updates: {
  nama_tampilan: string;
  avatar_cuaca: WeatherAvatarId;
  jenjang_pendidikan: PesertaJenjang;
  asal_sekolah_instansi: string;
}): Promise<{ peserta: UserPeserta; syncedSupabase: boolean }> {
  const current = getOrInitPeserta();
  const next: UserPeserta = {
    ...current,
    nama_tampilan: updates.nama_tampilan.trim() || current.nama_tampilan,
    avatar_cuaca: updates.avatar_cuaca,
    jenjang_pendidikan: updates.jenjang_pendidikan,
    asal_sekolah_instansi:
      updates.asal_sekolah_instansi.trim() || current.asal_sekolah_instansi,
  };

  writeLocalPeserta(next);

  let syncedSupabase = false;
  if (!next.is_guest && isSupabaseConfigured) {
    try {
      const { error } = await supabase.from("users_peserta").upsert(
        {
          id: next.id,
          email_or_username: next.email_or_username,
          nama_tampilan: next.nama_tampilan,
          avatar_cuaca: next.avatar_cuaca,
          jenjang_pendidikan: next.jenjang_pendidikan,
          asal_sekolah_instansi: next.asal_sekolah_instansi,
          explored_instruments: next.explored_instruments,
          unlocked_badges: next.unlocked_badges,
          total_poin: next.total_poin,
          sesi_kuis_count: next.sesi_kuis_count,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "email_or_username" }
      );
      syncedSupabase = !error;
    } catch {
      syncedSupabase = false;
    }
  }

  return { peserta: next, syncedSupabase };
}

export async function markWebInstrumentExplored(
  instrumentId: string
): Promise<{ peserta: UserPeserta; justCompletedAll: boolean }> {
  const current = getOrInitPeserta();
  const wasCompleted = current.explored_instruments.length >= TOTAL_INSTRUMENTS;
  const set = new Set(current.explored_instruments);
  const added = !set.has(instrumentId);
  set.add(instrumentId);

  const nextBadges = { ...current.unlocked_badges };
  const today = formatToday();
  if (set.size >= 1 && !nextBadges.penjelajah_pemula) {
    nextBadges.penjelajah_pemula = today;
  }
  if (instrumentId === "anemometer" && !nextBadges.pawang_angin) {
    nextBadges.pawang_angin = today;
  }

  const justCompletedAll = !wasCompleted && set.size >= TOTAL_INSTRUMENTS;
  if (justCompletedAll && !nextBadges.junior_observer) {
    nextBadges.junior_observer = today;
  }

  const next: UserPeserta = {
    ...current,
    explored_instruments: Array.from(set),
    unlocked_badges: nextBadges,
    total_poin:
      current.total_poin + (added ? 50 : 0) + (justCompletedAll ? 250 : 0),
  };

  writeLocalPeserta(next);
  await syncToSupabase(next);
  return { peserta: next, justCompletedAll };
}

export async function recordWebAudioPlayed(): Promise<UserPeserta> {
  const current = getOrInitPeserta();
  if (current.unlocked_badges.pendengar_setia) return current;
  const next: UserPeserta = {
    ...current,
    unlocked_badges: {
      ...current.unlocked_badges,
      pendengar_setia: formatToday(),
    },
  };
  writeLocalPeserta(next);
  await syncToSupabase(next);
  return next;
}

export async function recordWebSimulationCompleted(
  correctCount: number
): Promise<UserPeserta> {
  const current = getOrInitPeserta();
  const nextBadges = { ...current.unlocked_badges };
  if (correctCount >= 3 && !nextBadges.siaga_teluk_palu) {
    nextBadges.siaga_teluk_palu = formatToday();
  }
  const next: UserPeserta = {
    ...current,
    unlocked_badges: nextBadges,
    total_poin: current.total_poin + correctCount * 60,
  };
  writeLocalPeserta(next);
  await syncToSupabase(next);
  return next;
}

export async function recordWebQuizFinished(score: number): Promise<UserPeserta> {
  const current = getOrInitPeserta();
  const nextBadges = { ...current.unlocked_badges };
  if (!nextBadges.peserta_kuis_aktif) {
    nextBadges.peserta_kuis_aktif = formatToday();
  }
  const next: UserPeserta = {
    ...current,
    unlocked_badges: nextBadges,
    total_poin: current.total_poin + score,
    sesi_kuis_count: current.sesi_kuis_count + 1,
  };
  writeLocalPeserta(next);
  await syncToSupabase(next);
  return next;
}
