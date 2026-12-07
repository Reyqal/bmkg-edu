"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  CloudSun,
  Compass,
  Home,
  LogOut,
  QrCode,
  Sun,
} from "lucide-react";
import {
  clearLocalPeserta,
  getOrInitPeserta,
  WEB_BADGE_CATALOG,
  type UserPeserta,
} from "@/lib/peserta-service";
import WeatherAvatar from "./WeatherAvatar";

const USER_NAV_ITEMS = [
  { href: "/beranda", label: "Beranda", icon: Home },
  { href: "/taman-alat", label: "Tur Virtual", icon: Compass },
  { href: "/kuis", label: "Gabung Kuis", icon: QrCode },
  { href: "/simulasi", label: "Simulasi Cuaca", icon: CloudSun },
];

export default function UserNavbar() {
  const pathname = usePathname();
  const router = useRouter();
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

  const badgeCount = Object.keys(peserta?.unlocked_badges ?? {}).length;

  function handleLogout() {
    clearLocalPeserta();
    router.push("/login");
  }

  return (
    <header className="sticky top-0 z-30 border-b-2 border-bmkg-brown bg-[#FFFDF7]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3">
        {/* Kiri: Logo BMKG Edu */}
        <Link href="/beranda" className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-bmkg-brown bg-bmkg-butter">
            <Sun className="h-5 w-5 text-bmkg-brown" />
          </div>
          <div className="leading-tight">
            <span className="font-display text-xl font-bold block">
              BMKG Edu
            </span>
            <span className="hidden sm:block text-[11px] font-semibold text-bmkg-muted">
              Portal Penjelajah · WAML
            </span>
          </div>
        </Link>

        {/* Tengah: 4 Menu Utama Pelajar & Umum */}
        <nav
          aria-label="Navigasi Portal Pengguna"
          className="flex flex-wrap items-center gap-1.5 sm:gap-2"
        >
          {USER_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href === "/kuis" && pathname === "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 rounded-full border-2 border-bmkg-brown px-3.5 py-1.5 font-display text-xs sm:text-sm font-semibold transition ${
                  active
                    ? "bg-bmkg-green shadow-[0_2px_0_#5C4B3B]"
                    : "bg-[#FFFDF7] hover:bg-bmkg-soft"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Kanan: Profil & Lencana + Keluar */}
        <div className="flex items-center gap-2">
          <Link
            href="/profil"
            className={`inline-flex items-center gap-2 rounded-full border-2 border-bmkg-brown px-2.5 py-1 transition ${
              pathname === "/profil"
                ? "bg-bmkg-butter shadow-[0_2px_0_#5C4B3B]"
                : "bg-[#FFFDF7] hover:bg-bmkg-butter/70"
            }`}
          >
            <WeatherAvatar
              avatarId={peserta?.avatar_cuaca ?? "cloud"}
              size="sm"
            />
            <div className="hidden md:block text-left leading-tight pr-1">
              <p className="max-w-[115px] truncate font-display text-xs font-bold">
                {peserta?.nama_tampilan ?? "Penjelajah Tamu"}
              </p>
              <p className="inline-flex items-center gap-1 text-[10px] font-bold text-[#3E6E35]">
                <Award className="h-3 w-3" /> {badgeCount}/
                {WEB_BADGE_CATALOG.length} Lencana
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            title="Keluar ke Halaman Masuk"
            className="inline-flex items-center gap-1 rounded-full border-2 border-bmkg-brown bg-[#FFFDF7] px-3 py-1.5 text-xs font-bold hover:bg-bmkg-peach transition"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>
      </div>
    </header>
  );
}
