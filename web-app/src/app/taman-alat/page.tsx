"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Award,
  Check,
  Lightbulb,
  List,
  RotateCcw,
  Square,
  Volume2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import UserNavbar from "@/components/user/UserNavbar";
import rawCatalog from "@/data/instruments.json";
import {
  getOrInitPeserta,
  markWebInstrumentExplored,
  recordWebAudioPlayed,
  type UserPeserta,
} from "@/lib/peserta-service";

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
  koordinat_x: number;
  koordinat_y: number;
  width_ratio: number;
  is_animated: boolean;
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

function IsometricAnemometer({ highlighted }: { highlighted: boolean }) {
  const [cupImgFailed, setCupImgFailed] = useState(false);

  return (
    <div className="relative h-full w-full select-none">
      {/* Tiang anemometer (memotong kepala statis paling atas agar diganti rotor berputar 360°) */}
      <img
        src="/sprites/sprite_anemometer.png"
        alt="Tiang Anemometer"
        draggable={false}
        className={`h-full w-full object-contain object-bottom transition ${
          highlighted
            ? "drop-shadow-[0_0_16px_rgba(245,201,107,0.95)]"
            : "drop-shadow-sm"
        }`}
        style={{ clipPath: "inset(12% 0 0 0)" }}
      />

      {/* Rotor mangkuk berputar 360° dengan perspektif isometrik scaleY(0.55) */}
      <div
        className="pointer-events-none absolute left-1/2 top-[-2%] w-[94%] -translate-x-1/2"
        style={{
          aspectRatio: "1 / 1",
          transform: "translateX(-50%) scaleY(0.55)",
        }}
      >
        <div className="h-full w-full animate-[spin_2.2s_linear_infinite]">
          {!cupImgFailed ? (
            <img
              src="/sprites/sprite_mangkuk_anemo.png"
              alt="Mangkuk Anemometer"
              draggable={false}
              onError={() => setCupImgFailed(true)}
              className="h-full w-full object-contain"
            />
          ) : (
            <svg viewBox="0 0 100 100" className="h-full w-full">
              {[0, 120, 240].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                const x2 = 50 + 34 * Math.cos(rad);
                const y2 = 50 + 34 * Math.sin(rad);
                return (
                  <g key={deg}>
                    <line
                      x1="50"
                      y1="50"
                      x2={x2}
                      y2={y2}
                      stroke="#5C4B3B"
                      strokeWidth="5"
                      strokeLinecap="round"
                    />
                    <circle
                      cx={x2}
                      cy={y2}
                      r="14"
                      fill="#8C8C87"
                      stroke="#5C4B3B"
                      strokeWidth="4"
                    />
                    <circle
                      cx={x2 - 3}
                      cy={y2 - 3}
                      r="6"
                      fill="#CECCC2"
                    />
                  </g>
                );
              })}
              <circle
                cx="50"
                cy="50"
                r="10"
                fill="#A7A59D"
                stroke="#5C4B3B"
                strokeWidth="4"
              />
            </svg>
          )}
        </div>
      </div>
    </div>
  );
}

export default function TamanAlatWebPage() {
  const [peserta, setPeserta] = useState<UserPeserta | null>(null);
  const [selected, setSelected] = useState<InstrumentItem | null>(null);
  const [modalInstrument, setModalInstrument] = useState<InstrumentItem | null>(
    null
  );
  const [activeTab, setActiveTab] = useState<"deskripsi" | "cara_kerja">(
    "deskripsi"
  );
  const [activeStepNum, setActiveStepNum] = useState(1);
  const [showAwardPopup, setShowAwardPopup] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Kontrol Zoom & Pan kanvas 16:9
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const draggingRef = useRef(false);
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const sync = () => setPeserta(getOrInitPeserta());
    sync();
    window.addEventListener("bmkg-peserta-updated", sync);
    return () => {
      window.removeEventListener("bmkg-peserta-updated", sync);
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function stopAudio() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
  }

  async function toggleAudioGuide(inst: InstrumentItem) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }

    if (speakingId === inst.id) {
      stopAudio();
      return;
    }

    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(inst.narasi_audio);
    utter.lang = "id-ID";
    utter.rate = 0.96;
    utter.pitch = 1.02;

    const voices = window.speechSynthesis.getVoices();
    const idVoice = voices.find((v) => v.lang.toLowerCase().startsWith("id"));
    if (idVoice) utter.voice = idVoice;

    utter.onend = () => setSpeakingId(null);
    utter.onerror = () => setSpeakingId(null);

    setSpeakingId(inst.id);
    window.speechSynthesis.speak(utter);
    const updated = await recordWebAudioPlayed();
    setPeserta(updated);
  }

  async function openDetailModal(inst: InstrumentItem) {
    setSelected(inst);
    setModalInstrument(inst);
    setActiveTab("deskripsi");
    setActiveStepNum(1);

    const { peserta: updated, justCompletedAll } =
      await markWebInstrumentExplored(inst.id);
    setPeserta(updated);
    if (justCompletedAll) {
      setShowAwardPopup(true);
    }
  }

  function closeDetailModal() {
    stopAudio();
    setModalInstrument(null);
  }

  function clampPan(nextX: number, nextY: number, scale: number) {
    const el = containerRef.current;
    if (!el || scale <= 1) return { x: 0, y: 0 };
    const maxX = ((scale - 1) * el.clientWidth) / 2;
    const maxY = ((scale - 1) * el.clientHeight) / 2;
    return {
      x: Math.max(-maxX, Math.min(maxX, nextX)),
      y: Math.max(-maxY, Math.min(maxY, nextY)),
    };
  }

  function handleZoomIn() {
    setZoom((z) => {
      const next = Math.min(2.5, Number((z + 0.3).toFixed(2)));
      setPan((p) => clampPan(p.x, p.y, next));
      return next;
    });
  }

  function handleZoomOut() {
    setZoom((z) => {
      const next = Math.max(1, Number((z - 0.3).toFixed(2)));
      setPan((p) => clampPan(p.x, p.y, next));
      return next;
    });
  }

  function handleResetZoom() {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (zoom <= 1) return;
    draggingRef.current = true;
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan(
      clampPan(
        dragStartRef.current.panX + dx,
        dragStartRef.current.panY + dy,
        zoom
      )
    );
  }

  function handlePointerUp() {
    draggingRef.current = false;
  }

  function jumpToInstrument(inst: InstrumentItem) {
    setSelected(inst);
    setDrawerOpen(false);
    const el = containerRef.current;
    if (!el) return;
    const targetScale = 1.6;
    const offsetX = (0.5 - inst.koordinat_x) * el.clientWidth * targetScale;
    const offsetY = (0.5 - inst.koordinat_y) * el.clientHeight * targetScale;
    setZoom(targetScale);
    setPan(clampPan(offsetX, offsetY, targetScale));
  }

  const exploredSet = new Set(peserta?.explored_instruments ?? []);
  const exploredCount = exploredSet.size;
  const modalHasCaraKerja =
    (modalInstrument?.langkah_cara_kerja.length ?? 0) > 0;
  const effectiveModalTab = modalHasCaraKerja ? activeTab : "deskripsi";

  return (
    <div className="min-h-screen bmkg-pastel-sky-bg flex flex-col">
      <UserNavbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 py-5 space-y-4">
        {/* Header & Kontrol Zoom */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              Tur Virtual Taman Alat BMKG Palu
            </h1>
            <p className="text-xs sm:text-sm text-bmkg-muted">
              Klik 7 instrumen di peta untuk membuka Deskripsi, Cara Kerja
              interaktif, dan Audio Guide Bahasa Indonesia.
            </p>
          </div>

          {/* Kontrol Zoom (+, -, Reset) */}
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-full border-2 border-bmkg-brown bg-[#FFFDF7] p-1">
              <button
                type="button"
                onClick={handleZoomOut}
                disabled={zoom <= 1}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-bmkg-soft disabled:opacity-40"
                title="Perkecil"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="min-w-[52px] text-center font-display text-xs font-bold">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={handleZoomIn}
                disabled={zoom >= 2.5}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-bmkg-soft disabled:opacity-40"
                title="Perbesar"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleResetZoom}
                className="inline-flex items-center gap-1 rounded-full border border-bmkg-brown bg-bmkg-butter px-3 py-1 text-xs font-bold hover:brightness-95"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            </div>
          </div>
        </div>

        {/* Kanvas Interaktif 16:9 */}
        <div
          ref={containerRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className={`relative aspect-[16/9] w-full overflow-hidden rounded-[28px] border-[3px] border-bmkg-brown bg-[#EAF5FD] shadow-[0_6px_0_rgba(92,75,59,0.16)] ${
            zoom > 1 ? "cursor-grab active:cursor-grabbing" : ""
          }`}
        >
          {/* Lapisan Transformasi Zoom & Pan */}
          <div
            onClick={() => setSelected(null)}
            className="relative h-full w-full transition-transform duration-150 ease-out"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: "center center",
            }}
          >
            {/* Layer 1: Background Taman Alat */}
            <img
              src="/sprites/bg_taman_kosong.png"
              alt="Latar Taman Alat BMKG"
              draggable={false}
              className="h-full w-full object-cover select-none"
            />

            {/* Layer 2: Awan Bergerak Horizontal */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[26%] overflow-hidden">
              <svg
                viewBox="0 0 120 60"
                className="animate-bmkg-cloud absolute top-[10%] left-0 w-[11%] opacity-75"
              >
                <path
                  d="M25,50 L95,50 C112,50 116,24 94,23 C91,5 46,3 38,21 C12,20 6,50 25,50 Z"
                  fill="#FFFDF7"
                  stroke="#D6CEC2"
                  strokeWidth="2"
                />
              </svg>
              <svg
                viewBox="0 0 120 60"
                className="animate-bmkg-cloud absolute top-[28%] left-0 w-[9%] opacity-60"
                style={{ animationDelay: "-16s", animationDuration: "46s" }}
              >
                <path
                  d="M25,50 L95,50 C112,50 116,24 94,23 C91,5 46,3 38,21 C12,20 6,50 25,50 Z"
                  fill="#FFFDF7"
                  stroke="#D6CEC2"
                  strokeWidth="2"
                />
              </svg>
            </div>

            {/* Layer 3: 7 Instrumen Taman Alat (6 Sprite + 1 Hotspot Gedung Operasional/Radar) */}
            {INSTRUMENTS.map((inst) => {
              const isSelected = selected?.id === inst.id;
              const isExplored = exploredSet.has(inst.id);
              const spriteUrl = toWebSpriteUrl(inst.sprite_path);

              return (
                <div key={inst.id}>
                  {/* Area Sprite / Gedung */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelected(inst);
                    }}
                    aria-label={inst.nama_alat}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 transition-transform focus:outline-none ${
                      spriteUrl !== null ? "hover:scale-105" : ""
                    }`}
                    style={{
                      left: `${inst.koordinat_x * 100}%`,
                      top: `${inst.koordinat_y * 100}%`,
                      width: `${inst.width_ratio * 100}%`,
                      height:
                        spriteUrl === null
                          ? "24%"
                          : inst.is_animated
                            ? `${inst.width_ratio * 3.1 * (16 / 9) * 100}%`
                            : "auto",
                    }}
                  >
                    {inst.is_animated ? (
                      <IsometricAnemometer highlighted={isSelected} />
                    ) : spriteUrl ? (
                      <img
                        src={spriteUrl}
                        alt={inst.nama_alat}
                        draggable={false}
                        className={`w-full h-auto object-contain select-none transition ${
                          isSelected
                            ? "drop-shadow-[0_0_18px_rgba(245,201,107,0.95)] brightness-105"
                            : "drop-shadow-sm"
                        }`}
                      />
                    ) : (
                      <>
                        {isSelected && (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute -inset-2 rounded-full blur-xl transition-opacity duration-200"
                            style={{
                              background:
                                "radial-gradient(ellipse at center, rgba(245,201,107,0.68) 0%, rgba(245,201,107,0.34) 52%, rgba(245,201,107,0) 78%)",
                            }}
                          />
                        )}
                        <span className="sr-only">{inst.nama_alat}</span>
                      </>
                    )}
                  </button>

                  {/* Layer 4: Pulsing Hotspot (Kuning) / Centang Hijau */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelected(inst);
                    }}
                    aria-label={`Hotspot ${inst.nama_alat}`}
                    className="absolute -translate-x-1/2 -translate-y-1/2 z-10"
                    style={{
                      left: `${inst.koordinat_x * 100}%`,
                      top: `${Math.max(
                        6,
                        (inst.koordinat_y - (inst.is_animated ? 0.14 : 0.05)) *
                          100
                      )}%`,
                    }}
                  >
                    {isExplored ? (
                      <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-bmkg-brown bg-bmkg-green text-[#FFFDF7] shadow">
                        <Check className="h-3.5 w-3.5 stroke-[3]" />
                      </span>
                    ) : (
                      <span className="relative flex h-5 w-5 items-center justify-center">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FFD54F] opacity-75" />
                        <span className="relative inline-flex h-4 w-4 rounded-full border-2 border-bmkg-brown bg-[#FFD54F]" />
                      </span>
                    )}
                  </button>
                </div>
              );
            })}

            {/* Mini-Tooltip Mengambang saat Alat Diklik */}
            {selected && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="bmkg-card absolute z-20 w-60 -translate-x-1/2 p-3 text-center"
                style={{
                  left: `${Math.min(82, Math.max(18, selected.koordinat_x * 100))}%`,
                  top:
                    selected.koordinat_y > 0.42
                      ? `${Math.max(10, selected.koordinat_y * 100 - 24)}%`
                      : `${Math.min(72, selected.koordinat_y * 100 + 12)}%`,
                }}
              >
                <p className="font-display text-sm font-bold leading-tight">
                  {selected.nama_alat}
                </p>
                <p className="mt-0.5 text-[11px] text-bmkg-muted">
                  {selected.parameter_ukur}
                </p>
                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void openDetailModal(selected)}
                    className="flex-1 rounded-full border-2 border-bmkg-brown bg-bmkg-green py-1.5 font-display text-xs font-semibold hover:brightness-95"
                  >
                    Lihat Detail
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleAudioGuide(selected)}
                    title="Putar Audio Guide"
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-bmkg-brown transition ${
                      speakingId === selected.id
                        ? "bg-bmkg-green text-[#FFFDF7]"
                        : "bg-bmkg-butter text-bmkg-brown"
                    }`}
                  >
                    {speakingId === selected.id ? (
                      <Square className="h-3.5 w-3.5 fill-current" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* HUD Kiri Atas: Progres Eksplorasi X/7 */}
          <div className="pointer-events-auto absolute left-3 top-3 z-20 flex flex-col gap-2">
            <div className="inline-flex w-fit items-center rounded-full border-2 border-bmkg-brown bg-[#FFFDF7]/95 px-4 py-1 font-display text-sm sm:text-base font-bold">
              Taman Alat · WAML
            </div>
            <div className="w-52 rounded-2xl border-2 border-bmkg-brown bg-[#FFFDF7]/95 px-3 py-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>Alat Dieksplorasi:</span>
                <span className="text-[#3E6E35]">{exploredCount}/7</span>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="h-3 flex-1 overflow-hidden rounded-full border border-bmkg-brown bg-bmkg-peach/60 p-0.5">
                  <div
                    className="h-full rounded-full bg-bmkg-green transition-all duration-500"
                    style={{ width: `${(exploredCount / 7) * 100}%` }}
                  />
                </div>
                <Link
                  href="/profil"
                  title="Lihat Lencana"
                  className={
                    exploredCount >= 7 ? "text-[#3E6E35]" : "text-bmkg-brown"
                  }
                >
                  <Award className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* Laci Quick-Jump Daftar Alat di Bawah Kanvas */}
          <div className="pointer-events-auto absolute inset-x-3 bottom-3 z-20 flex flex-col items-center gap-2">
            {drawerOpen && (
              <div className="flex max-w-full gap-2 overflow-x-auto rounded-2xl border-2 border-bmkg-brown bg-[#FFFDF7]/95 p-2">
                {INSTRUMENTS.map((inst) => {
                  const done = exploredSet.has(inst.id);
                  return (
                    <button
                      key={inst.id}
                      type="button"
                      onClick={() => jumpToInstrument(inst)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border border-bmkg-brown px-3 py-1.5 text-xs font-bold transition ${
                        selected?.id === inst.id
                          ? "bg-bmkg-butter"
                          : done
                            ? "bg-bmkg-green-soft text-[#3E6E35]"
                            : "bg-bmkg-soft hover:bg-bmkg-cream"
                      }`}
                    >
                      {done && <Check className="h-3.5 w-3.5" />}
                      {inst.urutan}. {inst.nama_alat}
                    </button>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-bmkg-brown bg-[#FFFDF7]/95 px-4 py-1.5 font-display text-xs sm:text-sm font-semibold hover:bg-bmkg-butter transition"
            >
              <List className="h-4 w-4" />
              {drawerOpen ? "Tutup Daftar Alat" : "Daftar Alat (7)"}
            </button>
          </div>
        </div>
      </main>

      {/* ================================================================= */}
      {/* MODAL DETAIL INSTRUMEN 2 TAB (DESKRIPSI & CARA KERJA PIN 1-3)     */}
      {/* ================================================================= */}
      {modalInstrument && (
        <div
          onClick={closeDetailModal}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl rounded-[28px] border-[3px] border-bmkg-brown bg-bmkg-soft p-5 sm:p-6 shadow-2xl"
          >
            {/* Header Modal */}
            <div className="relative flex items-center justify-center pb-3">
              <h2 className="font-display text-2xl font-bold tracking-wide">
                {effectiveModalTab === "deskripsi"
                  ? "DESKRIPSI ALAT"
                  : "CARA KERJA"}
              </h2>
              <button
                type="button"
                onClick={closeDetailModal}
                aria-label="Tutup modal"
                className="absolute right-0 flex h-9 w-9 items-center justify-center rounded-xl border-2 border-bmkg-brown bg-[#E53935] text-white hover:brightness-95"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Konten Tab */}
            {effectiveModalTab === "deskripsi" ? (
              <div className="grid gap-4 md:grid-cols-12">
                <div className="md:col-span-5 flex items-center justify-center rounded-2xl border-2 border-bmkg-brown bg-white p-5 min-h-[240px]">
                  <img
                    src={
                      toWebSpriteUrl(modalInstrument.sprite_path) ??
                      toWebSpriteUrl(modalInstrument.diagram_cara_kerja_path) ??
                      "/sprites/bg_taman_kosong.png"
                    }
                    alt={modalInstrument.nama_alat}
                    className="max-h-60 w-auto object-contain"
                  />
                </div>

                <div className="md:col-span-7 rounded-2xl border-2 border-bmkg-brown bg-[#FFFDF7] p-5 space-y-3 max-h-[340px] overflow-y-auto">
                  <div>
                    <h3 className="font-display text-2xl font-bold">
                      {modalInstrument.nama_alat}
                    </h3>
                    <p className="text-xs font-semibold text-bmkg-muted">
                      {modalInstrument.nama_internasional} · Kode QR:{" "}
                      {modalInstrument.kode_qr}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs font-bold">
                    <span className="rounded-full border border-bmkg-brown bg-bmkg-sky px-3 py-1 text-[#28557A]">
                      {modalInstrument.parameter_ukur}
                    </span>
                    <span className="rounded-full border border-bmkg-brown bg-bmkg-green-soft px-3 py-1 text-[#3E6E35]">
                      Satuan: {modalInstrument.satuan}
                    </span>
                  </div>

                  <p className="text-sm leading-relaxed">
                    {modalInstrument.deskripsi}
                  </p>

                  <div className="rounded-2xl border border-bmkg-brown bg-bmkg-butter/75 p-3.5 text-xs">
                    <p className="font-bold flex items-center gap-1.5">
                      <Lightbulb className="h-4 w-4" /> Fakta Lokal Stamet Palu
                      (WAML)
                    </p>
                    <p className="mt-1 leading-relaxed">
                      {modalInstrument.fakta_lokal}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-12">
                {/* Kiri: Diagram + Pin Angka Interaktif (1, 2, 3) */}
                <div className="relative md:col-span-5 flex items-center justify-center rounded-2xl border-2 border-bmkg-brown bg-white p-4 min-h-[260px]">
                  <img
                    src={
                      toWebSpriteUrl(modalInstrument.diagram_cara_kerja_path) ??
                      "/sprites/bg_taman_kosong.png"
                    }
                    alt={`Cara kerja ${modalInstrument.nama_alat}`}
                    className="max-h-64 w-auto object-contain"
                  />
                  {modalInstrument.langkah_cara_kerja.map((step) => {
                    const active = activeStepNum === step.nomor;
                    return (
                      <button
                        key={step.nomor}
                        type="button"
                        onClick={() => setActiveStepNum(step.nomor)}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center rounded-full border-2 border-bmkg-brown font-display font-bold transition ${
                          active
                            ? "h-9 w-9 bg-[#F3A25A] text-sm shadow-[0_0_12px_rgba(243,162,90,0.85)] scale-110"
                            : "h-7 w-7 bg-bmkg-butter text-xs hover:scale-105"
                        }`}
                        style={{
                          left: `${step.pin_x * 100}%`,
                          top: `${step.pin_y * 100}%`,
                        }}
                      >
                        {step.nomor}
                      </button>
                    );
                  })}
                  <span className="absolute bottom-2 rounded-full border border-bmkg-brown/40 bg-[#FFFDF7]/90 px-2.5 py-0.5 text-[10px] font-semibold text-bmkg-muted">
                    Klik pin 1–3 untuk sorot langkah
                  </span>
                </div>

                {/* Kanan: 3 Kartu Langkah */}
                <div className="md:col-span-7 rounded-2xl border-2 border-bmkg-brown bg-[#FFFDF7] p-4 space-y-2.5 max-h-[340px] overflow-y-auto">
                  {modalInstrument.langkah_cara_kerja.map((step) => {
                    const active = activeStepNum === step.nomor;
                    return (
                      <button
                        key={step.nomor}
                        type="button"
                        onClick={() => setActiveStepNum(step.nomor)}
                        className={`flex w-full items-start gap-3 rounded-2xl border-2 p-3 text-left transition ${
                          active
                            ? "border-bmkg-brown bg-bmkg-butter/75"
                            : "border-bmkg-brown/30 bg-white hover:bg-bmkg-soft/60"
                        }`}
                      >
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-bmkg-brown font-display text-sm font-bold ${
                            active ? "bg-[#F3A25A]" : "bg-bmkg-butter"
                          }`}
                        >
                          {step.nomor}
                        </span>
                        <div>
                          <p className="text-sm font-bold">{step.judul}</p>
                          <p className="mt-0.5 text-xs text-bmkg-muted leading-relaxed">
                            {step.penjelasan}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Footer Modal: 2 Tab + Tombol Audio Guide (Web Speech API) */}
            <div className="mt-4 flex items-center justify-between gap-3">
              <div className="w-11" />
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab("deskripsi")}
                  className={`rounded-xl border-2 border-bmkg-brown px-6 py-2 font-display text-sm font-semibold transition ${
                    effectiveModalTab === "deskripsi"
                      ? "bg-bmkg-brown text-[#FFFDF7]"
                      : "bg-[#FFFDF7] text-bmkg-brown hover:bg-bmkg-butter/60"
                  }`}
                >
                  Deskripsi
                </button>
                {modalHasCaraKerja && (
                  <button
                    type="button"
                    onClick={() => setActiveTab("cara_kerja")}
                    className={`rounded-xl border-2 border-bmkg-brown px-6 py-2 font-display text-sm font-semibold transition ${
                      effectiveModalTab === "cara_kerja"
                        ? "bg-bmkg-brown text-[#FFFDF7]"
                        : "bg-[#FFFDF7] text-bmkg-brown hover:bg-bmkg-butter/60"
                    }`}
                  >
                    Cara Kerja
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => void toggleAudioGuide(modalInstrument)}
                title={
                  speakingId === modalInstrument.id
                    ? "Hentikan Audio Guide"
                    : "Putar Audio Guide (Bahasa Indonesia)"
                }
                className={`flex h-11 w-11 items-center justify-center rounded-full border-2 border-bmkg-brown transition ${
                  speakingId === modalInstrument.id
                    ? "bg-bmkg-green text-[#FFFDF7]"
                    : "bg-bmkg-brown text-[#FFFDF7] hover:brightness-110"
                }`}
              >
                {speakingId === modalInstrument.id ? (
                  <Square className="h-4 w-4 fill-current" />
                ) : (
                  <Volume2 className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pop-up Lencana Junior Observer BMKG Edu (7/7 Alat) */}
      {showAwardPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="bmkg-card max-w-md p-7 text-center space-y-4">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border-[3px] border-bmkg-brown bg-bmkg-butter shadow-[0_0_24px_rgba(245,201,107,0.8)]">
              <Award className="h-11 w-11 text-bmkg-brown" />
            </div>
            <span className="inline-block rounded-full border border-bmkg-brown bg-bmkg-green-soft px-3.5 py-1 text-xs font-bold text-[#3E6E35]">
              7/7 INSTRUMEN SELESAI · +250 POIN
            </span>
            <h2 className="font-display text-2xl font-bold">
              Junior Observer BMKG Edu
            </h2>
            <p className="text-sm text-bmkg-muted leading-relaxed">
              Selamat! Kamu telah menuntaskan eksplorasi seluruh 7 instrumen
              utama Taman Alat Stasiun Meteorologi Kelas I Mutiara SIS Al-Jufri
              Palu!
            </p>
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowAwardPopup(false)}
                className="rounded-full border-2 border-bmkg-brown bg-bmkg-cream py-2.5 font-display text-sm font-semibold hover:bg-bmkg-soft"
              >
                Lanjut Tur
              </button>
              <Link
                href="/profil"
                className="rounded-full border-2 border-bmkg-brown bg-bmkg-green py-2.5 font-display text-sm font-semibold hover:brightness-95"
              >
                Lihat Lencana
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
