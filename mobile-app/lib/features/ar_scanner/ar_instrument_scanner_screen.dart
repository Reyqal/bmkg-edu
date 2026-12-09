import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import '../../core/theme/app_theme.dart';
import '../../models/instrument.dart';
import '../../services/audio_guide_service.dart';
import '../../services/instrument_repository.dart';
import '../../services/progress_service.dart';
import '../badges/badges_screen.dart';
import '../quiz/join_quiz_screen.dart';
import '../virtual_tour/widgets/animated_anemometer.dart';
import '../virtual_tour/widgets/badge_award_dialog.dart';
import '../virtual_tour/widgets/instrument_detail_modal.dart';

/// Pemindai QR berkonsep AR (Augmented Reality) langsung di atas kamera real-time.
/// Saat QR instrumen Taman Alat (BMKG-WAML-01..07) terdeteksi, ilustrasi alat timbul
/// melayang tepat di lokasi QR bersama kartu deskripsi, fakta lokal, dan audio guide
/// tanpa memindahkan pengguna ke Tur Virtual.
class ArInstrumentScannerScreen extends StatefulWidget {
  final ProgressService progress;

  const ArInstrumentScannerScreen({super.key, required this.progress});

  @override
  State<ArInstrumentScannerScreen> createState() =>
      _ArInstrumentScannerScreenState();
}

class _ArInstrumentScannerScreenState extends State<ArInstrumentScannerScreen>
    with TickerProviderStateMixin {
  final MobileScannerController _controller = MobileScannerController(
    detectionSpeed: DetectionSpeed.normal,
  );

  late final AnimationController _floatCtrl;
  late final AnimationController _pulseCtrl;

  Instrument? _detectedInstrument;
  // Koordinat normalisasi (0..1) posisi QR di layar untuk melabuhkan hologram AR
  Offset _anchorNorm = const Offset(0.5, 0.42);
  bool _hasLiveAnchor = false;
  bool _torchOn = false;
  bool _routingQuiz = false;
  bool _expandedDesc = false;

  @override
  void initState() {
    super.initState();
    _floatCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2200),
    )..repeat(reverse: true);

    _pulseCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1400),
    )..repeat(reverse: true);
  }

  @override
  void dispose() {
    AudioGuideService.instance.stop();
    _floatCtrl.dispose();
    _pulseCtrl.dispose();
    _controller.dispose();
    super.dispose();
  }

  String _extractCode(String raw) {
    final trimmed = raw.trim();
    final uri = Uri.tryParse(trimmed);
    if (uri != null && uri.queryParameters.containsKey('code')) {
      return uri.queryParameters['code']!.trim().toUpperCase();
    }
    return trimmed.toUpperCase();
  }

  Offset? _computeNormalizedCenter(Barcode barcode, Size imageSize) {
    final corners = barcode.corners;
    if (corners.isEmpty || imageSize.width <= 0 || imageSize.height <= 0) {
      return null;
    }
    double sumX = 0;
    double sumY = 0;
    for (final pt in corners) {
      sumX += pt.dx;
      sumY += pt.dy;
    }
    final cx = (sumX / corners.length) / imageSize.width;
    final cy = (sumY / corners.length) / imageSize.height;
    return Offset(cx.clamp(0.18, 0.82), cy.clamp(0.24, 0.56));
  }

  Future<void> _onDetect(BarcodeCapture capture) async {
    if (_routingQuiz) return;

    for (final barcode in capture.barcodes) {
      final raw = barcode.rawValue;
      if (raw == null || raw.trim().isEmpty) continue;

      final code = _extractCode(raw);
      final found = await InstrumentRepository.instance.findByQrCode(code);
      if (!mounted) return;

      if (found != null) {
        final norm = _computeNormalizedCenter(barcode, capture.size);
        final isNewInstrument = _detectedInstrument?.id != found.id;

        setState(() {
          _detectedInstrument = found;
          if (norm != null) {
            // Interpolasi halus agar objek AR tidak bergetar kasar
            _anchorNorm = _hasLiveAnchor
                ? Offset.lerp(_anchorNorm, norm, 0.35)!
                : norm;
            _hasLiveAnchor = true;
          }
          if (isNewInstrument) {
            _expandedDesc = false;
          }
        });

        if (isNewInstrument) {
          await widget.progress.recordQrScanUsed();
          final justCompletedAll = await widget.progress.markInstrumentExplored(
            found.id,
            metodeAkses: 'scan_qr',
          );

          if (justCompletedAll && mounted) {
            await showDialog<void>(
              context: context,
              barrierDismissible: false,
              builder: (_) => JuniorObserverAwardDialog(
                onViewBadges: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => BadgesScreen(progress: widget.progress),
                    ),
                  );
                },
              ),
            );
          }
        }
        return;
      }

      // Jika bukan kode instrumen dan belum ada AR aktif -> arahkan ke Gabung Kuis
      if (_detectedInstrument == null) {
        _routingQuiz = true;
        await widget.progress.recordQrScanUsed();
        if (!mounted) return;
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(
            builder: (_) => JoinQuizScreen(
              progress: widget.progress,
              initialRoomCode: code,
            ),
          ),
        );
        return;
      }
    }
  }

  void _resetScan() {
    AudioGuideService.instance.stop();
    setState(() {
      _detectedInstrument = null;
      _hasLiveAnchor = false;
      _anchorNorm = const Offset(0.5, 0.42);
      _expandedDesc = false;
    });
  }

  Future<void> _openDetailModal(Instrument instrument) async {
    await showDialog<void>(
      context: context,
      barrierDismissible: true,
      builder: (_) => InstrumentDetailModal(
        instrument: instrument,
        progress: widget.progress,
      ),
    );
  }

  Future<void> _toggleAudio(Instrument instrument) async {
    await widget.progress.recordAudioGuidePlayed();
    await AudioGuideService.instance.toggleSpeak(
      key: instrument.id,
      text: instrument.narasiAudio,
    );
  }

  @override
  Widget build(BuildContext context) {
    final screen = MediaQuery.of(context).size;
    final inst = _detectedInstrument;

    return Scaffold(
      backgroundColor: Colors.black,
      body: Stack(
        children: [
          // 1. Kamera Live Full-Screen
          MobileScanner(
            controller: _controller,
            onDetect: _onDetect,
            errorBuilder: (context, error, child) {
              return Container(
                color: BmkgColors.mintBg,
                padding: const EdgeInsets.all(24),
                alignment: Alignment.center,
                child: CozyCard(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(
                        Icons.camera_alt_outlined,
                        size: 46,
                        color: BmkgColors.brown,
                      ),
                      const SizedBox(height: 12),
                      Text(
                        'Kamera Belum Tersedia',
                        style: BmkgTheme.displayStyle(fontSize: 19),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        'Pastikan izin kamera diberikan pada perangkat Android untuk menggunakan mode AR Scan QR.',
                        textAlign: TextAlign.center,
                        style: BmkgTheme.bodyStyle(
                          fontSize: 13,
                          color: BmkgColors.brownMuted,
                        ),
                      ),
                      const SizedBox(height: 16),
                      CozyPillButton(
                        label: 'Kembali',
                        onPressed: () => Navigator.of(context).pop(),
                      ),
                    ],
                  ),
                ),
              );
            },
          ),

          // 2. Bingkai Bidik (tampil saat belum mendeteksi QR)
          if (inst == null) _buildScanReticle(),

          // 3. Objek AR Timbul di Lokasi QR (Hologram + Pancaran + Ilustrasi Melayang)
          if (inst != null) _buildArFloatingObject(inst, screen),

          // 4. Header Atas (Kembali, Status AR, Senter)
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
              child: Row(
                children: [
                  CozyCircleButton(
                    icon: Icons.arrow_back_rounded,
                    onTap: () => Navigator.of(context).pop(),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 14,
                        vertical: 9,
                      ),
                      decoration: BoxDecoration(
                        color: BmkgColors.cream.withValues(alpha: 0.94),
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(color: BmkgColors.brown, width: 2),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            inst != null
                                ? Icons.view_in_ar_rounded
                                : Icons.qr_code_scanner_rounded,
                            size: 18,
                            color: inst != null
                                ? BmkgColors.greenDark
                                : BmkgColors.brown,
                          ),
                          const SizedBox(width: 7),
                          Expanded(
                            child: Text(
                              inst != null
                                  ? 'Mode AR · ${inst.kodeQr}'
                                  : 'AR Scan QR Taman Alat',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: BmkgTheme.displayStyle(fontSize: 15),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  CozyCircleButton(
                    icon: _torchOn
                        ? Icons.flash_on_rounded
                        : Icons.flash_off_rounded,
                    backgroundColor: _torchOn
                        ? BmkgColors.butter
                        : BmkgColors.cream,
                    onTap: () async {
                      await _controller.toggleTorch();
                      setState(() => _torchOn = !_torchOn);
                    },
                  ),
                ],
              ),
            ),
          ),

          // 5. Kartu Bawah (Petunjuk Scan atau Kartu Info AR Deskripsi Alat)
          Align(
            alignment: Alignment.bottomCenter,
            child: SafeArea(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 0, 16, 14),
                child: AnimatedSwitcher(
                  duration: const Duration(milliseconds: 260),
                  child: inst == null
                      ? _buildWaitingHintCard()
                      : _buildArInfoSheet(inst),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildScanReticle() {
    return Center(
      child: AnimatedBuilder(
        animation: _pulseCtrl,
        builder: (context, _) {
          final scale = 1.0 + (_pulseCtrl.value * 0.03);
          return Transform.scale(
            scale: scale,
            child: Container(
              width: 248,
              height: 248,
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(28),
                border: Border.all(color: BmkgColors.butterDeep, width: 3.5),
                boxShadow: [
                  BoxShadow(
                    color: BmkgColors.butterDeep.withValues(alpha: 0.26),
                    blurRadius: 18,
                  ),
                ],
              ),
              alignment: Alignment.bottomCenter,
              padding: const EdgeInsets.only(bottom: 14),
              child: Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 5,
                ),
                decoration: BoxDecoration(
                  color: Colors.black.withValues(alpha: 0.58),
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Text(
                  'Bidik Kode QR Instrumen',
                  style: BmkgTheme.bodyStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: BmkgColors.butter,
                  ),
                ),
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildArFloatingObject(Instrument inst, Size screen) {
    final anchorX = screen.width * _anchorNorm.dx;
    final anchorY = screen.height * _anchorNorm.dy;

    // Posisi kartu timbul AR berada tepat di atas titik QR
    final objWidth = (screen.width * 0.56).clamp(180.0, 240.0);
    final left = (anchorX - objWidth / 2).clamp(16.0, screen.width - objWidth - 16.0);
    final top = (anchorY - 195).clamp(84.0, screen.height * 0.28);

    return AnimatedPositioned(
      duration: const Duration(milliseconds: 240),
      curve: Curves.easeOutCubic,
      left: left,
      top: top,
      width: objWidth,
      child: AnimatedBuilder(
        animation: _floatCtrl,
        builder: (context, child) {
          final dy = math.sin(_floatCtrl.value * math.pi) * -9.0;
          return Transform.translate(offset: Offset(0, dy), child: child);
        },
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            // Badge Nama Timbul AR
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
              decoration: BoxDecoration(
                color: BmkgColors.cream.withValues(alpha: 0.95),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: BmkgColors.brown, width: 2),
                boxShadow: [
                  BoxShadow(
                    color: BmkgColors.butterDeep.withValues(alpha: 0.55),
                    blurRadius: 14,
                    spreadRadius: 1,
                  ),
                ],
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 6,
                      vertical: 2,
                    ),
                    decoration: BoxDecoration(
                      color: BmkgColors.green,
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(
                      '#${inst.urutan.toString().padLeft(2, '0')}',
                      style: BmkgTheme.displayStyle(
                        fontSize: 11,
                        color: Colors.white,
                      ),
                    ),
                  ),
                  const SizedBox(width: 6),
                  Flexible(
                    child: Text(
                      inst.namaAlat,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: BmkgTheme.displayStyle(
                        fontSize: 13.5,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 8),

            // Hologram Ilustrasi Alat Timbul di Udara
            GestureDetector(
              onTap: () => _openDetailModal(inst),
              child: Container(
                height: 152,
                width: 152,
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: RadialGradient(
                    colors: [
                      BmkgColors.cream.withValues(alpha: 0.96),
                      BmkgColors.butter.withValues(alpha: 0.80),
                      BmkgColors.sky.withValues(alpha: 0.45),
                    ],
                  ),
                  border: Border.all(color: BmkgColors.butterDeep, width: 3),
                  boxShadow: [
                    BoxShadow(
                      color: BmkgColors.butterDeep.withValues(alpha: 0.55),
                      blurRadius: 24,
                      spreadRadius: 4,
                    ),
                  ],
                ),
                child: Center(
                  child: inst.isAnimated && inst.spritePath != null
                      ? FittedBox(
                          fit: BoxFit.contain,
                          child: AnimatedAnemometerSprite(
                            poleAssetPath: inst.spritePath!,
                            width: 44,
                            highlighted: true,
                          ),
                        )
                      : inst.spritePath != null
                      ? Image.asset(inst.spritePath!, fit: BoxFit.contain)
                      : ClipOval(
                          child: Image.asset(
                            inst.diagramCaraKerjaPath,
                            fit: BoxFit.cover,
                            width: 120,
                            height: 120,
                          ),
                        ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildWaitingHintCard() {
    return CozyCard(
      key: const ValueKey('waiting_hint'),
      padding: const EdgeInsets.all(14),
      borderRadius: 20,
      child: Row(
        children: [
          Container(
            width: 42,
            height: 42,
            decoration: BoxDecoration(
              color: BmkgColors.butter,
              borderRadius: BorderRadius.circular(13),
              border: Border.all(color: BmkgColors.brown, width: 1.8),
            ),
            child: const Icon(
              Icons.view_in_ar_rounded,
              color: BmkgColors.brown,
              size: 22,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              'Arahkan kamera ke plakat QR di alat BMKG (BMKG-WAML-01..07) agar foto & deskripsinya timbul secara AR.',
              style: BmkgTheme.bodyStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.w600,
                height: 1.35,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildArInfoSheet(Instrument inst) {
    return CozyCard(
      key: ValueKey('ar_sheet_${inst.id}'),
      padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
      borderRadius: 24,
      color: BmkgColors.cream.withValues(alpha: 0.96),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      inst.namaAlat,
                      style: BmkgTheme.displayStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    Text(
                      '${inst.namaInternasional} · ${inst.parameterUkur}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: BmkgTheme.bodyStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w600,
                        color: BmkgColors.brownMuted,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              // Tombol Audio Guide langsung di AR
              ValueListenableBuilder<String?>(
                valueListenable: AudioGuideService.instance.speakingKey,
                builder: (context, activeKey, _) {
                  final playing = activeKey == inst.id;
                  return InkWell(
                    onTap: () => _toggleAudio(inst),
                    customBorder: const CircleBorder(),
                    child: Container(
                      width: 40,
                      height: 40,
                      decoration: BoxDecoration(
                        color: playing ? BmkgColors.green : BmkgColors.brown,
                        shape: BoxShape.circle,
                        border: Border.all(color: BmkgColors.brown, width: 1.8),
                      ),
                      child: Icon(
                        playing ? Icons.stop_rounded : Icons.volume_up_rounded,
                        color: BmkgColors.cream,
                        size: 20,
                      ),
                    ),
                  );
                },
              ),
            ],
          ),

          const SizedBox(height: 8),

          GestureDetector(
            onTap: () => setState(() => _expandedDesc = !_expandedDesc),
            child: Text(
              inst.deskripsi,
              maxLines: _expandedDesc ? 8 : 3,
              overflow: TextOverflow.ellipsis,
              style: BmkgTheme.bodyStyle(fontSize: 12.5, height: 1.42),
            ),
          ),

          if (_expandedDesc) ...[
            const SizedBox(height: 8),
            Container(
              padding: const EdgeInsets.all(9),
              decoration: BoxDecoration(
                color: BmkgColors.butter.withValues(alpha: 0.72),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: BmkgColors.brown, width: 1.3),
              ),
              child: Text(
                'Fakta Lokal Palu: ${inst.faktaLokal}',
                style: BmkgTheme.bodyStyle(fontSize: 11.5, height: 1.35),
              ),
            ),
          ],

          const SizedBox(height: 10),

          Row(
            children: [
              Expanded(
                child: ElevatedButton.icon(
                  onPressed: () => _openDetailModal(inst),
                  icon: const Icon(Icons.menu_book_rounded, size: 17),
                  label: Text(
                    inst.langkahCaraKerja.isNotEmpty
                        ? 'Cara Kerja & Detail'
                        : 'Detail Lengkap',
                    style: BmkgTheme.displayStyle(
                      fontSize: 13.5,
                      color: BmkgColors.brown,
                    ),
                  ),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: BmkgColors.green,
                    foregroundColor: BmkgColors.brown,
                    elevation: 0,
                    padding: const EdgeInsets.symmetric(vertical: 10),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16),
                      side: const BorderSide(color: BmkgColors.brown, width: 2),
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              OutlinedButton.icon(
                onPressed: _resetScan,
                icon: const Icon(Icons.qr_code_scanner_rounded, size: 17),
                label: Text(
                  'Scan Lain',
                  style: BmkgTheme.displayStyle(
                    fontSize: 13,
                    color: BmkgColors.brown,
                  ),
                ),
                style: OutlinedButton.styleFrom(
                  backgroundColor: BmkgColors.butter,
                  foregroundColor: BmkgColors.brown,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 10,
                  ),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(16),
                  ),
                  side: const BorderSide(color: BmkgColors.brown, width: 2),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
