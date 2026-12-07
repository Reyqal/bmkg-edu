import 'package:flutter/material.dart';
import 'core/config/supabase_config.dart';
import 'core/theme/app_theme.dart';
import 'features/auth/login_screen.dart';
import 'features/home/home_screen.dart';
import 'services/progress_service.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await SupabaseConfig.initIfConfigured();

  final progress = ProgressService();
  await progress.init();

  runApp(BmkgEduApp(progress: progress));
}

class BmkgEduApp extends StatelessWidget {
  final ProgressService progress;

  const BmkgEduApp({super.key, required this.progress});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'BMKG Edu',
      debugShowCheckedModeBanner: false,
      theme: BmkgTheme.buildTheme(),
      home: AnimatedBuilder(
        animation: progress,
        builder: (context, _) {
          if (progress.currentUser == null) {
            return LoginScreen(progress: progress);
          }
          return HomeScreen(progress: progress);
        },
      ),
    );
  }
}
