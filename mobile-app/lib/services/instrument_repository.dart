import 'dart:convert';
import 'package:flutter/services.dart';
import '../models/instrument.dart';

class InstrumentRepository {
  InstrumentRepository._();

  static final InstrumentRepository instance = InstrumentRepository._();

  List<Instrument>? _cache;
  String _backgroundPath = 'assets/images/sprites/bg_taman_kosong.png';
  String _stationName = 'Stasiun Meteorologi Kelas I Mutiara SIS Al-Jufri Palu';

  String get backgroundPath => _backgroundPath;
  String get stationName => _stationName;

  Future<List<Instrument>> loadInstruments() async {
    if (_cache != null) return _cache!;

    final raw = await rootBundle.loadString('assets/data/instruments.json');
    final decoded = jsonDecode(raw) as Map<String, dynamic>;

    final station = decoded['station'] as Map<String, dynamic>?;
    if (station != null) {
      _backgroundPath =
          (station['background_path'] as String?) ?? _backgroundPath;
      _stationName = (station['nama_stasiun'] as String?) ?? _stationName;
    }

    final list =
        (decoded['instruments'] as List<dynamic>)
            .map((e) => Instrument.fromJson(e as Map<String, dynamic>))
            .toList()
          ..sort((a, b) => a.urutan.compareTo(b.urutan));

    _cache = list;
    return list;
  }

  Future<Instrument?> findByQrCode(String rawCode) async {
    final normalized = rawCode.trim().toUpperCase();
    final items = await loadInstruments();
    for (final item in items) {
      if (item.kodeQr.toUpperCase() == normalized ||
          item.id.toUpperCase() == normalized) {
        return item;
      }
    }
    return null;
  }
}
