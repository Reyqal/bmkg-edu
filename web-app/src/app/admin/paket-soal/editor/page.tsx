"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import * as XLSX from "xlsx";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  Edit3,
  FileSpreadsheet,
  Lightbulb,
  Plus,
  Radio,
  Save,
  Sparkles,
  Trash2,
  Upload,
  UploadCloud,
} from "lucide-react";
import { fetchPaketList, savePaketSoal } from "@/lib/data-service";
import type {
  BankSoal,
  KategoriTopik,
  StatusPaket,
  SumberInput,
  TargetJenjang,
} from "@/lib/types";

type DraftQuestion = Omit<BankSoal, "id" | "paket_id"> & { tempId: string };

const INSTRUMENT_OPTIONS = [
  { value: "", label: "Umum / Non-Alat" },
  { value: "sangkar_meteorologi", label: "Sangkar Meteorologi" },
  { value: "penangkar_hujan_hellmann", label: "Penangkar Hujan Hellmann" },
  { value: "penangkar_hujan_obs", label: "Penangkar Hujan OBS" },
  { value: "panci_penguapan", label: "Panci Penguapan Terbuka" },
  { value: "campbell_stokes", label: "Campbell-Stokes" },
  { value: "anemometer", label: "Anemometer" },
  { value: "gedung_operasional_radar", label: "Gedung Operasional & Radar" },
];

function PaketEditorContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("id") ?? undefined;
  const initialStep = Number(searchParams.get("step") ?? "1");

  const [step, setStep] = useState<1 | 2 | 3>(
    initialStep === 2 ? 2 : initialStep === 3 ? 3 : 1
  );
  const [inputMode, setInputMode] = useState<"ai" | "csv" | "manual">("ai");

  // Tahap 1 — Info Dasar Paket
  const [judulPaket, setJudulPaket] = useState("");
  const [kategori, setKategori] = useState<KategoriTopik>("Cuaca Penerbangan");
  const [targetJenjang, setTargetJenjang] = useState<TargetJenjang>("SMA/SMK");
  const [deskripsi, setDeskripsi] = useState("");

  // Daftar soal dalam paket
  const [questions, setQuestions] = useState<DraftQuestion[]>([]);
  const [previewIdx, setPreviewIdx] = useState(0);

  // Mode AI Generator
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pastedText, setPastedText] = useState("");
  const [aiCount, setAiCount] = useState(5);
  const [aiDifficulty, setAiDifficulty] = useState("Sedang (SMA)");
  const [aiInstructions, setAiInstructions] = useState(
    "Fokuskan soal pada studi kasus cuaca lokal Palu dan fungsi instrumen Taman Alat."
  );
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [hadAiGenerated, setHadAiGenerated] = useState(false);

  // Mode Input Manual / Edit Soal Satuan
  const [editingTempId, setEditingTempId] = useState<string | null>(null);
  const [qText, setQText] = useState("");
  const [opsiA, setOpsiA] = useState("");
  const [opsiB, setOpsiB] = useState("");
  const [opsiC, setOpsiC] = useState("");
  const [opsiD, setOpsiD] = useState("");
  const [kunci, setKunci] = useState<"A" | "B" | "C" | "D">("A");
  const [alatTerkait, setAlatTerkait] = useState("");
  const [penjelasan, setPenjelasan] = useState("");

  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!editId) return;
    void (async () => {
      const list = await fetchPaketList();
      const target = list.find((p) => p.id === editId);
      if (!target) return;
      setJudulPaket(target.judul_paket);
      setKategori(target.kategori_topik);
      setTargetJenjang(target.target_jenjang);
      setDeskripsi(target.deskripsi);
      setQuestions(
        target.soal.map((s) => ({
          tempId: s.id,
          kode_alat_terkait: s.kode_alat_terkait,
          kategori_topik: s.kategori_topik,
          pertanyaan: s.pertanyaan,
          opsi_a: s.opsi_a,
          opsi_b: s.opsi_b,
          opsi_c: s.opsi_c,
          opsi_d: s.opsi_d,
          jawaban_benar: s.jawaban_benar,
          penjelasan_edukasi: s.penjelasan_edukasi,
          sumber_input: s.sumber_input,
          urutan: s.urutan,
        }))
      );
    })();
  }, [editId]);

  async function handleGenerateAI() {
    setAiLoading(true);
    setAiNotice(null);
    try {
      const fd = new FormData();
      if (selectedFile) fd.append("file", selectedFile);
      fd.append("pastedText", pastedText);
      fd.append("count", String(aiCount));
      fd.append("difficulty", aiDifficulty);
      fd.append("kategori", kategori);
      fd.append("instructions", aiInstructions);

      const res = await fetch("/api/generate-quiz", {
        method: "POST",
        body: fd,
      });
      const data = (await res.json()) as {
        questions?: {
          pertanyaan: string;
          opsi_a: string;
          opsi_b: string;
          opsi_c: string;
          opsi_d: string;
          jawaban_benar: "A" | "B" | "C" | "D";
          penjelasan_edukasi: string;
          kode_alat_terkait?: string | null;
          sumber_label?: string;
        }[];
        meta?: {
          fileName: string;
          slideCount: number;
          engine: string;
        };
        error?: string;
      };

      if (!res.ok || !data.questions) {
        throw new Error(data.error ?? "Gagal menghasilkan draf soal.");
      }

      const generated: DraftQuestion[] = data.questions.map((q, i) => ({
        tempId: crypto.randomUUID(),
        kode_alat_terkait: q.kode_alat_terkait ?? null,
        kategori_topik: kategori,
        pertanyaan: q.pertanyaan,
        opsi_a: q.opsi_a,
        opsi_b: q.opsi_b,
        opsi_c: q.opsi_c,
        opsi_d: q.opsi_d,
        jawaban_benar: q.jawaban_benar,
        penjelasan_edukasi: q.penjelasan_edukasi,
        sumber_input: "ai_generated",
        urutan: questions.length + i + 1,
        sumber_label: q.sumber_label ?? "Hasil AI · Draft",
      }));

      setQuestions((prev) => [...prev, ...generated]);
      setHadAiGenerated(true);
      const slideInfo =
        data.meta?.slideCount && data.meta.slideCount > 0
          ? ` (${data.meta.slideCount} slide terbaca)`
          : "";
      setAiNotice(
        `Berhasil menghasilkan ${generated.length} draf soal dari ${
          data.meta?.fileName ?? "materi"
        }${slideInfo} [${data.meta?.engine}]. Silakan tinjau sebelum diterbitkan.`
      );
    } catch (e) {
      setAiNotice(
        e instanceof Error ? e.message : "Terjadi kesalahan saat generate AI."
      );
    } finally {
      setAiLoading(false);
    }
  }

  async function handleCsvExcelImport(file: File) {
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: "array" });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);

      const imported: DraftQuestion[] = rows
        .map((r, i) => {
          const pertanyaan = String(r.pertanyaan ?? r.Pertanyaan ?? "").trim();
          const a = String(r.opsi_a ?? r.Opsi_A ?? r.A ?? "").trim();
          const b = String(r.opsi_b ?? r.Opsi_B ?? r.B ?? "").trim();
          const c = String(r.opsi_c ?? r.Opsi_C ?? r.C ?? "").trim();
          const d = String(r.opsi_d ?? r.Opsi_D ?? r.D ?? "").trim();
          const rawKey = String(r.jawaban_benar ?? r.Kunci ?? "A")
            .trim()
            .toUpperCase();
          const jawaban_benar = (
            ["A", "B", "C", "D"].includes(rawKey) ? rawKey : "A"
          ) as "A" | "B" | "C" | "D";
          const explanation = String(
            r.penjelasan_edukasi ??
              r.Penjelasan ??
              "Lihat materi pengamatan cuaca BMKG."
          ).trim();
          const alat = String(r.kode_alat_terkait ?? "").trim() || null;

          if (!pertanyaan || !a || !b) return null;
          return {
            tempId: crypto.randomUUID(),
            kode_alat_terkait: alat,
            kategori_topik: kategori,
            pertanyaan,
            opsi_a: a,
            opsi_b: b,
            opsi_c: c || "-",
            opsi_d: d || "-",
            jawaban_benar,
            penjelasan_edukasi: explanation,
            sumber_input: "import_csv" as SumberInput,
            urutan: questions.length + i + 1,
            sumber_label: `Import · ${file.name}`,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      if (imported.length === 0) {
        setAiNotice(
          "Tidak ada baris soal valid ditemukan. Pastikan kolom: pertanyaan, opsi_a, opsi_b, opsi_c, opsi_d, jawaban_benar, penjelasan_edukasi."
        );
        return;
      }

      setQuestions((prev) => [...prev, ...imported]);
      setAiNotice(
        `Berhasil mengimpor ${imported.length} soal dari ${file.name}.`
      );
    } catch {
      setAiNotice("Gagal membaca file CSV/Excel. Gunakan template yang disediakan.");
    }
  }

  function downloadCsvTemplate() {
    const csv = [
      "pertanyaan,opsi_a,opsi_b,opsi_c,opsi_d,jawaban_benar,penjelasan_edukasi,kode_alat_terkait",
      '"Apa fungsi utama Sangkar Meteorologi?","Melindungi sensor suhu & kelembapan dari matahari langsung","Mengukur kecepatan angin","Menakar curah hujan otomatis","Memindai awan hujan","A","Sangkar Meteorologi melindungi termometer agar pembacaan suhu udara akurat.","sangkar_meteorologi"',
      '"Alat apa yang digunakan untuk mengukur lama penyinaran matahari?","Anemometer","Campbell-Stokes","Panci Penguapan","Penangkar OBS","B","Bola kaca Campbell-Stokes memfokuskan sinar matahari untuk membakar kertas pias berskala jam.","campbell_stokes"',
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "template_soal_bmkg_edu.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleSaveManualQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!qText.trim() || !opsiA.trim() || !opsiB.trim()) return;

    if (editingTempId) {
      setQuestions((prev) =>
        prev.map((q) =>
          q.tempId === editingTempId
            ? {
                ...q,
                pertanyaan: qText.trim(),
                opsi_a: opsiA.trim(),
                opsi_b: opsiB.trim(),
                opsi_c: opsiC.trim() || "-",
                opsi_d: opsiD.trim() || "-",
                jawaban_benar: kunci,
                kode_alat_terkait: alatTerkait || null,
                penjelasan_edukasi:
                  penjelasan.trim() ||
                  "Penjelasan edukasi tervalidasi petugas BMKG.",
              }
            : q
        )
      );
      setEditingTempId(null);
    } else {
      setQuestions((prev) => [
        ...prev,
        {
          tempId: crypto.randomUUID(),
          kode_alat_terkait: alatTerkait || null,
          kategori_topik: kategori,
          pertanyaan: qText.trim(),
          opsi_a: opsiA.trim(),
          opsi_b: opsiB.trim(),
          opsi_c: opsiC.trim() || "-",
          opsi_d: opsiD.trim() || "-",
          jawaban_benar: kunci,
          penjelasan_edukasi:
            penjelasan.trim() ||
            "Penjelasan edukasi tervalidasi petugas BMKG.",
          sumber_input: "manual",
          urutan: prev.length + 1,
          sumber_label: "Input Manual",
        },
      ]);
    }

    setQText("");
    setOpsiA("");
    setOpsiB("");
    setOpsiC("");
    setOpsiD("");
    setKunci("A");
    setAlatTerkait("");
    setPenjelasan("");
  }

  function startEditQuestion(q: DraftQuestion) {
    setInputMode("manual");
    setEditingTempId(q.tempId);
    setQText(q.pertanyaan);
    setOpsiA(q.opsi_a);
    setOpsiB(q.opsi_b);
    setOpsiC(q.opsi_c);
    setOpsiD(q.opsi_d);
    setKunci(q.jawaban_benar);
    setAlatTerkait(q.kode_alat_terkait ?? "");
    setPenjelasan(q.penjelasan_edukasi);
  }

  async function handlePersist(status: StatusPaket, goToSession = false) {
    if (!judulPaket.trim()) {
      setStatusMessage("Mohon isi Nama Paket Soal pada Langkah 1.");
      setStep(1);
      return;
    }
    if (status === "terbit" && questions.length === 0) {
      setStatusMessage("Tambahkan minimal 1 butir soal sebelum menerbitkan paket.");
      setStep(2);
      return;
    }

    setSaving(true);
    const saved = await savePaketSoal({
      id: editId,
      judul_paket: judulPaket.trim(),
      deskripsi: deskripsi.trim(),
      kategori_topik: kategori,
      target_jenjang: targetJenjang,
      status,
      hadAiGenerated,
      soal: questions.map((q, idx) => ({
        kode_alat_terkait: q.kode_alat_terkait,
        kategori_topik: q.kategori_topik,
        pertanyaan: q.pertanyaan,
        opsi_a: q.opsi_a,
        opsi_b: q.opsi_b,
        opsi_c: q.opsi_c,
        opsi_d: q.opsi_d,
        jawaban_benar: q.jawaban_benar,
        penjelasan_edukasi: q.penjelasan_edukasi,
        sumber_input: q.sumber_input,
        urutan: idx + 1,
      })),
    });

    setSaving(false);
    if (goToSession) {
      router.push(`/admin/sesi-kuis?paketId=${saved.id}`);
    } else {
      router.push("/admin/paket-soal");
    }
  }

  const allOptionsComplete =
    questions.length > 0 &&
    questions.every(
      (q) =>
        q.pertanyaan.trim() &&
        q.opsi_a.trim() &&
        q.opsi_b.trim() &&
        q.opsi_c.trim() &&
        q.opsi_d.trim()
    );
  const allExplanationsFilled =
    questions.length > 0 &&
    questions.every((q) => q.penjelasan_edukasi.trim().length > 0);
  const readyToPublish =
    judulPaket.trim().length > 0 && allOptionsComplete && allExplanationsFilled;

  const currentPreview = questions[previewIdx] ?? questions[0];

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/paket-soal"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#3E6E35] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Daftar Paket Soal
        </Link>
        <h1 className="mt-1 font-display text-3xl font-bold">
          {step === 1
            ? editId
              ? "Edit Info Paket Soal"
              : "Buat Paket Soal Baru"
            : step === 2
              ? "Susun Soal & AI Generator"
              : "Pratinjau & Terbitkan Paket Soal"}
        </h1>
        <p className="text-sm text-bmkg-muted">
          {judulPaket
            ? `Paket: ${judulPaket} · ${kategori} · Jenjang ${targetJenjang}`
            : "Lengkapi 3 tahap penyusunan paket soal terverifikasi BMKG Edu"}
        </p>
      </div>

      {/* Stepper 3 Tahap */}
      <div className="bmkg-card px-4 py-3">
        <div className="grid gap-2 sm:grid-cols-3">
          {[
            { num: 1 as const, label: "1. Info Paket" },
            { num: 2 as const, label: "2. Susun Soal (AI / Import / Manual)" },
            { num: 3 as const, label: "3. Pratinjau & Terbit" },
          ].map((item) => {
            const active = step === item.num;
            const done = step > item.num;
            return (
              <button
                key={item.num}
                type="button"
                onClick={() => setStep(item.num)}
                className={`flex items-center gap-2.5 rounded-full border-2 px-4 py-2 text-left text-xs font-bold transition ${
                  active
                    ? "border-bmkg-brown bg-bmkg-green shadow-[0_2px_0_#5C4B3B]"
                    : done
                      ? "border-bmkg-brown bg-bmkg-green-soft text-[#3E6E35]"
                      : "border-bmkg-brown/40 bg-bmkg-peach/50"
                }`}
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-bmkg-brown bg-bmkg-cream text-xs">
                  {done ? <CheckCircle2 className="h-4 w-4 text-[#3E6E35]" /> : item.num}
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {statusMessage && (
        <div className="rounded-2xl border-2 border-[#C93B36] bg-[#FDECEB] px-4 py-3 text-sm font-semibold text-[#A52924]">
          {statusMessage}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAHAP 1: INFO DASAR PAKET                                         */}
      {/* ================================================================= */}
      {step === 1 && (
        <div className="bmkg-card mx-auto max-w-3xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between border-b border-bmkg-brown/20 pb-3">
            <div>
              <h2 className="font-display text-xl font-bold">
                Langkah 1: Info Paket Soal
              </h2>
              <p className="text-xs text-bmkg-muted">
                Nama paket, kategori topik, dan target jenjang membantu pemateri
                memilih kuis yang sesuai.
              </p>
            </div>
            <span className="rounded-full border border-bmkg-brown bg-bmkg-butter px-3 py-1 text-xs font-bold">
              Langkah 1 dari 3
            </span>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold">
              Nama Paket Soal
            </label>
            <input
              value={judulPaket}
              onChange={(e) => {
                setJudulPaket(e.target.value);
                setStatusMessage(null);
              }}
              placeholder="Contoh: Taman Alat & Windshear Lembah Palu"
              className="w-full rounded-full border-2 border-bmkg-brown bg-bmkg-peach/45 px-4 py-2.5 text-sm font-medium outline-none focus:border-bmkg-green"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold">
                Kategori Topik
              </label>
              <select
                value={kategori}
                onChange={(e) => setKategori(e.target.value as KategoriTopik)}
                className="w-full rounded-full border-2 border-bmkg-brown bg-bmkg-cream px-4 py-2.5 text-sm font-medium outline-none"
              >
                <option value="Instrumen">Instrumen</option>
                <option value="Cuaca Penerbangan">Cuaca Penerbangan</option>
                <option value="Cuaca Maritim">Cuaca Maritim</option>
                <option value="Mitigasi">Mitigasi</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold">
                Target Jenjang
              </label>
              <select
                value={targetJenjang}
                onChange={(e) =>
                  setTargetJenjang(e.target.value as TargetJenjang)
                }
                className="w-full rounded-full border-2 border-bmkg-brown bg-bmkg-cream px-4 py-2.5 text-sm font-medium outline-none"
              >
                <option value="SD">SD</option>
                <option value="SMP">SMP</option>
                <option value="SMA/SMK">SMA/SMK</option>
                <option value="Mahasiswa">Mahasiswa</option>
                <option value="Umum">Umum</option>
                <option value="SD / SMP">SD / SMP</option>
                <option value="SMP / SMA">SMP / SMA</option>
                <option value="SMA / Umum">SMA / Umum</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold">
              Deskripsi Singkat (Opsional)
            </label>
            <textarea
              rows={3}
              value={deskripsi}
              onChange={(e) => setDeskripsi(e.target.value)}
              placeholder="Paket soal studi kasus perubahan angin mendadak (windshear) di sekitar Bandara Mutiara SIS Al-Jufri Palu..."
              className="w-full rounded-2xl border-2 border-bmkg-brown bg-white px-4 py-3 text-sm outline-none focus:border-bmkg-green"
            />
          </div>

          <div className="flex items-center justify-between border-t border-bmkg-brown/20 pt-4">
            <Link
              href="/admin/paket-soal"
              className="rounded-full border-2 border-bmkg-brown bg-bmkg-cream px-5 py-2 text-sm font-bold hover:bg-bmkg-soft"
            >
              Batal
            </Link>
            <button
              type="button"
              onClick={() => {
                if (!judulPaket.trim()) {
                  setStatusMessage("Isi Nama Paket Soal terlebih dahulu.");
                  return;
                }
                setStep(2);
              }}
              className="inline-flex items-center gap-2 rounded-full border-2 border-bmkg-brown bg-bmkg-green px-6 py-2.5 font-display text-sm font-semibold hover:brightness-95"
            >
              Lanjut Susun Soal <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAHAP 2: SUSUN SOAL (3 MODE INPUT: GENERATE AI, IMPORT, MANUAL)   */}
      {/* ================================================================= */}
      {step === 2 && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Kolom Kiri: Sumber Soal (3 Tab) */}
          <div className="bmkg-card lg:col-span-6 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Sumber Soal</h2>
              <span className="rounded-full border border-bmkg-brown bg-bmkg-sky px-3 py-0.5 text-xs font-bold text-[#28557A]">
                AI Siap Pakai
              </span>
            </div>

            {/* 3 Tab Mode Input */}
            <div className="grid grid-cols-3 gap-1.5 rounded-full border-2 border-bmkg-brown bg-bmkg-soft p-1">
              <button
                type="button"
                onClick={() => setInputMode("ai")}
                className={`inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition ${
                  inputMode === "ai"
                    ? "border-2 border-bmkg-brown bg-bmkg-green"
                    : "hover:bg-bmkg-cream"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" /> Generate AI
              </button>
              <button
                type="button"
                onClick={() => setInputMode("csv")}
                className={`inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition ${
                  inputMode === "csv"
                    ? "border-2 border-bmkg-brown bg-bmkg-green"
                    : "hover:bg-bmkg-cream"
                }`}
              >
                <FileSpreadsheet className="h-3.5 w-3.5" /> Import CSV/Excel
              </button>
              <button
                type="button"
                onClick={() => setInputMode("manual")}
                className={`inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition ${
                  inputMode === "manual"
                    ? "border-2 border-bmkg-brown bg-bmkg-green"
                    : "hover:bg-bmkg-cream"
                }`}
              >
                <Edit3 className="h-3.5 w-3.5" /> Input Manual
              </button>
            </div>

            {/* TAB 1: GENERATE AI */}
            {inputMode === "ai" && (
              <div className="space-y-4">
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-bmkg-brown bg-bmkg-peach/45 p-5 text-center hover:bg-bmkg-peach/70 transition">
                  <UploadCloud className="h-9 w-9 text-bmkg-brown" />
                  <p className="mt-2 text-sm font-bold">
                    Unggah PDF, PPTX, atau DOCX materi BMKG
                  </p>
                  <p className="mt-0.5 text-xs text-bmkg-muted">
                    Seret &amp; lepas dokumen presentasi atau klik untuk memilih
                    (PDF, PPTX, DOCX, TXT)
                  </p>
                  <input
                    type="file"
                    accept=".pdf,.pptx,.docx,.txt"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0] ?? null;
                      setSelectedFile(f);
                    }}
                  />
                  {selectedFile && (
                    <div className="mt-3 rounded-full border border-bmkg-brown bg-bmkg-green-soft px-3.5 py-1 text-xs font-bold text-[#3E6E35]">
                      Terpilih: {selectedFile.name} (
                      {(selectedFile.size / 1024).toFixed(1)} KB)
                    </div>
                  )}
                </label>

                <div>
                  <label className="mb-1 block text-xs font-bold">
                    Atau Tempel Ringkasan Materi (Opsional)
                  </label>
                  <textarea
                    rows={3}
                    value={pastedText}
                    onChange={(e) => setPastedText(e.target.value)}
                    placeholder="Tempel ringkasan presentasi BMKG Goes to School di sini..."
                    className="w-full rounded-2xl border-2 border-bmkg-brown bg-white px-3.5 py-2.5 text-xs outline-none focus:border-bmkg-green"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold">
                      Jumlah Soal
                    </label>
                    <select
                      value={aiCount}
                      onChange={(e) => setAiCount(Number(e.target.value))}
                      className="w-full rounded-full border-2 border-bmkg-brown bg-bmkg-cream px-3.5 py-2 text-xs font-semibold"
                    >
                      <option value={5}>5 Soal</option>
                      <option value={10}>10 Soal</option>
                      <option value={15}>15 Soal</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold">
                      Tingkat Kesulitan
                    </label>
                    <select
                      value={aiDifficulty}
                      onChange={(e) => setAiDifficulty(e.target.value)}
                      className="w-full rounded-full border-2 border-bmkg-brown bg-bmkg-cream px-3.5 py-2 text-xs font-semibold"
                    >
                      <option>Mudah (SD/SMP)</option>
                      <option>Sedang (SMA)</option>
                      <option>Lanjut (Mahasiswa/Umum)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold">
                    Instruksi Tambahan untuk AI (Opsional)
                  </label>
                  <input
                    value={aiInstructions}
                    onChange={(e) => setAiInstructions(e.target.value)}
                    className="w-full rounded-full border-2 border-bmkg-brown bg-white px-3.5 py-2 text-xs outline-none"
                  />
                </div>

                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={() => void handleGenerateAI()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-bmkg-brown bg-bmkg-green py-3 font-display text-sm font-semibold hover:brightness-95 disabled:opacity-60"
                >
                  <Sparkles className="h-4 w-4" />
                  {aiLoading
                    ? "Memproses Materi & Menyusun Draf Soal..."
                    : "Generate Soal Otomatis"}
                </button>
              </div>
            )}

            {/* TAB 2: IMPORT CSV / EXCEL */}
            {inputMode === "csv" && (
              <div className="space-y-4">
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-bmkg-brown bg-bmkg-sky/45 p-6 text-center hover:bg-bmkg-sky/70 transition">
                  <Upload className="h-9 w-9 text-[#28557A]" />
                  <p className="mt-2 text-sm font-bold">
                    Pilih File CSV atau Excel (.xlsx)
                  </p>
                  <p className="mt-1 text-xs text-bmkg-muted">
                    Kolom wajib: pertanyaan, opsi_a, opsi_b, opsi_c, opsi_d,
                    jawaban_benar, penjelasan_edukasi
                  </p>
                  <input
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleCsvExcelImport(f);
                    }}
                  />
                </label>

                <button
                  type="button"
                  onClick={downloadCsvTemplate}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-bmkg-brown bg-bmkg-butter py-2.5 font-display text-sm font-semibold hover:brightness-95"
                >
                  <Download className="h-4 w-4" /> Unduh Template CSV BMKG Edu
                </button>
              </div>
            )}

            {/* TAB 3: INPUT MANUAL / EDIT SOAL */}
            {inputMode === "manual" && (
              <form onSubmit={handleSaveManualQuestion} className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-bold">
                    {editingTempId ? "Sunting Pertanyaan" : "Pertanyaan Baru"}
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={qText}
                    onChange={(e) => setQText(e.target.value)}
                    placeholder="Tulis pertanyaan pilihan ganda..."
                    className="w-full rounded-2xl border-2 border-bmkg-brown bg-white px-3.5 py-2 text-xs outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    required
                    value={opsiA}
                    onChange={(e) => setOpsiA(e.target.value)}
                    placeholder="Opsi A"
                    className="rounded-full border-2 border-bmkg-brown bg-bmkg-sky/40 px-3.5 py-2 text-xs outline-none"
                  />
                  <input
                    required
                    value={opsiB}
                    onChange={(e) => setOpsiB(e.target.value)}
                    placeholder="Opsi B"
                    className="rounded-full border-2 border-bmkg-brown bg-bmkg-green-soft/60 px-3.5 py-2 text-xs outline-none"
                  />
                  <input
                    required
                    value={opsiC}
                    onChange={(e) => setOpsiC(e.target.value)}
                    placeholder="Opsi C"
                    className="rounded-full border-2 border-bmkg-brown bg-bmkg-butter/60 px-3.5 py-2 text-xs outline-none"
                  />
                  <input
                    required
                    value={opsiD}
                    onChange={(e) => setOpsiD(e.target.value)}
                    placeholder="Opsi D"
                    className="rounded-full border-2 border-bmkg-brown bg-bmkg-peach/60 px-3.5 py-2 text-xs outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-xs font-bold">
                      Kunci Jawaban
                    </label>
                    <select
                      value={kunci}
                      onChange={(e) =>
                        setKunci(e.target.value as "A" | "B" | "C" | "D")
                      }
                      className="w-full rounded-full border-2 border-bmkg-brown bg-bmkg-cream px-3 py-2 text-xs font-bold"
                    >
                      <option value="A">Kunci: A</option>
                      <option value="B">Kunci: B</option>
                      <option value="C">Kunci: C</option>
                      <option value="D">Kunci: D</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold">
                      Instrumen Terkait (BI)
                    </label>
                    <select
                      value={alatTerkait}
                      onChange={(e) => setAlatTerkait(e.target.value)}
                      className="w-full rounded-full border-2 border-bmkg-brown bg-bmkg-cream px-3 py-2 text-xs font-semibold"
                    >
                      {INSTRUMENT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold">
                    Penjelasan Edukasi
                  </label>
                  <textarea
                    rows={2}
                    value={penjelasan}
                    onChange={(e) => setPenjelasan(e.target.value)}
                    placeholder="Ditampilkan kepada siswa setelah menjawab..."
                    className="w-full rounded-2xl border-2 border-bmkg-brown bg-white px-3.5 py-2 text-xs outline-none"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border-2 border-bmkg-brown bg-bmkg-green py-2.5 font-display text-sm font-semibold"
                  >
                    <Plus className="h-4 w-4" />
                    {editingTempId ? "Simpan Perubahan Soal" : "Tambahkan Soal"}
                  </button>
                  {editingTempId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTempId(null);
                        setQText("");
                        setOpsiA("");
                        setOpsiB("");
                        setOpsiC("");
                        setOpsiD("");
                        setPenjelasan("");
                      }}
                      className="rounded-full border-2 border-bmkg-brown bg-bmkg-cream px-4 py-2 text-xs font-bold"
                    >
                      Batal
                    </button>
                  )}
                </div>
              </form>
            )}

            {aiNotice && (
              <div className="rounded-2xl border border-bmkg-brown bg-bmkg-green-soft px-3.5 py-2.5 text-xs font-semibold text-[#3E6E35]">
                {aiNotice}
              </div>
            )}
          </div>

          {/* Kolom Kanan: Hasil & Daftar Soal Paket */}
          <div className="bmkg-card lg:col-span-6 p-6 flex flex-col justify-between">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-bold">
                    Hasil &amp; Daftar Soal Paket
                  </h2>
                  <p className="text-xs text-bmkg-muted">
                    {questions.length} butir soal siap ditinjau petugas (Human-in-the-Loop)
                  </p>
                </div>
                <span className="rounded-full border border-bmkg-brown bg-bmkg-green-soft px-3 py-0.5 text-xs font-bold text-[#3E6E35]">
                  Siap Ditinjau
                </span>
              </div>

              {questions.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-bmkg-brown/40 bg-bmkg-soft p-8 text-center text-sm text-bmkg-muted">
                  Belum ada butir soal. Gunakan <strong>Generate AI</strong>,{" "}
                  <strong>Import CSV/Excel</strong>, atau{" "}
                  <strong>Input Manual</strong> di sebelah kiri.
                </div>
              ) : (
                <div className="max-h-[430px] space-y-3 overflow-y-auto pr-1">
                  {questions.map((q, idx) => (
                    <div
                      key={q.tempId}
                      className="rounded-2xl border-2 border-bmkg-brown bg-bmkg-peach/45 p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`rounded-full border border-bmkg-brown px-2.5 py-0.5 text-[11px] font-bold ${
                            q.sumber_input === "ai_generated"
                              ? "bg-bmkg-sky text-[#28557A]"
                              : q.sumber_input === "import_csv"
                                ? "bg-bmkg-butter"
                                : "bg-bmkg-green-soft text-[#3E6E35]"
                          }`}
                        >
                          {q.sumber_input === "ai_generated"
                            ? "Hasil AI · Draft"
                            : q.sumber_input === "import_csv"
                              ? "Import CSV/Excel"
                              : "Manual"}
                        </span>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEditQuestion(q)}
                            className="flex h-7 w-7 items-center justify-center rounded-full border border-bmkg-brown bg-bmkg-cream hover:bg-bmkg-butter"
                            title="Sunting soal"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setQuestions((prev) =>
                                prev.filter((item) => item.tempId !== q.tempId)
                              )
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-full border border-bmkg-brown bg-bmkg-cream hover:bg-[#FDECEB]"
                            title="Hapus soal"
                          >
                            <Trash2 className="h-3.5 w-3.5 text-[#C93B36]" />
                          </button>
                        </div>
                      </div>

                      <p className="mt-2 text-sm font-bold leading-snug">
                        {idx + 1}. {q.pertanyaan}
                      </p>
                      <p className="mt-1.5 text-xs text-bmkg-muted">
                        <strong>Kunci: {q.jawaban_benar}</strong> ·{" "}
                        {q.sumber_label ?? q.kategori_topik}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-bmkg-brown/20 pt-4">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handlePersist("draft")}
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-bmkg-brown bg-bmkg-cream px-4 py-2.5 text-xs font-bold hover:bg-bmkg-soft"
              >
                <Save className="h-3.5 w-3.5" /> Simpan Draft
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewIdx(0);
                  setStep(3);
                }}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border-2 border-bmkg-brown bg-bmkg-green py-2.5 font-display text-sm font-semibold hover:brightness-95"
              >
                Pratinjau &amp; Terbit <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAHAP 3: PRATINJAU & TERBITKAN PAKET SOAL                         */}
      {/* ================================================================= */}
      {step === 3 && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Kolom Kiri: Pratinjau Tampilan Peserta */}
          <div className="bmkg-card lg:col-span-7 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold">
                  Pratinjau Tampilan Peserta
                </h2>
                <p className="text-xs text-bmkg-muted">
                  Simulasi kartu soal yang dilihat penjelajah saat sesi kuis
                  berlangsung
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {questions.slice(0, 8).map((q, idx) => (
                  <button
                    key={q.tempId}
                    type="button"
                    onClick={() => setPreviewIdx(idx)}
                    className={`rounded-full border border-bmkg-brown px-3 py-1 text-xs font-bold ${
                      previewIdx === idx
                        ? "bg-bmkg-green"
                        : "bg-bmkg-cream hover:bg-bmkg-soft"
                    }`}
                  >
                    Soal {idx + 1}
                  </button>
                ))}
              </div>
            </div>

            {currentPreview ? (
              <div className="rounded-3xl border-2 border-bmkg-brown bg-bmkg-peach/35 p-5 space-y-4">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="rounded-full border border-bmkg-brown bg-bmkg-sky px-3 py-0.5 text-[#28557A]">
                    {currentPreview.kategori_topik}
                  </span>
                  <span className="text-bmkg-muted">
                    Soal {previewIdx + 1} dari {questions.length}
                  </span>
                </div>

                <h3 className="font-display text-xl font-bold leading-snug">
                  {currentPreview.pertanyaan}
                </h3>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  {(
                    [
                      ["A", currentPreview.opsi_a],
                      ["B", currentPreview.opsi_b],
                      ["C", currentPreview.opsi_c],
                      ["D", currentPreview.opsi_d],
                    ] as const
                  ).map(([key, text]) => {
                    const isRight = currentPreview.jawaban_benar === key;
                    return (
                      <div
                        key={key}
                        className={`flex items-center gap-2.5 rounded-full border-2 border-bmkg-brown px-3.5 py-2.5 text-xs font-semibold ${
                          isRight ? "bg-bmkg-green-soft" : "bg-bmkg-cream"
                        }`}
                      >
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-bmkg-brown font-display font-bold ${
                            isRight ? "bg-bmkg-green" : "bg-bmkg-cream"
                          }`}
                        >
                          {key}
                        </span>
                        <span className="flex-1">{text}</span>
                        {isRight && (
                          <CheckCircle2 className="h-4 w-4 text-[#3E6E35]" />
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="rounded-2xl border-2 border-bmkg-brown bg-bmkg-butter p-3.5 text-xs">
                  <p className="font-bold flex items-center gap-1.5">
                    <Lightbulb className="h-4 w-4" /> Penjelasan Edukasi
                    (Ditampilkan setelah menjawab)
                  </p>
                  <p className="mt-1 leading-relaxed">
                    {currentPreview.penjelasan_edukasi}
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-dashed border-bmkg-brown/40 p-8 text-center text-sm text-bmkg-muted">
                Belum ada soal untuk dipratinjau. Kembali ke Langkah 2 untuk
                menambahkan soal.
              </div>
            )}
          </div>

          {/* Kolom Kanan: Ringkasan & Kelayakan Terbit */}
          <div className="bmkg-card lg:col-span-5 p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-bold">
                    Ringkasan &amp; Kelayakan Terbit
                  </h2>
                  <p className="text-xs text-bmkg-muted">
                    Menerbitkan paket akan dicatat otomatis ke{" "}
                    <code>audit_log_sistem</code>
                  </p>
                </div>
                <span className="rounded-full border border-bmkg-brown bg-bmkg-green-soft px-3 py-0.5 text-xs font-bold text-[#3E6E35]">
                  {readyToPublish ? "Siap Terbit" : "Belum Lengkap"}
                </span>
              </div>

              <div className="rounded-2xl border-2 border-bmkg-brown bg-bmkg-peach/45 p-4 space-y-2 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-bmkg-muted">Judul Paket</span>
                  <span className="font-bold text-right">
                    {judulPaket || "-"}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-bmkg-muted">Kategori Utama</span>
                  <span className="font-bold">{kategori}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-bmkg-muted">Target Jenjang</span>
                  <span className="font-bold">{targetJenjang}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-bmkg-muted">Total Soal</span>
                  <span className="font-bold text-[#3E6E35]">
                    {questions.length} Butir Soal
                  </span>
                </div>
              </div>

              <div className="space-y-2 text-xs font-semibold">
                <div className="flex items-center gap-2 rounded-full border border-bmkg-brown/40 bg-bmkg-green-soft px-3.5 py-2">
                  <CheckCircle2 className="h-4 w-4 text-[#3E6E35]" />
                  Info dasar paket dan target jenjang sudah lengkap
                </div>
                <div className="flex items-center gap-2 rounded-full border border-bmkg-brown/40 bg-bmkg-green-soft px-3.5 py-2">
                  <CheckCircle2 className="h-4 w-4 text-[#3E6E35]" />
                  Seluruh soal memiliki 4 opsi dan kunci jawaban
                </div>
                <div className="flex items-center gap-2 rounded-full border border-bmkg-brown/40 bg-bmkg-green-soft px-3.5 py-2">
                  <CheckCircle2 className="h-4 w-4 text-[#3E6E35]" />
                  Penjelasan edukasi terisi untuk setiap soal
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={saving || !readyToPublish}
                onClick={() => void handlePersist("terbit", false)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-bmkg-brown bg-bmkg-green py-3 font-display text-base font-semibold hover:brightness-95 disabled:opacity-50"
              >
                <Upload className="h-4 w-4" />
                {saving ? "Menyimpan..." : "Terbitkan Paket Soal"}
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handlePersist("draft", false)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border-2 border-bmkg-brown bg-bmkg-cream py-2.5 text-xs font-bold hover:bg-bmkg-soft"
                >
                  <Save className="h-3.5 w-3.5" /> Simpan Draft
                </button>
                <button
                  type="button"
                  disabled={saving || !readyToPublish}
                  onClick={() => void handlePersist("terbit", true)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border-2 border-bmkg-brown bg-bmkg-butter py-2.5 text-xs font-bold hover:brightness-95 disabled:opacity-50"
                >
                  <Radio className="h-3.5 w-3.5" /> Terbit &amp; Buat Sesi
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PaketSoalEditorPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center font-display text-lg">
          Memuat editor paket soal...
        </div>
      }
    >
      <PaketEditorContent />
    </Suspense>
  );
}
