"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CheckCircle2,
  Compass,
  Globe,
  GraduationCap,
  RefreshCw,
  Smartphone,
  Star,
  Users,
} from "lucide-react";
import { fetchBiFactRows } from "@/lib/data-service";
import { INITIAL_RECENT_SESSIONS } from "@/lib/mock-data";
import type { BiFactRow } from "@/lib/types";

const JENJANG_COLORS: Record<string, string> = {
  SMA: "#74A868",
  "SMA/SMK": "#74A868",
  SMP: "#ECC652",
  SD: "#DB7A67",
  Mahasiswa: "#C8E1F4",
  Umum: "#B39B84",
};

export default function DashboardBiPage() {
  const [facts, setFacts] = useState<BiFactRow[]>([]);
  const [dataSource, setDataSource] = useState<"supabase" | "demo">("demo");

  // Filter Drill-Down: Tahun -> Bulan -> Jenjang Pendidikan -> Asal Sekolah/Instansi
  const [tahunFilter, setTahunFilter] = useState<string>("2026");
  const [bulanFilter, setBulanFilter] = useState<string>("Semua Bulan");
  const [jenjangFilter, setJenjangFilter] = useState<string>("Semua Jenjang");
  const [sekolahFilter, setSekolahFilter] = useState<string>(
    "Semua Sekolah / Instansi"
  );

  useEffect(() => {
    void (async () => {
      const res = await fetchBiFactRows();
      setFacts(res.rows);
      setDataSource(res.source);
    })();
  }, []);

  const availableYears = useMemo(
    () => Array.from(new Set(facts.map((f) => String(f.tahun)))).sort(),
    [facts]
  );

  const availableMonths = useMemo(() => {
    const map = new Map<number, string>();
    for (const f of facts) {
      if (tahunFilter !== "Semua Tahun" && String(f.tahun) !== tahunFilter) {
        continue;
      }
      map.set(f.bulan, f.nama_bulan);
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([, name]) => name);
  }, [facts, tahunFilter]);

  const availableSchools = useMemo(() => {
    return Array.from(
      new Set(
        facts
          .filter((f) => {
            if (
              tahunFilter !== "Semua Tahun" &&
              String(f.tahun) !== tahunFilter
            )
              return false;
            if (
              bulanFilter !== "Semua Bulan" &&
              f.nama_bulan !== bulanFilter
            )
              return false;
            if (
              jenjangFilter !== "Semua Jenjang" &&
              f.jenjang_pendidikan !== jenjangFilter
            )
              return false;
            return true;
          })
          .map((f) => f.nama_sekolah_instansi)
      )
    ).sort();
  }, [facts, tahunFilter, bulanFilter, jenjangFilter]);

  const filtered = useMemo(() => {
    return facts.filter((f) => {
      if (tahunFilter !== "Semua Tahun" && String(f.tahun) !== tahunFilter) {
        return false;
      }
      if (bulanFilter !== "Semua Bulan" && f.nama_bulan !== bulanFilter) {
        return false;
      }
      if (
        jenjangFilter !== "Semua Jenjang" &&
        f.jenjang_pendidikan !== jenjangFilter
      ) {
        return false;
      }
      if (
        sekolahFilter !== "Semua Sekolah / Instansi" &&
        f.nama_sekolah_instansi !== sekolahFilter
      ) {
        return false;
      }
      return true;
    });
  }, [facts, tahunFilter, bulanFilter, jenjangFilter, sekolahFilter]);

  // 1. 4 Kartu KPI
  const kpi = useMemo(() => {
    const totalPeserta = filtered.reduce((s, r) => s + r.jumlah_peserta, 0);
    const schoolsMap = new Map<string, string>();
    for (const r of filtered) {
      schoolsMap.set(r.nama_sekolah_instansi, r.jenis_kegiatan);
    }
    const kantorCount = Array.from(schoolsMap.values()).filter(
      (v) => v === "Kunjungan Kantor"
    ).length;
    const gtsCount = Array.from(schoolsMap.values()).filter(
      (v) => v === "Goes to School"
    ).length;

    const totalAttempts = filtered.reduce((s, r) => s + r.total_percobaan, 0);
    const totalCorrect = filtered.reduce(
      (s, r) => s + r.total_jawaban_benar,
      0
    );
    const avgScore =
      totalAttempts > 0 ? (totalCorrect / totalAttempts) * 100 : 0;

    const avgSatisfaction =
      filtered.length > 0
        ? filtered.reduce((s, r) => s + r.rating_kepuasan, 0) / filtered.length
        : 0;

    return {
      totalPeserta,
      totalInstansi: schoolsMap.size,
      kantorCount,
      gtsCount,
      avgScore,
      avgSatisfaction,
      satisfiedPct: Math.round((avgSatisfaction / 5) * 100),
    };
  }, [filtered]);

  // 2. Knowledge Gap Analysis (persentase jawaban salah tertinggi)
  const knowledgeGap = useMemo(() => {
    const map = new Map<
      string,
      { label: string; attempts: number; wrong: number }
    >();
    for (const r of filtered) {
      const prev = map.get(r.nama_alat_terkait) ?? {
        label: r.nama_alat_terkait,
        attempts: 0,
        wrong: 0,
      };
      prev.attempts += r.total_percobaan;
      prev.wrong += r.total_percobaan - r.total_jawaban_benar;
      map.set(r.nama_alat_terkait, prev);
    }
    return Array.from(map.values())
      .map((item) => ({
        label: item.label,
        wrongPct:
          item.attempts > 0 ? Math.round((item.wrong / item.attempts) * 100) : 0,
        attempts: item.attempts,
      }))
      .sort((a, b) => b.wrongPct - a.wrongPct);
  }, [filtered]);

  // 3. Distribusi Jenjang Pendidikan (Donut Chart)
  const jenjangDistribution = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of filtered) {
      map.set(
        r.jenjang_pendidikan,
        (map.get(r.jenjang_pendidikan) ?? 0) + r.jumlah_peserta
      );
    }
    const total = Array.from(map.values()).reduce((s, v) => s + v, 0) || 1;
    return Array.from(map.entries())
      .map(([name, value]) => ({
        name,
        value,
        pct: Math.round((value / total) * 100),
        color: JENJANG_COLORS[name] ?? "#B39B84",
      }))
      .sort((a, b) => b.value - a.value);
  }, [filtered]);

  // 4. Perbandingan Kanal Akses (Single-Metric Horizontal Bar Chart — dim_platform)
  const platformComparison = useMemo(() => {
    const orderedPlatforms: {
      raw: BiFactRow["nama_platform"];
      label: string;
    }[] = [
      { raw: "Web Instant Quiz", label: "Web Browser" },
      { raw: "Mobile Android Quiz", label: "Mobile Kuis" },
      { raw: "Mobile Virtual Tour", label: "Mobile Tur Virtual" },
    ];

    const map = new Map<
      string,
      {
        raw: BiFactRow["nama_platform"];
        platform: string;
        peserta: number;
        attempts: number;
        correct: number;
      }
    >();

    for (const p of orderedPlatforms) {
      map.set(p.raw, {
        raw: p.raw,
        platform: p.label,
        peserta: 0,
        attempts: 0,
        correct: 0,
      });
    }

    for (const r of filtered) {
      const prev = map.get(r.nama_platform) ?? {
        raw: r.nama_platform,
        platform: r.nama_platform,
        peserta: 0,
        attempts: 0,
        correct: 0,
      };
      prev.peserta += r.jumlah_peserta;
      prev.attempts += r.total_percobaan;
      prev.correct += r.total_jawaban_benar;
      map.set(r.nama_platform, prev);
    }

    const totalPesertaAll = Array.from(map.values()).reduce(
      (sum, item) => sum + item.peserta,
      0
    );

    return Array.from(map.values())
      .map((p) => {
        const sharePct =
          totalPesertaAll > 0 ? (p.peserta / totalPesertaAll) * 100 : 0;
        const skorRata = p.attempts > 0 ? (p.correct / p.attempts) * 100 : 0;
        const shareText = sharePct.toFixed(1).replace(".", ",");
        const skorText = skorRata.toFixed(1).replace(".", ",");
        return {
          raw: p.raw,
          platform: p.platform,
          peserta: p.peserta,
          sharePct: Number(sharePct.toFixed(1)),
          shareText,
          skorRata: Number(skorRata.toFixed(1)),
          skorText,
          hasScore: p.attempts > 0,
          barLabel: `${p.peserta.toLocaleString("id-ID")} peserta (${shareText}%)`,
        };
      })
      .sort((a, b) => b.peserta - a.peserta);
  }, [filtered]);

  // Filter tabel sesi terbaru
  const filteredRecentSessions = useMemo(() => {
    return INITIAL_RECENT_SESSIONS.filter((s) => {
      if (jenjangFilter !== "Semua Jenjang" && s.jenjang !== jenjangFilter) {
        return false;
      }
      if (
        sekolahFilter !== "Semua Sekolah / Instansi" &&
        s.sekolah !== sekolahFilter
      ) {
        return false;
      }
      return true;
    });
  }, [jenjangFilter, sekolahFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">
            Dashboard Analitik Literasi — Tim DATIN
          </h1>
          <p className="text-sm text-bmkg-muted">
            Stasiun Meteorologi Kelas I Mutiara SIS Al-Jufri Palu (WAML) · Star
            Schema OLAP
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border-2 border-bmkg-brown bg-bmkg-cream px-4 py-1.5 text-xs font-bold">
          <RefreshCw className="h-3.5 w-3.5 text-[#3E6E35]" />
          {dataSource === "supabase"
            ? "Tersinkronisasi · Supabase Star Schema"
            : "Data Terkini · Web & Android (Mode Seed)"}
        </span>
      </div>

      {/* Baris Filter Drill-Down (Tahun -> Bulan -> Jenjang -> Sekolah) */}
      <div className="bmkg-card p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-bmkg-muted">
              Tahun
            </label>
            <select
              value={tahunFilter}
              onChange={(e) => {
                setTahunFilter(e.target.value);
                setBulanFilter("Semua Bulan");
                setSekolahFilter("Semua Sekolah / Instansi");
              }}
              className="w-full rounded-full border-2 border-bmkg-brown bg-bmkg-peach/35 px-4 py-2 text-xs font-bold outline-none"
            >
              <option value="Semua Tahun">Semua Tahun</option>
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-bmkg-muted">
              Bulan
            </label>
            <select
              value={bulanFilter}
              onChange={(e) => {
                setBulanFilter(e.target.value);
                setSekolahFilter("Semua Sekolah / Instansi");
              }}
              className="w-full rounded-full border-2 border-bmkg-brown bg-bmkg-peach/35 px-4 py-2 text-xs font-bold outline-none"
            >
              <option value="Semua Bulan">Semua Bulan</option>
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-bmkg-muted">
              Jenjang Pendidikan
            </label>
            <select
              value={jenjangFilter}
              onChange={(e) => {
                setJenjangFilter(e.target.value);
                setSekolahFilter("Semua Sekolah / Instansi");
              }}
              className="w-full rounded-full border-2 border-bmkg-brown bg-bmkg-peach/35 px-4 py-2 text-xs font-bold outline-none"
            >
              <option value="Semua Jenjang">Semua Jenjang</option>
              <option value="SD">SD</option>
              <option value="SMP">SMP</option>
              <option value="SMA">SMA</option>
              <option value="Mahasiswa">Mahasiswa</option>
              <option value="Umum">Umum</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-bmkg-muted">
              Asal Sekolah / Instansi
            </label>
            <select
              value={sekolahFilter}
              onChange={(e) => setSekolahFilter(e.target.value)}
              className="w-full rounded-full border-2 border-bmkg-brown bg-bmkg-peach/35 px-4 py-2 text-xs font-bold outline-none"
            >
              <option value="Semua Sekolah / Instansi">
                Semua Sekolah / Instansi
              </option>
              {availableSchools.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 4 Kartu KPI */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bmkg-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-bmkg-muted">
              Total Peserta Edukasi
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-bmkg-brown bg-bmkg-sky">
              <Users className="h-4 w-4 text-[#28557A]" />
            </span>
          </div>
          <div className="mt-3 flex items-end justify-between">
            <span className="font-display text-3xl font-bold">
              {kpi.totalPeserta.toLocaleString("id-ID")}
            </span>
            <span className="rounded-full border border-bmkg-brown/40 bg-bmkg-green-soft px-2.5 py-0.5 text-xs font-bold text-[#3E6E35]">
              +14,2%
            </span>
          </div>
        </div>

        <div className="bmkg-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-bmkg-muted">
              Jumlah Sekolah / Instansi
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-bmkg-brown bg-bmkg-butter">
              <GraduationCap className="h-4 w-4 text-bmkg-brown" />
            </span>
          </div>
          <div className="mt-3 flex items-end justify-between">
            <span className="font-display text-3xl font-bold">
              {kpi.totalInstansi}
            </span>
            <span className="text-xs font-semibold text-bmkg-muted">
              {kpi.kantorCount} Kantor · {kpi.gtsCount} Sekolah
            </span>
          </div>
        </div>

        <div className="bmkg-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-bmkg-muted">
              Rata-Rata Skor Pemahaman
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-bmkg-brown bg-bmkg-green-soft">
              <CheckCircle2 className="h-4 w-4 text-[#3E6E35]" />
            </span>
          </div>
          <div className="mt-3 flex items-end justify-between">
            <span className="font-display text-3xl font-bold">
              {kpi.avgScore.toFixed(1).replace(".", ",")}%
            </span>
            <span className="rounded-full border border-bmkg-brown/40 bg-bmkg-green-soft px-2.5 py-0.5 text-xs font-bold text-[#3E6E35]">
              +4,1%
            </span>
          </div>
        </div>

        <div className="bmkg-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-bmkg-muted">
              Indeks Kepuasan
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-bmkg-brown bg-bmkg-peach">
              <Star className="h-4 w-4 text-[#9C2F2B]" />
            </span>
          </div>
          <div className="mt-3 flex items-end justify-between">
            <div>
              <span className="font-display text-3xl font-bold">
                {kpi.avgSatisfaction.toFixed(1).replace(".", ",")}
              </span>
              <span className="text-sm font-semibold text-bmkg-muted">
                /5.0
              </span>
            </div>
            <span className="text-xs font-semibold text-bmkg-muted">
              {kpi.satisfiedPct}% puas
            </span>
          </div>
        </div>
      </div>

      {/* Baris Grafik Utama: Knowledge Gap Analysis + Distribusi Jenjang */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Knowledge Gap Analysis */}
        <div className="bmkg-card lg:col-span-7 p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold">
                Analisis Kesenjangan Pemahaman (Knowledge Gap)
              </h2>
              <p className="text-xs text-bmkg-muted">
                Urutan topik dan alat cuaca dengan persentase jawaban salah
                tertinggi
              </p>
            </div>
            <span className="rounded-full border border-[#B04B3E] bg-bmkg-peach px-3 py-1 text-xs font-bold text-[#8A3B31]">
              Prioritas Evaluasi
            </span>
          </div>

          <div className="space-y-4">
            {knowledgeGap.map((item) => {
              const barColor =
                item.wrongPct >= 35
                  ? "bg-[#DD7D6A]"
                  : item.wrongPct >= 20
                    ? "bg-[#E9C968]"
                    : "bg-bmkg-green";
              const textColor =
                item.wrongPct >= 35
                  ? "text-[#9C2F2B]"
                  : item.wrongPct >= 20
                    ? "text-[#9A6E14]"
                    : "text-[#3E6E35]";
              return (
                <div key={item.label}>
                  <div className="mb-1 flex items-center justify-between text-xs font-bold">
                    <span>{item.label}</span>
                    <span className={textColor}>{item.wrongPct}% salah</span>
                  </div>
                  <div className="h-3.5 w-full overflow-hidden rounded-full border border-bmkg-brown bg-bmkg-peach/45">
                    <div
                      className={`h-full rounded-full ${barColor} transition-all duration-500`}
                      style={{ width: `${Math.min(100, item.wrongPct * 1.65)}%` }}
                    />
                  </div>
                </div>
              );
            })}
            {knowledgeGap.length === 0 && (
              <p className="text-sm text-bmkg-muted">
                Tidak ada data untuk kombinasi filter yang dipilih.
              </p>
            )}
          </div>
        </div>

        {/* Distribusi Jenjang Pendidikan (Donut Chart) */}
        <div className="bmkg-card lg:col-span-5 p-6">
          <h2 className="font-display text-xl font-bold">
            Distribusi Jenjang Pendidikan
          </h2>
          <p className="text-xs text-bmkg-muted">
            Proporsi {kpi.totalPeserta.toLocaleString("id-ID")} peserta
            berdasarkan jenjang
          </p>

          <div className="mt-4 grid items-center gap-4 sm:grid-cols-2">
            <div className="relative h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={jenjangDistribution}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={48}
                    outerRadius={76}
                    stroke="#5C4B3B"
                    strokeWidth={1.5}
                  >
                    {jenjangDistribution.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-xl font-bold">
                  {kpi.totalPeserta.toLocaleString("id-ID")}
                </span>
                <span className="text-[11px] text-bmkg-muted">Peserta</span>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              {jenjangDistribution.map((d) => (
                <div
                  key={d.name}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="flex items-center gap-2 font-semibold">
                    <span
                      className="h-3 w-3 rounded-full border border-bmkg-brown"
                      style={{ backgroundColor: d.color }}
                    />
                    {d.name}
                  </span>
                  <span className="font-bold text-bmkg-muted">
                    {d.value} ({d.pct}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Grafik Perbandingan Kanal Akses (Single-Metric Horizontal Bar Chart) */}
      <div className="bmkg-card p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold">
              Perbandingan Kanal Akses (Mobile App vs Web Browser)
            </h2>
            <p className="text-xs text-bmkg-muted">
              Proporsi &amp; jumlah peserta per kanal berdasarkan{" "}
              <code>dim_platform</code> · Arahkan kursor ke batang untuk detail
              skor pemahaman
            </p>
          </div>
          <span className="rounded-full border border-bmkg-brown bg-bmkg-sky px-3 py-1 text-xs font-bold text-[#28557A]">
            Lintas Platform
          </span>
        </div>

        {kpi.totalPeserta === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-bmkg-brown/35 bg-bmkg-soft p-8 text-center text-sm text-bmkg-muted">
            Tidak ada data kanal akses untuk kombinasi filter yang dipilih.
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
            {/* Single-Metric Horizontal Bar Chart (Jumlah Peserta + % Kontribusi di Ujung Batang) */}
            <div className="lg:col-span-8 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={platformComparison}
                  layout="vertical"
                  margin={{ top: 8, right: 175, left: 10, bottom: 8 }}
                  barCategoryGap="24%"
                >
                  <CartesianGrid
                    horizontal={false}
                    strokeDasharray="3 3"
                    stroke="#DDD3C7"
                  />
                  <XAxis
                    type="number"
                    tick={{ fill: "#5C4B3B", fontSize: 12, fontWeight: 500 }}
                    axisLine={{ stroke: "#5C4B3B" }}
                    tickLine={{ stroke: "#5C4B3B" }}
                  />
                  <YAxis
                    type="category"
                    dataKey="platform"
                    width={130}
                    tick={{ fill: "#5C4B3B", fontSize: 12.5, fontWeight: 700 }}
                    axisLine={{ stroke: "#5C4B3B" }}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: "#F7F1E5", opacity: 0.65 }}
                    content={({ active, payload }) => {
                      if (!active || !payload || payload.length === 0) {
                        return null;
                      }
                      const row = payload[0]
                        .payload as (typeof platformComparison)[number];
                      return (
                        <div className="rounded-2xl border-2 border-bmkg-brown bg-[#FFFDF7] px-3.5 py-2.5 shadow-sm">
                          <p className="font-display text-sm font-bold text-bmkg-brown">
                            {row.platform}
                          </p>
                          <p className="mt-1 text-xs font-semibold text-bmkg-brown">
                            Peserta:{" "}
                            <span className="font-bold">
                              {row.peserta.toLocaleString("id-ID")} peserta (
                              {row.shareText}%)
                            </span>
                          </p>
                          <p className="mt-0.5 text-xs font-semibold text-[#3E6E35]">
                            Skor Pemahaman:{" "}
                            <span className="font-bold">
                              {row.hasScore ? `${row.skorText}%` : "Belum ada data"}
                            </span>
                          </p>
                        </div>
                      );
                    }}
                  />
                  <Bar
                    dataKey="peserta"
                    name="Jumlah Peserta"
                    fill="#6FA265"
                    stroke="#5C4B3B"
                    strokeWidth={1.8}
                    radius={[0, 12, 12, 0]}
                    maxBarSize={36}
                  >
                    <LabelList
                      dataKey="barLabel"
                      position="right"
                      offset={10}
                      style={{
                        fill: "#5C4B3B",
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Badge Ringkasan Skor Pemahaman (%) per Kanal */}
            <div className="lg:col-span-4 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wide text-bmkg-muted">
                Rata-Rata Skor Pemahaman per Kanal
              </p>
              {platformComparison.map((row) => {
                const Icon =
                  row.raw === "Web Instant Quiz"
                    ? Globe
                    : row.raw === "Mobile Android Quiz"
                      ? Smartphone
                      : Compass;
                return (
                  <div
                    key={row.raw}
                    className="flex items-center justify-between gap-2 rounded-2xl border-2 border-bmkg-brown bg-[#FFFDF7] px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-bmkg-brown bg-bmkg-green-soft">
                        <Icon className="h-4 w-4 text-[#3E6E35]" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-bmkg-brown">
                          {row.platform}
                        </p>
                        <p className="text-[11px] font-medium text-bmkg-muted">
                          {row.peserta.toLocaleString("id-ID")} peserta (
                          {row.shareText}%)
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full border border-bmkg-brown bg-bmkg-sky px-2.5 py-1 text-[11px] font-bold text-[#28557A]">
                      Skor Pemahaman: {row.hasScore ? `${row.skorText}%` : "—"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Tabel Ringkasan Sesi Kunjungan Terbaru */}
      <div className="bmkg-card p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold">
              Ringkasan Sesi Kunjungan Terbaru
            </h2>
            <p className="text-xs text-bmkg-muted">
              Rekap sesi edukasi lintas platform (Web Instant Quiz &amp; Aplikasi
              Mobile)
            </p>
          </div>
          <span className="rounded-full border border-bmkg-brown bg-bmkg-cream px-3 py-1 text-xs font-bold">
            5 Sesi Terakhir
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b-2 border-bmkg-brown/20 text-[11px] uppercase text-bmkg-muted">
                <th className="py-2.5 pr-3">Kode Sesi</th>
                <th className="py-2.5 pr-3">Sekolah / Instansi</th>
                <th className="py-2.5 pr-3">Jenjang</th>
                <th className="py-2.5 pr-3">Jenis Kegiatan</th>
                <th className="py-2.5 pr-3 text-right">Peserta</th>
                <th className="py-2.5 pr-3 text-right">Skor Rata-Rata</th>
                <th className="py-2.5 text-right">Kepuasan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-bmkg-brown/15">
              {filteredRecentSessions.map((row) => (
                <tr key={row.room_code} className="hover:bg-bmkg-soft/50">
                  <td className="py-3 pr-3 font-display font-bold">
                    {row.room_code}
                  </td>
                  <td className="py-3 pr-3 font-semibold">{row.sekolah}</td>
                  <td className="py-3 pr-3">
                    <span className="rounded-full border border-bmkg-brown/60 bg-bmkg-green-soft px-2.5 py-0.5 text-xs font-bold">
                      {row.jenjang}
                    </span>
                  </td>
                  <td className="py-3 pr-3 text-bmkg-muted">
                    {row.jenis_kegiatan}
                  </td>
                  <td className="py-3 pr-3 text-right font-semibold">
                    {row.peserta}
                  </td>
                  <td className="py-3 pr-3 text-right font-bold text-[#3E6E35]">
                    {row.skor_rata.toFixed(1).replace(".", ",")}%
                  </td>
                  <td className="py-3 text-right font-semibold">
                    {row.kepuasan.toFixed(1).replace(".", ",")} / 5.0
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
