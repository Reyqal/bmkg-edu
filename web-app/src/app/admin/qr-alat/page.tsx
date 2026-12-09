"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { QRCodeCanvas } from "qrcode.react";
import JSZip from "jszip";
import {
  Check,
  Download,
  ExternalLink,
  FolderArchive,
  Globe,
  Palette,
  Printer,
  QrCode,
  Smartphone,
  Sparkles,
} from "lucide-react";
import rawCatalog from "@/data/instruments.json";

interface InstrumentItem {
  id: string;
  urutan: number;
  kode_qr: string;
  nama_alat: string;
  nama_internasional: string;
  parameter_ukur: string;
  satuan: string;
  deskripsi: string;
  sprite_path: string | null;
  diagram_cara_kerja_path: string;
}

type PayloadMode = "hybrid_url" | "app_code_only";
type PlaqueTheme = "cozy_pastel" | "outdoor_resmi";
type PrintLayout = "a5_2up" | "a4_1up" | "a6_4up";

const INSTRUMENTS: InstrumentItem[] = (
  rawCatalog.instruments as InstrumentItem[]
).sort((a, b) => a.urutan - b.urutan);

const STATION_NAME = rawCatalog.station.nama_stasiun;
const STATION_CODE = rawCatalog.station.kode_stasiun;

function toWebSpriteUrl(assetPath: string | null): string | null {
  if (!assetPath) return null;
  const filename = assetPath.split("/").pop();
  return filename ? `/sprites/${filename}` : null;
}

function buildQrPayload(
  inst: InstrumentItem,
  mode: PayloadMode,
  baseUrl: string
): string {
  if (mode === "app_code_only") {
    return inst.kode_qr;
  }
  const cleanBase = baseUrl.trim().replace(/\/+$/, "") || "https://bmkg-edu.vercel.app";
  // Format hybrid:
  // - Kamera HP biasa langsung membuka halaman /alat/BMKG-WAML-01 (foto + deskripsi mobile)
  // - Aplikasi Flutter BMKG Edu (QrScannerScreen) membaca query ?code=BMKG-WAML-01 dan membuka modal natif
  return `${cleanBase}/alat/${encodeURIComponent(inst.kode_qr)}?code=${encodeURIComponent(inst.kode_qr)}`;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

async function renderPlaqueToPngBlob(
  inst: InstrumentItem,
  qrCanvas: HTMLCanvasElement | null,
  theme: PlaqueTheme,
  mode: PayloadMode
): Promise<Blob | null> {
  const W = 1200;
  const H = 1600;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const isOutdoor = theme === "outdoor_resmi";
  const bg = isOutdoor ? "#FFFFFF" : "#FFFDF7";
  const border = isOutdoor ? "#163A5F" : "#5C4B3B";
  const headerBg = isOutdoor ? "#163A5F" : "#74A868";
  const headerText = "#FFFFFF";
  const accentBg = isOutdoor ? "#F5C96B" : "#FDF0C8";
  const chipBg = isOutdoor ? "#E8F1FA" : "#E3F1FA";
  const chipText = isOutdoor ? "#163A5F" : "#28557A";
  const titleColor = isOutdoor ? "#0F2942" : "#5C4B3B";
  const mutedColor = isOutdoor ? "#475569" : "#7F6D5C";
  const footerBg = isOutdoor ? "#F1F5F9" : "#F7F1E5";

  // Latar penuh
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Bingkai utama plakat
  drawRoundedRect(ctx, 36, 36, W - 72, H - 72, 48);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = border;
  ctx.stroke();

  // Header stasiun
  drawRoundedRect(ctx, 64, 64, W - 128, 152, 32);
  ctx.fillStyle = headerBg;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = border;
  ctx.stroke();

  // Badge nomor alat di kanan header
  drawRoundedRect(ctx, W - 210, 92, 118, 96, 22);
  ctx.fillStyle = accentBg;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = border;
  ctx.stroke();
  ctx.fillStyle = titleColor;
  ctx.font = "800 44px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`#${String(inst.urutan).padStart(2, "0")}`, W - 151, 156);

  // Teks header stasiun
  ctx.textAlign = "left";
  ctx.fillStyle = headerText;
  ctx.font = "800 32px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText("BMKG EDU · TAMAN ALAT METEOROLOGI", 100, 128);
  ctx.font = "600 23px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillStyle = isOutdoor ? "#DBEAFE" : "#FFFDF7";
  ctx.fillText(`${STATION_NAME} (${STATION_CODE})`, 100, 174);

  // Kotak info alat (kiri: ilustrasi, kanan: nama & parameter)
  drawRoundedRect(ctx, 64, 246, W - 128, 250, 30);
  ctx.fillStyle = isOutdoor ? "#F8FAFC" : "#F7F1E5";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = border;
  ctx.stroke();

  // Kotak sprite alat
  drawRoundedRect(ctx, 92, 272, 198, 198, 24);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = border;
  ctx.stroke();

  const spriteUrl =
    toWebSpriteUrl(inst.sprite_path) ??
    toWebSpriteUrl(inst.diagram_cara_kerja_path);
  if (spriteUrl) {
    const img = await loadImage(spriteUrl);
    if (img) {
      const pad = 16;
      const box = 198 - pad * 2;
      const scale = Math.min(box / img.width, box / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(
        img,
        92 + (198 - dw) / 2,
        272 + (198 - dh) / 2,
        dw,
        dh
      );
    }
  }

  // Teks nama alat
  const textX = 324;
  const maxTextW = W - 128 - 288;
  ctx.textAlign = "left";
  ctx.fillStyle = titleColor;
  ctx.font = "800 44px 'Plus Jakarta Sans', system-ui, sans-serif";
  const nameLines = wrapText(ctx, inst.nama_alat, maxTextW).slice(0, 2);
  nameLines.forEach((line, idx) => {
    ctx.fillText(line, textX, 326 + idx * 52);
  });

  const afterNameY = 326 + nameLines.length * 52;
  ctx.fillStyle = mutedColor;
  ctx.font = "600 24px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText(inst.nama_internasional, textX, afterNameY + 4);

  // Chip parameter ukur
  const paramY = Math.min(afterNameY + 26, 420);
  drawRoundedRect(ctx, textX, paramY, maxTextW, 48, 16);
  ctx.fillStyle = chipBg;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = border;
  ctx.stroke();
  ctx.fillStyle = chipText;
  ctx.font = "700 22px 'Plus Jakarta Sans', system-ui, sans-serif";
  const paramText = `Ukur: ${inst.parameter_ukur} (${inst.satuan})`;
  const clippedParam =
    paramText.length > 48 ? `${paramText.slice(0, 46)}…` : paramText;
  ctx.fillText(clippedParam, textX + 18, paramY + 32);

  // Area QR Code Besar (Kontras tinggi, putih murni, aman untuk outdoor)
  const qrCardSize = 720;
  const qrCardX = (W - qrCardSize) / 2;
  const qrCardY = 536;
  drawRoundedRect(ctx, qrCardX, qrCardY, qrCardSize, qrCardSize, 40);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = border;
  ctx.stroke();

  if (qrCanvas) {
    const qrDrawSize = 620;
    ctx.drawImage(
      qrCanvas,
      qrCardX + (qrCardSize - qrDrawSize) / 2,
      qrCardY + (qrCardSize - qrDrawSize) / 2,
      qrDrawSize,
      qrDrawSize
    );
  }

  // Pill Kode QR di bawah kotak QR
  const pillW = 540;
  const pillH = 74;
  const pillX = (W - pillW) / 2;
  const pillY = qrCardY + qrCardSize - 32;
  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 37);
  ctx.fillStyle = accentBg;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = border;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = titleColor;
  ctx.font = "800 36px 'Plus Jakarta Sans', monospace";
  ctx.fillText(inst.kode_qr, W / 2, pillY + 50);

  // Footer instruksi scan
  const footerY = 1338;
  drawRoundedRect(ctx, 64, footerY, W - 128, 198, 30);
  ctx.fillStyle = footerBg;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = border;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = titleColor;
  ctx.font = "800 32px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText("PINDAI KODE QR INI DENGAN HP ANDA", W / 2, footerY + 58);

  ctx.fillStyle = mutedColor;
  ctx.font = "600 24px 'Plus Jakarta Sans', system-ui, sans-serif";
  const descLine1 =
    mode === "hybrid_url"
      ? "Gunakan Kamera HP atau Aplikasi BMKG Edu untuk melihat"
      : "Buka Aplikasi BMKG Edu lalu ketuk Scan QR Taman Alat untuk melihat";
  ctx.fillText(descLine1, W / 2, footerY + 104);
  ctx.fillText(
    "foto alat, deskripsi lengkap, cara kerja & panduan audio.",
    W / 2,
    footerY + 138
  );

  ctx.fillStyle = titleColor;
  ctx.font = "700 20px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText(
    "Dilarang merusak atau memindahkan instrumen pengamatan cuaca.",
    W / 2,
    footerY + 178
  );

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png", 1.0);
  });
}

export default function AdminQrAlatPage() {
  const [payloadMode, setPayloadMode] = useState<PayloadMode>("hybrid_url");
  const [theme, setTheme] = useState<PlaqueTheme>("cozy_pastel");
  const [printLayout, setPrintLayout] = useState<PrintLayout>("a5_2up");
  const [baseUrl, setBaseUrl] = useState("https://bmkg-edu.vercel.app");
  const [selectedIds, setSelectedIds] = useState<string[]>(
    INSTRUMENTS.map((i) => i.id)
  );
  const [exportingId, setExportingId] = useState<string | null>(null);
  const [exportingAll, setExportingAll] = useState(false);

  const qrCanvasMapRef = useRef<Record<string, HTMLCanvasElement | null>>({});

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.origin) {
      setBaseUrl(window.location.origin);
    }
  }, []);

  const visibleInstruments = useMemo(
    () => INSTRUMENTS.filter((i) => selectedIds.includes(i.id)),
    [selectedIds]
  );

  function toggleInstrumentSelection(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((item) => item !== id)
          : prev
        : [...prev, id]
    );
  }

  async function handleDownloadSinglePng(inst: InstrumentItem) {
    setExportingId(inst.id);
    try {
      const qrCanvas = qrCanvasMapRef.current[inst.id] ?? null;
      const blob = await renderPlaqueToPngBlob(
        inst,
        qrCanvas,
        theme,
        payloadMode
      );
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Plakat_QR_${inst.kode_qr}_${inst.id}.png`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExportingId(null);
    }
  }

  async function handleDownloadAllZip() {
    setExportingAll(true);
    try {
      const zip = new JSZip();
      const folder = zip.folder("Plakat_QR_Taman_Alat_BMKG_WAML");
      if (!folder) return;

      for (const inst of visibleInstruments) {
        const qrCanvas = qrCanvasMapRef.current[inst.id] ?? null;
        const blob = await renderPlaqueToPngBlob(
          inst,
          qrCanvas,
          theme,
          payloadMode
        );
        if (blob) {
          folder.file(`Plakat_QR_${inst.kode_qr}_${inst.id}.png`, blob);
        }
      }

      const zipBlob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Plakat_QR_Taman_Alat_BMKG_WAML_${theme}.zip`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExportingAll(false);
    }
  }

  const isOutdoor = theme === "outdoor_resmi";

  const printGridClass =
    printLayout === "a4_1up"
      ? "print:grid-cols-1"
      : printLayout === "a6_4up"
        ? "print:grid-cols-2 print:gap-3"
        : "print:grid-cols-2 print:gap-4";

  return (
    <div className="space-y-6">
      {/* Aturan Cetak khusus agar plakat tercetak rapi tanpa navbar/tombol */}
      <style jsx global>{`
        @media print {
          header,
          .no-print {
            display: none !important;
          }
          body {
            background: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          main {
            padding: 0 !important;
            max-width: 100% !important;
          }
          .qr-plaque-card {
            break-inside: avoid;
            page-break-inside: avoid;
            box-shadow: none !important;
          }
        }
      `}</style>

      {/* Panel Kontrol (Disembunyikan saat Print) */}
      <section className="no-print bmkg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-bmkg-brown bg-bmkg-butter px-3 py-1 text-xs font-extrabold">
              <QrCode className="h-3.5 w-3.5" />
              Studio Desain Plakat QR Fisik · Taman Alat WAML
            </div>
            <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-bmkg-brown">
              Desain Kode QR Instrumen Dunia Nyata
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-bmkg-muted">
              Siap cetak untuk papan akrilik, stiker vinyl tahan air, atau laminasi
              outdoor di setiap alat Taman Alat BMKG Palu. Saat dipindai dengan
              Kamera HP maupun Aplikasi BMKG Edu, foto dan deskripsi alat langsung
              muncul di layar pengguna mobile.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-full border-2 border-bmkg-brown bg-bmkg-green px-4 py-2 font-display text-sm font-bold text-bmkg-brown shadow-[0_3px_0_#5C4B3B] hover:brightness-95 transition"
            >
              <Printer className="h-4 w-4" />
              Cetak / Simpan PDF
            </button>
            <button
              type="button"
              onClick={handleDownloadAllZip}
              disabled={exportingAll}
              className="inline-flex items-center gap-2 rounded-full border-2 border-bmkg-brown bg-bmkg-butter px-4 py-2 font-display text-sm font-bold text-bmkg-brown shadow-[0_3px_0_#5C4B3B] hover:brightness-95 disabled:opacity-60 transition"
            >
              <FolderArchive className="h-4 w-4" />
              {exportingAll
                ? "Menyiapkan ZIP..."
                : `Unduh Semua PNG (${visibleInstruments.length})`}
            </button>
          </div>
        </div>

        {/* Pengaturan Payload, Gaya, dan Ukuran Cetak */}
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {/* 1. Mode Payload QR */}
          <div className="rounded-2xl border-2 border-bmkg-brown bg-bmkg-soft p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-bmkg-brown">
              <Smartphone className="h-3.5 w-3.5" />
              1. Mode Scan QR
            </p>
            <div className="mt-2.5 grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => setPayloadMode("hybrid_url")}
                className={`rounded-xl border-2 px-3 py-2 text-left text-xs font-bold transition ${
                  payloadMode === "hybrid_url"
                    ? "border-bmkg-brown bg-bmkg-green-soft"
                    : "border-bmkg-brown/30 bg-white"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span>Hybrid: Kamera HP + Aplikasi (Disarankan)</span>
                  {payloadMode === "hybrid_url" && <Check className="h-4 w-4" />}
                </div>
                <p className="mt-0.5 font-normal text-bmkg-muted">
                  Scan via kamera HP biasa buka halaman mobile, scan di aplikasi
                  BMKG Edu buka modal natif.
                </p>
              </button>
              <button
                type="button"
                onClick={() => setPayloadMode("app_code_only")}
                className={`rounded-xl border-2 px-3 py-2 text-left text-xs font-bold transition ${
                  payloadMode === "app_code_only"
                    ? "border-bmkg-brown bg-bmkg-green-soft"
                    : "border-bmkg-brown/30 bg-white"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span>Kode Aplikasi Saja (Offline)</span>
                  {payloadMode === "app_code_only" && (
                    <Check className="h-4 w-4" />
                  )}
                </div>
                <p className="mt-0.5 font-normal text-bmkg-muted">
                  Isi QR singkat (BMKG-WAML-01..07), paling cepat dipindai dari
                  jarak jauh di aplikasi.
                </p>
              </button>
            </div>
          </div>

          {/* 2. Gaya Desain Plakat */}
          <div className="rounded-2xl border-2 border-bmkg-brown bg-bmkg-soft p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-bmkg-brown">
              <Palette className="h-3.5 w-3.5" />
              2. Gaya Desain Plakat
            </p>
            <div className="mt-2.5 grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => setTheme("cozy_pastel")}
                className={`rounded-xl border-2 px-3 py-2 text-left text-xs font-bold transition ${
                  theme === "cozy_pastel"
                    ? "border-bmkg-brown bg-bmkg-butter"
                    : "border-bmkg-brown/30 bg-white"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5" />
                    Cozy Pastel Edukatif
                  </span>
                  {theme === "cozy_pastel" && <Check className="h-4 w-4" />}
                </div>
                <p className="mt-0.5 font-normal text-bmkg-muted">
                  Serasi dengan aplikasi BMKG Edu (krem hangat, hijau sage,
                  ramah pelajar).
                </p>
              </button>
              <button
                type="button"
                onClick={() => setTheme("outdoor_resmi")}
                className={`rounded-xl border-2 px-3 py-2 text-left text-xs font-bold transition ${
                  theme === "outdoor_resmi"
                    ? "border-[#163A5F] bg-[#E8F1FA] text-[#163A5F]"
                    : "border-bmkg-brown/30 bg-white"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span>Resmi Outdoor (High-Contrast)</span>
                  {theme === "outdoor_resmi" && <Check className="h-4 w-4" />}
                </div>
                <p className="mt-0.5 font-normal text-bmkg-muted">
                  Kontras biru dongker & putih bersih untuk keterbacaan maksimal
                  di bawah terik matahari.
                </p>
              </button>
            </div>
          </div>

          {/* 3. Domain Web & Ukuran Cetak */}
          <div className="rounded-2xl border-2 border-bmkg-brown bg-bmkg-soft p-3.5 space-y-3">
            <div>
              <label
                htmlFor="qr-base-url"
                className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-bmkg-brown"
              >
                <Globe className="h-3.5 w-3.5" />
                3. Domain Web (Mode Hybrid)
              </label>
              <input
                id="qr-base-url"
                type="url"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                disabled={payloadMode === "app_code_only"}
                placeholder="https://bmkg-edu.vercel.app"
                className="mt-1.5 w-full rounded-xl border-2 border-bmkg-brown bg-white px-3 py-2 text-xs font-semibold text-bmkg-brown disabled:opacity-50"
              />
            </div>

            <div>
              <p className="text-xs font-extrabold uppercase tracking-wide text-bmkg-brown">
                Tata Letak Cetak (PDF/Print)
              </p>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: "a5_2up", label: "A5 (2/hal)" },
                    { id: "a4_1up", label: "A4 (1/hal)" },
                    { id: "a6_4up", label: "A6 (4/hal)" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPrintLayout(opt.id)}
                    className={`rounded-xl border-2 py-1.5 text-xs font-bold transition ${
                      printLayout === opt.id
                        ? "border-bmkg-brown bg-bmkg-brown text-bmkg-cream"
                        : "border-bmkg-brown/40 bg-white text-bmkg-brown"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Filter Pilih Alat yang Dicetak */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-bmkg-muted">
            Pilih Alat ({visibleInstruments.length}/7):
          </span>
          {INSTRUMENTS.map((inst) => {
            const active = selectedIds.includes(inst.id);
            return (
              <button
                key={inst.id}
                type="button"
                onClick={() => toggleInstrumentSelection(inst.id)}
                className={`rounded-full border border-bmkg-brown px-3 py-1 text-xs font-bold transition ${
                  active
                    ? "bg-bmkg-green text-bmkg-brown"
                    : "bg-white text-bmkg-muted"
                }`}
              >
                {inst.urutan}. {inst.nama_alat}
              </button>
            );
          })}
        </div>
      </section>

      {/* Grid Plakat QR Siap Cetak */}
      <section
        className={`grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3 ${printGridClass}`}
      >
        {visibleInstruments.map((inst) => {
          const payload = buildQrPayload(inst, payloadMode, baseUrl);
          const spriteUrl =
            toWebSpriteUrl(inst.sprite_path) ??
            toWebSpriteUrl(inst.diagram_cara_kerja_path);

          return (
            <article
              key={inst.id}
              className={`qr-plaque-card relative flex flex-col justify-between overflow-hidden rounded-[28px] border-[3px] p-4 shadow-[0_6px_0_rgba(92,75,59,0.14)] ${
                isOutdoor
                  ? "border-[#163A5F] bg-white text-[#0F2942]"
                  : "border-bmkg-brown bg-bmkg-cream text-bmkg-brown"
              }`}
            >
              {/* Header Plakat */}
              <div
                className={`flex items-center justify-between gap-2 rounded-2xl border-2 px-3.5 py-2.5 ${
                  isOutdoor
                    ? "border-[#163A5F] bg-[#163A5F] text-white"
                    : "border-bmkg-brown bg-bmkg-green text-white"
                }`}
              >
                <div className="min-w-0">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider opacity-95">
                    BMKG EDU · TAMAN ALAT METEOROLOGI
                  </p>
                  <p className="truncate text-[11px] font-semibold opacity-90">
                    Stamet Mutiara SIS Al-Jufri Palu ({STATION_CODE})
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-xl border-2 px-2.5 py-1 font-display text-sm font-bold ${
                    isOutdoor
                      ? "border-[#163A5F] bg-[#F5C96B] text-[#0F2942]"
                      : "border-bmkg-brown bg-bmkg-butter text-bmkg-brown"
                  }`}
                >
                  #{String(inst.urutan).padStart(2, "0")}
                </span>
              </div>

              {/* Identitas & Ilustrasi Alat */}
              <div
                className={`mt-3 flex items-center gap-3 rounded-2xl border-2 p-3 ${
                  isOutdoor
                    ? "border-[#163A5F] bg-slate-50"
                    : "border-bmkg-brown bg-bmkg-soft"
                }`}
              >
                <div
                  className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border-2 bg-white p-1.5 ${
                    isOutdoor ? "border-[#163A5F]" : "border-bmkg-brown"
                  }`}
                >
                  {spriteUrl && (
                    <img
                      src={spriteUrl}
                      alt={inst.nama_alat}
                      className="h-full w-full object-contain"
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-lg font-bold leading-snug">
                    {inst.nama_alat}
                  </h2>
                  <p className="truncate text-[11px] font-semibold opacity-75">
                    {inst.nama_internasional}
                  </p>
                  <span
                    className={`mt-1.5 inline-block max-w-full truncate rounded-lg border px-2 py-0.5 text-[10px] font-bold ${
                      isOutdoor
                        ? "border-[#163A5F]/40 bg-[#E8F1FA] text-[#163A5F]"
                        : "border-bmkg-brown/40 bg-bmkg-sky text-[#28557A]"
                    }`}
                  >
                    {inst.parameter_ukur}
                  </span>
                </div>
              </div>

              {/* Area QR Code */}
              <div className="mt-4 flex flex-col items-center">
                <div
                  className={`relative rounded-3xl border-[3px] bg-white p-4 ${
                    isOutdoor ? "border-[#163A5F]" : "border-bmkg-brown"
                  }`}
                >
                  {/* Aksen sudut bidik */}
                  <span
                    className={`pointer-events-none absolute left-2 top-2 h-4 w-4 rounded-tl-lg border-l-[3px] border-t-[3px] ${
                      isOutdoor ? "border-[#F5C96B]" : "border-bmkg-green"
                    }`}
                  />
                  <span
                    className={`pointer-events-none absolute right-2 top-2 h-4 w-4 rounded-tr-lg border-r-[3px] border-t-[3px] ${
                      isOutdoor ? "border-[#F5C96B]" : "border-bmkg-green"
                    }`}
                  />
                  <span
                    className={`pointer-events-none absolute bottom-2 left-2 h-4 w-4 rounded-bl-lg border-b-[3px] border-l-[3px] ${
                      isOutdoor ? "border-[#F5C96B]" : "border-bmkg-green"
                    }`}
                  />
                  <span
                    className={`pointer-events-none absolute bottom-2 right-2 h-4 w-4 rounded-br-lg border-b-[3px] border-r-[3px] ${
                      isOutdoor ? "border-[#F5C96B]" : "border-bmkg-green"
                    }`}
                  />

                  <QRCodeCanvas
                    value={payload}
                    size={210}
                    level="H"
                    includeMargin={true}
                    bgColor="#FFFFFF"
                    fgColor={isOutdoor ? "#0F2942" : "#3E3125"}
                    ref={(node) => {
                      qrCanvasMapRef.current[inst.id] = node;
                    }}
                  />
                </div>

                {/* Pill Kode QR */}
                <div
                  className={`-mt-3 z-10 rounded-full border-2 px-5 py-1 font-mono text-sm font-extrabold tracking-wider ${
                    isOutdoor
                      ? "border-[#163A5F] bg-[#F5C96B] text-[#0F2942]"
                      : "border-bmkg-brown bg-bmkg-butter text-bmkg-brown"
                  }`}
                >
                  {inst.kode_qr}
                </div>
              </div>

              {/* Instruksi Scan */}
              <div
                className={`mt-3 rounded-2xl border-2 px-3 py-2.5 text-center ${
                  isOutdoor
                    ? "border-[#163A5F] bg-slate-100"
                    : "border-bmkg-brown bg-bmkg-soft"
                }`}
              >
                <p className="font-display text-xs font-bold uppercase tracking-wide">
                  Pindai QR untuk Foto &amp; Deskripsi Alat
                </p>
                <p className="mt-0.5 text-[11px] leading-snug opacity-80">
                  {payloadMode === "hybrid_url"
                    ? "Arahkan Kamera HP atau Aplikasi BMKG Edu untuk melihat cara kerja & audio guide."
                    : "Buka Aplikasi BMKG Edu → Scan QR Taman Alat untuk membuka info instrumen."}
                </p>
              </div>

              {/* Aksi Unduh & Pratinjau Mobile (Disembunyikan saat Print) */}
              <div className="no-print mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadSinglePng(inst)}
                  disabled={exportingId === inst.id}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border-2 border-bmkg-brown bg-bmkg-cream px-3 py-2 text-xs font-bold text-bmkg-brown hover:bg-bmkg-butter transition"
                >
                  <Download className="h-3.5 w-3.5" />
                  {exportingId === inst.id ? "Menyimpan..." : "Unduh PNG HD"}
                </button>
                <Link
                  href={`/alat/${encodeURIComponent(inst.kode_qr)}?code=${encodeURIComponent(inst.kode_qr)}`}
                  target="_blank"
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border-2 border-bmkg-brown bg-bmkg-sky px-3 py-2 text-xs font-bold text-[#28557A] hover:brightness-95 transition"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Layar HP
                </Link>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
