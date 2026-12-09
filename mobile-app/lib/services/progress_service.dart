import 'dart:convert';
import 'dart:math';
import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../core/config/supabase_config.dart';
import '../models/app_user.dart';

/// Penyimpanan state lokal (offline-first) & sinkronisasi telemetri eksplorasi anonim
class ProgressService extends ChangeNotifier {
  static const int totalInstruments = 7;

  static const _kExploredIds = 'bmkg_explored_ids';
  static const _kBadges = 'bmkg_unlocked_badges';
  static const _kAutoAudio = 'bmkg_auto_audio';
  static const _kSoundEnabled = 'bmkg_sound_enabled';
  static const _kPoints = 'bmkg_total_points';
  static const _kQuizCount = 'bmkg_quiz_count';
  static const _kLastQuizSummary = 'bmkg_last_quiz_summary';
  static const _kDeviceHash = 'bmkg_device_hash';
  static const _kUserJson = 'bmkg_user_json';

  SharedPreferences? _prefs;
  AppUser? _currentUser;
  final Set<String> _exploredIds = <String>{};
  final Map<String, String> _unlockedBadges = <String, String>{};
  bool _autoAudioGuide = false;
  bool _soundEnabled = true;
  int _totalPoints = 0;
  int _quizSessionsCount = 0;
  String _lastQuizSummary = 'Belum ada riwayat kuis';
  String _deviceHash = '';

  AppUser? get currentUser => _currentUser;
  Set<String> get exploredIds => Set.unmodifiable(_exploredIds);
  Map<String, String> get unlockedBadges => Map.unmodifiable(_unlockedBadges);
  bool get autoAudioGuide => _autoAudioGuide;
  bool get soundEnabled => _soundEnabled;
  int get totalPoints => _totalPoints;
  int get quizSessionsCount => _quizSessionsCount;
  String get lastQuizSummary => _lastQuizSummary;
  int get exploredCount => _exploredIds.length;
  double get explorationProgress =>
      (_exploredIds.length / totalInstruments).clamp(0.0, 1.0);
  bool get isJuniorObserverUnlocked => _exploredIds.length >= totalInstruments;

  Future<void> init() async {
    _prefs = await SharedPreferences.getInstance();

    final savedIds = _prefs?.getStringList(_kExploredIds) ?? <String>[];
    _exploredIds
      ..clear()
      ..addAll(savedIds);

    final badgeJson = _prefs?.getString(_kBadges);
    if (badgeJson != null && badgeJson.isNotEmpty) {
      try {
        final map = jsonDecode(badgeJson) as Map<String, dynamic>;
        _unlockedBadges
          ..clear()
          ..addAll(map.map((k, v) => MapEntry(k, v.toString())));
      } catch (_) {}
    }

    _autoAudioGuide = _prefs?.getBool(_kAutoAudio) ?? false;
    _soundEnabled = _prefs?.getBool(_kSoundEnabled) ?? true;
    _totalPoints = _prefs?.getInt(_kPoints) ?? 0;
    _quizSessionsCount = _prefs?.getInt(_kQuizCount) ?? 0;
    _lastQuizSummary =
        _prefs?.getString(_kLastQuizSummary) ?? 'Belum ada riwayat kuis';

    _deviceHash = _prefs?.getString(_kDeviceHash) ?? '';
    if (_deviceHash.isEmpty) {
      final rnd = Random();
      final token = List.generate(
        16,
        (_) => rnd.nextInt(16).toRadixString(16),
      ).join();
      _deviceHash = 'dev_waml_$token';
      await _prefs?.setString(_kDeviceHash, _deviceHash);
    }

    final savedUser = _prefs?.getString(_kUserJson);
    if (savedUser != null && savedUser.isNotEmpty) {
      try {
        final u = jsonDecode(savedUser) as Map<String, dynamic>;
        _currentUser = AppUser(
          displayName: u['displayName'] as String,
          identifier: u['identifier'] as String,
          role: UserRole.values[u['role'] as int],
          schoolName: (u['schoolName'] as String?) ?? 'SMA Negeri 1 Palu',
          educationLevel: (u['educationLevel'] as String?) ?? 'SMA',
        );
      } catch (_) {}
    }

    notifyListeners();
  }

  Future<void> signIn(AppUser user) async {
    _currentUser = user;
    await _persistUser();
    notifyListeners();
  }

  Future<void> updateSchoolInfo({
    required String schoolName,
    required String educationLevel,
  }) async {
    if (_currentUser == null) return;
    _currentUser = _currentUser!.copyWith(
      schoolName: schoolName,
      educationLevel: educationLevel,
    );
    await _persistUser();
    notifyListeners();
  }

  Future<void> signOut() async {
    _currentUser = null;
    await _prefs?.remove(_kUserJson);
    notifyListeners();
  }

  Future<void> toggleAutoAudioGuide(bool value) async {
    _autoAudioGuide = value;
    await _prefs?.setBool(_kAutoAudio, value);
    notifyListeners();
  }

  Future<void> toggleSound() async {
    _soundEnabled = !_soundEnabled;
    await _prefs?.setBool(_kSoundEnabled, _soundEnabled);
    notifyListeners();
  }

  /// Menandai instrumen telah dieksplorasi.
  /// Mengembalikan `true` tepat saat alat ke-7 selesai (memicu pop-up Junior Observer).
  Future<bool> markInstrumentExplored(
    String instrumentId, {
    String metodeAkses = 'virtual_game',
  }) async {
    final wasCompleted = isJuniorObserverUnlocked;
    final added = _exploredIds.add(instrumentId);

    if (added) {
      _totalPoints += 50;
      await _prefs?.setStringList(_kExploredIds, _exploredIds.toList());
      await _prefs?.setInt(_kPoints, _totalPoints);
    }

    if (_exploredIds.isNotEmpty) {
      await _unlockBadgeInternal('penjelajah_pemula');
    }
    if (instrumentId == 'anemometer') {
      await _unlockBadgeInternal('pawang_angin');
    }
    if (metodeAkses == 'scan_qr') {
      await _unlockBadgeInternal('pemindai_lokasi');
    }

    final justCompletedAll = !wasCompleted && isJuniorObserverUnlocked;
    if (justCompletedAll) {
      _totalPoints += 250;
      await _prefs?.setInt(_kPoints, _totalPoints);
      await _unlockBadgeInternal('junior_observer');
    }

    notifyListeners();
    _sendExplorationTelemetry(
      instrumentId: instrumentId,
      metodeAkses: metodeAkses,
      completedAll: isJuniorObserverUnlocked,
    );

    return justCompletedAll;
  }

  Future<void> recordAudioGuidePlayed() async {
    await _unlockBadgeInternal('pendengar_setia');
    notifyListeners();
  }

  Future<void> recordQrScanUsed() async {
    await _unlockBadgeInternal('pemindai_lokasi');
    notifyListeners();
  }

  Future<void> recordWeatherSimCompleted({
    required int correctCount,
    required int totalCount,
  }) async {
    _totalPoints += correctCount * 60;
    await _prefs?.setInt(_kPoints, _totalPoints);
    if (correctCount >= 3) {
      await _unlockBadgeInternal('siaga_teluk_palu');
    }
    notifyListeners();
  }

  Future<void> recordQuizCompleted({
    required String quizTitle,
    required int earnedPoints,
    required int percentScore,
  }) async {
    _totalPoints += earnedPoints;
    _quizSessionsCount += 1;
    _lastQuizSummary = '$quizTitle · Skor $percentScore%';
    await _prefs?.setInt(_kPoints, _totalPoints);
    await _prefs?.setInt(_kQuizCount, _quizSessionsCount);
    await _prefs?.setString(_kLastQuizSummary, _lastQuizSummary);
    notifyListeners();
  }

  Future<void> _unlockBadgeInternal(String badgeId) async {
    if (_unlockedBadges.containsKey(badgeId)) return;
    _unlockedBadges[badgeId] = _formattedToday();
    await _prefs?.setString(_kBadges, jsonEncode(_unlockedBadges));
  }

  Future<void> _persistUser() async {
    if (_currentUser == null) return;
    await _prefs?.setString(
      _kUserJson,
      jsonEncode({
        'displayName': _currentUser!.displayName,
        'identifier': _currentUser!.identifier,
        'role': _currentUser!.role.index,
        'schoolName': _currentUser!.schoolName,
        'educationLevel': _currentUser!.educationLevel,
      }),
    );
  }

  Future<void> _sendExplorationTelemetry({
    required String instrumentId,
    required String metodeAkses,
    required bool completedAll,
  }) async {
    final client = SupabaseConfig.clientOrNull;
    if (client == null) return;
    try {
      await client.from('log_eksplorasi_mobile').insert({
        'device_hash': _deviceHash,
        'kode_alat': instrumentId,
        'metode_akses': metodeAkses,
        'is_completed_all': completedAll,
      });
    } catch (e) {
      debugPrint('Telemetry offline skipped: $e');
    }
  }

  String _formattedToday() {
    const months = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'Mei',
      'Jun',
      'Jul',
      'Agu',
      'Sep',
      'Okt',
      'Nov',
      'Des',
    ];
    final now = DateTime.now();
    return '${now.day} ${months[now.month - 1]} ${now.year}';
  }
}
