import 'dart:async';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter_tts/flutter_tts.dart';

/// Layanan Audio Guide BMKG Edu:
/// Memutar rekaman MP3 suara neural Bahasa Indonesia yang natural & bersemangat
/// secara 100% offline lewat Android MediaPlayer (`assets/audio/<key>.mp3`),
/// dengan fallback FlutterTts bila platform non-Android.
/// Hanya berbunyi saat tombol speaker diklik (tidak pernah auto-play).
class AudioGuideService {
  AudioGuideService._();

  static final AudioGuideService instance = AudioGuideService._();

  static const MethodChannel _channel = MethodChannel('bmkg_edu/audio');
  final FlutterTts _tts = FlutterTts();
  final ValueNotifier<String?> speakingKey = ValueNotifier<String?>(null);

  bool _channelInitialized = false;
  bool _ttsInitialized = false;
  int _sessionId = 0;

  void _ensureChannelInit() {
    if (_channelInitialized) return;
    _channel.setMethodCallHandler((call) async {
      if (call.method == 'onComplete') {
        speakingKey.value = null;
      }
    });
    _channelInitialized = true;
  }

  Future<void> _ensureTtsInit() async {
    if (_ttsInitialized) return;
    try {
      await _tts.setLanguage('id-ID');
      await _tts.setVolume(1.0);
      await _tts.setPitch(1.15);
      await _tts.setSpeechRate(0.54);
      _tts.setCompletionHandler(() => speakingKey.value = null);
      _tts.setCancelHandler(() => speakingKey.value = null);
      _tts.setErrorHandler((_) => speakingKey.value = null);
      _ttsInitialized = true;
    } catch (e) {
      debugPrint('TTS fallback init failed: $e');
    }
  }

  Future<void> toggleSpeak({required String key, required String text}) async {
    if (speakingKey.value == key) {
      await stop();
      return;
    }
    await speak(key: key, text: text);
  }

  Future<void> speak({required String key, required String text}) async {
    _ensureChannelInit();
    final currentSession = ++_sessionId;

    await _stopEnginesOnly();
    speakingKey.value = key;

    // 1. Utama: Putar rekaman MP3 suara neural natural (100% offline via Android MediaPlayer)
    try {
      await _channel.invokeMethod<bool>('playAsset', {
        'path': 'assets/audio/$key.mp3',
      });
      return;
    } catch (e) {
      debugPrint('Native MP3 playAsset fallback ke TTS: $e');
    }

    // 2. Fallback: FlutterTts untuk platform non-Android
    if (_sessionId != currentSession) return;
    await _ensureTtsInit();
    try {
      await _tts.speak(text);
    } catch (e) {
      debugPrint('TTS fallback speak error: $e');
      if (_sessionId == currentSession) {
        speakingKey.value = null;
      }
    }
  }

  Future<void> _stopEnginesOnly() async {
    try {
      await _channel.invokeMethod<bool>('stop');
    } catch (_) {}
    try {
      await _tts.stop();
    } catch (_) {}
  }

  Future<void> stop() async {
    _sessionId++;
    await _stopEnginesOnly();
    speakingKey.value = null;
  }
}
