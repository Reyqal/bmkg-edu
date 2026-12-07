class QuizSession {
  final String id;
  final String roomCode;
  final String paketId;
  final String namaInstansi;
  final String jenjang;
  final String jenisKegiatan;
  final String statusSesi;
  final String judulPaket;
  final bool isDemoOffline;

  const QuizSession({
    required this.id,
    required this.roomCode,
    required this.paketId,
    required this.namaInstansi,
    required this.jenjang,
    required this.jenisKegiatan,
    required this.statusSesi,
    required this.judulPaket,
    this.isDemoOffline = false,
  });
}

class QuizQuestion {
  final String id;
  final String kategoriTopik;
  final String? kodeAlatTerkait;
  final String pertanyaan;
  final String opsiA;
  final String opsiB;
  final String opsiC;
  final String opsiD;
  final String jawabanBenar;
  final String penjelasanEdukasi;

  const QuizQuestion({
    required this.id,
    required this.kategoriTopik,
    this.kodeAlatTerkait,
    required this.pertanyaan,
    required this.opsiA,
    required this.opsiB,
    required this.opsiC,
    required this.opsiD,
    required this.jawabanBenar,
    required this.penjelasanEdukasi,
  });

  factory QuizQuestion.fromMap(Map<String, dynamic> map) {
    return QuizQuestion(
      id: map['id'] as String,
      kategoriTopik: (map['kategori_topik'] as String?) ?? 'Cuaca Lokal',
      kodeAlatTerkait: map['kode_alat_terkait'] as String?,
      pertanyaan: map['pertanyaan'] as String,
      opsiA: map['opsi_a'] as String,
      opsiB: map['opsi_b'] as String,
      opsiC: map['opsi_c'] as String,
      opsiD: map['opsi_d'] as String,
      jawabanBenar: (map['jawaban_benar'] as String).toUpperCase(),
      penjelasanEdukasi: (map['penjelasan_edukasi'] as String?) ?? '',
    );
  }
}

class LeaderboardEntry {
  final String namaPeserta;
  final int totalSkor;
  final int jumlahBenar;
  final bool isCurrentUser;

  const LeaderboardEntry({
    required this.namaPeserta,
    required this.totalSkor,
    required this.jumlahBenar,
    this.isCurrentUser = false,
  });
}
