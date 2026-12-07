"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { BadgeCheck, QrCode, Sun, User } from "lucide-react";
import { BadgeCheck, Compass, QrCode, Sun, User } from "lucide-react";
import { setActivePetugas } from "@/lib/data-service";
import { DEFAULT_PETUGAS } from "@/lib/mock-data";
import {
  enterAsGuest,
  loginOrRegisterPeserta,
  type PesertaJenjang,
} from "@/lib/peserta-service";

export default function LoginPage() {
  const router = useRouter();
  const [role, setRole] = useState<"penjelajah" | "petugas">("petugas");
  const [role, setRole] = useState<"penjelajah" | "petugas">("penjelajah");
  const [mode, setMode] = useState<"masuk" | "daftar">("masuk");
  const [identifier, setIdentifier] = useState("199504122020121001");
  const [namaTampilan, setNamaTampilan] = useState("");
  const [identifier, setIdentifier] = useState("rara.pelajar@email.com");
  const [password, setPassword] = useState("bmkgpalu2026");
  const [asalSekolah, setAsalSekolah] = useState("SMA Negeri 1 Palu");
  const [jenjang, setJenjang] = useState<PesertaJenjang>("SMA");
  const [submitting, setSubmitting] = useState(false);

  function handleRoleChange(next: "penjelajah" | "petugas") {
    setRole(next);
    setIdentifier(
      next === "petugas" ? "199504122020121001" : "rara.pelajar@email.com"
    );
  }

  function handleSubmit(e: React.FormEvent) {
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);

    if (role === "petugas") {
      setActivePetugas({
        ...DEFAULT_PETUGAS,
        nip_username: identifier || DEFAULT_PETUGAS.nip_username,
      });
      setSubmitting(false);
      router.push("/admin/dashboard");
    } else {
      router.push("/");
      return;
    }

    await loginOrRegisterPeserta({
      emailOrUsername: identifier || "pelajar@bmkg-edu.id",
      namaTampilan: mode === "daftar" ? namaTampilan : undefined,
      jenjang,
      asalSekolah,
    });
    setSubmitting(false);
    router.push("/beranda");
  }

  function handleContinueAsGuest() {
    enterAsGuest();
    router.push("/beranda");
  }

  return (
    <div className="min-h-screen bmkg-pastel-sky-bg flex items-center justify-center p-4 sm:p-8">
      <div className="grid w-full max-w-5xl gap-6 md:grid-cols-12">
        {/* Kolom Kiri — Ilustrasi & Ringkasan Peran */}
        <div className="bmkg-card md:col-span-5 !bg-bmkg-green-soft/90 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-bmkg-brown bg-bmkg-butter">
                <Sun className="h-5 w-5 text-bmkg-brown" />
              </div>
              <span className="font-display text-2xl font-bold">
                BMKG Edu Web
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-bmkg-brown/85">
              Portal terpadu edukasi meteorologi untuk pelajar, guru pendamping,
              dan Tim DATIN Stasiun Meteorologi Kelas I Mutiara SIS Al-Jufri Palu.
              dan Tim DATIN Stasiun Meteorologi Kelas I Mutiara SIS Al-Jufri
              Palu.
            </p>

            <div className="mt-5 flex items-center justify-center rounded-2xl border-2 border-bmkg-brown bg-bmkg-cream p-5">
              <Image
                src="/images/sangkar_meteorologi.png"
                alt="Sangkar Meteorologi BMKG Edu"
                width={150}
                height={170}
                className="object-contain"
              />
            </div>
          </div>

          <div className="mt-5 space-y-2.5">
            <div className="rounded-2xl border-2 border-bmkg-brown bg-bmkg-cream p-3.5 text-xs">
              <p className="font-bold flex items-center gap-1.5 text-sm">
                <User className="h-4 w-4" /> Penjelajah (Pelajar &amp; Umum)
                <User className="h-4 w-4" /> Pelajar &amp; Umum (Penjelajah)
              </p>
              <p className="mt-0.5 text-bmkg-muted">
                Ikuti kuis kelas real-time, simpan riwayat skor, dan pantau
                lencana.
                Jelajahi Tur Virtual Taman Alat, simulasi cuaca lokal, gabung
                kuis kelas, dan kumpulkan lencana Junior Observer.
              </p>
            </div>
            <div className="rounded-2xl border-2 border-bmkg-brown bg-bmkg-cream p-3.5 text-xs">
              <p className="font-bold flex items-center gap-1.5 text-sm">
                <BadgeCheck className="h-4 w-4" /> Petugas BMKG (DATIN &amp; Forecaster)
                <BadgeCheck className="h-4 w-4" /> Petugas BMKG (DATIN &amp;
                Forecaster)
              </p>
              <p className="mt-0.5 text-bmkg-muted">
                Buat sesi kuis proyektor, kelola paket soal + AI Generator, dan
                Buat sesi kuis proyektor, kelola bank soal + AI Generator, dan
                buka Dashboard BI.
              </p>
            </div>
          </div>
        </div>

        {/* Kolom Kanan — Form Masuk / Daftar */}
        <div className="bmkg-card md:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
          <p className="text-xs font-bold text-bmkg-muted">
            Masuk atau Daftar Sebagai
          </p>

          <div className="mt-2 grid grid-cols-2 rounded-full border-2 border-bmkg-brown bg-bmkg-peach/60 p-1">
            <button
              type="button"
              onClick={() => handleRoleChange("penjelajah")}
              className={`flex items-center justify-center gap-2 rounded-full py-2.5 font-display text-sm font-semibold transition ${
                role === "penjelajah"
                  ? "border-2 border-bmkg-brown bg-bmkg-green"
                  : "text-bmkg-brown/80"
              }`}
            >
              <User className="h-4 w-4" /> Penjelajah
              <User className="h-4 w-4" /> Pelajar &amp; Umum
            </button>
            <button
              type="button"
              onClick={() => handleRoleChange("petugas")}
              className={`flex items-center justify-center gap-2 rounded-full py-2.5 font-display text-sm font-semibold transition ${
                role === "petugas"
                  ? "border-2 border-bmkg-brown bg-bmkg-green"
                  : "text-bmkg-brown/80"
              }`}
            >
              <BadgeCheck className="h-4 w-4" /> Petugas BMKG
            </button>
          </div>

          <div className="mt-5 grid grid-cols-2 border-b-2 border-bmkg-brown/20">
            <button
              type="button"
              onClick={() => setMode("masuk")}
              className={`pb-2.5 font-display text-base font-semibold border-b-[3px] -mb-[2px] ${
                mode === "masuk"
                  ? "border-bmkg-brown text-bmkg-brown"
                  : "border-transparent text-bmkg-muted"
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => setMode("daftar")}
              className={`pb-2.5 font-display text-base font-semibold border-b-[3px] -mb-[2px] ${
                mode === "daftar"
                  ? "border-bmkg-brown text-bmkg-brown"
                  : "border-transparent text-bmkg-muted"
              }`}
            >
              Daftar Akun
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            {mode === "daftar" && role === "penjelajah" && (
              <div>
                <label className="mb-1 block text-xs font-bold">
                  Nama Tampilan
                </label>
                <input
                  value={namaTampilan}
                  onChange={(e) => setNamaTampilan(e.target.value)}
                  placeholder="Contoh: Rara Puspita"
                  className="w-full rounded-full border-2 border-bmkg-brown bg-white px-4 py-2.5 text-sm outline-none focus:border-bmkg-green"
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-bold">
              <label className="mb-1 block text-xs font-bold">
                {role === "petugas"
                  ? "NIP atau Username Petugas (Stasiun WAML)"
                  : "Email atau Nama Pengguna"}
              </label>
              <input
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
                className="w-full rounded-full border-2 border-bmkg-brown bg-white px-4 py-3 text-sm outline-none focus:border-bmkg-green"
                className="w-full rounded-full border-2 border-bmkg-brown bg-white px-4 py-2.5 text-sm outline-none focus:border-bmkg-green"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold">
                Kata Sandi
              </label>
              <label className="mb-1 block text-xs font-bold">Kata Sandi</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full rounded-full border-2 border-bmkg-brown bg-white px-4 py-3 text-sm outline-none focus:border-bmkg-green"
                className="w-full rounded-full border-2 border-bmkg-brown bg-white px-4 py-2.5 text-sm outline-none focus:border-bmkg-green"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            {mode === "daftar" && role === "penjelajah" && (
              <div className="grid grid-cols-5 gap-2.5">
                <div className="col-span-3">
                  <label className="mb-1 block text-xs font-bold">
                    Asal Sekolah / Instansi
                  </label>
                  <input
                    value={asalSekolah}
                    onChange={(e) => setAsalSekolah(e.target.value)}
                    className="w-full rounded-full border-2 border-bmkg-brown bg-white px-3.5 py-2 text-xs outline-none focus:border-bmkg-green"
                  />
                </div>
                <div className="col-span-2">
                  <label className="mb-1 block text-xs font-bold">Jenjang</label>
                  <select
                    value={jenjang}
                    onChange={(e) =>
                      setJenjang(e.target.value as PesertaJenjang)
                    }
                    className="w-full rounded-full border-2 border-bmkg-brown bg-bmkg-cream px-3 py-2 text-xs font-semibold outline-none"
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
            )}

            <div className="pt-2 space-y-2.5">
              <button
                type="submit"
                className="flex-1 rounded-full border-2 border-bmkg-brown bg-bmkg-green py-3 font-display text-base font-semibold hover:brightness-95 transition"
                disabled={submitting}
                className="w-full rounded-full border-2 border-bmkg-brown bg-bmkg-green py-3 font-display text-base font-semibold hover:brightness-95 transition disabled:opacity-60"
              >
                {role === "petugas"
                  ? "Masuk Panel Petugas BMKG"
                  : "Masuk sebagai Penjelajah"}
                {submitting
                  ? "Memproses..."
                  : role === "petugas"
                    ? "Masuk Panel Petugas BMKG"
                    : mode === "daftar"
                      ? "Daftar & Masuk ke Beranda"
                      : "Masuk ke Beranda BMKG Edu"}
              </button>
              <Link
                href="/"
                className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-bmkg-brown bg-bmkg-butter px-5 py-3 font-display text-sm font-semibold hover:brightness-95 transition"
              >
                <QrCode className="h-4 w-4" /> Masuk Pakai Kode Sesi
              </Link>

              {role === "penjelajah" && (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={handleContinueAsGuest}
                    className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-bmkg-brown bg-bmkg-butter py-2.5 font-display text-sm font-semibold hover:brightness-95 transition"
                  >
                    <Compass className="h-4 w-4" /> Lanjut sebagai Tamu
                  </button>
                  <Link
                    href="/kuis"
                    className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-bmkg-brown bg-bmkg-cream py-2.5 font-display text-sm font-semibold hover:bg-bmkg-soft transition"
                  >
                    <QrCode className="h-4 w-4" /> Masuk Kuis Tanpa Akun
                  </Link>
                </div>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
