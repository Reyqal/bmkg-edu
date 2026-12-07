"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import {
  BarChart3,
  Check,
  Copy,
  Maximize2,
  Minimize2,
  Monitor,
  Play,
  RefreshCw,
  Square,
  Users,
} from "lucide-react";
import {
  createSesiKunjungan,
  fetchLobbyParticipants,
  fetchPaketList,
  fetchSessionLeaderboard,
  fetchSessions,
  formatRoomCodeDisplay,
  updateSesiStatus,
  type LobbyParticipant,
} from "@/lib/data-service";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type {
  JenisKegiatan,
  LeaderboardRow,
  PaketSoal,
  PlatformAkses,
  SesiKunjungan,
} from "@/lib/types";

function SesiKuisContent() {
  const searchParams = useSearchParams();
  const initialPaketId = searchParams.get("paketId") ?? "";

  const [publishedPakets, setPublishedPakets] = useState<PaketSoal[]>([]);
  const [sessions, setSessions] = useState<SesiKunjungan[]>([]);
  const [activeSession, setActiveSession] = useState<SesiKunjungan | null>(
    null
  );
  const [leaderboard, setLeaderboard] = useState<LeaderboardRow[]>([]);
  const [lobbyParticipants, setLobbyParticipants] = useState<
    LobbyParticipant[]
  >([]);
  const [presenceParticipants, setPresenceParticipants] = useState<
    { nama: string; platform: PlatformAkses }[]
  >([]);

  // Form Pengaturan Sesi Kunjungan
  const [kodeStasiun, setKodeStasiun] = useState("WAML");
  const [namaInstansi, setNamaInstansi] = useState("SMAN 1 Palu");
  const [jenjang, setJenjang] = useState<SesiKunjungan["jenjang"]>("SMA");
  const [jenisKegiatan, setJenisKegiatan] =
    useState<JenisKegiatan>("Goes to School");
  const [paketId, setPaketId] = useState(initialPaketId);

  const [creating, setCreating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [projectorMode, setProjectorMode] = useState(false);
  const [origin, setOrigin] = useState("https://kuis.bmkgedu.id");

  useEffect(() => {
    void (async () => {
      if (typeof window !== "undefined") {
        setOrigin(window.location.origin);
      }
      const [allPakets, allSessions] = await Promise.all([
        fetchPaketList(),
        fetchSessions(),
      ]);
      const terbit = allPakets.filter((p) => p.status === "terbit");
      setPublishedPakets(terbit);
      setSessions(allSessions);

      if (initialPaketId && terbit.some((p) => p.id === initialPaketId)) {
        setPaketId(initialPaketId);
      } else if (terbit.length > 0) {
        setPaketId(terbit[0].id);
      }

      if (allSessions.length > 0) {
        setActiveSession(allSessions[0]);
      }
    })();
  }, [initialPaketId]);

  useEffect(() => {
    if (!activeSession) return;
    let mounted = true;
    const sessionId = activeSession.id;
    const sessionStatus = activeSession.status_sesi;
    const roomCode = activeSession.room_code;

    async function refreshSessionLive() {
      const [participants, board] = await Promise.all([
        fetchLobbyParticipants(sessionId),
        sessionStatus === "menunggu"
          ? Promise.resolve<LeaderboardRow[]>([])
          : fetchSessionLeaderboard(sessionId),
      ]);
      if (!mounted) return;
      setLobbyParticipants(participants);
      setLeaderboard(board);
    }

    void refreshSessionLive();
    const interval = setInterval(() => void refreshSessionLive(), 3000);

    const onStorage = () => void refreshSessionLive();
    window.addEventListener("storage", onStorage);

    // Dengarkan peserta yang sedang berada di Ruang Tunggu lewat Supabase Realtime Presence
    let presenceChannel: ReturnType<typeof supabase.channel> | null = null;
    if (isSupabaseConfigured) {
      presenceChannel = supabase.channel(`lobby-${roomCode}`, {
        config: { presence: { key: `host-${sessionId}` } },
      });
      presenceChannel
        .on("presence", { event: "sync" }, () => {
          if (!presenceChannel || !mounted) return;
          const state = presenceChannel.presenceState();
          const joined: { nama: string; platform: PlatformAkses }[] = [];
          for (const entries of Object.values(state)) {
            for (const raw of entries as unknown as Record<string, unknown>[]) {
              if (raw?.role === "student" && typeof raw.nama === "string") {
                joined.push({
                  nama: raw.nama,
                  platform:
                    raw.platform === "mobile_android"
                      ? "mobile_android"
                      : "web_browser",
                });
              }
            }
          }
          setPresenceParticipants(joined);
        })
        .subscribe();
    }

    return () => {
      mounted = false;
      clearInterval(interval);
      window.removeEventListener("storage", onStorage);
      if (presenceChannel) {
        void supabase.removeChannel(presenceChannel);
      }
      setPresenceParticipants([]);
    };
  }, [activeSession]);

  async function handleCreateSession(e: React.FormEvent) {
    e.preventDefault();
    const selectedPaket = publishedPakets.find((p) => p.id === paketId);
    if (!selectedPaket || !namaInstansi.trim()) return;

    setCreating(true);
    const created = await createSesiKunjungan({
      paket_id: selectedPaket.id,
      judul_paket: selectedPaket.judul_paket,
      kode_stasiun: kodeStasiun,
      nama_instansi_sekolah: namaInstansi.trim(),
      jenjang,
      jenis_kegiatan: jenisKegiatan,
    });
    setCreating(false);

    setSessions((prev) => [created, ...prev]);
    setActiveSession(created);
  }

  async function handleChangeStatus(status: SesiKunjungan["status_sesi"]) {
    if (!activeSession) return;
    await updateSesiStatus(activeSession.id, activeSession.room_code, status);
    const updated = { ...activeSession, status_sesi: status };
    setActiveSession(updated);
    setSessions((prev) =>
      prev.map((s) => (s.id === updated.id ? updated : s))
    );
  }

  function handleCopyUrl() {
    if (!activeSession) return;
    const url = `${origin}/?code=${activeSession.room_code}`;
    void navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  const joinUrl = activeSession
    ? `${origin}/?code=${activeSession.room_code}`
    : origin;

  // Gabungkan peserta nyata dari Ruang Tunggu (Presence + Lobby + Jawaban masuk) tanpa duplikat
  const participantMap = new Map<
    string,
    { nama: string; platform: PlatformAkses }
  >();
  for (const p of activeSession?.peserta_terdaftar ?? []) {
    participantMap.set(p.nama.toLowerCase(), p);
  }
  for (const p of lobbyParticipants) {
    participantMap.set(p.nama.toLowerCase(), {
      nama: p.nama,
      platform: p.platform,
    });
  }
  for (const p of presenceParticipants) {
    participantMap.set(p.nama.toLowerCase(), p);
  }
  const pesertaList = Array.from(participantMap.values());
  const webCount = pesertaList.filter((p) => p.platform === "web_browser").length;
  const androidCount = pesertaList.filter(
    (p) => p.platform === "mobile_android"
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">
            Buat Sesi Kuis &amp; Proyektor QR
          </h1>
          <p className="text-sm text-bmkg-muted">
            Atur sesi kunjungan sekolah dan tampilkan Room Code atau QR Code di
            layar proyektor kelas
          </p>
        </div>

        {activeSession && (
          <button
            type="button"
            onClick={() => setProjectorMode((v) => !v)}
            className="inline-flex items-center gap-2 rounded-full border-2 border-bmkg-brown bg-bmkg-sky px-4 py-2 text-xs font-bold text-[#28557A] hover:brightness-95"
          >
            {projectorMode ? (
              <>
                <Minimize2 className="h-4 w-4" /> Keluar Mode Proyektor
              </>
            ) : (
              <>
                <Maximize2 className="h-4 w-4" /> Mode Layar Proyektor
              </>
            )}
          </button>
        )}
      </div>

      <div
        className={`grid gap-6 ${
          projectorMode ? "grid-cols-1" : "lg:grid-cols-12"
        }`}
      >
        {/* Kolom Kiri: Pengaturan Sesi Kunjungan */}
        {!projectorMode && (
          <form
            onSubmit={handleCreateSession}
            className="bmkg-card lg:col-span-5 p-6 flex flex-col justify-between space-y-4"
          >
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-xl font-bold">
                  Pengaturan Sesi Kunjungan
                </h2>
                <p className="text-xs text-bmkg-muted">
                  Lengkapi profil peserta untuk menghasilkan Room Code dan
                  analitik BI otomatis.
                </p>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold">
                  Stasiun / Kode UPT
                </label>
                <select
                  value={kodeStasiun}
                  onChange={(e) => setKodeStasiun(e.target.value)}
                  className="w-full rounded-full border-2 border-bmkg-brown bg-bmkg-peach/45 px-4 py-2.5 text-sm font-semibold outline-none"
                >
                  <option value="WAML">
                    WAML — Stamet Kelas I Mutiara SIS Al-Jufri Palu
                  </option>
                  <option value="WAAA">
                    WAAA — Stasiun Meteorologi Sultan Hasanuddin (Contoh UPT)
                  </option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold">
                  Asal Sekolah / Instansi
                </label>
                <input
                  required
                  value={namaInstansi}
                  onChange={(e) => setNamaInstansi(e.target.value)}
                  placeholder="Contoh: SMAN 1 Palu"
                  className="w-full rounded-full border-2 border-bmkg-brown bg-white px-4 py-2.5 text-sm font-medium outline-none focus:border-bmkg-green"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold">
                    Jenjang Pendidikan
                  </label>
                  <select
                    value={jenjang}
                    onChange={(e) =>
                      setJenjang(e.target.value as SesiKunjungan["jenjang"])
                    }
                    className="w-full rounded-full border-2 border-bmkg-brown bg-bmkg-peach/45 px-3.5 py-2.5 text-xs font-bold outline-none"
                  >
                    <option value="SD">SD</option>
                    <option value="SMP">SMP</option>
                    <option value="SMA">SMA / SMK</option>
                    <option value="Mahasiswa">Mahasiswa</option>
                    <option value="Umum">Umum</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold">
                    Jenis Kegiatan
                  </label>
                  <select
                    value={jenisKegiatan}
                    onChange={(e) =>
                      setJenisKegiatan(e.target.value as JenisKegiatan)
                    }
                    className="w-full rounded-full border-2 border-bmkg-brown bg-bmkg-peach/45 px-3.5 py-2.5 text-xs font-bold outline-none"
                  >
                    <option value="Goes to School">Goes to School</option>
                    <option value="Kunjungan Kantor">Kunjungan Kantor</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold">
                  Paket Soal Tervalidasi (Hanya Status Terbit)
                </label>
                <select
                  value={paketId}
                  onChange={(e) => setPaketId(e.target.value)}
                  className="w-full rounded-full border-2 border-bmkg-brown bg-bmkg-peach/45 px-4 py-2.5 text-xs font-bold outline-none"
                >
                  {publishedPakets.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.judul_paket} ({p.soal.length} Soal)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={creating || publishedPakets.length === 0}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-bmkg-brown bg-bmkg-butter py-3 font-display text-sm font-semibold hover:brightness-95 transition"
            >
              <RefreshCw className={`h-4 w-4 ${creating ? "animate-spin" : ""}`} />
              {creating ? "Membuat Room Code..." : "Buat Kode Sesi Baru"}
            </button>
          </form>
        )}

        {/* Kolom Kanan: Tampilan Layar Proyektor & Live Lobby */}
        <div
          className={`bmkg-card ${
            projectorMode ? "p-8" : "lg:col-span-7 p-6"
          } space-y-5`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-bmkg-brown bg-bmkg-sky px-3.5 py-1 text-xs font-bold text-[#28557A]">
              <Monitor className="h-3.5 w-3.5" /> Tampilan Layar Proyektor
            </span>
            <span className="text-xs font-semibold text-bmkg-muted">
              Akses lewat Browser Web atau Aplikasi Android BMKG Edu
            </span>
          </div>

          {activeSession ? (
            <>
              {/* Panel Proyektor QR & Room Code */}
              <div className="rounded-3xl border-2 border-bmkg-brown bg-bmkg-green-soft/85 p-6">
                <div className="flex flex-col sm:flex-row items-center justify-around gap-6">
                  <div className="flex flex-col items-center">
                    <div className="rounded-3xl border-2 border-bmkg-brown bg-white p-4">
                      <QRCodeSVG
                        value={joinUrl}
                        size={projectorMode ? 210 : 156}
                        fgColor="#5C4B3B"
                        bgColor="#FFFFFF"
                      />
                    </div>
                    <p className="mt-2 text-xs font-bold">
                      Pindai QR untuk Gabung
                    </p>
                  </div>

                  <div className="text-center sm:text-left space-y-3">
                    <div>
                      <p className="text-xs font-bold text-bmkg-muted">
                        Kode Sesi (Room Code)
                      </p>
                      <div className="mt-1 inline-block rounded-2xl border-2 border-bmkg-brown bg-bmkg-cream px-7 py-2.5 font-display text-4xl sm:text-5xl font-bold tracking-widest">
                        {formatRoomCodeDisplay(activeSession.room_code)}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs text-bmkg-muted">
                        Peserta tanpa aplikasi dapat membuka:
                      </p>
                      <button
                        type="button"
                        onClick={handleCopyUrl}
                        className="mt-1 inline-flex items-center gap-2 rounded-full border border-bmkg-brown bg-bmkg-cream px-3.5 py-1 text-xs font-bold hover:bg-bmkg-butter"
                      >
                        <span>
                          {origin.replace(/^https?:\/\//, "")}/?code=
                          {activeSession.room_code}
                        </span>
                        {copied ? (
                          <Check className="h-3.5 w-3.5 text-[#3E6E35]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs font-bold">
                      <span className="rounded-full border border-bmkg-brown bg-bmkg-cream px-3 py-0.5">
                        {activeSession.nama_instansi_sekolah}
                      </span>
                      <span className="rounded-full border border-bmkg-brown bg-bmkg-butter px-3 py-0.5 uppercase">
                        Status: {activeSession.status_sesi}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Ruang Tunggu Peserta */}
              <div className="rounded-2xl border-2 border-bmkg-brown bg-bmkg-peach/50 p-4">
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                  <span className="flex items-center gap-1.5">
                    <Users className="h-4 w-4 text-[#3E6E35]" /> Ruang Tunggu
                    Peserta
                  </span>
                  <span className="text-bmkg-muted">
                    {pesertaList.length} Bergabung · {webCount} Web ·{" "}
                    {androidCount} Android
                  </span>
                </div>
                {pesertaList.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-bmkg-brown/40 bg-bmkg-cream/70 px-3.5 py-3 text-center text-xs text-bmkg-muted">
                    Belum ada peserta yang bergabung. Tampilkan Kode Sesi atau QR
                    Code di atas agar siswa dapat masuk ke Ruang Tunggu.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {pesertaList.map((p, idx) => (
                      <span
                        key={`${p.nama}-${idx}`}
                        className="rounded-full border border-bmkg-brown bg-bmkg-cream px-3 py-1 text-xs font-semibold"
                      >
                        {p.nama} (
                        {p.platform === "mobile_android" ? "Android" : "Web"})
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Kontrol Sesi */}
              <div className="flex flex-wrap gap-2.5">
                {activeSession.status_sesi !== "berlangsung" ? (
                  <button
                    type="button"
                    onClick={() => void handleChangeStatus("berlangsung")}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border-2 border-bmkg-brown bg-bmkg-green py-3 font-display text-base font-semibold hover:brightness-95"
                  >
                    <Play className="h-4 w-4 fill-current" /> Mulai Sesi Kuis
                    Sekarang
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleChangeStatus("selesai")}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border-2 border-bmkg-brown bg-[#FDECEB] py-3 font-display text-base font-semibold text-[#A52924] hover:brightness-95"
                  >
                    <Square className="h-4 w-4 fill-current" /> Akhiri Sesi &amp;
                    Rekap Skor
                  </button>
                )}
              </div>

              {/* Live Leaderboard hanya tampil SETELAH sesi dimulai (berlangsung / selesai) */}
              {activeSession.status_sesi !== "menunggu" && (
                <div className="rounded-2xl border-2 border-bmkg-brown bg-white p-4">
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="font-display text-sm font-bold flex items-center gap-1.5">
                      <BarChart3 className="h-4 w-4" />{" "}
                      {activeSession.status_sesi === "selesai"
                        ? "Rekap Peringkat Akhir Sesi "
                        : "Live Leaderboard Sesi "}
                      {formatRoomCodeDisplay(activeSession.room_code)}
                    </span>
                    <span className="text-xs text-bmkg-muted">
                      Auto-sync lintas Web &amp; Android
                    </span>
                  </div>
                  {leaderboard.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-bmkg-brown/35 bg-bmkg-soft/60 px-3.5 py-3 text-center text-xs text-bmkg-muted">
                      Sesi sudah dimulai. Peringkat langsung akan tampil di sini
                      begitu peserta mulai mengirim jawaban.
                    </p>
                  ) : (
                    <div className="grid gap-2 sm:grid-cols-3">
                      {leaderboard.slice(0, 6).map((row, idx) => (
                        <div
                          key={`${row.nama_peserta}-${idx}`}
                          className={`rounded-xl border border-bmkg-brown px-3 py-2 text-xs ${
                            idx === 0
                              ? "bg-bmkg-butter"
                              : idx === 1
                                ? "bg-bmkg-green-soft"
                                : "bg-bmkg-peach/60"
                          }`}
                        >
                          <div className="font-bold">
                            #{idx + 1} {row.nama_peserta}
                          </div>
                          <div className="mt-0.5 flex items-center justify-between text-bmkg-muted">
                            <span>
                              {row.platform_akses === "mobile_android"
                                ? "Android"
                                : "Web"}
                            </span>
                            <span className="font-display text-sm font-bold text-bmkg-brown">
                              {row.total_skor}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-bmkg-muted">
              Buat sesi baru di sebelah kiri untuk menampilkan proyektor QR.
            </p>
          )}
        </div>
      </div>

      {/* Daftar Sesi Aktif / Sebelumnya */}
      {!projectorMode && sessions.length > 0 && (
        <div className="bmkg-card p-5">
          <h3 className="mb-3 font-display text-base font-bold">
            Daftar Sesi Kunjungan Aktif &amp; Terbaru
          </h3>
          <div className="flex flex-wrap gap-2.5">
            {sessions.slice(0, 6).map((s) => {
              const selected = activeSession?.id === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveSession(s)}
                  className={`rounded-2xl border-2 px-4 py-2 text-left text-xs transition ${
                    selected
                      ? "border-bmkg-brown bg-bmkg-green-soft font-bold"
                      : "border-bmkg-brown/40 bg-bmkg-cream hover:bg-bmkg-soft"
                  }`}
                >
                  <div className="font-display text-sm font-bold">
                    {formatRoomCodeDisplay(s.room_code)} ·{" "}
                    {s.nama_instansi_sekolah}
                  </div>
                  <div className="text-bmkg-muted">
                    {s.jenjang} · {s.jenis_kegiatan} · {s.status_sesi}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default function SesiKuisPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center font-display text-lg">
          Memuat Host Lobby Sesi Kuis...
        </div>
      }
    >
      <SesiKuisContent />
    </Suspense>
  );
}
