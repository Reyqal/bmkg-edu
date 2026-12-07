import 'package:flutter/material.dart';
import '../../core/theme/app_theme.dart';
import '../../services/audio_guide_service.dart';
import '../../services/instrument_repository.dart';
import '../../services/progress_service.dart';
import '../badges/badges_screen.dart';
import '../profile/profile_screen.dart';
import '../quiz/join_quiz_screen.dart';
import '../quiz/qr_scanner_screen.dart';
import '../virtual_tour/virtual_tour_screen.dart';
import '../weather_sim/weather_sim_screen.dart';

class HomeScreen extends StatelessWidget {
  final ProgressService progress;

  const HomeScreen({super.key, required this.progress});

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: progress,
      builder: (context, _) {
        final pct = (progress.explorationProgress * 100).round();
        return Scaffold(
          body: PastelBackdrop(
            child: SafeArea(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(20, 14, 20, 26),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    _buildTopBar(context),
                    const SizedBox(height: 18),
                    _buildHeroTourCard(context, pct),
                    const SizedBox(height: 20),
                    _buildQuickAccessGrid(context),
                    const SizedBox(height: 16),
                    _buildOnSiteQrCard(context),
                  ],
                ),
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _buildTopBar(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: BmkgColors.butter,
                      shape: BoxShape.circle,
                      border: Border.all(color: BmkgColors.brown, width: 2),
                    ),
                    child: const Icon(
                      Icons.wb_sunny_outlined,
                      color: BmkgColors.brown,
                      size: 22,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Text(
                    'BMKG Edu',
                    style: BmkgTheme.displayStyle(
                      fontSize: 25,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 4),
              Text(
                'Eksplorasi Taman Alat &\nLiterasi Cuaca · Stamet Palu',
                style: BmkgTheme.bodyStyle(
                  fontSize: 12.5,
                  color: BmkgColors.brownMuted,
                  height: 1.35,
                ),
              ),
            ],
          ),
        ),
        Row(
          children: [
            CozyCircleButton(
              icon: progress.soundEnabled
                  ? Icons.volume_up_rounded
                  : Icons.volume_off_rounded,
              tooltip: 'Suara & Audio Guide',
              onTap: () async {
                await progress.toggleSound();
                if (!progress.soundEnabled) {
                  await AudioGuideService.instance.stop();
                }
              },
            ),
            const SizedBox(width: 8),
            CozyCircleButton(
              icon: Icons.help_outline_rounded,
              tooltip: 'Panduan Aplikasi',
              onTap: () => _showGuideDialog(context),
            ),
            const SizedBox(width: 8),
            CozyCircleButton(
              icon: Icons.person_outline_rounded,
              tooltip: 'Profil Saya',
              onTap: () {
                Navigator.of(context).push(
                  MaterialPageRoute(
                    builder: (_) => ProfileScreen(progress: progress),
                  ),
                );
              },
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildHeroTourCard(BuildContext context, int pct) {
    return CozyCard(
      padding: const EdgeInsets.fromLTRB(18, 20, 18, 20),
      child: Column(
        children: [
          Text(
            'Tur Virtual Taman Alat',
            textAlign: TextAlign.center,
            style: BmkgTheme.displayStyle(
              fontSize: 25,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            'Kenali instrumen pengamatan cuaca di Stasiun Meteorologi secara interaktif',
            textAlign: TextAlign.center,
            style: BmkgTheme.bodyStyle(
              fontSize: 13.5,
              color: BmkgColors.brownMuted,
              height: 1.35,
            ),
          ),
          const SizedBox(height: 16),
          // Pratinjau mini Taman Alat dengan ilustrasi Sangkar Meteorologi
          ClipRRect(
            borderRadius: BorderRadius.circular(20),
            child: Container(
              height: 195,
              width: double.infinity,
              decoration: BoxDecoration(
                border: Border.all(color: BmkgColors.brown, width: 2),
                borderRadius: BorderRadius.circular(20),
              ),
              child: Stack(
                fit: StackFit.expand,
                children: [
                  Image.asset(
                    'assets/images/sprites/bg_taman_kosong.png',
                    fit: BoxFit.cover,
                  ),
                  Positioned(
                    left: 58,
                    bottom: 42,
                    width: 68,
                    child: Image.asset(
                      'assets/images/sprites/sprite_sangkar_meteorologi.png',
                      fit: BoxFit.contain,
                    ),
                  ),
                  Positioned(
                    left: 112,
                    bottom: 18,
                    width: 50,
                    child: Image.asset(
                      'assets/images/sprites/sprite_penangkar_hujan.png',
                      fit: BoxFit.contain,
                    ),
                  ),
                  Positioned(
                    right: 72,
                    bottom: 36,
                    width: 66,
                    child: Image.asset(
                      'assets/images/sprites/sprite_panci_penguapan_terbuka.png',
                      fit: BoxFit.contain,
                    ),
                  ),
                  Positioned(
                    right: 46,
                    bottom: 24,
                    width: 34,
                    child: Image.asset(
                      'assets/images/sprites/sprite_anemometer.png',
                      fit: BoxFit.contain,
                    ),
                  ),
                  Positioned(
                    right: 118,
                    bottom: 6,
                    width: 34,
                    child: Image.asset(
                      'assets/images/sprites/sprite_campbell.png',
                      fit: BoxFit.contain,
                    ),
                  ),
                  Positioned(
                    top: 10,
                    left: 10,
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 10,
                        vertical: 4,
                      ),
                      decoration: BoxDecoration(
                        color: BmkgColors.cream.withValues(alpha: 0.94),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: BmkgColors.brown, width: 1.5),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(
                            Icons.offline_pin_outlined,
                            size: 14,
                            color: BmkgColors.greenDark,
                          ),
                          const SizedBox(width: 4),
                          Text(
                            '100% Offline',
                            style: BmkgTheme.bodyStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: BmkgColors.greenDark,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              const Icon(
                Icons.verified_outlined,
                color: BmkgColors.brown,
                size: 20,
              ),
              const SizedBox(width: 6),
              Text(
                '${progress.exploredCount}/${ProgressService.totalInstruments} Alat Dieksplorasi',
                style: BmkgTheme.bodyStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const Spacer(),
              Text(
                '$pct%',
                style: BmkgTheme.bodyStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w700,
                  color: BmkgColors.brownMuted,
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Container(
            height: 16,
            padding: const EdgeInsets.all(2),
            decoration: BoxDecoration(
              color: BmkgColors.progressTrack,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: BmkgColors.brown, width: 1.8),
            ),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(8),
              child: LinearProgressIndicator(
                value: progress.explorationProgress,
                backgroundColor: Colors.transparent,
                valueColor: const AlwaysStoppedAnimation(BmkgColors.green),
              ),
            ),
          ),
          const SizedBox(height: 16),
          CozyPillButton(
            label: 'Mulai Tur',
            icon: Icons.explore_outlined,
            onPressed: () {
              Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (_) => VirtualTourScreen(progress: progress),
                ),
              );
            },
          ),
        ],
      ),
    );
  }

  Widget _buildQuickAccessGrid(BuildContext context) {
    return Row(
      children: [
        Expanded(
          child: _quickCard(
            icon: Icons.qr_code_2_rounded,
            iconBg: BmkgColors.butter,
            title: 'Gabung\nKuis',
            subtitle: 'Kode & QR',
            onTap: () {
              Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (_) => JoinQuizScreen(progress: progress),
                ),
              );
            },
          ),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: _quickCard(
            icon: Icons.air_rounded,
            iconBg: BmkgColors.greenSoft,
            title: 'Simulasi\nCuaca',
            subtitle: 'Studi Kasus',
            onTap: () {
              Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (_) => WeatherSimScreen(progress: progress),
                ),
              );
            },
          ),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: _quickCard(
            icon: Icons.workspace_premium_outlined,
            iconBg: BmkgColors.peach,
            title: 'Lencana\nSaya',
            subtitle: 'Koleksi',
            onTap: () {
              Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (_) => BadgesScreen(progress: progress),
                ),
              );
            },
          ),
        ),
      ],
    );
  }

  Widget _quickCard({
    required IconData icon,
    required Color iconBg,
    required String title,
    required String subtitle,
    required VoidCallback onTap,
  }) {
    return CozyCard(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 14),
      borderRadius: 24,
      onTap: onTap,
      child: Column(
        children: [
          Container(
            width: 46,
            height: 46,
            decoration: BoxDecoration(
              color: iconBg,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: BmkgColors.brown, width: 1.8),
            ),
            child: Icon(icon, color: BmkgColors.brown, size: 24),
          ),
          const SizedBox(height: 10),
          Text(
            title,
            textAlign: TextAlign.center,
            style: BmkgTheme.displayStyle(
              fontSize: 14.5,
              fontWeight: FontWeight.w600,
              height: 1.15,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            subtitle,
            textAlign: TextAlign.center,
            style: BmkgTheme.bodyStyle(
              fontSize: 11.5,
              color: BmkgColors.brownMuted,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildOnSiteQrCard(BuildContext context) {
    return CozyCard(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      borderRadius: 22,
      color: BmkgColors.sky.withValues(alpha: 0.55),
      onTap: () async {
        final code = await Navigator.of(context).push<String>(
          MaterialPageRoute(
            builder: (_) => const QrScannerScreen(
              title: 'Scan QR Taman Alat / Sesi',
              subtitle:
                  'Arahkan kamera ke QR Code pada papan instrumen (BMKG-WAML-01..07) atau QR sesi kuis kelas.',
            ),
          ),
        );
        if (code == null || !context.mounted) return;
        await progress.recordQrScanUsed();

        final instrument = await InstrumentRepository.instance.findByQrCode(
          code,
        );
        if (!context.mounted) return;

        if (instrument != null) {
          Navigator.of(context).push(
            MaterialPageRoute(
              builder: (_) => VirtualTourScreen(
                progress: progress,
                initialInstrumentId: instrument.id,
                openedViaQr: true,
              ),
            ),
          );
        } else {
          Navigator.of(context).push(
            MaterialPageRoute(
              builder: (_) =>
                  JoinQuizScreen(progress: progress, initialRoomCode: code),
            ),
          );
        }
      },
      child: Row(
        children: [
          Container(
            width: 42,
            height: 42,
            decoration: BoxDecoration(
              color: BmkgColors.cream,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: BmkgColors.brown, width: 1.8),
            ),
            child: const Icon(
              Icons.qr_code_scanner_rounded,
              color: BmkgColors.brown,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Sedang Berkunjung ke Taman Alat?',
                  style: BmkgTheme.displayStyle(fontSize: 15),
                ),
                Text(
                  'Pindai QR Code fisik instrumen atau QR Kuis proyektor',
                  style: BmkgTheme.bodyStyle(
                    fontSize: 12,
                    color: BmkgColors.brownMuted,
                  ),
                ),
              ],
            ),
          ),
          const Icon(Icons.chevron_right_rounded, color: BmkgColors.brown),
        ],
      ),
    );
  }

  void _showGuideDialog(BuildContext context) {
    showDialog<void>(
      context: context,
      builder: (ctx) => Dialog(
        backgroundColor: Colors.transparent,
        child: CozyCard(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Panduan BMKG Edu',
                style: BmkgTheme.displayStyle(fontSize: 21),
              ),
              const SizedBox(height: 10),
              _guideItem(
                '1. Tur Virtual Taman Alat',
                'Geser & zoom peta 16:9, ketuk 7 instrumen, baca tab Deskripsi & Cara Kerja, lalu dengarkan Audio Guide untuk meraih lencana Junior Observer!',
              ),
              const SizedBox(height: 8),
              _guideItem(
                '2. Gabung Kuis Kelas',
                'Masukkan 6 digit Room Code atau pindai QR Code di layar proyektor pemateri (contoh kode demo: PLU204 / PALU01).',
              ),
              const SizedBox(height: 8),
              _guideItem(
                '3. Simulasi Cuaca Lokal',
                'Latih keputusan mitigasi cuaca Palu (Teluk Palu & Bandara WAML) secara 100% offline.',
              ),
              const SizedBox(height: 16),
              CozyPillButton(
                label: 'Siap Menjelajah!',
                onPressed: () => Navigator.of(ctx).pop(),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _guideItem(String title, String body) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          title,
          style: BmkgTheme.bodyStyle(
            fontSize: 13.5,
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(height: 2),
        Text(
          body,
          style: BmkgTheme.bodyStyle(
            fontSize: 12.5,
            color: BmkgColors.brownMuted,
            height: 1.35,
          ),
        ),
      ],
    );
  }
}
