import 'package:flutter/foundation.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

class SupabaseConfig {
  SupabaseConfig._();

  static const String url = String.fromEnvironment(
    'SUPABASE_URL',
    defaultValue: '',
  );
  static const String anonKey = String.fromEnvironment(
    'SUPABASE_ANON_KEY',
    defaultValue: '',
  );
  static const String defaultStationCode = String.fromEnvironment(
    'DEFAULT_STATION_CODE',
    defaultValue: 'WAML',
  );

  static bool _initialized = false;
  static bool get isConfigured => url.isNotEmpty && anonKey.isNotEmpty;
  static bool get isReady => _initialized && isConfigured;

  static Future<void> initIfConfigured() async {
    if (!isConfigured || _initialized) return;
    try {
      await Supabase.initialize(url: url, publishableKey: anonKey);
      _initialized = true;
    } catch (e) {
      debugPrint(
        'Supabase initialization skipped (offline/invalid config): $e',
      );
      _initialized = false;
    }
  }

  static SupabaseClient? get clientOrNull =>
      isReady ? Supabase.instance.client : null;
}
