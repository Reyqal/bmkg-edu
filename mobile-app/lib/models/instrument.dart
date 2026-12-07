class InstrumentStep {
  final int nomor;
  final String judul;
  final String penjelasan;
  final double pinX;
  final double pinY;

  const InstrumentStep({
    required this.nomor,
    required this.judul,
    required this.penjelasan,
    required this.pinX,
    required this.pinY,
  });

  factory InstrumentStep.fromJson(Map<String, dynamic> json) {
    return InstrumentStep(
      nomor: json['nomor'] as int,
      judul: json['judul'] as String,
      penjelasan: json['penjelasan'] as String,
      pinX: (json['pin_x'] as num).toDouble(),
      pinY: (json['pin_y'] as num).toDouble(),
    );
  }
}

class Instrument {
  final String id;
  final int urutan;
  final String kodeQr;
  final String namaAlat;
  final String namaInternasional;
  final String parameterUkur;
  final String satuan;
  final String deskripsi;
  final List<InstrumentStep> langkahCaraKerja;
  final String faktaLokal;
  final String narasiAudio;
  final double koordinatX;
  final double koordinatY;
  final double widthRatio;
  final bool isAnimated;
  final String? spritePath;
  final String diagramCaraKerjaPath;

  const Instrument({
    required this.id,
    required this.urutan,
    required this.kodeQr,
    required this.namaAlat,
    required this.namaInternasional,
    required this.parameterUkur,
    required this.satuan,
    required this.deskripsi,
    required this.langkahCaraKerja,
    required this.faktaLokal,
    required this.narasiAudio,
    required this.koordinatX,
    required this.koordinatY,
    required this.widthRatio,
    required this.isAnimated,
    required this.spritePath,
    required this.diagramCaraKerjaPath,
  });

  factory Instrument.fromJson(Map<String, dynamic> json) {
    return Instrument(
      id: json['id'] as String,
      urutan: json['urutan'] as int,
      kodeQr: json['kode_qr'] as String,
      namaAlat: json['nama_alat'] as String,
      namaInternasional: json['nama_internasional'] as String,
      parameterUkur: json['parameter_ukur'] as String,
      satuan: json['satuan'] as String,
      deskripsi: json['deskripsi'] as String,
      langkahCaraKerja: (json['langkah_cara_kerja'] as List<dynamic>)
          .map((e) => InstrumentStep.fromJson(e as Map<String, dynamic>))
          .toList(),
      faktaLokal: json['fakta_lokal'] as String,
      narasiAudio: json['narasi_audio'] as String,
      koordinatX: (json['koordinat_x'] as num).toDouble(),
      koordinatY: (json['koordinat_y'] as num).toDouble(),
      widthRatio: (json['width_ratio'] as num).toDouble(),
      isAnimated: json['is_animated'] as bool? ?? false,
      spritePath: json['sprite_path'] as String?,
      diagramCaraKerjaPath: json['diagram_cara_kerja_path'] as String,
    );
  }
}
