"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Edit3,
  FileQuestion,
  GraduationCap,
  Play,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { fetchAuditLogs, fetchPaketList } from "@/lib/data-service";
import type { AuditLogItem, KategoriTopik, PaketSoal } from "@/lib/types";

const CATEGORY_STYLE: Record<KategoriTopik, string> = {
  "Cuaca Penerbangan": "bg-bmkg-sky text-[#28557A]",
  "Cuaca Maritim": "bg-bmkg-peach text-[#8A3B31]",
  Instrumen: "bg-bmkg-butter text-bmkg-brown",
  Mitigasi: "bg-bmkg-green-soft text-[#3E6E35]",
};

export default function PaketSoalListPage() {
  const [packets, setPackets] = useState<PaketSoal[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<string>("Semua Kategori");
  const [statusFilter, setStatusFilter] = useState<"semua" | "terbit" | "draft">(
    "semua"
  );

  useEffect(() => {
    void (async () => {
      const [pList, logs] = await Promise.all([
        fetchPaketList(),
        fetchAuditLogs(),
      ]);
      setPackets(pList);
      setAuditLogs(logs);
    })();
  }, []);

  const publishedCount = packets.filter((p) => p.status === "terbit").length;
  const draftCount = packets.filter((p) => p.status === "draft").length;

  const filtered = packets.filter((p) => {
    if (statusFilter !== "semua" && p.status !== statusFilter) return false;
    if (
      categoryFilter !== "Semua Kategori" &&
      p.kategori_topik !== categoryFilter
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Daftar Paket Soal</h1>
          <p className="text-sm text-bmkg-muted">
            Kelola bank paket soal cuaca lokal dan instrumen sebelum digunakan
            pada sesi kunjungan
          </p>
        </div>

        <Link
          href="/admin/paket-soal/editor"
          className="inline-flex items-center gap-2 rounded-full border-2 border-bmkg-brown bg-bmkg-green px-5 py-2.5 font-display text-sm font-semibold shadow-[0_3px_0_#5C4B3B] hover:brightness-95 transition"
        >
          <Plus className="h-4 w-4" /> Buat Paket Soal Baru
        </Link>
      </div>

      {/* Bar Filter */}
      <div className="bmkg-card flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter("semua")}
            className={`rounded-full border px-3.5 py-1 text-xs font-bold transition ${
              statusFilter === "semua"
                ? "border-bmkg-brown bg-bmkg-peach"
                : "border-bmkg-brown/40 bg-bmkg-cream hover:bg-bmkg-soft"
            }`}
          >
            Total: {packets.length} Paket Soal
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("terbit")}
            className={`rounded-full border px-3.5 py-1 text-xs font-bold transition ${
              statusFilter === "terbit"
                ? "border-bmkg-brown bg-bmkg-green-soft text-[#3E6E35]"
                : "border-bmkg-brown/40 bg-bmkg-green-soft/50 text-[#3E6E35]"
            }`}
          >
            {publishedCount} Terbit
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("draft")}
            className={`rounded-full border px-3.5 py-1 text-xs font-bold transition ${
              statusFilter === "draft"
                ? "border-bmkg-brown bg-bmkg-butter"
                : "border-bmkg-brown/40 bg-bmkg-butter/50"
            }`}
          >
            {draftCount} Draft
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs font-bold">
          <span>Kategori:</span>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-full border-2 border-bmkg-brown bg-bmkg-cream px-3.5 py-1.5 text-xs font-semibold outline-none"
          >
            <option>Semua Kategori</option>
            <option>Instrumen</option>
            <option>Cuaca Penerbangan</option>
            <option>Cuaca Maritim</option>
            <option>Mitigasi</option>
          </select>
        </div>
      </div>

      {/* Grid Kartu Paket Soal */}
      <div className="grid gap-5 md:grid-cols-2">
        {filtered.map((paket) => {
          const isPublished = paket.status === "terbit";
          return (
            <div
              key={paket.id}
              className="bmkg-card flex flex-col justify-between p-6"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full border border-bmkg-brown px-3 py-0.5 text-xs font-bold ${
                      CATEGORY_STYLE[paket.kategori_topik]
                    }`}
                  >
                    {paket.kategori_topik}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border border-bmkg-brown px-3 py-0.5 text-xs font-bold ${
                      isPublished
                        ? "bg-bmkg-green-soft text-[#3E6E35]"
                        : "bg-bmkg-butter text-bmkg-brown"
                    }`}
                  >
                    {isPublished ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <Clock className="h-3.5 w-3.5" />
                    )}
                    {isPublished ? "Terbit" : "Draft"}
                  </span>
                </div>

                <h2 className="mt-3 font-display text-xl font-bold">
                  {paket.judul_paket}
                </h2>
                <p className="mt-1 text-sm text-bmkg-muted leading-relaxed">
                  {paket.deskripsi ||
                    "Paket evaluasi edukasi meteorologi Stasiun Meteorologi Palu."}
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-bmkg-brown/60 bg-bmkg-peach/70 px-3 py-1 text-xs font-bold">
                    <FileQuestion className="h-3.5 w-3.5" />
                    {paket.soal.length} Soal{" "}
                    {!isPublished ? "(Perlu Verifikasi)" : ""}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-bmkg-brown/60 bg-bmkg-peach/70 px-3 py-1 text-xs font-bold">
                    <GraduationCap className="h-3.5 w-3.5" />
                    Jenjang: {paket.target_jenjang}
                  </span>
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2.5 border-t border-bmkg-brown/20 pt-4">
                <Link
                  href={`/admin/paket-soal/editor?id=${paket.id}`}
                  className="inline-flex items-center gap-1.5 rounded-full border-2 border-bmkg-brown bg-bmkg-cream px-4 py-2 text-xs font-bold hover:bg-bmkg-soft transition"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </Link>

                {isPublished ? (
                  <Link
                    href={`/admin/sesi-kuis?paketId=${paket.id}`}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border-2 border-bmkg-brown bg-bmkg-green py-2 font-display text-sm font-semibold hover:brightness-95 transition"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" /> Gunakan di Sesi
                    Kuis
                  </Link>
                ) : (
                  <Link
                    href={`/admin/paket-soal/editor?id=${paket.id}&step=3`}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border-2 border-bmkg-brown bg-bmkg-butter py-2 font-display text-sm font-semibold hover:brightness-95 transition"
                    title="Paket Draft harus ditinjau dan diterbitkan terlebih dahulu sesuai COBIT 2019"
                  >
                    Tinjau &amp; Terbitkan Dulu
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Panel Jejak Audit COBIT 2019 (audit_log_sistem) */}
      <div className="bmkg-card p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-bold flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#3E6E35]" /> Jejak Audit
              Sistem (COBIT 2019 · <code className="text-sm">audit_log_sistem</code>)
            </h3>
            <p className="text-xs text-bmkg-muted">
              Pencatatan otomatis append-only setiap pembuatan paket, generasi
              soal AI, penerbitan paket, dan pembuatan sesi kuis.
            </p>
          </div>
          <span className="rounded-full border border-bmkg-brown bg-bmkg-sky px-3 py-0.5 text-xs font-bold text-[#28557A]">
            {auditLogs.length} Aktivitas Tercatat
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-bmkg-brown/25 text-bmkg-muted">
                <th className="py-2 pr-3 font-bold">AKSI</th>
                <th className="py-2 pr-3 font-bold">ENTITAS TARGET</th>
                <th className="py-2 pr-3 font-bold">PETUGAS</th>
                <th className="py-2 font-bold">WAKTU</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-bmkg-brown/15">
              {auditLogs.slice(0, 6).map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 pr-3">
                    <span className="rounded-full border border-bmkg-brown/60 bg-bmkg-butter px-2.5 py-0.5 font-mono text-[11px] font-bold">
                      {log.aksi}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 font-semibold">
                    {log.entitas_target}
                  </td>
                  <td className="py-2.5 pr-3 text-bmkg-muted">
                    {log.petugas_nama ?? "Petugas BMKG"}
                  </td>
                  <td className="py-2.5 text-bmkg-muted">
                    {new Date(log.created_at).toLocaleString("id-ID", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
