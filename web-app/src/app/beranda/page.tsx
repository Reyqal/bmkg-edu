"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  CloudSun,
  Compass,
  QrCode,
  Sparkles,
  UserCheck,
} from "lucide-react";
import UserNavbar from "@/components/user/UserNavbar";
import WeatherAvatar from "@/components/user/WeatherAvatar";
import {
  getOrInitPeserta,
  WEB_BADGE_CATALOG,
  type UserPeserta,
} from "@/lib/peserta-service";

export default function BerandaPenggunaPage() {
  const [peserta, setPeserta] = useState<UserPeserta | null>(null);

  useEffect(() => {
    const sync = () => setPeserta(getOrInitPeserta());
    sync();
    window.addEventListener("bmkg-peserta-updated", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("bmkg-peserta-updated", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const exploredCount = peserta?.explored_instruments.length ?? 0;
  const pct = Math.round((exploredCount / 7) * 100);
  const unlockedBadges = peserta?.unlocked_badges ?? {};
  const badgeCount = Object.keys(unlockedBadges).length;

  return (
    <div className="min-h-screen bmkg-pastel-sky-bg flex flex-col">
      <UserNavbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Sapaan Personal */}
        <section className="bmkg-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <WeatherAvatar
              avatarId={peserta?.avatar_cuaca ?? "cloud"}
              size="lg"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-bmkg-brown bg-bmkg-green-soft px-3 py-0.5 text-xs font-bold text-[#3E6E35]">
                  <Sparkles className="h-3.5 w-3.5" />
                  {peserta?.is_guest
                    ? "Mode Tamu · Progres Lokal"
                    : `${peserta?.jenjang_pendidikan ?? "Pelajar"} · ${
                        peserta?.asal_sekolah_instansi ?? "Palu"
                      }`}
                </span>
                <span className="rounded-full border border-bmkg-brown bg-bmkg-butter px-3 py-0.5 text-xs font-bold">
                  {peserta?.total_poin ?? 0} Poin
                </span>
              </div>
              <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold">
                Halo, {peserta?.nama_tampilan ?? "Penjelajah Tamu"}!
              </h1>
              <p className="text-sm text-bmkg-muted">
                Selamat datang di Portal Edukasi Stasiun Meteorologi Kelas I
                Mutiara SIS Al-Jufri Palu (WAML).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {peserta?.is_guest ? (
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-full border-2 border-bmkg-brown bg-bmkg-butter px-4 py-2 font-display text-sm font-semibold hover:brightness-95 transition"
              >
                <UserCheck className="h-4 w-4" /> Masuk untuk Simpan ke Cloud
              </Link>
            ) : (
              <Link
                href="/profil"
                className="inline-flex items-center gap-2 rounded-full border-2 border-bmkg-brown bg-bmkg-cream px-4 py-2 font-display text-sm font-semibold hover:bg-bmkg-butter transition"
              >
                Edit Profil &amp; Avatar <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </section>

        {/* Grid Utama: Kartu Progres Tur Virtual + Navigasi Cepat */}
        <section className="grid gap-6 lg:grid-cols-12">
          {/* Kartu Utama: Tur Virtual Taman Alat */}
          <div className="bmkg-card lg:col-span-7 p-6 flex flex-col justify-between space-y-5">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-2xl font-bold">
                  Tur Virtual Taman Alat
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full border border-bmkg-brown bg-bmkg-green-soft px-3 py-0.5 text-xs font-bold text-[#3E6E35]">
                  <CheckCircle2 className="h-3.5 w-3.5" /> {exploredCount}/7
                  Alat Dieksplorasi
                </span>
              </div>
              <p className="mt-1 text-sm text-bmkg-muted">
                Kenali 7 instrumen pengamatan cuaca BMKG secara interaktif,
                dengarkan Audio Guide, dan raih lencana{" "}
                <strong>Junior Observer BMKG Edu</strong>!
              </p>

              {/* Pratinjau Mini Taman Alat */}
              <div className="relative mt-4 h-56 w-full overflow-hidden rounded-2xl border-2 border-bmkg-brown bg-bmkg-soft">
                <Image
                  src="/sprites/bg_taman_kosong.png"
                  alt="Taman Alat BMKG Palu"
                  fill
                  className="object-cover"
                />
                <img
                  src="/sprites/sprite_sangkar_meteorologi.png"
                  alt="Sangkar Meteorologi"
                  className="pointer-events-none absolute bottom-10 left-[28%] w-16 drop-shadow"
                />
                <img
                  src="/sprites/sprite_penangkar_hujan.png"
                  alt="Penangkar Hujan Hellmann"
                  className="pointer-events-none absolute bottom-4 left-[40%] w-12 drop-shadow"
                />
                <img
                  src="/sprites/sprite_panci_penguapan_terbuka.png"
                  alt="Panci Penguapan"
                  className="pointer-events-none absolute bottom-8 right-[24%] w-16 drop-shadow"
                />
                <img
                  src="/sprites/sprite_anemometer.png"
                  alt="Anemometer"
                  className="pointer-events-none absolute bottom-5 right-[18%] w-8 drop-shadow"
                />
                <img
                  src="/sprites/sprite_campbell.png"
                  alt="Campbell-Stokes"
                  className="pointer-events-none absolute bottom-1 left-[53%] w-9 drop-shadow"
                />
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
                  <span>Progres Eksplorasi Taman Alat</span>
                  <span className="text-[#3E6E35]">
                    {exploredCount}/7 ({pct}%)
                  </span>
                </div>
                <div className="h-4 w-full overflow-hidden rounded-full border-2 border-bmkg-brown bg-bmkg-peach/50 p-0.5">
                  <div
                    className="h-full rounded-full bg-bmkg-green transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              <Link
                href="/taman-alat"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-bmkg-brown bg-bmkg-green py-3 font-display text-base font-semibold shadow-[0_3px_0_#5C4B3B] hover:brightness-95 transition"
              >
                <Compass className="h-5 w-5" />
                {exploredCount > 0
                  ? "Lanjutkan Tur Virtual Taman Alat"
                  : "Mulai Tur Virtual Taman Alat"}
              </Link>
            </div>
          </div>

          {/* Kolom Kanan: Kartu Akses Cepat & Lencana */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <Link
              href="/kuis"
              className="bmkg-card p-5 flex items-center gap-4 hover:-translate-y-0.5 transition"
            >
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-bmkg-brown bg-bmkg-butter">
                <QrCode className="h-7 w-7 text-bmkg-brown" />
              </span>
              <div className="flex-1 min-w-0">
                <h3 className="font-display text-lg font-bold">
                  Gabung Kuis Kelas
                </h3>
                <p className="text-xs text-bmkg-muted">
                  Masukkan 6 digit Room Code proyektor dan adu cepat di Live
                  Leaderboard lintas Web &amp; Android.
                </p>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0" />
            </Link>

            <Link
              href="/simulasi"
              className="bmkg-card p-5 flex items-center gap-4 hover:-translate-y-0.5 transition"
            >
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-bmkg-brown bg-bmkg-green-soft">
                <CloudSun className="h-7 w-7 text-[#3E6E35]" />
              </span>
              <div className="flex-1 min-w-0">
                <h3 className="font-display text-lg font-bold">
                  Simulasi Cuaca Lokal
                </h3>
                <p className="text-xs text-bmkg-muted">
                  Latih keputusan mitigasi nyata: Windshear Bandara Palu &amp;
                  Gelombang Tinggi Teluk Palu.
                </p>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0" />
            </Link>

            <Link
              href="/profil"
              className="bmkg-card p-5 flex-1 flex flex-col justify-between gap-3 hover:-translate-y-0.5 transition"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-bmkg-brown bg-bmkg-peach">
                    <Award className="h-6 w-6 text-bmkg-brown" />
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-bold">
                      Profil &amp; Lencana Saya
                    </h3>
                    <p className="text-xs text-bmkg-muted">
                      {badgeCount} dari {WEB_BADGE_CATALOG.length} lencana
                      terkumpul
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-5 w-5 shrink-0" />
              </div>

              <div className="grid grid-cols-3 gap-2">
                {WEB_BADGE_CATALOG.slice(0, 3).map((b) => {
                  const open = Boolean(unlockedBadges[b.id]);
                  return (
                    <div
                      key={b.id}
                      className={`rounded-xl border border-bmkg-brown px-2 py-2 text-center text-[11px] font-bold ${
                        open ? b.accentBg : "bg-bmkg-soft opacity-60"
                      }`}
                    >
                      <p className="truncate">{b.shortTitle}</p>
                      <p className="text-[10px] font-semibold text-bmkg-muted">
                        {open ? "Terbuka" : "Terkunci"}
                      </p>
                    </div>
                  );
                })}
              </div>
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
