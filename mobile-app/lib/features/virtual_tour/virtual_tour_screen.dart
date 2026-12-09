import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../badges/badges_screen.dart';
import '../quiz/qr_scanner_screen.dart';
import '../../core/theme/app_theme.dart';
import '../../models/instrument.dart';
import '../../services/audio_guide_service.dart';
import '../../services/instrument_repository.dart';
import '../../services/progress_service.dart';
import 'widgets/animated_anemometer.dart';
import 'widgets/badge_award_dialog.dart';
import 'widgets/instrument_detail_modal.dart';

/// Game Tur Virtual Taman Alat Isometrik (PRD Bagian 4.A.2)
/// Kanvas 16:9 full-bleed di dalam InteractiveViewer + 4 Layer (Base, Awan, Sprites/Anemometer 360°, Pulsing Hotspots)
class VirtualTourScreen extends StatefulWidget {
  final ProgressService progress;
  final String? initialInstrumentId;
  final bool openedViaQr;

  const VirtualTourScreen({
    super.key,
    required this.progress,
    this.initialInstrumentId,
    this.openedViaQr = false,
  });

  @override
  State<VirtualTourScreen> createState() => _VirtualTourScreenState();
}

class _VirtualTourScreenState extends State<VirtualTourScreen>
    with TickerProviderStateMixin {
  final TransformationController _transformCtrl = TransformationController();
  late final AnimationController _cloudCtrl;
  late final AnimationController _pulseCtrl;

  List<Instrument> _instruments = const [];
  Instrument? _selectedInstrument;
  bool _loading = true;
  bool _drawerOpen = false;
  Size _lastCanvasSize = const Size(1280, 720);
  Size _lastViewportSize = const Size(800, 400);

  @override
  void initState() {
    super.initState();
    SystemChrome.setPreferredOrientations(const [
      DeviceOrientation.landscapeLeft,
      DeviceOrientation.landscapeRight,
    ]);
    SystemChrome.setEnabledSystemUIMode(SystemUiMode.immersiveSticky);

    _cloudCtrl = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 38),
    )..repeat();

    _pulseCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1400),
    )..repeat(reverse: true);

    _loadData();
  }

  @override
  void dispose() {
    AudioGuideService.instance.stop();
    _cloudCtrl.dispose();
    _pulseCtrl.dispose();
    _transformCtrl.dispose();
    SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);
    SystemChrome.setPreferredOrientations(const [
      DeviceOrientation.portraitUp,
      DeviceOrientation.portraitDown,
      DeviceOrientation.landscapeLeft,
      DeviceOrientation.landscapeRight,
    ]);
    super.dispose();
  }

  Future<void> _loadData() async {
    final items = await InstrumentRepository.instance.loadInstruments();
    if (!mounted) return;
    setState(() {
      _instruments = items;
      _loading = false;
    });

    if (widget.initialInstrumentId != null) {
      final match = items.where((i) => i.id == widget.initialInstrumentId);
      if (match.isNotEmpty) {
        WidgetsBinding.instance.addPostFrameCallback((_) {
          _openInstrumentDetail(
            match.first,
            metodeAkses: widget.openedViaQr ? 'scan_qr' : 'virtual_game',
          );
        });
      }
    }
  }

  void _focusCameraOn(Instrument instrument) {
    final targetX = instrument.koordinatX * _lastCanvasSize.width;
    final targetY = instrument.koordinatY * _lastCanvasSize.height;
    const scale = 1.55;

    final maxTx = 0.0;
    final minTx = _lastViewportSize.width - _lastCanvasSize.width * scale;
    final maxTy = 0.0;
    final minTy = _lastViewportSize.height - _lastCanvasSize.height * scale;

    final tx = (_lastViewportSize.width / 2 - targetX * scale)
        .clamp(math.min(minTx, maxTx), maxTx)
        .toDouble();
    final ty = (_lastViewportSize.height / 2 - targetY * scale)
        .clamp(math.min(minTy, maxTy), maxTy)
        .toDouble();

    final m = Matrix4.identity()
      ..translateByDouble(tx, ty, 0, 1)
      ..scaleByDouble(scale, scale, 1, 1);

    _transformCtrl.value = m;
  }

  Future<void> _openInstrumentDetail(
    Instrument instrument, {
    String metodeAkses = 'virtual_game',
  }) async {
    setState(() {
      _selectedInstrument = instrument;
      _drawerOpen = false;
    });

    final justCompletedAll = await widget.progress.markInstrumentExplored(
      instrument.id,
      metodeAkses: metodeAkses,
    );

    if (!mounted) return;
    await showDialog<void>(
      context: context,
      barrierDismissible: true,
      builder: (_) => InstrumentDetailModal(
        instrument: instrument,
        progress: widget.progress,
      ),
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

  Future<void> _scanInstrumentQr() async {
    final code = await Navigator.of(context).push<String>(
      MaterialPageRoute(
        builder: (_) => const QrScannerScreen(
          title: 'Scan QR Instrumen Taman Alat',
          subtitle:
              'Pindai kode QR pada papan instrumen (BMKG-WAML-01 hingga BMKG-WAML-07).',
        ),
      ),
    );
    if (code == null || !mounted) return;
    await widget.progress.recordQrScanUsed();

    final found = await InstrumentRepository.instance.findByQrCode(code);
    if (!mounted) return;
    if (found != null) {
      _focusCameraOn(found);
      await _openInstrumentDetail(found, metodeAkses: 'scan_qr');
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            'Kode QR "$code" tidak cocok dengan 7 instrumen Taman Alat WAML.',
            style: BmkgTheme.bodyStyle(color: BmkgColors.cream),
          ),
          backgroundColor: BmkgColors.brown,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: BmkgColors.mintBg,
      body: _loading
          ? const Center(
              child: CircularProgressIndicator(color: BmkgColors.green),
            )
          : AnimatedBuilder(
              animation: widget.progress,
              builder: (context, _) {
                return LayoutBuilder(
                  builder: (context, constraints) {
                    final vw = constraints.maxWidth;
                    final vh = constraints.maxHeight;
                    const aspect = 16.0 / 9.0;

                    // Full-bleed 16:9 tanpa letterbox hitam
                    final canvasW = math.max(vw, vh * aspect);
                    final canvasH = canvasW / aspect;
                    _lastCanvasSize = Size(canvasW, canvasH);
                    _lastViewportSize = Size(vw, vh);

                    return Stack(
                      children: [
                        // Kanvas interaktif Pan & Zoom
                        InteractiveViewer(
                          transformationController: _transformCtrl,
                          minScale: 1.0,
                          maxScale: 3.0,
                          constrained: false,
                          boundaryMargin: EdgeInsets.zero,
                          child: GestureDetector(
                            onTap: () {
                              if (_selectedInstrument != null || _drawerOpen) {
                                setState(() {
                                  _selectedInstrument = null;
                                  _drawerOpen = false;
                                });
                              }
                            },
                            child: SizedBox(
                              width: canvasW,
                              height: canvasH,
                              child: Stack(
                                clipBehavior: Clip.none,
                                children: [
                                  // Layer 1: Base Background Taman Alat
                                  Positioned.fill(
                                    child: Image.asset(
                                      InstrumentRepository
                                          .instance
                                          .backgroundPath,
                                      fit: BoxFit.fill,
                                    ),
                                  ),

                                  // Layer 2: Ambient Motion — Awan bergerak perlahan horizontal
                                  ..._buildMovingClouds(canvasW, canvasH),

                                  // Layer 3: Tool Sprites & Hotspot Gedung Operasional/Radar
                                  for (final inst in _instruments)
                                    _buildInstrumentSprite(
                                      inst,
                                      canvasW,
                                      canvasH,
                                    ),

                                  // Layer 4: Pulsing Hotspots & Status Eksplorasi
                                  for (final inst in _instruments)
                                    _buildHotspotCue(inst, canvasW, canvasH),

                                  // Mini-Tooltip mengambang saat alat diklik
                                  if (_selectedInstrument != null)
                                    _buildFloatingTooltip(
                                      _selectedInstrument!,
                                      canvasW,
                                      canvasH,
                                    ),
                                ],
                              ),
                            ),
                          ),
                        ),

                        // HUD Kiri Atas: Judul + Progres X/7 Alat Dieksplorasi
                        Positioned(
                          top: 14,
                          left: 16,
                          child: _buildTopLeftHud(),
                        ),

                        // HUD Kanan Atas: Scan QR Alat & Tombol Kembali
                        Positioned(
                          top: 14,
                          right: 16,
                          child: _buildTopRightHud(),
                        ),

                        // Laci "Daftar Alat" (Quick-Jump Drawer) di bawah layar
                        Positioned(
                          bottom: 12,
                          left: 16,
                          right: 16,
                          child: _buildBottomQuickDrawer(),
                        ),
                      ],
                    );
                  },
                );
              },
            ),
    );
  }

  List<Widget> _buildMovingClouds(double canvasW, double canvasH) {
    final configs = [
      (top: 0.03, width: 0.11, phase: 0.05, opacity: 0.72),
      (top: 0.07, width: 0.09, phase: 0.42, opacity: 0.62),
      (top: 0.04, width: 0.13, phase: 0.74, opacity: 0.68),
    ];

    return configs.map((cfg) {
      return AnimatedBuilder(
        animation: _cloudCtrl,
        builder: (context, child) {
          final travel = canvasW * 1.24;
          final rawX =
              ((_cloudCtrl.value + cfg.phase) % 1.0) * travel - canvasW * 0.12;
          return Positioned(left: rawX, top: canvasH * cfg.top, child: child!);
        },
        child: IgnorePointer(
          child: Opacity(
            opacity: cfg.opacity,
            child: CustomPaint(
              size: Size(canvasW * cfg.width, canvasW * cfg.width * 0.52),
              painter: CloudPainter(
                fillColor: BmkgColors.cream.withValues(alpha: 0.9),
                strokeColor: BmkgColors.brown.withValues(alpha: 0.18),
              ),
            ),
          ),
        ),
      );
    }).toList();
  }

  Widget _buildInstrumentSprite(
    Instrument inst,
    double canvasW,
    double canvasH,
  ) {
    final isSelected = _selectedInstrument?.id == inst.id;
    final spriteW = canvasW * inst.widthRatio;

    // Instrumen ke-7 (Gedung Operasional & Radar) terintegrasi di background
    if (inst.spritePath == null) {
      final boxH = canvasH * 0.24;
      final left = (canvasW * inst.koordinatX) - spriteW / 2;
      final top = (canvasH * inst.koordinatY) - boxH / 2;
      return Positioned(
        left: left,
        top: top,
        width: spriteW,
        height: boxH,
        child: GestureDetector(
          behavior: HitTestBehavior.translucent,
          onTap: () => setState(() => _selectedInstrument = inst),
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 200),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(boxH / 2),
              boxShadow: isSelected
                  ? [
                      BoxShadow(
                        color: BmkgColors.butterDeep.withValues(alpha: 0.58),
                        blurRadius: 26,
                        spreadRadius: 4,
                      ),
                    ]
                  : null,
            ),
          ),
        ),
      );
    }

    if (inst.isAnimated) {
      final spriteH = spriteW * 3.1;
      final left = (canvasW * inst.koordinatX) - spriteW / 2;
      final top = (canvasH * inst.koordinatY) - spriteH * 0.5;

      return Positioned(
        left: left,
        top: top,
        width: spriteW,
        height: spriteH,
        child: GestureDetector(
          onTap: () => setState(() => _selectedInstrument = inst),
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 200),
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              boxShadow: isSelected
                  ? [
                      BoxShadow(
                        color: BmkgColors.butterDeep.withValues(alpha: 0.72),
                        blurRadius: 24,
                        spreadRadius: 4,
                      ),
                    ]
                  : null,
            ),
            child: AnimatedAnemometerSprite(
              poleAssetPath: inst.spritePath!,
              width: spriteW,
              highlighted: isSelected,
            ),
          ),
        ),
      );
    }

    // Sprite statis menggunakan rasio aspek asli (sama persis seperti Web `w-full h-auto`)
    final left = (canvasW * inst.koordinatX) - spriteW / 2;
    final top = canvasH * inst.koordinatY;

    return Positioned(
      left: left,
      top: top,
      width: spriteW,
      child: FractionalTranslation(
        translation: const Offset(0, -0.5),
        child: GestureDetector(
          onTap: () => setState(() => _selectedInstrument = inst),
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 200),
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              boxShadow: isSelected
                  ? [
                      BoxShadow(
                        color: BmkgColors.butterDeep.withValues(alpha: 0.72),
                        blurRadius: 24,
                        spreadRadius: 4,
                      ),
                    ]
                  : null,
            ),
            child: Image.asset(
              inst.spritePath!,
              width: spriteW,
              fit: BoxFit.fitWidth,
              color: isSelected
                  ? BmkgColors.butter.withValues(alpha: 0.28)
                  : null,
              colorBlendMode: isSelected ? BlendMode.srcATop : null,
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildHotspotCue(Instrument inst, double canvasW, double canvasH) {
    final explored = widget.progress.exploredIds.contains(inst.id);
    final cx = canvasW * inst.koordinatX;
    final cy = canvasH * inst.koordinatY - (inst.isAnimated ? 44 : 18);

    return Positioned(
      left: cx - 16,
      top: cy - 16,
      child: GestureDetector(
        onTap: () => setState(() => _selectedInstrument = inst),
        child: explored
            ? Container(
                width: 26,
                height: 26,
                decoration: BoxDecoration(
                  color: BmkgColors.green,
                  shape: BoxShape.circle,
                  border: Border.all(color: BmkgColors.brown, width: 1.8),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.18),
                      blurRadius: 4,
                    ),
                  ],
                ),
                child: const Icon(
                  Icons.check_rounded,
                  color: BmkgColors.cream,
                  size: 16,
                ),
              )
            : AnimatedBuilder(
                animation: _pulseCtrl,
                builder: (context, _) {
                  final scale = 0.85 + (_pulseCtrl.value * 0.45);
                  final ringOpacity = 1.0 - _pulseCtrl.value;
                  return SizedBox(
                    width: 32,
                    height: 32,
                    child: Stack(
                      alignment: Alignment.center,
                      children: [
                        Transform.scale(
                          scale: scale * 1.2,
                          child: Container(
                            width: 22,
                            height: 22,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: BmkgColors.butterDeep.withValues(
                                alpha: ringOpacity * 0.65,
                              ),
                            ),
                          ),
                        ),
                        Container(
                          width: 16,
                          height: 16,
                          decoration: BoxDecoration(
                            color: const Color(0xFFFFD54F),
                            shape: BoxShape.circle,
                            border: Border.all(
                              color: BmkgColors.brown,
                              width: 1.8,
                            ),
                          ),
                        ),
                      ],
                    ),
                  );
                },
              ),
      ),
    );
  }

  Widget _buildFloatingTooltip(
    Instrument inst,
    double canvasW,
    double canvasH,
  ) {
    const tooltipW = 248.0;
    final left = (canvasW * inst.koordinatX - tooltipW / 2).clamp(
      16.0,
      canvasW - tooltipW - 16.0,
    );
    final preferAbove = inst.koordinatY > 0.34;
    final top = preferAbove
        ? (canvasH * inst.koordinatY - 122).clamp(16.0, canvasH - 130.0)
        : (canvasH * inst.koordinatY + 34).clamp(16.0, canvasH - 130.0);

    return Positioned(
      left: left,
      top: top,
      width: tooltipW,
      child: CozyCard(
        padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
        borderRadius: 20,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              inst.namaAlat,
              textAlign: TextAlign.center,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: BmkgTheme.displayStyle(
                fontSize: 15,
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 8),
            Row(
              children: [
                Expanded(
                  child: CozyPillButton(
                    label: 'Lihat Detail',
                    height: 38,
                    onPressed: () => _openInstrumentDetail(inst),
                  ),
                ),
                const SizedBox(width: 8),
                ValueListenableBuilder<String?>(
                  valueListenable: AudioGuideService.instance.speakingKey,
                  builder: (context, activeKey, _) {
                    final playing = activeKey == inst.id;
                    return CozyCircleButton(
                      size: 38,
                      icon: playing
                          ? Icons.stop_rounded
                          : Icons.volume_up_rounded,
                      backgroundColor: playing
                          ? BmkgColors.green
                          : BmkgColors.butter,
                      iconColor: BmkgColors.brown,
                      tooltip: 'Audio Guide',
                      onTap: () async {
                        await widget.progress.recordAudioGuidePlayed();
                        await AudioGuideService.instance.toggleSpeak(
                          key: inst.id,
                          text: inst.narasiAudio,
                        );
                      },
                    );
                  },
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildTopLeftHud() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 7),
          decoration: BoxDecoration(
            color: BmkgColors.cream.withValues(alpha: 0.96),
            borderRadius: BorderRadius.circular(24),
            border: Border.all(color: BmkgColors.brown, width: 2.4),
          ),
          child: Text(
            'Taman Alat',
            style: BmkgTheme.displayStyle(
              fontSize: 19,
              fontWeight: FontWeight.w700,
            ),
          ),
        ),
        const SizedBox(height: 8),
        Container(
          width: 215,
          padding: const EdgeInsets.fromLTRB(12, 8, 12, 9),
          decoration: BoxDecoration(
            color: BmkgColors.cream.withValues(alpha: 0.95),
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: BmkgColors.brown, width: 2.2),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Text(
                    'Alat Dieksplorasi: ',
                    style: BmkgTheme.bodyStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  Text(
                    '${widget.progress.exploredCount}/${ProgressService.totalInstruments}',
                    style: BmkgTheme.bodyStyle(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w800,
                      color: BmkgColors.greenDark,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 6),
              Row(
                children: [
                  Expanded(
                    child: Container(
                      height: 13,
                      padding: const EdgeInsets.all(1.5),
                      decoration: BoxDecoration(
                        color: BmkgColors.progressTrack,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: BmkgColors.brown, width: 1.5),
                      ),
                      child: ClipRRect(
                        borderRadius: BorderRadius.circular(8),
                        child: LinearProgressIndicator(
                          value: widget.progress.explorationProgress,
                          backgroundColor: Colors.transparent,
                          valueColor: const AlwaysStoppedAnimation(
                            BmkgColors.green,
                          ),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  GestureDetector(
                    onTap: () {
                      Navigator.of(context).push(
                        MaterialPageRoute(
                          builder: (_) =>
                              BadgesScreen(progress: widget.progress),
                        ),
                      );
                    },
                    child: Icon(
                      Icons.workspace_premium_outlined,
                      size: 20,
                      color: widget.progress.isJuniorObserverUnlocked
                          ? BmkgColors.greenDark
                          : BmkgColors.brown,
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildTopRightHud() {
    return Row(
      children: [
        CozyCircleButton(
          size: 42,
          icon: Icons.qr_code_scanner_rounded,
          backgroundColor: BmkgColors.butter,
          tooltip: 'Scan QR Instrumen',
          onTap: _scanInstrumentQr,
        ),
        const SizedBox(width: 10),
        InkWell(
          onTap: () => Navigator.of(context).pop(),
          borderRadius: BorderRadius.circular(24),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 8),
            decoration: BoxDecoration(
              color: BmkgColors.cream.withValues(alpha: 0.96),
              borderRadius: BorderRadius.circular(24),
              border: Border.all(color: BmkgColors.brown, width: 2.4),
            ),
            child: Text(
              'Kembali',
              style: BmkgTheme.displayStyle(
                fontSize: 17,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildBottomQuickDrawer() {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        if (_drawerOpen)
          Container(
            margin: const EdgeInsets.only(bottom: 8),
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
            decoration: BoxDecoration(
              color: BmkgColors.cream.withValues(alpha: 0.96),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: BmkgColors.brown, width: 2.2),
            ),
            child: SizedBox(
              height: 54,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: _instruments.length,
                separatorBuilder: (_, __) => const SizedBox(width: 8),
                itemBuilder: (context, index) {
                  final inst = _instruments[index];
                  final done = widget.progress.exploredIds.contains(inst.id);
                  final selected = _selectedInstrument?.id == inst.id;
                  return InkWell(
                    onTap: () {
                      setState(() {
                        _selectedInstrument = inst;
                        _drawerOpen = false;
                      });
                      _focusCameraOn(inst);
                    },
                    borderRadius: BorderRadius.circular(14),
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 12,
                        vertical: 6,
                      ),
                      decoration: BoxDecoration(
                        color: selected
                            ? BmkgColors.butter
                            : (done
                                  ? BmkgColors.greenSoft
                                  : BmkgColors.creamSoft),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(
                          color: BmkgColors.brown,
                          width: selected ? 2 : 1.4,
                        ),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            done
                                ? Icons.check_circle_rounded
                                : Icons.radio_button_unchecked_rounded,
                            size: 16,
                            color: done
                                ? BmkgColors.greenDark
                                : BmkgColors.brownMuted,
                          ),
                          const SizedBox(width: 6),
                          Text(
                            '${inst.urutan}. ${inst.namaAlat}',
                            style: BmkgTheme.bodyStyle(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ],
                      ),
                    ),
                  );
                },
              ),
            ),
          ),
        Align(
          alignment: Alignment.bottomCenter,
          child: InkWell(
            onTap: () => setState(() => _drawerOpen = !_drawerOpen),
            borderRadius: BorderRadius.circular(22),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 7),
              decoration: BoxDecoration(
                color: BmkgColors.cream.withValues(alpha: 0.96),
                borderRadius: BorderRadius.circular(22),
                border: Border.all(color: BmkgColors.brown, width: 2.2),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    _drawerOpen
                        ? Icons.keyboard_arrow_down_rounded
                        : Icons.list_alt_rounded,
                    size: 19,
                    color: BmkgColors.brown,
                  ),
                  const SizedBox(width: 6),
                  Text(
                    _drawerOpen ? 'Tutup Daftar Alat' : 'Daftar Alat (7)',
                    style: BmkgTheme.displayStyle(fontSize: 14),
                  ),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }
}
