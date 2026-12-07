import 'package:flutter/foundation.dart';
import '../core/config/supabase_config.dart';
import '../models/quiz_models.dart';

class QuizJoinResult {
  final QuizSession session;
  final List<QuizQuestion> questions;

  const QuizJoinResult({required this.session, required this.questions});
}

/// Layanan Sesi Kuis Kelas Real-Time (Supabase) dengan fallback demo offline
class QuizService {
  QuizService._();

  static final QuizService instance = QuizService._();

  static String normalizeRoomCode(String raw) {
    return raw.trim().toUpperCase().replaceAll(RegExp(r'[^A-Z0-9]'), '');
  }

  /// Memvalidasi Room Code dari Supabase atau demo kode lokal (PLU204 / PALU01)
  Future<QuizJoinResult?> joinByRoomCode(String rawCode) async {
    final code = normalizeRoomCode(rawCode);
    if (code.length < 4) return null;

    final client = SupabaseConfig.clientOrNull;
    if (client != null) {
      try {
        final sessionRow = await client
            .from('sesi_kunjungan')
            .select(
              'id, room_code, paket_id, nama_instansi_sekolah, jenjang, jenis_kegiatan, status_sesi, paket_soal(judul_paket)',
            )
            .eq('room_code', code)
            .maybeSingle();

        if (sessionRow != null) {
          final paketMap = sessionRow['paket_soal'] as Map<String, dynamic>?;
          final session = QuizSession(
            id: sessionRow['id'] as String,
            roomCode: sessionRow['room_code'] as String,
            paketId: sessionRow['paket_id'] as String,
            namaInstansi: sessionRow['nama_instansi_sekolah'] as String,
            jenjang: sessionRow['jenjang'] as String,
            jenisKegiatan: sessionRow['jenis_kegiatan'] as String,
            statusSesi: sessionRow['status_sesi'] as String,
            judulPaket:
                (paketMap?['judul_paket'] as String?) ?? 'Kuis BMKG Edu',
          );

          final soalRows = await client
              .from('bank_soal')
              .select(
                'id, kategori_topik, kode_alat_terkait, pertanyaan, opsi_a, opsi_b, opsi_c, opsi_d, jawaban_benar, penjelasan_edukasi',
              )
              .eq('paket_id', session.paketId)
              .order('urutan', ascending: true);

          final questions = (soalRows as List<dynamic>)
              .map((row) => QuizQuestion.fromMap(row as Map<String, dynamic>))
              .toList();

          if (questions.isNotEmpty) {
            return QuizJoinResult(session: session, questions: questions);
          }
        }
      } catch (e) {
        debugPrint('Supabase joinByRoomCode fallback: $e');
      }
    }

    // Fallback lokal agar demo kode PLU204 / PALU01 / kode 6 karakter tetap berjalan
    if (code == 'PLU204' || code == 'PALU01' || code == 'BMKG01') {
      return QuizJoinResult(
        session: QuizSession(
          id: 'demo-$code',
          roomCode: code,
          paketId: 'demo-paket-1',
          namaInstansi: code == 'PALU01' ? 'SMAN 2 Palu' : 'SMAN 1 Palu',
          jenjang: 'SMA',
          jenisKegiatan: 'Goes to School',
          statusSesi: 'berlangsung',
          judulPaket: 'Taman Alat & Windshear Lembah Palu',
          isDemoOffline: true,
        ),
        questions: _demoQuestions,
      );
    }

    return null;
  }

  Future<void> submitAnswer({
    required QuizSession session,
    required String namaPeserta,
    required QuizQuestion question,
    required String jawabanDipilih,
    required bool isCorrect,
    required int waktuJawabDetik,
  }) async {
    if (session.isDemoOffline) return;
    final client = SupabaseConfig.clientOrNull;
    if (client == null) return;

    try {
      await client.from('log_jawaban_kuis').upsert({
        'sesi_id': session.id,
        'nama_peserta': namaPeserta,
        'platform_akses': 'mobile_android',
        'soal_id': question.id,
        'jawaban_dipilih': jawabanDipilih,
        'is_correct': isCorrect,
        'waktu_jawab_detik': waktuJawabDetik,
      }, onConflict: 'sesi_id,nama_peserta,soal_id');
    } catch (e) {
      debugPrint('Submit answer error: $e');
    }
  }

  Future<void> submitSatisfactionRating({
    required QuizSession session,
    required String namaPeserta,
    required int rating,
    String? komentar,
  }) async {
    if (session.isDemoOffline) return;
    final client = SupabaseConfig.clientOrNull;
    if (client == null) return;

    try {
      await client.from('log_survei_kepuasan').upsert({
        'sesi_id': session.id,
        'nama_peserta': namaPeserta,
        'platform_akses': 'mobile_android',
        'rating_kepuasan': rating,
        'komentar': komentar,
      }, onConflict: 'sesi_id,nama_peserta');
    } catch (e) {
      debugPrint('Submit rating error: $e');
    }
  }

  Future<List<LeaderboardEntry>> fetchLeaderboard({
    required QuizSession session,
    required String currentUserName,
    required int localScore,
    required int localCorrect,
  }) async {
    if (!session.isDemoOffline) {
      final client = SupabaseConfig.clientOrNull;
      if (client != null) {
        try {
          final rows = await client
              .from('log_jawaban_kuis')
              .select('nama_peserta, is_correct, waktu_jawab_detik')
              .eq('sesi_id', session.id);

          final scoreMap = <String, int>{};
          final correctMap = <String, int>{};

          for (final item in rows as List<dynamic>) {
            final row = item as Map<String, dynamic>;
            final name = row['nama_peserta'] as String;
            final ok = row['is_correct'] as bool? ?? false;
            final sec = (row['waktu_jawab_detik'] as num?)?.toInt() ?? 20;
            final speedBonus = ok ? (20 - sec).clamp(0, 15) * 5 : 0;
            scoreMap[name] =
                (scoreMap[name] ?? 0) + (ok ? 200 + speedBonus : 0);
            correctMap[name] = (correctMap[name] ?? 0) + (ok ? 1 : 0);
          }

          if (scoreMap.isNotEmpty) {
            final entries =
                scoreMap.entries
                    .map(
                      (e) => LeaderboardEntry(
                        namaPeserta: e.key,
                        totalSkor: e.value,
                        jumlahBenar: correctMap[e.key] ?? 0,
                        isCurrentUser:
                            e.key.toLowerCase() ==
                            currentUserName.toLowerCase(),
                      ),
                    )
                    .toList()
                  ..sort((a, b) => b.totalSkor.compareTo(a.totalSkor));
            return entries.take(5).toList();
          }
        } catch (e) {
          debugPrint('Fetch leaderboard error: $e');
        }
      }
    }

    // Fallback papan peringkat dinamis untuk mode demo offline
    final demo = <LeaderboardEntry>[
      const LeaderboardEntry(
        namaPeserta: 'Rara',
        totalSkor: 850,
        jumlahBenar: 4,
      ),
      LeaderboardEntry(
        namaPeserta: currentUserName,
        totalSkor: localScore,
        jumlahBenar: localCorrect,
        isCurrentUser: true,
      ),
      const LeaderboardEntry(
        namaPeserta: 'Nisa',
        totalSkor: 620,
        jumlahBenar: 3,
      ),
      const LeaderboardEntry(
        namaPeserta: 'Fajar',
        totalSkor: 440,
        jumlahBenar: 2,
      ),
    ]..sort((a, b) => b.totalSkor.compareTo(a.totalSkor));

    return demo.take(3).toList();
  }

  static const List<QuizQuestion> _demoQuestions = [
    QuizQuestion(
      id: 'demo-q1',
      kategoriTopik: 'Studi Kasus Cuaca Lokal',
      kodeAlatTerkait: 'anemometer',
      pertanyaan:
          'Anemometer di Bandara Mutiara Palu mencatat perubahan angin mendadak saat pesawat mendarat. Fenomena apa yang terjadi?',
      opsiA: 'Windshear (Geser Angin)',
      opsiB: 'Gelombang Pasang Teluk',
      opsiC: 'Hujan Es Lokal',
      opsiD: 'Kabut Radiasi Pagi',
      jawabanBenar: 'A',
      penjelasanEdukasi:
          'Windshear adalah perubahan arah atau kecepatan angin secara mendadak dalam ruang sempit yang wajib diwaspadai pilot di Lembah Palu.',
    ),
    QuizQuestion(
      id: 'demo-q2',
      kategoriTopik: 'Instrumen Taman Alat',
      kodeAlatTerkait: 'sangkar_meteorologi',
      pertanyaan:
          'Mengapa Sangkar Meteorologi (Stevenson Screen) selalu dicat berwarna putih dan memiliki dinding berkisi-kisi?',
      opsiA: 'Agar terlihat menarik untuk difoto pengunjung',
      opsiB:
          'Memantulkan panas matahari sekaligus mengalirkan udara bebas ke sensor suhu',
      opsiC: 'Menampung air hujan agar tidak mengalir ke rumput',
      opsiD: 'Mempercepat putaran mangkuk pengukur angin',
      jawabanBenar: 'B',
      penjelasanEdukasi:
          'Cat putih memantulkan radiasi matahari dan kisi-kisi (jalusi) menjaga sirkulasi udara alami agar pembacaan suhu dan kelembapan akurat.',
    ),
    QuizQuestion(
      id: 'demo-q3',
      kategoriTopik: 'Instrumen Taman Alat',
      kodeAlatTerkait: 'campbell_stokes',
      pertanyaan:
          'Bagaimana cara kerja bola kaca Campbell-Stokes dalam mengukur lama penyinaran matahari?',
      opsiA: 'Menampung tetesan hujan di dalam bola kaca',
      opsiB:
          'Memfokuskan sinar matahari hingga membakar jejak pada kertas pias berskala jam',
      opsiC: 'Berputar 360 derajat mengikuti arah angin laut',
      opsiD: 'Mengukur getaran tanah akibat gempa bumi',
      jawabanBenar: 'B',
      penjelasanEdukasi:
          'Bola kaca pejal bekerja seperti lensa pembesar yang memfokuskan cahaya matahari untuk membakar kartu pias sepanjang matahari bersinar cerah.',
    ),
    QuizQuestion(
      id: 'demo-q4',
      kategoriTopik: 'Instrumen Taman Alat',
      kodeAlatTerkait: 'penangkar_hujan_obs',
      pertanyaan:
          'Jika Penangkar Hujan OBS mencatat curah hujan 1 mm, berapakah volume air hujan pada luas lahan datar 1 meter persegi?',
      opsiA: '1 liter air',
      opsiB: '100 liter air',
      opsiC: '1 mililiter air',
      opsiD: '10 ember besar',
      jawabanBenar: 'A',
      penjelasanEdukasi:
          'Tinggi air 1 mm di atas bidang datar seluas 1 m² setara tepat dengan volume 1 liter air hujan.',
    ),
    QuizQuestion(
      id: 'demo-q5',
      kategoriTopik: 'Cuaca Maritim',
      kodeAlatTerkait: 'gedung_operasional_radar',
      pertanyaan:
          'Apa langkah mitigasi paling tepat bagi nelayan perahu kecil saat BMKG merilis peringatan gelombang > 2 meter di Teluk Palu?',
      opsiA: 'Tetap melaut jauh ke tengah perairan',
      opsiB: 'Menunda melaut sampai kondisi cuaca maritim kembali aman',
      opsiC: 'Mematikan radio komunikasi agar hemat baterai',
      opsiD: 'Melepas jaket pelampung di dalam perahu',
      jawabanBenar: 'B',
      penjelasanEdukasi:
          'Menunda pelayaran saat peringatan dini gelombang tinggi berlaku adalah langkah utama menjaga keselamatan nelayan.',
    ),
  ];
}
