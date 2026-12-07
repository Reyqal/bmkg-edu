import { NextRequest, NextResponse } from "next/server";
import JSZip from "jszip";
import { z } from "zod";
import type { KategoriTopik } from "@/lib/types";

const GeneratedQuestionSchema = z.object({
  pertanyaan: z.string().min(8),
  opsi_a: z.string().min(1),
  opsi_b: z.string().min(1),
  opsi_c: z.string().min(1),
  opsi_d: z.string().min(1),
  jawaban_benar: z.enum(["A", "B", "C", "D"]),
  penjelasan_edukasi: z.string().min(5),
  kode_alat_terkait: z.string().nullable().optional(),
  sumber_label: z.string().optional(),
});

const ResponseSchema = z.object({
  questions: z.array(GeneratedQuestionSchema).min(1),
});

type GeneratedQuestion = z.infer<typeof GeneratedQuestionSchema>;

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

async function extractTextFromFile(
  file: File
): Promise<{ text: string; slideCount: number; pdfBase64?: string }> {
  const name = file.name.toLowerCase();
  const buffer = Buffer.from(await file.arrayBuffer());

  if (name.endsWith(".pptx")) {
    const zip = await JSZip.loadAsync(buffer);
    const slideFiles = Object.keys(zip.files)
      .filter((k) => /^ppt\/slides\/slide\d+\.xml$/i.test(k))
      .sort((a, b) => {
        const na = Number(a.match(/slide(\d+)/i)?.[1] ?? 0);
        const nb = Number(b.match(/slide(\d+)/i)?.[1] ?? 0);
        return na - nb;
      });

    const parts: string[] = [];
    for (let i = 0; i < slideFiles.length; i++) {
      const xml = await zip.files[slideFiles[i]].async("string");
      const matches = Array.from(xml.matchAll(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g))
        .map((m) => decodeXmlEntities(m[1]).trim())
        .filter(Boolean);
      if (matches.length > 0) {
        parts.push(`[Slide ${i + 1}] ${matches.join(" ")}`);
      }
    }
    return { text: parts.join("\n"), slideCount: slideFiles.length };
  }

  if (name.endsWith(".docx")) {
    const zip = await JSZip.loadAsync(buffer);
    const docEntry = zip.files["word/document.xml"];
    if (!docEntry) return { text: "", slideCount: 0 };
    const xml = await docEntry.async("string");
    const matches = Array.from(xml.matchAll(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g))
      .map((m) => decodeXmlEntities(m[1]).trim())
      .filter(Boolean);
    return { text: matches.join(" "), slideCount: 0 };
  }

  if (name.endsWith(".pdf")) {
    // Ekstraksi teks ringan dari literal string PDF + base64 untuk Gemini Multimodal
    const latin = buffer.toString("latin1");
    const textChunks = Array.from(latin.matchAll(/\(([^()\\]{4,180})\)/g))
      .map((m) => m[1].replace(/[^\x20-\x7E]/g, " ").trim())
      .filter((s) => /[a-zA-Z]{3,}/.test(s));
    return {
      text: textChunks.slice(0, 300).join(" "),
      slideCount: 0,
      pdfBase64: buffer.toString("base64"),
    };
  }

  return { text: buffer.toString("utf8"), slideCount: 0 };
}

async function generateWithGemini(params: {
  materialText: string;
  pdfBase64?: string;
  count: number;
  difficulty: string;
  kategori: KategoriTopik;
  instructions: string;
}): Promise<GeneratedQuestion[] | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const prompt = `Anda adalah pemateri ahli meteorologi BMKG (Stasiun Meteorologi Kelas I Mutiara SIS Al-Jufri Palu - WAML).
Buat TEPAT ${params.count} soal pilihan ganda (A, B, C, D) berbahasa Indonesia yang akurat secara ilmiah, edukatif, dan ramah pelajar.
- Kategori Topik: ${params.kategori}
- Tingkat Kesulitan: ${params.difficulty}
- Instruksi Tambahan: ${params.instructions || "Fokus pada pemahaman konsep cuaca & instrumen Taman Alat BMKG."}

Format keluaran WAJIB JSON valid dengan struktur:
{
  "questions": [
    {
      "pertanyaan": "...",
      "opsi_a": "...",
      "opsi_b": "...",
      "opsi_c": "...",
      "opsi_d": "...",
      "jawaban_benar": "A" | "B" | "C" | "D",
      "penjelasan_edukasi": "Penjelasan singkat 1-2 kalimat mengapa jawaban benar.",
      "kode_alat_terkait": "sangkar_meteorologi" | "anemometer" | "campbell_stokes" | "penangkar_hujan_hellmann" | "penangkar_hujan_obs" | "panci_penguapan" | "gedung_operasional_radar" | null,
      "sumber_label": "Slide/Bagian sumber singkat"
    }
  ]
}

Materi Sumber:
${params.materialText.slice(0, 14000)}`;

  const parts: Record<string, unknown>[] = [{ text: prompt }];
  if (params.pdfBase64 && params.pdfBase64.length < 6_000_000) {
    parts.push({
      inlineData: {
        mimeType: "application/pdf",
        data: params.pdfBase64,
      },
    });
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      apiKey
    )}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.4,
        },
      }),
    }
  );

  if (!res.ok) return null;
  const json = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) return null;

  const parsed = ResponseSchema.safeParse(JSON.parse(rawText));
  return parsed.success ? parsed.data.questions.slice(0, params.count) : null;
}

function generateContextualFallback(params: {
  materialText: string;
  fileName: string;
  count: number;
  kategori: KategoriTopik;
  instructions: string;
}): GeneratedQuestion[] {
  const lower = `${params.materialText} ${params.fileName} ${params.instructions}`.toLowerCase();

  const pool: (GeneratedQuestion & { tags: string[] })[] = [
    {
      tags: ["windshear", "angin", "bandara", "penerbangan", "anemometer"],
      pertanyaan:
        "Perubahan kecepatan dan arah angin secara tiba-tiba pada ketinggian rendah di Lembah Palu disebut...",
      opsi_a: "Windshear (Geser Angin)",
      opsi_b: "Angin Fohn Stabil",
      opsi_c: "Inversi Suhu Malam",
      opsi_d: "Siklon Ekstratropis",
      jawaban_benar: "A",
      penjelasan_edukasi:
        "Windshear merupakan perubahan mendadak arah/kecepatan angin yang sangat diperhatikan pilot saat lepas landas dan mendarat di Bandara Mutiara SIS Al-Jufri.",
      kode_alat_terkait: "anemometer",
      sumber_label: "Slide 4 · Cuaca Penerbangan",
    },
    {
      tags: ["anemometer", "angin", "instrumen", "taman alat"],
      pertanyaan:
        "Alat di Taman Alat BMKG yang mengukur arah dan kecepatan angin permukaan secara kontinu adalah...",
      opsi_a: "Barometer Air Raksa",
      opsi_b: "Cup Anemometer & Wind Vane",
      opsi_c: "Campbell-Stokes",
      opsi_d: "Higrometer Rambut",
      jawaban_benar: "B",
      penjelasan_edukasi:
        "Cup Anemometer mengukur kecepatan angin dari putaran mangkuk, sedangkan Wind Vane menentukan arah datang angin.",
      kode_alat_terkait: "anemometer",
      sumber_label: "Slide 9 · Instrumen",
    },
    {
      tags: ["windshear", "pilot", "bandara", "mitigasi", "penerbangan"],
      pertanyaan:
        "Ketika peringatan windshear aktif di landasan pacu Bandara Palu, langkah utama pilot untuk menjaga keselamatan adalah...",
      opsi_a: "Menurunkan kecepatan pesawat secara drastis",
      opsi_b: "Mematikan radar cuaca pesawat",
      opsi_c: "Melakukan go-around atau menunda pendaratan (holding)",
      opsi_d: "Mengabaikan laporan SPECI dari petugas BMKG",
      jawaban_benar: "C",
      penjelasan_edukasi:
        "Prosedur go-around atau holding mencegah pesawat kehilangan gaya angkat mendadak saat melintasi geser angin.",
      kode_alat_terkait: "anemometer",
      sumber_label: "Slide 14 · Mitigasi",
    },
    {
      tags: ["sangkar", "suhu", "kelembapan", "instrumen", "stevenson"],
      pertanyaan:
        "Apa tujuan dinding kisi-kisi (jalusi) dan cat putih pada Sangkar Meteorologi (Stevenson Screen)?",
      opsi_a: "Mempercepat pemanasan termometer di dalam sangkar",
      opsi_b: "Memantulkan radiasi matahari dan mengalirkan udara alami ke sensor",
      opsi_c: "Menampung air hujan untuk gelas ukur",
      opsi_d: "Menahan hembusan angin agar tidak masuk ke sangkar",
      jawaban_benar: "B",
      penjelasan_edukasi:
        "Cat putih memantulkan panas radiasi sementara jalusi ganda menjamin sirkulasi udara alami agar pembacaan suhu murni akurat.",
      kode_alat_terkait: "sangkar_meteorologi",
      sumber_label: "Bagian Instrumen · Sangkar",
    },
    {
      tags: ["campbell", "matahari", "penyinaran", "instrumen"],
      pertanyaan:
        "Bagaimana instrumen Campbell-Stokes mencatat durasi penyinaran matahari cerah dalam satu hari?",
      opsi_a: "Mengukur tinggi air di dalam panci bundar",
      opsi_b: "Bola kaca memfokuskan cahaya matahari hingga membakar jejak pada kertas pias",
      opsi_c: "Menghitung putaran mangkuk logam per menit",
      opsi_d: "Merekam gelombang elektromagnetik awan",
      jawaban_benar: "B",
      penjelasan_edukasi:
        "Bola kaca pejal bertindak sebagai lensa pemfokus sinar matahari yang membakar garis jam pada kartu pias selama langit cerah.",
      kode_alat_terkait: "campbell_stokes",
      sumber_label: "Bagian Instrumen · Campbell-Stokes",
    },
    {
      tags: ["gelombang", "maritim", "teluk", "nelayan", "laut"],
      pertanyaan:
        "Langkah mitigasi utama bagi nelayan perahu kecil ketika BMKG merilis peringatan gelombang 2,5 m di Teluk Palu adalah...",
      opsi_a: "Tetap melaut ke tengah selat sebelum malam",
      opsi_b: "Menunda keberangkatan melaut hingga kondisi gelombang kembali aman",
      opsi_c: "Berlayar tanpa pelampung agar perahu lebih cepat",
      opsi_d: "Mematikan perangkat komunikasi maritim",
      jawaban_benar: "B",
      penjelasan_edukasi:
        "Gelombang kategori Sedang hingga Tinggi (>1,25 m) disertai angin >15 knot berbahaya bagi perahu nelayan kecil.",
      kode_alat_terkait: null,
      sumber_label: "Materi Maritim · Teluk Palu",
    },
    {
      tags: ["hujan", "hellmann", "obs", "banjir", "curah hujan"],
      pertanyaan:
        "Pada Penangkar Hujan otomatis tipe Hellmann, mekanisme siphon menguras tabung secara otomatis setiap curah hujan mencapai...",
      opsi_a: "1 mm",
      opsi_b: "10 mm",
      opsi_c: "50 mm",
      opsi_d: "100 mm",
      jawaban_benar: "B",
      penjelasan_edukasi:
        "Setiap akumulasi 10 mm hujan, pipa siphon otomatis mengosongkan tabung pelampung agar pena kembali ke angka 0 mm.",
      kode_alat_terkait: "penangkar_hujan_hellmann",
      sumber_label: "Bagian Instrumen · Hellmann",
    },
    {
      tags: ["radar", "banjir", "ekstrem", "mitigasi", "awan"],
      pertanyaan:
        "Warna merah hingga ungu pekat pada citra Radar Cuaca Doppler BMKG mengindikasikan...",
      opsi_a: "Langit cerah berawan tipis",
      opsi_b: "Awan hujan berintensitas sangat lebat yang berpotensi memicu banjir & angin kencang",
      opsi_c: "Kelembapan udara mendekati nol persen",
      opsi_d: "Suhu permukaan air laut membeku",
      jawaban_benar: "B",
      penjelasan_edukasi:
        "Nilai reflektivitas radar (dBZ) tinggi ditampilkan dengan warna merah/ungu yang menandakan curah hujan sangat lebat.",
      kode_alat_terkait: "gedung_operasional_radar",
      sumber_label: "Materi Mitigasi · Radar Cuaca",
    },
    {
      tags: ["penguapan", "evaporasi", "panci", "hook gauge", "iklim"],
      pertanyaan:
        "Alat ukur presisi di dalam bejana penenang (stilling well) pada Panci Penguapan Terbuka untuk membaca tinggi air adalah...",
      opsi_a: "Hook Gauge",
      opsi_b: "Wind Vane",
      opsi_c: "Kertas Pias Campbell",
      opsi_d: "Barometer Aneroid",
      jawaban_benar: "A",
      penjelasan_edukasi:
        "Hook Gauge memiliki kait logam berskala mikrometer untuk mengukur penurunan muka air akibat evaporasi harian.",
      kode_alat_terkait: "panci_penguapan",
      sumber_label: "Bagian Instrumen · Evaporimeter",
    },
    {
      tags: ["obs", "hujan", "07.00", "liter", "instrumen"],
      pertanyaan:
        "Satu milimeter (1 mm) curah hujan yang tertampung pada Penangkar Hujan OBS setara dengan...",
      opsi_a: "1 liter air hujan merata pada bidang datar seluas 1 m²",
      opsi_b: "100 liter air pada luas 1 cm²",
      opsi_c: "Durasi hujan tepat 1 jam",
      opsi_d: "Ketinggian banjir 1 meter",
      jawaban_benar: "A",
      penjelasan_edukasi:
        "Secara volume, 0,001 m × 1 m² = 0,001 m³ yang setara tepat dengan 1 liter air.",
      kode_alat_terkait: "penangkar_hujan_obs",
      sumber_label: "Bagian Instrumen · OBS",
    },
    {
      tags: ["metar", "speci", "waml", "penerbangan"],
      pertanyaan:
        "Laporan cuaca rutin bandara yang diterbitkan petugas BMKG setiap 30 atau 60 menit untuk keselamatan penerbangan disebut...",
      opsi_a: "METAR",
      opsi_b: "EPIRB",
      opsi_c: "SONAR",
      opsi_d: "NAVTEX",
      jawaban_benar: "A",
      penjelasan_edukasi:
        "METAR memuat data angin, jarak pandang, cuaca, awan, suhu, titik embun, dan tekanan udara (QNH) di bandara.",
      kode_alat_terkait: "gedung_operasional_radar",
      sumber_label: "Materi Penerbangan · METAR",
    },
    {
      tags: ["aws", "otomatis", "operasional", "waml"],
      pertanyaan:
        "Sistem sensor elektronik di Taman Alat yang mengirimkan parameter cuaca setiap menit ke ruang operasional BMKG adalah...",
      opsi_a: "Automatic Weather Station (AWS)",
      opsi_b: "Manual Rain Scale",
      opsi_c: "Solar Compass Unit",
      opsi_d: "Tidal Chart Recorder",
      jawaban_benar: "A",
      penjelasan_edukasi:
        "AWS (Automatic Weather Station) merekam dan mentransmisikan data cuaca multi-parameter secara otomatis dan real-time.",
      kode_alat_terkait: "gedung_operasional_radar",
      sumber_label: "Bagian Operasional · AWS",
    },
    {
      tags: ["cumulonimbus", "petir", "badai", "mitigasi"],
      pertanyaan:
        "Awan vertikal tinggi berbentuk landasan (anvil) yang menjadi sumber petir, hujan lebat, dan hembusan angin kencang adalah...",
      opsi_a: "Cumulonimbus (Cb)",
      opsi_b: "Cirrus",
      opsi_c: "Stratus",
      opsi_d: "Altostratus",
      jawaban_benar: "A",
      penjelasan_edukasi:
        "Cumulonimbus adalah awan konvektif penghasil cuaca ekstrem seperti badai guntur, microburst, dan angin kencang.",
      kode_alat_terkait: "gedung_operasional_radar",
      sumber_label: "Materi Mitigasi · Awan Cb",
    },
    {
      tags: ["angin laut", "pesisir", "maritim", "teluk palu"],
      pertanyaan:
        "Di kawasan pesisir seperti Teluk Palu, angin laut umumnya bertiup pada waktu...",
      opsi_a: "Siang hari dari laut menuju darat",
      opsi_b: "Tengah malam dari laut menuju darat",
      opsi_c: "Hanya saat gerhana matahari",
      opsi_d: "Sepanjang malam tanpa henti",
      jawaban_benar: "A",
      penjelasan_edukasi:
        "Pada siang hari daratan lebih cepat panas dibanding laut sehingga tekanan di darat lebih rendah dan angin mengalir dari laut ke darat.",
      kode_alat_terkait: "anemometer",
      sumber_label: "Materi Maritim · Angin Laut",
    },
    {
      tags: ["rob", "pasang", "pesisir", "mitigasi", "maritim"],
      pertanyaan:
        "Genangan air laut yang melimpas ke daratan pesisir saat pasang maksimum dan gelombang tinggi disebut...",
      opsi_a: "Banjir Rob",
      opsi_b: "Hujan Orografis",
      opsi_c: "Kabut Adveksi",
      opsi_d: "Siklon Darat",
      jawaban_benar: "A",
      penjelasan_edukasi:
        "Banjir rob terjadi akibat naiknya muka air laut saat pasang maksimum, terutama saat fase bulan purnama/baru disertai gelombang tinggi.",
      kode_alat_terkait: null,
      sumber_label: "Materi Maritim · Pesisir",
    },
  ];

  // Urutkan soal paling relevan dengan teks dokumen + kategori pilihan
  const scored = pool
    .map((item) => {
      let score = 0;
      for (const tag of item.tags) {
        if (lower.includes(tag)) score += 3;
      }
      if (
        params.kategori === "Cuaca Penerbangan" &&
        item.tags.includes("penerbangan")
      ) {
        score += 4;
      }
      if (params.kategori === "Cuaca Maritim" && item.tags.includes("maritim")) {
        score += 4;
      }
      if (params.kategori === "Instrumen" && item.tags.includes("instrumen")) {
        score += 4;
      }
      if (params.kategori === "Mitigasi" && item.tags.includes("mitigasi")) {
        score += 4;
      }
      return { item, score };
    })
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, params.count).map(({ item }) => ({
    pertanyaan: item.pertanyaan,
    opsi_a: item.opsi_a,
    opsi_b: item.opsi_b,
    opsi_c: item.opsi_c,
    opsi_d: item.opsi_d,
    jawaban_benar: item.jawaban_benar,
    penjelasan_edukasi: item.penjelasan_edukasi,
    kode_alat_terkait: item.kode_alat_terkait,
    sumber_label: item.sumber_label,
  }));
}

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") ?? "";
    let fileName = "Teks Ringkasan Materi";
    let materialText = "";
    let slideCount = 0;
    let pdfBase64: string | undefined;
    let count = 5;
    let difficulty = "Sedang (SMA)";
    let kategori: KategoriTopik = "Cuaca Penerbangan";
    let instructions = "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file");
      const pasted = String(formData.get("pastedText") ?? "").trim();
      count = Math.min(15, Math.max(3, Number(formData.get("count") ?? 5)));
      difficulty = String(formData.get("difficulty") ?? "Sedang (SMA)");
      kategori = (String(formData.get("kategori") ?? "Cuaca Penerbangan") as KategoriTopik);
      instructions = String(formData.get("instructions") ?? "").trim();

      if (file instanceof File && file.size > 0) {
        fileName = file.name;
        const extracted = await extractTextFromFile(file);
        materialText = [extracted.text, pasted].filter(Boolean).join("\n\n");
        slideCount = extracted.slideCount;
        pdfBase64 = extracted.pdfBase64;
      } else {
        materialText = pasted;
      }
    } else {
      const body = (await req.json()) as Record<string, unknown>;
      materialText = String(body.pastedText ?? body.text ?? "");
      count = Math.min(15, Math.max(3, Number(body.count ?? 5)));
      difficulty = String(body.difficulty ?? "Sedang (SMA)");
      kategori = String(body.kategori ?? "Cuaca Penerbangan") as KategoriTopik;
      instructions = String(body.instructions ?? "");
    }

    let engine: "gemini-2.5-flash" | "bmkg-smart-fallback" =
      "bmkg-smart-fallback";
    let questions: GeneratedQuestion[] | null = null;

    try {
      questions = await generateWithGemini({
        materialText,
        pdfBase64,
        count,
        difficulty,
        kategori,
        instructions,
      });
      if (questions && questions.length > 0) {
        engine = "gemini-2.5-flash";
      }
    } catch {
      questions = null;
    }

    if (!questions || questions.length === 0) {
      questions = generateContextualFallback({
        materialText,
        fileName,
        count,
        kategori,
        instructions,
      });
    }

    return NextResponse.json({
      questions,
      meta: {
        fileName,
        slideCount,
        extractedChars: materialText.length,
        engine,
        status_default: "draft",
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Gagal memproses dokumen materi.",
      },
      { status: 500 }
    );
  }
}
