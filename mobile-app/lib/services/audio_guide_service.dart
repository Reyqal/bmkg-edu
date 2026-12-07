import 'package:flutter/foundation.dart';
import 'package:flutter_tts/flutter_tts.dart';

/// Layanan Audio Guide Text-to-Speech Bahasa Indonesia (id-ID)
class AudioGuideService {
  AudioGuideService._();

  static final AudioGuideService instance = AudioGuideService._();

  final FlutterTts _tts = FlutterTts();
  final ValueNotifier<String?> speakingKey = ValueNotifier<String?>(null);
  bool _initialized = false;

  Future<void> _ensureInit() async {
    if (_initialized) return;
    try {
      await _tts.setLanguage('id-ID');
      await _tts.setSpeechRate(0.48);
      await _tts.setPitch(1.02);
      await _tts.setVolume(1.0);

      _tts.setCompletionHandler(() {
        speakingKey.value = null;
      });
      _tts.setCancelHandler(() {
        speakingKey.value = null;
      });
      _tts.setErrorHandler((msg) {
        debugPrint('TTS error: $msg');
        speakingKey.value = null;
      });
      _initialized = true;
    } catch (e) {
      debugPrint('TTS init failed: $e');
    }
  }

  Future<void> toggleSpeak({required String key, required String text}) async {
    await _ensureInit();
    if (speakingKey.value == key) {
      await stop();
      return;
    }
    await speak(key: key, text: text);
  }

  Future<void> speak({required String key, required String text}) async {
    await _ensureInit();
    try {
      await _tts.stop();
      speakingKey.value = key;
      await _tts.speak(text);
    } catch (e) {
      debugPrint('TTS speak error: $e');
      speakingKey.value = null;
    }
  }

  Future<void> stop() async {
    try {
      await _tts.stop();
    } catch (_) {}
    speakingKey.value = null;
  }
}
