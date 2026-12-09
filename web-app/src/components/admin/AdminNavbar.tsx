"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  FileText,
  LogOut,
  QrCode,
  Radio,
  Sun,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/admin/dashboard", label: "Dashboard BI", icon: BarChart3 },
  { href: "/admin/sesi-kuis", label: "Sesi Kuis", icon: Radio },
  { href: "/admin/paket-soal", label: "Paket Soal", icon: FileText },
  { href: "/admin/qr-alat", label: "QR Alat", icon: QrCode },
];

export default function AdminNavbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b-2 border-bmkg-brown bg-bmkg-cream">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3">
        {/* Kiri: Brand & Kode UPT */}
        <Link href="/admin/dashboard" className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-bmkg-brown bg-bmkg-butter">
            <Sun className="h-5 w-5 text-bmkg-brown" />
          </div>
          <span className="font-display text-xl font-bold">BMKG Edu</span>
          <span className="hidden sm:inline-flex rounded-full border border-bmkg-brown bg-bmkg-sky px-3 py-0.5 text-xs font-bold text-[#28557A]">
            Panel Petugas · WAML
          </span>
        </Link>

        {/* Tengah: HANYA 3 Menu Utama (Dashboard BI, Sesi Kuis, Paket Soal) */}
        <nav
          aria-label="Navigasi Panel Petugas"
          className="flex items-center gap-2"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-2 rounded-full border-2 border-bmkg-brown px-4 py-1.5 font-display text-sm font-semibold transition ${
                  active
                    ? "bg-bmkg-green shadow-[0_2px_0_#5C4B3B]"
                    : "bg-bmkg-cream hover:bg-bmkg-soft"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Kanan: Identitas Petugas & Keluar */}
        <div className="flex items-center gap-3">
          <span className="hidden md:inline text-xs font-semibold text-bmkg-muted">
            Andi · Admin DATIN
          </span>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-bmkg-brown bg-bmkg-cream px-3.5 py-1.5 text-xs font-bold hover:bg-bmkg-peach transition"
          >
            <LogOut className="h-3.5 w-3.5" />
            Keluar
          </Link>
        </div>
      </div>
    </header>
  );
}
