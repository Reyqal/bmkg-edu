"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  CheckCircle2,
  Lock,
  Save,
  Sparkles,
  UserCheck,
} from "lucide-react";
import UserNavbar from "@/components/user/UserNavbar";
import WeatherAvatar from "@/components/user/WeatherAvatar";
import {
  getOrInitPeserta,
  updatePesertaProfile,
  WEATHER_AVATARS,
  WEB_BADGE_CATALOG,
  type PesertaJenjang,
  type UserPeserta,
  type WeatherAvatarId,
} from "@/lib/peserta-service";

export default function ProfilPenggunaPage() {
  const [peserta, setPeserta] = useState<UserPeserta | null>(null);
  const [namaTampilan, setNamaTampilan] = useState("");
  const [avatarCuaca, setAvatarCuaca] = useState<WeatherAvatarId>("sun");
  const [jenjang, setJenjang] = useState<PesertaJenjang>("SMA");
  const [asalSekolah, setAsalSekolah] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const [badgeFilter, setBadgeFilter] = useState<
    "semua" | "terbuka" | "terkunci"
  >("semua");
  const [selectedBadgeId, setSelectedBadgeId] = useState<string>(
    WEB_BADGE_CATALOG[0].id
  );

  useEffect(() => {
    const sync = () => {
      const p = getOrInitPeserta();
      setPeserta(p);
      setNamaTampilan(p.nama_tampilan);
      setAvatarCuaca(p.avatar_cuaca);
      setJenjang(p.jenjang_pendidikan);
      setAsalSekolah(p.asal_sekolah_instansi);
    };
    const t = setTimeout(sync, 0);
    return () => clearTimeout(t);
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveNotice(null);

    const { peserta: updated, syncedSupabase } = await updatePesertaProfile({
      nama_tampilan: namaTampilan,
      avatar_cuaca: avatarCuaca,
      jenjang_pendidikan: jenjang,
      asal_sekolah_instansi: asalSekolah,
    });

    setPeserta(updated);
    setSaving(false);
    setSaveNotice(
      updated.is_guest
        ? "Profil tamu disimpan di perangkat ini! Nama tampilanmu akan otomatis terisi di form /kuis."
        : syncedSupabase
          ? "Profil berhasil disimpan ke tabel users_peserta (Supabase) & otomatis mengisi form /kuis!"
          : "Profil tersimpan lokal & otomatis mengisi form /kuis (jalankan migration_users_peserta.sql di Supabase untuk sinkron cloud)."
    );
  }

  const unlocked = peserta?.unlocked_badges ?? {};
  const unlockedCount = Object.keys(unlocked).length;
  const totalBadges = WEB_BADGE_CATALOG.length;

  const filteredBadges = WEB_BADGE_CATALOG.filter((b) => {
    const isOpen = Boolean(unlocked[b.id]);
    if (badgeFilter === "terbuka") return isOpen;
    if (badgeFilter === "terkunci") return !isOpen;
    return true;
  });

  const selectedBadge =
    WEB_BADGE_CATALOG.find((b) => b.id === selectedBadgeId) ??
    WEB_BADGE_CATALOG[0];

  return (
    <div className="min-h-screen bmkg-pastel-sky-bg flex flex-col">
      <UserNavbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              Profil &amp; Lencana Saya
            </h1>
            <p className="text-xs sm:text-sm text-bmkg-muted">
              Atur avatar cuaca, identitas sekolah, dan pantau koleksi lencana
              literasi BMKG Edu
            </p>
          </div>
          {peserta?.is_guest && (
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-full border-2 border-bmkg-brown bg-bmkg-butter px-4 py-2 font-display text-xs sm:text-sm font-semibold hover:brightness-95"
            >
              <UserCheck className="h-4 w-4" /> Masuk Akun untuk Simpan ke
              Supabase
            </Link>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Kolom Kiri: Form Edit Profil & Avatar Cuaca */}
          <form
            onSubmit={handleSave}
            className="bmkg-card lg:col-span-5 p-6 space-y-5 h-fit"
          >
            <div className="flex items-center gap-3.5">
              <WeatherAvatar avatarId={avatarCuaca} size="lg" />
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 rounded-full border border-bmkg-brown bg-bmkg-green-soft px-2.5 py-0.5 text-[11px] font-bold text-[#3E6E35]">
                  <Sparkles className="h-3 w-3" />
                  {peserta?.is_guest ? "Mode Tamu" : "Akun Pelajar & Umum"}
                </span>
                <h2 className="mt-1 truncate font-display text-xl font-bold">
                  {namaTampilan || "Penjelajah Tamu"}
                </h2>
                <p className="truncate text-xs text-bmkg-muted">
                  {peserta?.email_or_username ?? "tamu@bmkg-edu.local"}
                </p>
              </div>
            </div>

            {/* Pemilih 6 Avatar Cuaca */}
            <div>
              <label className="mb-2 block text-xs font-bold">
                Pilih Avatar Cuaca
              </label>
              <div className="grid grid-cols-3 gap-2">
                {WEATHER_AVATARS.map((av) => {
                  const active = avatarCuaca === av.id;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setAvatarCuaca(av.id)}
                      className={`flex flex-col items-center gap-1 rounded-2xl border-2 p-2.5 text-center transition ${
                        active
                          ? "border-bmkg-brown bg-bmkg-butter/70 shadow-[0_2px_0_#5C4B3B]"
                          : "border-bmkg-brown/35 bg-[#FFFDF7] hover:bg-bmkg-soft"
                      }`}
                    >
                      <WeatherAvatar avatarId={av.id} size="sm" />
                      <span className="text-[11px] font-bold leading-tight">
                        {av.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold">
                Nama Tampilan (Otomatis Terisi di Form /kuis)
              </label>
              <input
                required
                value={namaTampilan}
                onChange={(e) => setNamaTampilan(e.target.value)}
                placeholder="Contoh: Raka Pratama"
                className="w-full rounded-full border-2 border-bmkg-brown bg-white px-4 py-2.5 text-sm font-medium outline-none focus:border-bmkg-green"
              />
            </div>

            <div className="grid grid-cols-5 gap-2.5">
              <div className="col-span-3">
                <label className="mb-1 block text-xs font-bold">
                  Asal Sekolah / Instansi
                </label>
                <input
                  required
                  value={asalSekolah}
                  onChange={(e) => setAsalSekolah(e.target.value)}
                  placeholder="SMA Negeri 1 Palu"
                  className="w-full rounded-full border-2 border-bmkg-brown bg-white px-4 py-2.5 text-xs font-medium outline-none focus:border-bmkg-green"
                />
              </div>
              <div className="col-span-2">
                <label className="mb-1 block text-xs font-bold">
                  Jenjang Pendidikan
                </label>
                <select
                  value={jenjang}
                  onChange={(e) => setJenjang(e.target.value as PesertaJenjang)}
                  className="w-full rounded-full border-2 border-bmkg-brown bg-bmkg-cream px-3 py-2.5 text-xs font-bold outline-none"
                >
                  <option value="SD">SD</option>
                  <option value="SMP">SMP</option>
                  <option value="SMA">SMA</option>
                  <option value="SMA/SMK">SMA/SMK</option>
                  <option value="Mahasiswa">Mahasiswa</option>
                  <option value="Umum">Umum</option>
                </select>
              </div>
            </div>

            {saveNotice && (
              <div className="rounded-2xl border border-bmkg-brown bg-bmkg-green-soft px-3.5 py-2.5 text-xs font-semibold text-[#3E6E35]">
                {saveNotice}
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-bmkg-brown bg-bmkg-green py-3 font-display text-sm font-semibold hover:brightness-95 transition disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? "Menyimpan Profil..." : "Simpan Perubahan Profil"}
            </button>
          </form>

          {/* Kolom Kanan: Statistik & Koleksi Lencana */}
          <div className="lg:col-span-7 space-y-5">
            {/* 3 Kartu Statistik */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bmkg-card p-4 text-center">
                <div className="font-display text-2xl sm:text-3xl font-bold text-[#3E6E35]">
                  {peserta?.total_poin ?? 0}
                </div>
                <div className="text-xs font-semibold text-bmkg-muted">
                  Total Poin
                </div>
              </div>
              <div className="bmkg-card p-4 text-center">
                <div className="font-display text-2xl sm:text-3xl font-bold">
                  {peserta?.explored_instruments.length ?? 0}/7
                </div>
                <div className="text-xs font-semibold text-bmkg-muted">
                  Alat Taman Alat
                </div>
              </div>
              <div className="bmkg-card !bg-bmkg-butter p-4 text-center">
                <div className="font-display text-2xl sm:text-3xl font-bold">
                  {unlockedCount}/{totalBadges}
                </div>
                <div className="text-xs font-semibold text-bmkg-muted">
                  Lencana Diraih
                </div>
              </div>
            </div>

            {/* Koleksi Lencana */}
            <div className="bmkg-card p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-bold">
                    Koleksi Lencana Penghargaan
                  </h2>
                  <p className="text-xs text-bmkg-muted">
                    Klik lencana untuk melihat syarat &amp; tanggal perolehan
                  </p>
                </div>

                <div className="inline-flex rounded-full border-2 border-bmkg-brown bg-bmkg-soft p-0.5 text-xs font-bold">
                  {(
                    [
                      ["semua", `Semua (${totalBadges})`],
                      ["terbuka", `Terbuka (${unlockedCount})`],
                      ["terkunci", `Terkunci (${totalBadges - unlockedCount})`],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setBadgeFilter(key)}
                      className={`rounded-full px-3 py-1 transition ${
                        badgeFilter === key
                          ? "border border-bmkg-brown bg-bmkg-green"
                          : "hover:bg-bmkg-cream"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {filteredBadges.map((b) => {
                  const isOpen = Boolean(unlocked[b.id]);
                  const isSelected = selectedBadgeId === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setSelectedBadgeId(b.id)}
                      className={`rounded-2xl border-2 p-4 text-center transition ${
                        isSelected
                          ? "border-[#3E6E35] shadow-[0_3px_0_#3E6E35]"
                          : "border-bmkg-brown"
                      } ${isOpen ? "bg-[#FFFDF7]" : "bg-bmkg-peach/55"}`}
                    >
                      <div
                        className={`mx-auto flex h-12 w-12 items-center justify-center rounded-full border-2 border-bmkg-brown ${
                          isOpen ? b.accentBg : "bg-[#FFFDF7]"
                        }`}
                      >
                        {isOpen ? (
                          <Award className="h-6 w-6 text-bmkg-brown" />
                        ) : (
                          <Lock className="h-5 w-5 text-bmkg-muted" />
                        )}
                      </div>
                      <p className="mt-2 font-display text-sm font-bold">
                        {b.shortTitle}
                      </p>
                      <span
                        className={`mt-1.5 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                          isOpen
                            ? "border-bmkg-brown bg-bmkg-green-soft text-[#3E6E35]"
                            : "border-bmkg-brown/40 bg-[#FFFDF7] text-bmkg-muted"
                        }`}
                      >
                        {isOpen && <CheckCircle2 className="h-3 w-3" />}
                        {isOpen ? "Terbuka" : b.requirementHint}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Detail Lencana Terpilih */}
              <div
                className={`rounded-2xl border-2 border-bmkg-brown p-4 ${
                  unlocked[selectedBadge.id] ? "bg-bmkg-butter" : "bg-bmkg-soft"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold">
                    {selectedBadge.title}
                  </h3>
                  <span className="rounded-full border border-bmkg-brown bg-[#FFFDF7] px-3 py-0.5 text-xs font-bold">
                    {unlocked[selectedBadge.id]
                      ? `Diraih · ${unlocked[selectedBadge.id]}`
                      : `Syarat: ${selectedBadge.requirementHint}`}
                  </span>
                </div>
                <p className="mt-1.5 text-xs sm:text-sm leading-relaxed">
                  {selectedBadge.description}
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
