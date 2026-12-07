"use client";

import { useEffect, useState, useCallback } from "react";
import {
  BarChart3,
  CheckCircle2,
  Clock,
  LogOut,
  Star,
  Trophy,
  XCircle,
} from "lucide-react";
import {
  fetchSessionLeaderboard,
  formatRoomCodeDisplay,
  submitStudentAnswer,
  submitStudentSurvey,
} from "@/lib/data-service";
import { recordWebQuizFinished } from "@/lib/peserta-service";
import type { BankSoal, LeaderboardRow, SesiKunjungan } from "@/lib/types";

const SECONDS_PER_QUESTION = 25;

interface Props {
  session: SesiKunjungan;
  questions: BankSoal[];
  nickname: string;
  onExit: () => void;
}

export default function StudentQuizPlay({
  session,
  questions,
  nickname,
  onExit,
}: Props) {
  const [index, setIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(SECONDS_PER_QUESTION);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardRow[]>([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [surveySent, setSurveySent] = useState(false);

  const currentQuestion = questions[index];

  const loadLeaderboard = useCallback(
    async (sc: number, cor: number) => {
      const rows = await fetchSessionLeaderboard(
        session.id,
        nickname,
        sc,
        cor
      );
      setLeaderboard(rows);
    },
    [session.id, nickname]
  );

  useEffect(() => {
    let active = true;
    void fetchSessionLeaderboard(session.id, nickname, score, correctCount).then(
      (rows) => {
        if (active) setLeaderboard(rows);
      }
    );
    return () => {
      active = false;
    };
  }, [session.id, nickname, score, correctCount]);

  const handleChoose = useCallback(
    async (optKey: string) => {
      if (picked !== null || !currentQuestion) return;
      setPicked(optKey);

      const isCorrect = optKey === currentQuestion.jawaban_benar;
      const elapsed = SECONDS_PER_QUESTION - secondsLeft;
      const speedBonus = isCorrect ? Math.min(15, secondsLeft) * 5 : 0;
      const nextScore = isCorrect ? score + 200 + speedBonus : score;
      const nextCorrect = isCorrect ? correctCount + 1 : correctCount;

      if (isCorrect) {
        setScore(nextScore);
        setCorrectCount(nextCorrect);
      }

      if (optKey !== "TIMEOUT") {
        await submitStudentAnswer({
          sesi_id: session.id,
          nama_peserta: nickname,
          platform_akses: "web_browser",
          soal_id: currentQuestion.id,
          jawaban_dipilih: optKey,
          is_correct: isCorrect,
          waktu_jawab_detik: elapsed,
        });
      }

      await loadLeaderboard(nextScore, nextCorrect);
    },
    [
      picked,
      currentQuestion,
      secondsLeft,
      score,
      correctCount,
      session.id,
      nickname,
      loadLeaderboard,
    ]
  );

  useEffect(() => {
    if (finished || picked !== null) return;
    const timer = setTimeout(() => {
      if (secondsLeft <= 1) {
        setSecondsLeft(0);
        void handleChoose("TIMEOUT");
      } else {
        setSecondsLeft((s) => s - 1);
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft, finished, picked, handleChoose]);

  function handleNext() {
    if (index + 1 < questions.length) {
      setIndex((i) => i + 1);
      setPicked(null);
      setSecondsLeft(SECONDS_PER_QUESTION);
    } else {
      void recordWebQuizFinished(score);
      setFinished(true);
    }
  }

  async function handleSendSurvey() {
    await submitStudentSurvey({
      sesi_id: session.id,
      nama_peserta: nickname,
      rating_kepuasan: rating,
      komentar: comment.trim() || undefined,
    });
    setSurveySent(true);
  }

  if (finished) {
    const pct = Math.round((correctCount / questions.length) * 100);
    return (
      <div className="min-h-screen bmkg-pastel-sky-bg flex flex-col items-center justify-center p-4 sm:p-6">
        <div className="bmkg-card w-full max-w-xl p-6 sm:p-8 text-center">
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full border-2 border-bmkg-brown bg-bmkg-butter">
            <Trophy className="h-10 w-10 text-bmkg-brown" />
          </div>
          <h1 className="font-display text-3xl font-bold">Kuis Selesai!</h1>
          <p className="mt-1 text-sm text-bmkg-muted">
            {session.judul_paket} · {session.nama_instansi_sekolah} (
            {formatRoomCodeDisplay(session.room_code)})
          </p>

          <div className="mt-6 grid grid-cols-3 gap-3">
            <div className="rounded-2xl border-2 border-bmkg-brown bg-bmkg-soft p-3">
              <div className="font-display text-2xl font-bold text-[#497B3E]">
                {score}
              </div>
              <div className="text-xs text-bmkg-muted">Total Poin</div>
            </div>
            <div className="rounded-2xl border-2 border-bmkg-brown bg-bmkg-soft p-3">
              <div className="font-display text-2xl font-bold">
                {correctCount}/{questions.length}
              </div>
              <div className="text-xs text-bmkg-muted">Jawaban Benar</div>
            </div>
            <div className="rounded-2xl border-2 border-bmkg-brown bg-bmkg-butter p-3">
              <div className="font-display text-2xl font-bold">{pct}%</div>
              <div className="text-xs text-bmkg-muted">Skor Literasi</div>
            </div>
          </div>

          {/* Peringkat Akhir */}
          <div className="mt-6 rounded-2xl border-2 border-bmkg-brown bg-white p-4 text-left">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-display text-base font-semibold flex items-center gap-2">
                <BarChart3 className="h-4 w-4" /> Papan Skor Kelas (Web &amp; Android)
              </span>
              <span className="rounded-full border border-bmkg-brown bg-bmkg-green-soft px-2.5 py-0.5 text-xs font-bold text-[#497B3E]">
                Live
              </span>
            </div>
            <div className="space-y-2">
              {leaderboard.slice(0, 5).map((row, idx) => {
                const isMe =
                  row.nama_peserta.toLowerCase() === nickname.toLowerCase();
                return (
                  <div
                    key={`${row.nama_peserta}-${idx}`}
                    className={`flex items-center justify-between rounded-xl border-2 border-bmkg-brown px-3.5 py-2 text-sm ${
                      isMe ? "bg-bmkg-green text-bmkg-brown font-bold" : "bg-bmkg-cream"
                    }`}
                  >
                    <span>
                      #{idx + 1} {row.nama_peserta}{" "}
                      <span className="text-xs opacity-75">
                        ({row.platform_akses === "mobile_android" ? "Android" : "Web"})
                      </span>
                    </span>
                    <span className="font-display text-base">{row.total_skor}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Survei Kepuasan 1-5 */}
          <div className="mt-5 rounded-2xl border-2 border-bmkg-brown bg-bmkg-sky/60 p-4">
            <p className="text-sm font-bold">
              Beri Penilaian Layanan Edukasi BMKG Hari Ini (Skala 1–5)
            </p>
            <div className="my-2 flex items-center justify-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  disabled={surveySent}
                  onClick={() => setRating(star)}
                  className="p-1 transition-transform hover:scale-110 disabled:opacity-80"
                  aria-label={`Bintang ${star}`}
                >
                  <Star
                    className={`h-8 w-8 ${
                      star <= rating
                        ? "fill-[#F2B705] text-bmkg-brown"
                        : "text-bmkg-brown/40"
                    }`}
                  />
                </button>
              ))}
            </div>
            {!surveySent ? (
              <div className="mt-2 space-y-2">
                <input
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Tulis kesan singkat (opsional)..."
                  className="w-full rounded-full border-2 border-bmkg-brown bg-white px-4 py-2 text-sm outline-none focus:border-bmkg-green"
                />
                <button
                  type="button"
                  onClick={handleSendSurvey}
                  className="w-full rounded-full border-2 border-bmkg-brown bg-bmkg-butter py-2.5 font-display text-sm font-semibold hover:brightness-95"
                >
                  Kirim Penilaian ({rating}/5)
                </button>
              </div>
            ) : (
              <p className="mt-1 text-sm font-bold text-[#497B3E]">
                Terima kasih! Penilaianmu telah tercatat untuk evaluasi Tim DATIN BMKG.
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onExit}
            className="mt-5 w-full rounded-full border-2 border-bmkg-brown bg-bmkg-green py-3 font-display text-base font-semibold hover:brightness-95"
          >
            Keluar &amp; Gabung Sesi Lain
          </button>
        </div>
      </div>
    );
  }

  const options: { key: "A" | "B" | "C" | "D"; text: string; bg: string }[] = [
    { key: "A", text: currentQuestion.opsi_a, bg: "bg-bmkg-sky" },
    { key: "B", text: currentQuestion.opsi_b, bg: "bg-bmkg-green-soft" },
    { key: "C", text: currentQuestion.opsi_c, bg: "bg-bmkg-butter" },
    { key: "D", text: currentQuestion.opsi_d, bg: "bg-bmkg-peach" },
  ];

  const pctProgress = ((index + 1) / questions.length) * 100;

  return (
    <div className="min-h-screen bmkg-pastel-sky-bg p-4 sm:p-6">
      <div className="mx-auto max-w-5xl">
        {/* Top bar */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="rounded-full border-2 border-bmkg-brown bg-bmkg-cream px-4 py-1.5 font-display text-sm font-semibold">
              Soal {index + 1}/{questions.length}
            </span>
            <span className="rounded-full border-2 border-bmkg-brown bg-bmkg-sky px-3.5 py-1.5 text-xs font-bold text-[#28557A]">
              {session.nama_instansi_sekolah} · {formatRoomCodeDisplay(session.room_code)}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <div
              className={`flex items-center gap-1.5 rounded-full border-2 border-bmkg-brown px-4 py-1.5 font-display text-sm font-semibold ${
                secondsLeft <= 7 ? "bg-[#FDECEB] text-[#C93B36]" : "bg-bmkg-butter"
              }`}
            >
              <Clock className="h-4 w-4" />
              00:{String(secondsLeft).padStart(2, "0")}
            </div>
            <button
              type="button"
              onClick={onExit}
              className="flex items-center gap-1.5 rounded-full border-2 border-bmkg-brown bg-bmkg-cream px-3.5 py-1.5 text-xs font-bold hover:bg-bmkg-peach"
            >
              <LogOut className="h-3.5 w-3.5" /> Keluar
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-5 h-3.5 w-full overflow-hidden rounded-full border-2 border-bmkg-brown bg-bmkg-cream p-0.5">
          <div
            className="h-full rounded-full bg-bmkg-green transition-all duration-300"
            style={{ width: `${pctProgress}%` }}
          />
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          {/* Kolom Utama Soal */}
          <div className="lg:col-span-2 space-y-3.5">
            <div className="bmkg-card p-6">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="rounded-full border border-bmkg-brown bg-bmkg-sky px-3 py-1 text-xs font-bold text-[#28557A]">
                  {currentQuestion.kategori_topik}
                </span>
                <span className="text-xs font-bold text-bmkg-muted">
                  +200 Poin · Peserta: {nickname}
                </span>
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-semibold leading-snug">
                {currentQuestion.pertanyaan}
              </h2>
            </div>

            <div className="grid gap-3">
              {options.map((opt) => {
                const answered = picked !== null;
                const isPicked = picked === opt.key;
                const isRight = currentQuestion.jawaban_benar === opt.key;

                let styleClass = `${opt.bg} hover:brightness-95`;
                if (answered) {
                  if (isRight) {
                    styleClass = "bg-[#C7E7BE] border-[#497B3E]";
                  } else if (isPicked) {
                    styleClass = "bg-[#FDECEB] border-[#C93B36]";
                  } else {
                    styleClass = "bg-bmkg-cream opacity-70";
                  }
                }

                return (
                  <button
                    key={opt.key}
                    type="button"
                    disabled={answered}
                    onClick={() => void handleChoose(opt.key)}
                    className={`flex w-full items-center gap-3.5 rounded-[22px] border-2 border-bmkg-brown px-4 py-3.5 text-left transition ${styleClass}`}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-bmkg-brown bg-bmkg-cream font-display text-base font-bold">
                      {opt.key}
                    </span>
                    <span className="flex-1 text-sm sm:text-base font-semibold">
                      {opt.text}
                    </span>
                    {answered && isRight && (
                      <CheckCircle2 className="h-5 w-5 text-[#497B3E]" />
                    )}
                    {answered && isPicked && !isRight && (
                      <XCircle className="h-5 w-5 text-[#C93B36]" />
                    )}
                  </button>
                );
              })}
            </div>

            {picked !== null && (
              <div
                className={`bmkg-card p-5 ${
                  picked === currentQuestion.jawaban_benar
                    ? "!bg-bmkg-green-soft"
                    : "!bg-[#FDECEB]"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <p className="font-display text-base font-bold">
                      {picked === currentQuestion.jawaban_benar
                        ? "Jawaban Tepat! Poin kamu bertambah!"
                        : picked === "TIMEOUT"
                          ? `Waktu Habis · Kunci Jawaban: ${currentQuestion.jawaban_benar}`
                          : `Belum Tepat · Kunci Jawaban: ${currentQuestion.jawaban_benar}`}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed">
                      {currentQuestion.penjelasan_edukasi}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="shrink-0 rounded-full border-2 border-bmkg-brown bg-bmkg-green px-6 py-2.5 font-display text-sm font-semibold hover:brightness-95"
                  >
                    {index + 1 < questions.length
                      ? "Soal Berikutnya →"
                      : "Lihat Hasil Akhir"}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Kolom Kanan: Live Leaderboard */}
          <div className="bmkg-card p-5 h-fit">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-base font-bold flex items-center gap-1.5">
                <BarChart3 className="h-4 w-4" /> Peringkat Sementara
              </h3>
              <span className="rounded-full border border-bmkg-brown bg-bmkg-green-soft px-2.5 py-0.5 text-xs font-bold text-[#497B3E]">
                Langsung
              </span>
            </div>
            <div className="space-y-2.5">
              {leaderboard.slice(0, 5).map((entry, idx) => {
                const isMe =
                  entry.nama_peserta.toLowerCase() === nickname.toLowerCase();
                return (
                  <div
                    key={`${entry.nama_peserta}-${idx}`}
                    className={`flex items-center justify-between rounded-2xl border-2 border-bmkg-brown px-3.5 py-2.5 text-sm ${
                      isMe
                        ? "bg-bmkg-green font-bold"
                        : idx === 0
                          ? "bg-bmkg-butter"
                          : "bg-bmkg-peach/70"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold">
                        {idx + 1}. {entry.nama_peserta}
                      </p>
                      <p className="text-[11px] text-bmkg-brown/75">
                        {entry.platform_akses === "mobile_android"
                          ? "Mobile Android"
                          : "Web Browser"}
                      </p>
                    </div>
                    <span className="font-display text-lg font-bold">
                      {entry.total_skor}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
