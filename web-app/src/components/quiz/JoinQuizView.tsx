"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  QrCode,
  ShieldCheck,
  Sun,
  Users,
  Zap,
} from "lucide-react";
import {
  fetchSessionStatusById,
  findSessionForStudent,
  formatRoomCodeDisplay,
  normalizeRoomCode,
  registerLobbyParticipant,
} from "@/lib/data-service";
import { readLocalPeserta } from "@/lib/peserta-service";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type { BankSoal, SesiKunjungan } from "@/lib/types";
import StudentQuizPlay from "@/components/quiz/StudentQuizPlay";
import UserNavbar from "@/components/user/UserNavbar";

interface Props {
  showUserNavbar?: boolean;
}

export default function JoinQuizView({ showUserNavbar = false }: Props) {
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("code") ?? "PLU-204";

  const [roomCode, setRoomCode] = useState(initialCode);
  const [nickname, setNickname] = useState("");
  const [profileAutofilled, setProfileAutofilled] = useState(false);
  const [previewInfo, setPreviewInfo] = useState<{
    session: SesiKunjungan;
    questions: BankSoal[];
  } | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeQuiz, setActiveQuiz] = useState<{
    session: SesiKunjungan;
    questions: BankSoal[];
    nickname: string;
  } | null>(null);
  const [waitingLobby, setWaitingLobby] = useState<{
    session: SesiKunjungan;
    questions: BankSoal[];
    nickname: string;
  } | null>(null);
  const [showQrHint, setShowQrHint] = useState(false);

  // Otomatis isi Nama Panggilan dari profil users_peserta bila pengguna sudah login / mengisi profil
  useEffect(() => {
    const syncName = () => {
      const peserta = readLocalPeserta();
      if (
        peserta &&
        peserta.nama_tampilan &&
        peserta.nama_tampilan !== "Penjelajah Tamu"
      ) {
        setNickname((prev) => (prev.trim() ? prev : peserta.nama_tampilan));
        setProfileAutofilled(true);
      }
    };
    const t = setTimeout(syncName, 0);
    window.addEventListener("bmkg-peserta-updated", syncName);
    return () => {
      clearTimeout(t);
      window.removeEventListener("bmkg-peserta-updated", syncName);
    };
  }, []);

  // Sinkronisasi Ruang Tunggu Siswa <-> Host Lobby
  useEffect(() => {
    if (!waitingLobby) return;
    let active = true;
    const { session, questions, nickname: playerName } = waitingLobby;

    let presenceChannel: ReturnType<typeof supabase.channel> | null = null;
    if (isSupabaseConfigured) {
      presenceChannel = supabase.channel(`lobby-${session.room_code}`, {
        config: {
          presence: {
            key: `student-${playerName.toLowerCase()}-${Date.now()}`,
          },
        },
      });
      presenceChannel.subscribe((status) => {
        if (status === "SUBSCRIBED" && presenceChannel) {
          void presenceChannel.track({
            role: "student",
            nama: playerName,
            platform: "web_browser",
            joined_at: new Date().toISOString(),
          });
        }
      });
    }

    async function checkStarted() {
      const latestStatus = await fetchSessionStatusById(session.id);
      if (!active) return;
      if (latestStatus === "berlangsung") {
        setWaitingLobby(null);
        setActiveQuiz({
          session: { ...session, status_sesi: "berlangsung" },
          questions,
          nickname: playerName,
        });
      }
    }

    const timer = setInterval(() => void checkStarted(), 2000);
    const onStorage = () => void checkStarted();
    window.addEventListener("storage", onStorage);

    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("storage", onStorage);
      if (presenceChannel) {
        void supabase.removeChannel(presenceChannel);
      }
    };
  }, [waitingLobby]);

  useEffect(() => {
    let active = true;
    const clean = normalizeRoomCode(roomCode);

    const t = setTimeout(async () => {
      if (clean.length < 4) {
        if (active) {
          setPreviewInfo(null);
          setChecking(false);
        }
        return;
      }
      if (active) setChecking(true);
      const res = await findSessionForStudent(clean);
      if (!active) return;
      setPreviewInfo(res);
      setChecking(false);
    }, 220);

    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [roomCode]);

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const clean = normalizeRoomCode(roomCode);
    if (clean.length < 4) {
      setError("Masukkan 6 karakter Kode Sesi dari pemateri BMKG.");
      return;
    }
    if (!nickname.trim()) {
      setError("Isi Nama Panggilan kamu terlebih dahulu.");
      return;
    }

    const found = await findSessionForStudent(clean);
    if (!found) {
      setError(
        `Kode sesi "${roomCode}" tidak ditemukan. Coba kode demo aktif: PLU-204 atau PALU01.`
      );
      return;
    }

    const cleanName = nickname.trim();
    registerLobbyParticipant(found.session.id, cleanName, "web_browser");

    if (found.session.status_sesi === "menunggu") {
      setWaitingLobby({
        session: found.session,
        questions: found.questions,
        nickname: cleanName,
      });
      return;
    }

    setActiveQuiz({
      session: found.session,
      questions: found.questions,
      nickname: cleanName,
    });
  }

  if (waitingLobby) {
    return (
      <div className="min-h-screen bmkg-pastel-sky-bg flex flex-col items-center justify-center p-4">
        <div className="bmkg-card w-full max-w-md p-7 text-center space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-bmkg-brown bg-bmkg-butter">
            <Clock className="h-8 w-8 text-bmkg-brown animate-pulse" />
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-bmkg-brown bg-bmkg-green-soft px-3.5 py-1 text-xs font-bold text-[#3E6E35]">
            <Users className="h-3.5 w-3.5" /> Kamu Sudah Masuk Ruang Tunggu
          </span>
          <h1 className="font-display text-2xl font-bold">
            Halo, {waitingLobby.nickname}!
          </h1>
          <p className="text-sm text-bmkg-muted leading-relaxed">
            Namamu sudah muncul di layar proyektor{" "}
            <strong>{waitingLobby.session.nama_instansi_sekolah}</strong> (
            <strong>
              {formatRoomCodeDisplay(waitingLobby.session.room_code)}
            </strong>
            ). Kuis akan dimulai otomatis begitu pemateri BMKG menekan tombol{" "}
            <strong>Mulai Sesi Kuis</strong>.
          </p>
          <div className="rounded-2xl border border-bmkg-brown/40 bg-bmkg-soft px-4 py-3 text-xs font-semibold">
            Paket: {waitingLobby.session.judul_paket} ·{" "}
            {waitingLobby.questions.length} Soal
          </div>
          <button
            type="button"
            onClick={() => setWaitingLobby(null)}
            className="w-full rounded-full border-2 border-bmkg-brown bg-bmkg-cream py-2.5 text-xs font-bold hover:bg-bmkg-peach transition"
          >
            Keluar dari Ruang Tunggu
          </button>
        </div>
      </div>
    );
  }

  if (activeQuiz) {
    return (
      <StudentQuizPlay
        session={activeQuiz.session}
        questions={activeQuiz.questions}
        nickname={activeQuiz.nickname}
        onExit={() => setActiveQuiz(null)}
      />
    );
  }

  return (
    <div className="min-h-screen bmkg-pastel-sky-bg flex flex-col">
      {showUserNavbar ? (
        <UserNavbar />
      ) : (
        <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5">
          <Link href="/beranda" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-bmkg-brown bg-bmkg-butter">
              <Sun className="h-5 w-5 text-bmkg-brown" />
            </div>
            <span className="font-display text-xl font-bold">BMKG Edu Web</span>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/beranda"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border-2 border-bmkg-brown bg-bmkg-green-soft px-4 py-2 text-sm font-bold text-[#3E6E35] hover:brightness-95 transition"
            >
              Portal Beranda
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-full border-2 border-bmkg-brown bg-bmkg-cream px-4 py-2 text-sm font-bold hover:bg-bmkg-butter transition"
            >
              Masuk Akun / Panel Petugas
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </header>
      )}

      {/* Kartu Utama Gabung Kuis Tanpa Akun */}
      <main className="flex flex-1 items-center justify-center px-4 py-6">
        <div className="bmkg-card w-full max-w-lg p-7 sm:p-9">
          <div className="flex justify-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-bmkg-brown bg-bmkg-butter px-4 py-1 text-xs font-bold">
              <Zap className="h-3.5 w-3.5" /> Akses Instan Tanpa Akun
            </span>
          </div>

          <h1 className="mt-4 text-center font-display text-2xl sm:text-3xl font-bold">
            Masuk Sesi Edukasi &amp; Kuis
          </h1>
          <p className="mt-1.5 text-center text-sm text-bmkg-muted">
            Cukup masukkan kode sesi dan nama panggilan untuk bergabung—tanpa
            perlu daftar akun atau kata sandi.
          </p>

          <form onSubmit={handleJoin} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold">
                Kode Sesi (Room Code)
              </label>
              <input
                value={roomCode}
                onChange={(e) => {
                  setRoomCode(e.target.value.toUpperCase());
                  setError(null);
                }}
                placeholder="PLU-204"
                className="w-full rounded-2xl border-2 border-bmkg-brown bg-bmkg-peach/70 px-4 py-3 text-center font-display text-2xl font-bold tracking-wider outline-none focus:border-bmkg-green"
              />

              {previewInfo ? (
                <div className="mt-2 flex items-center justify-between rounded-full border border-[#5B8E50] bg-bmkg-green-soft px-3.5 py-1.5 text-xs font-bold text-[#3D6B33]">
                  <span className="flex items-center gap-1.5 truncate">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    Sesi Aktif: {previewInfo.session.nama_instansi_sekolah} ·{" "}
                    {previewInfo.session.jenis_kegiatan}
                  </span>
                  <span className="ml-2 shrink-0">
                    {previewInfo.questions.length} Soal
                  </span>
                </div>
              ) : (
                <div className="mt-2 flex items-center justify-between px-1 text-xs text-bmkg-muted">
                  <span>
                    {checking
                      ? "Memeriksa kode sesi..."
                      : "Contoh kode sesi aktif: PLU-204 atau PALU01"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setRoomCode("PLU-204")}
                    className="font-bold underline hover:text-bmkg-brown"
                  >
                    Pakai PLU-204
                  </button>
                </div>
              )}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="block text-xs font-bold">
                  Nama Panggilan
                </label>
                {profileAutofilled && (
                  <span className="text-[11px] font-bold text-[#3E6E35]">
                    Terisi otomatis dari Profil
                  </span>
                )}
              </div>
              <input
                value={nickname}
                onChange={(e) => {
                  setNickname(e.target.value);
                  setError(null);
                }}
                placeholder="Contoh: Rara"
                className="w-full rounded-full border-2 border-bmkg-brown bg-white px-4 py-3 text-sm font-medium outline-none focus:border-bmkg-green"
              />
            </div>

            <div className="flex items-start gap-2.5 rounded-2xl border border-bmkg-brown/40 bg-bmkg-sky/75 px-3.5 py-2.5 text-xs text-[#28557A]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Privasi terjaga: cukup nama panggilan, tanpa email, nomor HP,
                atau data pribadi lainnya.
              </span>
            </div>

            {error && (
              <div className="rounded-2xl border border-[#C93B36] bg-[#FDECEB] px-3.5 py-2.5 text-xs font-semibold text-[#A52924]">
                {error}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="submit"
                className="flex-1 rounded-full border-2 border-bmkg-brown bg-bmkg-green py-3 font-display text-base font-semibold hover:brightness-95 transition"
              >
                Gabung Sekarang
              </button>
              <button
                type="button"
                onClick={() => setShowQrHint((v) => !v)}
                className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-bmkg-brown bg-bmkg-cream px-5 py-3 font-display text-sm font-semibold hover:bg-bmkg-butter transition"
              >
                <QrCode className="h-4 w-4" /> Pindai QR
              </button>
            </div>

            {showQrHint && (
              <div className="rounded-2xl border-2 border-dashed border-bmkg-brown bg-bmkg-soft p-3.5 text-xs">
                <p className="font-bold">Cara Gabung lewat QR Code Proyektor:</p>
                <p className="mt-1 text-bmkg-muted">
                  Arahkan kamera ponsel ke QR Code di layar proyektor pemateri —
                  tautan otomatis membuka halaman ini dengan kode terisi (misal{" "}
                  <code className="font-bold">?code=PLU204</code>). Untuk demo
                  cepat, pilih sesi aktif:{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setRoomCode(formatRoomCodeDisplay("PLU204"));
                      setShowQrHint(false);
                    }}
                    className="mx-1 font-bold underline"
                  >
                    PLU-204
                  </button>
                  atau
                  <button
                    type="button"
                    onClick={() => {
                      setRoomCode("PALU01");
                      setShowQrHint(false);
                    }}
                    className="mx-1 font-bold underline"
                  >
                    PALU01
                  </button>
                  .
                </p>
              </div>
            )}
          </form>
        </div>
      </main>

      <footer className="py-5 text-center text-xs text-bmkg-muted">
        BMKG Edu · Stasiun Meteorologi Kelas I Mutiara SIS Al-Jufri Palu (WAML)
      </footer>
    </div>
  );
}
