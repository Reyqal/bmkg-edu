"use client";

import { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Compass,
  Lightbulb,
  MapPin,
  QrCode,
  Ruler,
  Sliders,
  Square,
  Volume2,
} from "lucide-react";
import rawCatalog from "@/data/instruments.json";
import {
  speakEnergeticAudioGuide,
  stopEnergeticAudioGuide,
} from "@/lib/audio-guide";

interface InstrumentStep {
  nomor: number;
  judul: string;
  penjelasan: string;
  pin_x: number;
  pin_y: number;
}

interface InstrumentItem {
  id: string;
  urutan: number;
  kode_qr: string;
  nama_alat: string;
  nama_internasional: string;
  parameter_ukur: string;
  satuan: string;
  deskripsi: string;
  langkah_cara_kerja: InstrumentStep[];
  fakta_lokal: string;
  narasi_audio: string;
  sprite_path: string | null;
  diagram_cara_kerja_path: string;
}

const INSTRUMENTS: InstrumentItem[] = (
  rawCatalog.instruments as InstrumentItem[]
).sort((a, b) => a.urutan - b.urutan);

function toWebSpriteUrl(assetPath: string | null): string | null {
  if (!assetPath) return null;
  const filename = assetPath.split("/").pop();
  return filename ? `/sprites/${filename}` : null;
}

function findInstrumentByParam(param: string): InstrumentItem | null {
  const normalized = decodeURIComponent(param).trim().toUpperCase();
  return (
    INSTRUMENTS.find(
      (item) =>
        item.kode_qr.toUpperCase() === normalized ||
        item.id.toUpperCase() === normalized
    ) ?? null
  );
}

function MobileInstrumentDetailContent({
  params,
}: {
  params: Promise<{ kode: string }>;
}) {
  const { kode } = use(params);
  const instrument = findInstrumentByParam(kode);

  const [activeTab, setActiveTab] = useState<"deskripsi" | "cara_kerja">(
    "deskripsi"
  );
  const [activeStepNum, setActiveStepNum] = useState(1);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    return () => {
      stopEnergeticAudioGuide();
    };
  }, []);

  function toggleAudio() {
    if (!instrument) return;
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    if (isSpeaking) {
      stopEnergeticAudioGuide();
      setIsSpeaking(false);
      return;
    }

    setIsSpeaking(true);
    speakEnergeticAudioGuide(instrument.id, instrument.narasi_audio, () =>
      setIsSpeaking(false)
    );
  }

  if (!instrument) {
    return (
      <main className="bmkg-pastel-sky-bg flex min-h-screen flex-col items-center justify-center p-5">
        <div className="bmkg-card w-full max-w-md p-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-bmkg-brown bg-bmkg-peach">
            <QrCode className="h-7 w-7 text-bmkg-brown" />
          </div>
          <h1 className="font-display text-2xl font-bold">
            Alat Tidak Ditemukan
          </h1>
          <p className="mt-2 text-sm text-bmkg-muted">
            Kode QR <span className="font-bold text-bmkg-brown">{kode}</span>{" "}
            tidak cocok dengan 7 instrumen Taman Alat Stasiun Meteorologi Palu
            (WAML).
          </p>
          <div className="mt-5 flex flex-col gap-2">
            <Link
              href="/taman-alat"
              className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-bmkg-brown bg-bmkg-green px-5 py-2.5 font-display text-sm font-bold shadow-[0_3px_0_#5C4B3B]"
            >
              <Compass className="h-4 w-4" />
              Buka Tur Virtual Taman Alat
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const imageUrl =
    toWebSpriteUrl(instrument.sprite_path) ??
    toWebSpriteUrl(instrument.diagram_cara_kerja_path) ??
    "/sprites/bg_taman_kosong.png";

  const diagramUrl =
    toWebSpriteUrl(instrument.diagram_cara_kerja_path) ?? imageUrl;

  const hasSteps = instrument.langkah_cara_kerja.length > 0;

  return (
    <main className="bmkg-pastel-sky-bg min-h-screen pb-10">
      {/* Header Mobile Ringkas */}
      <header className="sticky top-0 z-20 border-b-2 border-bmkg-brown bg-bmkg-cream/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-2 px-4 py-3">
          <Link
            href={`/taman-alat?code=${encodeURIComponent(instrument.kode_qr)}`}
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-bmkg-brown bg-bmkg-soft px-3 py-1.5 text-xs font-bold hover:bg-bmkg-butter transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Taman Alat
          </Link>

          <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-bmkg-brown bg-bmkg-butter px-3 py-1 text-xs font-extrabold">
            <QrCode className="h-3.5 w-3.5" />
            {instrument.kode_qr}
          </div>

          <button
            type="button"
            onClick={toggleAudio}
            aria-label={isSpeaking ? "Hentikan Audio Guide" : "Putar Audio Guide"}
            className={`inline-flex items-center gap-1.5 rounded-full border-2 border-bmkg-brown px-3 py-1.5 text-xs font-bold transition ${
              isSpeaking
                ? "bg-bmkg-green text-bmkg-cream"
                : "bg-bmkg-brown text-bmkg-cream"
            }`}
          >
            {isSpeaking ? (
              <>
                <Square className="h-3.5 w-3.5 fill-current" />
                Stop
              </>
            ) : (
              <>
                <Volume2 className="h-3.5 w-3.5" />
                Audio
              </>
            )}
          </button>
        </div>
      </header>

      {/* Konten Utama Mobile */}
      <div className="mx-auto max-w-lg space-y-4 px-4 pt-4">
        {/* Badge Stasiun */}
        <div className="flex items-center justify-between rounded-2xl border-2 border-bmkg-brown bg-bmkg-sky/80 px-3.5 py-2 text-xs font-bold text-[#28557A]">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            Stamet Kelas I Mutiara SIS Al-Jufri Palu
          </span>
          <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-extrabold text-bmkg-brown border border-bmkg-brown">
            #{String(instrument.urutan).padStart(2, "0")}
          </span>
        </div>

        {/* Foto / Ilustrasi Alat */}
        <section className="bmkg-card overflow-hidden p-4">
          <div className="relative flex aspect-[4/3] w-full items-center justify-center rounded-2xl border-2 border-bmkg-brown bg-white p-4">
            {activeTab === "deskripsi" || !hasSteps ? (
              <img
                src={imageUrl}
                alt={instrument.nama_alat}
                className="h-full w-full object-contain"
              />
            ) : (
              <div className="relative h-full w-full">
                <img
                  src={diagramUrl}
                  alt={`Diagram cara kerja ${instrument.nama_alat}`}
                  className="h-full w-full object-contain"
                />
                {instrument.langkah_cara_kerja.map((step) => {
                  const isActive = activeStepNum === step.nomor;
                  return (
                    <button
                      key={step.nomor}
                      type="button"
                      onClick={() => setActiveStepNum(step.nomor)}
                      style={{
                        left: `${step.pin_x * 100}%`,
                        top: `${step.pin_y * 100}%`,
                      }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center rounded-full border-2 border-bmkg-brown font-display font-bold transition ${
                        isActive
                          ? "h-9 w-9 bg-[#F3A25A] text-base shadow-[0_0_0_4px_rgba(243,162,90,0.35)]"
                          : "h-7 w-7 bg-bmkg-butter text-xs"
                      }`}
                    >
                      {step.nomor}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Nama & Parameter Alat */}
          <div className="mt-4">
            <h1 className="font-display text-2xl font-bold leading-tight text-bmkg-brown">
              {instrument.nama_alat}
            </h1>
            <p className="mt-0.5 text-xs font-semibold text-bmkg-muted">
              {instrument.nama_internasional}
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-bmkg-brown bg-bmkg-sky px-2.5 py-1 text-xs font-bold text-[#28557A]">
                <Sliders className="h-3.5 w-3.5" />
                {instrument.parameter_ukur}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-bmkg-brown bg-bmkg-green-soft px-2.5 py-1 text-xs font-bold text-bmkg-brown">
                <Ruler className="h-3.5 w-3.5" />
                Satuan: {instrument.satuan}
              </span>
            </div>
          </div>
        </section>

        {/* Tab Deskripsi vs Cara Kerja */}
        {hasSteps && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("deskripsi")}
              className={`rounded-2xl border-2 border-bmkg-brown py-2.5 font-display text-sm font-bold transition ${
                activeTab === "deskripsi"
                  ? "bg-bmkg-brown text-bmkg-cream shadow-[0_3px_0_rgba(92,75,59,0.25)]"
                  : "bg-bmkg-cream text-bmkg-brown"
              }`}
            >
              Deskripsi Alat
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("cara_kerja")}
              className={`rounded-2xl border-2 border-bmkg-brown py-2.5 font-display text-sm font-bold transition ${
                activeTab === "cara_kerja"
                  ? "bg-bmkg-brown text-bmkg-cream shadow-[0_3px_0_rgba(92,75,59,0.25)]"
                  : "bg-bmkg-cream text-bmkg-brown"
              }`}
            >
              Cara Kerja (1–{instrument.langkah_cara_kerja.length})
            </button>
          </div>
        )}

        {/* Konten Tab */}
        {activeTab === "deskripsi" || !hasSteps ? (
          <section className="space-y-3">
            <div className="bmkg-card p-4">
              <h2 className="font-display text-base font-bold text-bmkg-brown">
                Tentang Instrumen Ini
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-bmkg-brown">
                {instrument.deskripsi}
              </p>
            </div>

            <div className="rounded-2xl border-2 border-bmkg-brown bg-bmkg-butter/85 p-4">
              <div className="flex items-start gap-2.5">
                <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-bmkg-brown" />
                <div>
                  <h3 className="font-display text-sm font-bold text-bmkg-brown">
                    Fakta Lokal Stamet Palu (WAML)
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-bmkg-brown">
                    {instrument.fakta_lokal}
                  </p>
                </div>
              </div>
            </div>
          </section>
        ) : (
          <section className="space-y-2.5">
            {instrument.langkah_cara_kerja.map((step) => {
              const active = activeStepNum === step.nomor;
              return (
                <button
                  key={step.nomor}
                  type="button"
                  onClick={() => setActiveStepNum(step.nomor)}
                  className={`w-full rounded-2xl border-2 border-bmkg-brown p-3.5 text-left transition ${
                    active ? "bg-bmkg-butter/85" : "bg-bmkg-cream"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-bmkg-brown font-display text-sm font-bold ${
                        active ? "bg-[#F3A25A]" : "bg-bmkg-butter"
                      }`}
                    >
                      {step.nomor}
                    </span>
                    <div>
                      <p className="font-display text-sm font-bold text-bmkg-brown">
                        {step.judul}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-bmkg-muted">
                        {step.penjelasan}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </section>
        )}

        {/* Navigasi Instrumen Lain & Tur Virtual */}
        <section className="bmkg-card p-4">
          <p className="font-display text-sm font-bold text-bmkg-brown">
            Jelajahi Alat Lainnya di Taman Alat
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {INSTRUMENTS.map((item) => {
              const current = item.id === instrument.id;
              return (
                <Link
                  key={item.id}
                  href={`/alat/${item.kode_qr}?code=${item.kode_qr}`}
                  className={`rounded-full border border-bmkg-brown px-3 py-1 text-xs font-bold transition ${
                    current
                      ? "bg-bmkg-green text-bmkg-brown"
                      : "bg-bmkg-soft text-bmkg-brown hover:bg-bmkg-butter"
                  }`}
                >
                  {item.urutan}. {item.nama_alat}
                </Link>
              );
            })}
          </div>
          <Link
            href={`/taman-alat?code=${encodeURIComponent(instrument.kode_qr)}`}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-full border-2 border-bmkg-brown bg-bmkg-green px-4 py-2.5 font-display text-sm font-bold text-bmkg-brown shadow-[0_3px_0_#5C4B3B] hover:brightness-95 transition"
          >
            <Compass className="h-4 w-4" />
            Buka Peta Interaktif Taman Alat
          </Link>
        </section>
      </div>
    </main>
  );
}

export default function MobileInstrumentDetailPage({
  params,
}: {
  params: Promise<{ kode: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="bmkg-pastel-sky-bg flex min-h-screen items-center justify-center p-5 font-display text-lg text-bmkg-brown">
          Memuat informasi alat BMKG...
        </main>
      }
    >
      <MobileInstrumentDetailContent params={params} />
    </Suspense>
  );
}
