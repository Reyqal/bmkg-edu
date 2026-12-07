"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Award,
  CheckCircle2,
  CloudLightning,
  Info,
  PlaneLanding,
  RotateCcw,
  Ship,
  Sun,
  Trees,
  Waves,
} from "lucide-react";
import UserNavbar from "@/components/user/UserNavbar";
import { recordWebSimulationCompleted } from "@/lib/peserta-service";

interface SimMetric {
  label: string;
  value: string;
  bg: string;
  danger?: boolean;
}

interface SimOption {
  nomor: number;
  text: string;
  isRecommended: boolean;
  feedback: string;
}

interface SimScenario {
  id: string;
  badgeLabel: string;
  title: string;
  prompt: string;
  spriteUrl: string;
  icon: "ship" | "plane" | "sun" | "storm" | "park";
  metrics: SimMetric[];
  options: SimOption[];
}

const SCENARIOS: SimScenario[] = [
  {
    id: "gelombang_teluk_palu",
    badgeLabel: "Cuaca Maritim · Teluk Palu",
    title: "Gelombang Tinggi Teluk Palu",
    prompt:
      "Nelayan hendak melaut di Teluk Palu sore ini. Data anemometer dan prakiraan maritim menunjukkan angin kencang 24 knot dan gelombang 2,5 m. Langkah mitigasi apa yang paling tepat?",
    spriteUrl: "/sprites/sprite_anemometer.png",
    icon: "ship",
    metrics: [
      { label: "Angin", value: "24 knot", bg: "bg-bmkg-butter" },
      { label: "Gelombang", value: "2,5 m", bg: "bg-bmkg-peach", danger: true },
      { label: "Arah", value: "Barat Laut", bg: "bg-bmkg-sky" },
    ],
    options: [
      {
        nomor: 1,
        text: "Tunda melaut & pantau peringatan dini maritim BMKG",
        isRecommended: true,
        feedback:
          "Tepat sekali! Angin > 15 knot dan gelombang mencapai 2,5 meter sangat berisiko bagi perahu nelayan. Menunda pelayaran adalah langkah keselamatan utama.",
      },
      {
        nomor: 2,
        text: "Tetap melaut di pinggir teluk tanpa alat keselamatan",
        isRecommended: false,
        feedback:
          "Berbahaya! Gelombang 2,5 m disertai hembusan angin 24 knot dapat membalikkan perahu kecil bahkan di area dekat pesisir.",
      },
      {
        nomor: 3,
        text: "Berangkat lebih cepat agar segera kembali ke darat",
        isRecommended: false,
        feedback:
          "Kurang tepat. Kondisi gelombang sudah tinggi sejak sore hari; memaksakan berangkat justru meningkatkan risiko kecelakaan laut.",
      },
    ],
  },
  {
    id: "windshear_lembah_palu",
    badgeLabel: "Cuaca Penerbangan · Bandara WAML",
    title: "Potensi Windshear Lembah Palu",
    prompt:
      "Pesawat bersiap mendarat di Bandara Mutiara SIS Al-Jufri Palu. Anemometer mencatat perubahan arah angin mendadak dari 340° ke 160° dengan hembusan 28 knot di bawah awan Cumulonimbus. Apa keputusan terbaik?",
    spriteUrl: "/sprites/sprite_anemometer.png",
    icon: "plane",
    metrics: [
      { label: "Hembusan", value: "28 knot", bg: "bg-bmkg-peach", danger: true },
      { label: "Awan", value: "Cb Aktif", bg: "bg-bmkg-butter" },
      { label: "Geser Arah", value: "180°", bg: "bg-bmkg-sky" },
    ],
    options: [
      {
        nomor: 1,
        text: "Terbitkan SPECI/peringatan windshear & sarankan pilot go-around/holding",
        isRecommended: true,
        feedback:
          "Benar! Perubahan arah angin 180° mendadak di bawah awan Cumulonimbus adalah indikasi kuat low-level windshear. Sandi khusus SPECI segera membantu pilot mengambil keputusan go-around atau holding.",
      },
      {
        nomor: 2,
        text: "Tunggu laporan METAR rutin 1 jam lagi baru mengabari menara ATC",
        isRecommended: false,
        feedback:
          "Terlalu lambat! Perubahan cuaca signifikan untuk penerbangan wajib segera dilaporkan melalui sandi khusus SPECI, bukan menunggu jadwal rutin.",
      },
      {
        nomor: 3,
        text: "Minta pesawat mendarat lebih cepat menembus hembusan angin",
        isRecommended: false,
        feedback:
          "Sangat berisiko! Menembus microburst/windshear saat final approach dapat menyebabkan kehilangan gaya angkat secara mendadak.",
      },
    ],
  },
  {
    id: "suhu_evaporasi_palu",
    badgeLabel: "Iklim Lokal · Lembah Palu",
    title: "Suhu Maksimum & Evaporasi Tinggi",
    prompt:
      "Termometer di dalam Sangkar Meteorologi mencatat suhu 36,2°C, Campbell-Stokes merekam 9,5 jam penyinaran cerah, dan Panci Penguapan menunjukkan laju penguapan 7,8 mm/hari. Apa saran terbaik bagi masyarakat & petani?",
    spriteUrl: "/sprites/sprite_sangkar_meteorologi.png",
    icon: "sun",
    metrics: [
      { label: "Suhu Maks", value: "36,2°C", bg: "bg-bmkg-peach", danger: true },
      { label: "Penyinaran", value: "9,5 jam", bg: "bg-bmkg-butter" },
      { label: "Penguapan", value: "7,8 mm", bg: "bg-bmkg-sky" },
    ],
    options: [
      {
        nomor: 1,
        text: "Perbanyak minum air, hindari aktivitas berat siang hari, dan jadwalkan irigasi pagi/sore",
        isRecommended: true,
        feedback:
          "Cerdas! Saat suhu dan penguapan tinggi di Lembah Palu, menjaga hidrasi mencegah kelelahan panas dan penyiraman pagi/sore menghemat air irigasi.",
      },
      {
        nomor: 2,
        text: "Siram tanaman tepat pukul 12.30 siang saat matahari paling terik",
        isRecommended: false,
        feedback:
          "Kurang efisien. Pada tengah hari laju evaporasi paling tinggi sehingga sebagian besar air langsung menguap sebelum diserap akar.",
      },
      {
        nomor: 3,
        text: "Cat ulang Sangkar Meteorologi menjadi hitam agar menyerap panas",
        isRecommended: false,
        feedback:
          "Keliru! Sangkar Meteorologi wajib bercat putih agar memantulkan radiasi matahari sehingga pembacaan suhu tetap akurat.",
      },
    ],
  },
  {
    id: "hujan_lebat_radar",
    badgeLabel: "Mitigasi · Sulawesi Tengah",
    title: "Hujan Sangat Lebat & Radar Cuaca",
    prompt:
      "Citra Radar Cuaca menunjukkan gumpalan warna merah pekat (55 dBZ) bertahan di hulu sungai, sementara Penangkar Hujan Hellmann sudah mencatat 112 mm dalam 6 jam. Tindakan warga di bantaran sungai yang tepat adalah...",
    spriteUrl: "/sprites/sprite_penangkar_hujan.png",
    icon: "storm",
    metrics: [
      { label: "Curah Hujan", value: "112 mm", bg: "bg-bmkg-peach", danger: true },
      { label: "Radar", value: "55 dBZ", bg: "bg-bmkg-butter" },
      { label: "Status", value: "Siaga", bg: "bg-bmkg-sky" },
    ],
    options: [
      {
        nomor: 1,
        text: "Segera amankan dokumen/tas siaga dan menjauh dari bantaran sungai serta lereng curam",
        isRecommended: true,
        feedback:
          "Sangat tepat! Curah hujan > 100 mm dengan reflektivitas radar tinggi di hulu berpotensi memicu banjir bandang dan longsor secara cepat.",
      },
      {
        nomor: 2,
        text: "Berkumpul di jembatan sungai untuk memotret kenaikan debit air",
        isRecommended: false,
        feedback:
          "Berbahaya! Banjir bandang dapat datang tiba-tiba membawa material batu dan kayu yang merusak jembatan.",
      },
      {
        nomor: 3,
        text: "Mengabaikan peringatan karena hujan di halaman rumah mulai reda",
        isRecommended: false,
        feedback:
          "Waspada! Meskipun di hilir reda, curah hujan sangat lebat di hulu sungai tetap dapat mengirim aliran banjir bandang ke hilir.",
      },
    ],
  },
  {
    id: "etika_taman_alat",
    badgeLabel: "Etika Kunjungan · Taman Alat",
    title: "Menjaga Akurasi Sensor Taman Alat",
    prompt:
      "Saat kunjungan sekolah ke Taman Alat BMKG Palu, temanmu ingin menyentuh bola kaca Campbell-Stokes dan menuangkan air minum ke Penangkar Hujan OBS untuk melihat cara kerjanya. Apa yang sebaiknya kamu lakukan?",
    spriteUrl: "/sprites/sprite_campbell.png",
    icon: "park",
    metrics: [
      { label: "Standar", value: "WMO", bg: "bg-bmkg-sky" },
      { label: "Sensitivitas", value: "Tinggi", bg: "bg-bmkg-butter" },
      { label: "Aturan", value: "No Touch", bg: "bg-bmkg-peach" },
    ],
    options: [
      {
        nomor: 1,
        text: "Ingatkan dengan sopan agar tidak menyentuh alat dan ajak melihat animasi cara kerja di BMKG Edu",
        isRecommended: true,
        feedback:
          "Keren! Menjaga jarak dari sensor memastikan data cuaca resmi BMKG tetap akurat, sementara BMKG Edu memvisualisasikan cara kerjanya secara aman.",
      },
      {
        nomor: 2,
        text: "Biarkan saja menuangkan sedikit air karena tidak akan tercatat di gelas ukur",
        isRecommended: false,
        feedback:
          "Jangan dilakukan! Air tambahan akan mencemari data curah hujan harian resmi yang dilaporkan pukul 07.00 ke jaringan nasional.",
      },
      {
        nomor: 3,
        text: "Putar posisi kertas pias Campbell-Stokes agar terlihat lebih dekat",
        isRecommended: false,
        feedback:
          "Tidak boleh! Menggeser pias mengacaukan garis jam penyinaran matahari dan bola kaca fokus dapat sangat panas saat terik.",
      },
    ],
  },
];

export default function SimulasiCuacaWebPage() {
  const [index, setIndex] = useState(0);
  const [pickedIdx, setPickedIdx] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const scenario = SCENARIOS[index];
  const pickedOption = pickedIdx !== null ? scenario.options[pickedIdx] : null;

  function handlePick(optIdx: number) {
    if (pickedIdx !== null) return;
    setPickedIdx(optIdx);
    if (scenario.options[optIdx].isRecommended) {
      setCorrectCount((c) => c + 1);
    }
  }

  async function handleNext() {
    if (index + 1 < SCENARIOS.length) {
      setIndex((i) => i + 1);
      setPickedIdx(null);
    } else {
      await recordWebSimulationCompleted(correctCount);
      setFinished(true);
    }
  }

  function handleRestart() {
    setIndex(0);
    setPickedIdx(null);
    setCorrectCount(0);
    setFinished(false);
  }

  const BadgeIcon =
    scenario.icon === "ship"
      ? Ship
      : scenario.icon === "plane"
        ? PlaneLanding
        : scenario.icon === "sun"
          ? Sun
          : scenario.icon === "storm"
            ? CloudLightning
            : Trees;

  return (
    <div className="min-h-screen bmkg-pastel-sky-bg flex flex-col">
      <UserNavbar />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 sm:px-6 py-6 sm:py-8">
        {finished ? (
          <div className="bmkg-card mx-auto max-w-lg p-7 text-center space-y-4">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border-2 border-bmkg-brown bg-bmkg-green-soft">
              <Waves className="h-10 w-10 text-[#3E6E35]" />
            </div>
            <h1 className="font-display text-3xl font-bold">
              Simulasi Selesai!
            </h1>
            <p className="text-sm text-bmkg-muted leading-relaxed">
              Kamu mengambil{" "}
              <strong>
                {correctCount} dari {SCENARIOS.length}
              </strong>{" "}
              keputusan mitigasi cuaca lokal Palu dengan tepat (+
              {correctCount * 60} poin).
            </p>
            {correctCount >= 3 && (
              <div className="inline-flex items-center gap-2 rounded-full border-2 border-bmkg-brown bg-bmkg-butter px-4 py-1.5 font-display text-sm font-bold">
                <Award className="h-4 w-4" /> Lencana &quot;Siaga Teluk Palu&quot;
                Terbuka!
              </div>
            )}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border-2 border-bmkg-brown bg-bmkg-cream py-2.5 font-display text-sm font-semibold hover:bg-bmkg-soft"
              >
                <RotateCcw className="h-4 w-4" /> Ulangi Simulasi
              </button>
              <Link
                href="/beranda"
                className="inline-flex items-center justify-center rounded-full border-2 border-bmkg-brown bg-bmkg-green py-2.5 font-display text-sm font-semibold hover:brightness-95"
              >
                Kembali ke Beranda
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold">
                  Simulasi Keputusan Cuaca Lokal
                </h1>
                <p className="text-xs sm:text-sm text-bmkg-muted">
                  Studi kasus nyata Lembah Palu &amp; Teluk Palu (Windshear,
                  Gelombang Tinggi, Radar Cuaca)
                </p>
              </div>
              <span className="rounded-full border-2 border-bmkg-brown bg-[#FFFDF7] px-4 py-1.5 font-display text-sm font-bold">
                Kasus {index + 1}/{SCENARIOS.length}
              </span>
            </div>

            <div className="bmkg-card p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-bmkg-brown bg-bmkg-sky px-3.5 py-1 text-xs font-bold text-[#28557A]">
                  <BadgeIcon className="h-4 w-4" /> {scenario.badgeLabel}
                </span>
                <span className="rounded-full border border-bmkg-brown bg-bmkg-peach px-3 py-1 text-xs font-bold">
                  Mode Interaktif
                </span>
              </div>

              <div className="grid gap-5 md:grid-cols-12 md:items-center">
                <div className="md:col-span-5 flex flex-col items-center justify-center rounded-2xl border-2 border-bmkg-brown bg-gradient-to-b from-[#DFF0FA] to-[#E6F1E0] p-5 min-h-[190px]">
                  <img
                    src={scenario.spriteUrl}
                    alt={scenario.title}
                    className="max-h-36 w-auto object-contain drop-shadow"
                  />
                  <span className="mt-3 rounded-full border border-bmkg-brown bg-[#FFFDF7] px-3 py-0.5 font-display text-xs font-bold">
                    {scenario.title}
                  </span>
                </div>

                <div className="md:col-span-7 space-y-4">
                  <div className="grid grid-cols-3 gap-2.5">
                    {scenario.metrics.map((m) => (
                      <div
                        key={m.label}
                        className={`rounded-2xl border-2 border-bmkg-brown p-2.5 text-center ${m.bg}`}
                      >
                        <p className="text-[11px] font-semibold text-bmkg-muted">
                          {m.label}
                        </p>
                        <p
                          className={`font-display text-base font-bold ${
                            m.danger ? "text-[#9C2F2B]" : "text-bmkg-brown"
                          }`}
                        >
                          {m.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  <p className="text-sm sm:text-base font-medium leading-relaxed">
                    {scenario.prompt}
                  </p>
                </div>
              </div>
            </div>

            {/* 3 Opsi Keputusan */}
            <div className="space-y-3">
              {scenario.options.map((opt, idx) => {
                const answered = pickedIdx !== null;
                const isPicked = pickedIdx === idx;
                const badgeBg =
                  idx === 0
                    ? "bg-bmkg-green-soft"
                    : idx === 1
                      ? "bg-bmkg-butter"
                      : "bg-bmkg-peach";

                let cardBg = "bg-[#FFFDF7] hover:bg-bmkg-soft/80";
                let border = "border-bmkg-brown";
                if (answered) {
                  if (opt.isRecommended) {
                    cardBg = "bg-bmkg-green-soft";
                    border = "border-[#3E6E35]";
                  } else if (isPicked) {
                    cardBg = "bg-[#FDECEB]";
                    border = "border-[#C93B36]";
                  } else {
                    cardBg = "bg-[#FFFDF7] opacity-70";
                  }
                }

                return (
                  <button
                    key={opt.nomor}
                    type="button"
                    disabled={answered}
                    onClick={() => handlePick(idx)}
                    className={`flex w-full items-center gap-3.5 rounded-[22px] border-2 px-4 py-3.5 text-left transition ${cardBg} ${border}`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-bmkg-brown font-display text-base font-bold ${badgeBg}`}
                    >
                      {opt.nomor}
                    </span>
                    <span className="flex-1 text-sm sm:text-base font-semibold">
                      {opt.text}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Umpan Balik Edukatif */}
            {pickedOption && (
              <div
                className={`bmkg-card p-5 ${
                  pickedOption.isRecommended
                    ? "!bg-bmkg-green-soft"
                    : "!bg-[#FDECEB]"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="font-display text-base font-bold flex items-center gap-2">
                      {pickedOption.isRecommended ? (
                        <CheckCircle2 className="h-5 w-5 text-[#3E6E35]" />
                      ) : (
                        <Info className="h-5 w-5 text-[#C93B36]" />
                      )}
                      {pickedOption.isRecommended
                        ? "Keputusan Mitigasi Tepat!"
                        : "Perlu Evaluasi Mitigasi"}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed">
                      {pickedOption.feedback}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleNext()}
                    className="shrink-0 rounded-full border-2 border-bmkg-brown bg-bmkg-green px-6 py-2.5 font-display text-sm font-semibold hover:brightness-95"
                  >
                    {index + 1 < SCENARIOS.length
                      ? "Lanjut Kasus Berikutnya →"
                      : "Lihat Ringkasan Simulasi"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
