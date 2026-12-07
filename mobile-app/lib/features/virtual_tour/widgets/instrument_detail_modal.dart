import 'package:flutter/material.dart';
import '../../../core/theme/app_theme.dart';
import '../../../models/instrument.dart';
import '../../../services/audio_guide_service.dart';
import '../../../services/progress_service.dart';

/// Modal Detail Instrumen 2 Tab ('Deskripsi' & 'Cara Kerja' dengan pin angka 1-3)
/// Mengacu pada ui_references/Tur Virtual (Deskripsi).png & Tur Virtual (Cara Kerja).png
class InstrumentDetailModal extends StatefulWidget {
  final Instrument instrument;
  final ProgressService progress;

  const InstrumentDetailModal({
    super.key,
    required this.instrument,
    required this.progress,
  });

  @override
  State<InstrumentDetailModal> createState() => _InstrumentDetailModalState();
}

class _InstrumentDetailModalState extends State<InstrumentDetailModal> {
  int _activeTab = 0; // 0: Deskripsi, 1: Cara Kerja
  int _selectedStepNumber = 1;

  bool get _hasCaraKerja => widget.instrument.langkahCaraKerja.isNotEmpty;

  @override
  void initState() {
    super.initState();
    if (widget.progress.autoAudioGuide && widget.progress.soundEnabled) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        _playAudioGuide();
      });
    }
  }

  @override
  void dispose() {
    AudioGuideService.instance.stop();
    super.dispose();
  }

  Future<void> _playAudioGuide() async {
    await widget.progress.recordAudioGuidePlayed();
    await AudioGuideService.instance.toggleSpeak(
      key: widget.instrument.id,
      text: widget.instrument.narasiAudio,
    );
  }

  @override
  Widget build(BuildContext context) {
    final screen = MediaQuery.of(context).size;
    final isWide = screen.width >= 600;

    return Dialog(
      backgroundColor: Colors.transparent,
      insetPadding: EdgeInsets.symmetric(
        horizontal: isWide ? 36 : 16,
        vertical: isWide ? 18 : 28,
      ),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 820, maxHeight: 520),
        child: Container(
          padding: const EdgeInsets.fromLTRB(20, 14, 20, 16),
          decoration: BoxDecoration(
            color: BmkgColors.creamSoft,
            borderRadius: BorderRadius.circular(28),
            border: Border.all(color: BmkgColors.brown, width: 3),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.28),
                blurRadius: 18,
                offset: const Offset(0, 8),
              ),
            ],
          ),
          child: Column(
            children: [
              _buildHeader(context),
              const SizedBox(height: 10),
              Expanded(
                child: (!_hasCaraKerja || _activeTab == 0)
                    ? _buildDescriptionTab(isWide)
                    : _buildHowItWorksTab(isWide),
              ),
              const SizedBox(height: 12),
              _buildBottomBar(),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildHeader(BuildContext context) {
    return Stack(
      alignment: Alignment.center,
      children: [
        Text(
          (!_hasCaraKerja || _activeTab == 0) ? 'DESKRIPSI ALAT' : 'CARA KERJA',
          style: BmkgTheme.displayStyle(
            fontSize: 21,
            fontWeight: FontWeight.w700,
            color: BmkgColors.brown,
          ),
        ),
        Align(
          alignment: Alignment.centerRight,
          child: InkWell(
            onTap: () => Navigator.of(context).pop(),
            borderRadius: BorderRadius.circular(10),
            child: Container(
              width: 34,
              height: 34,
              decoration: BoxDecoration(
                color: const Color(0xFFE53935),
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: BmkgColors.brown, width: 2),
              ),
              child: const Icon(
                Icons.close_rounded,
                color: Colors.white,
                size: 20,
              ),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildDescriptionTab(bool isWide) {
    final illustrationBox = Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: BmkgColors.brown, width: 2),
      ),
      child: Center(
        child: widget.instrument.spritePath != null
            ? Image.asset(widget.instrument.spritePath!, fit: BoxFit.contain)
            : ClipRRect(
                borderRadius: BorderRadius.circular(12),
                child: Image.asset(
                  widget.instrument.diagramCaraKerjaPath,
                  fit: BoxFit.cover,
                ),
              ),
      ),
    );

    final contentBox = Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: BmkgColors.cream,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: BmkgColors.brown, width: 2),
      ),
      child: SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              widget.instrument.namaAlat,
              style: BmkgTheme.displayStyle(
                fontSize: 22,
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 2),
            Text(
              '${widget.instrument.namaInternasional} · Kode QR: ${widget.instrument.kodeQr}',
              style: BmkgTheme.bodyStyle(
                fontSize: 12,
                fontWeight: FontWeight.w600,
                color: BmkgColors.brownMuted,
              ),
            ),
            const SizedBox(height: 10),
            Wrap(
              spacing: 8,
              runSpacing: 6,
              children: [
                _infoChip(
                  Icons.analytics_outlined,
                  widget.instrument.parameterUkur,
                  BmkgColors.sky,
                ),
                _infoChip(
                  Icons.straighten_rounded,
                  'Satuan: ${widget.instrument.satuan}',
                  BmkgColors.greenSoft,
                ),
              ],
            ),
            const SizedBox(height: 12),
            Text(
              widget.instrument.deskripsi,
              style: BmkgTheme.bodyStyle(fontSize: 13.5, height: 1.5),
            ),
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: BmkgColors.butter.withValues(alpha: 0.72),
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: BmkgColors.brown, width: 1.5),
              ),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Icon(
                    Icons.lightbulb_outline_rounded,
                    color: BmkgColors.brown,
                    size: 19,
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Fakta Lokal Stamet Palu (WAML)',
                          style: BmkgTheme.bodyStyle(
                            fontSize: 12.5,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(height: 3),
                        Text(
                          widget.instrument.faktaLokal,
                          style: BmkgTheme.bodyStyle(
                            fontSize: 12.5,
                            height: 1.4,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );

    if (isWide) {
      return Row(
        children: [
          Expanded(flex: 4, child: illustrationBox),
          const SizedBox(width: 14),
          Expanded(flex: 7, child: contentBox),
        ],
      );
    }

    return Column(
      children: [
        SizedBox(height: 130, child: illustrationBox),
        const SizedBox(height: 10),
        Expanded(child: contentBox),
      ],
    );
  }

  Widget _buildHowItWorksTab(bool isWide) {
    final steps = widget.instrument.langkahCaraKerja;

    final diagramBox = Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: BmkgColors.brown, width: 2),
      ),
      child: LayoutBuilder(
        builder: (context, constraints) {
          final w = constraints.maxWidth;
          final h = constraints.maxHeight;
          return Stack(
            children: [
              Positioned.fill(
                child: Padding(
                  padding: const EdgeInsets.all(10),
                  child: Image.asset(
                    widget.instrument.diagramCaraKerjaPath,
                    fit: BoxFit.contain,
                  ),
                ),
              ),
              // Pin angka interaktif (1, 2, 3) yang terhubung dengan 3 kartu langkah
              for (final step in steps)
                Positioned(
                  left: (w * step.pinX - 16).clamp(8.0, w - 40.0),
                  top: (h * step.pinY - 16).clamp(8.0, h - 40.0),
                  child: GestureDetector(
                    onTap: () =>
                        setState(() => _selectedStepNumber = step.nomor),
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 180),
                      width: _selectedStepNumber == step.nomor ? 34 : 28,
                      height: _selectedStepNumber == step.nomor ? 34 : 28,
                      decoration: BoxDecoration(
                        color: _selectedStepNumber == step.nomor
                            ? const Color(0xFFF3A25A)
                            : BmkgColors.butter,
                        shape: BoxShape.circle,
                        border: Border.all(
                          color: BmkgColors.brown,
                          width: _selectedStepNumber == step.nomor ? 2.5 : 1.8,
                        ),
                        boxShadow: _selectedStepNumber == step.nomor
                            ? [
                                BoxShadow(
                                  color: const Color(
                                    0xFFF3A25A,
                                  ).withValues(alpha: 0.55),
                                  blurRadius: 10,
                                  spreadRadius: 2,
                                ),
                              ]
                            : null,
                      ),
                      alignment: Alignment.center,
                      child: Text(
                        '${step.nomor}',
                        style: BmkgTheme.displayStyle(
                          fontSize: _selectedStepNumber == step.nomor ? 15 : 13,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ),
                ),
              Positioned(
                bottom: 6,
                left: 8,
                right: 8,
                child: Center(
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 3,
                    ),
                    decoration: BoxDecoration(
                      color: BmkgColors.cream.withValues(alpha: 0.92),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(
                        color: BmkgColors.brown.withValues(alpha: 0.4),
                      ),
                    ),
                    child: Text(
                      'Ketuk pin 1–3 untuk sorot langkah',
                      style: BmkgTheme.bodyStyle(
                        fontSize: 10.5,
                        color: BmkgColors.brownMuted,
                      ),
                    ),
                  ),
                ),
              ),
            ],
          );
        },
      ),
    );

    final stepsList = Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: BmkgColors.cream,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: BmkgColors.brown, width: 2),
      ),
      child: ListView.separated(
        itemCount: steps.length,
        separatorBuilder: (_, __) => const SizedBox(height: 8),
        itemBuilder: (context, index) {
          final step = steps[index];
          final active = _selectedStepNumber == step.nomor;
          return InkWell(
            onTap: () => setState(() => _selectedStepNumber = step.nomor),
            borderRadius: BorderRadius.circular(14),
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 180),
              padding: const EdgeInsets.all(11),
              decoration: BoxDecoration(
                color: active
                    ? BmkgColors.butter.withValues(alpha: 0.72)
                    : Colors.white,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(
                  color: active
                      ? BmkgColors.brown
                      : BmkgColors.brown.withValues(alpha: 0.28),
                  width: active ? 2 : 1.3,
                ),
              ),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    width: 30,
                    height: 30,
                    decoration: BoxDecoration(
                      color: active
                          ? const Color(0xFFF3A25A)
                          : BmkgColors.butter,
                      shape: BoxShape.circle,
                      border: Border.all(color: BmkgColors.brown, width: 1.8),
                    ),
                    alignment: Alignment.center,
                    child: Text(
                      '${step.nomor}',
                      style: BmkgTheme.displayStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          step.judul,
                          style: BmkgTheme.bodyStyle(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(height: 3),
                        Text(
                          step.penjelasan,
                          style: BmkgTheme.bodyStyle(
                            fontSize: 12.5,
                            color: BmkgColors.brownMuted,
                            height: 1.38,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );

    if (isWide) {
      return Row(
        children: [
          Expanded(flex: 4, child: diagramBox),
          const SizedBox(width: 14),
          Expanded(flex: 7, child: stepsList),
        ],
      );
    }

    return Column(
      children: [
        SizedBox(height: 145, child: diagramBox),
        const SizedBox(height: 10),
        Expanded(child: stepsList),
      ],
    );
  }

  Widget _buildBottomBar() {
    return Row(
      children: [
        const Spacer(),
        _tabPill('Deskripsi', 0),
        if (_hasCaraKerja) ...[
          const SizedBox(width: 12),
          _tabPill('Cara Kerja', 1),
        ],
        const Spacer(),
        ValueListenableBuilder<String?>(
          valueListenable: AudioGuideService.instance.speakingKey,
          builder: (context, activeKey, _) {
            final isPlaying = activeKey == widget.instrument.id;
            return Tooltip(
              message: isPlaying ? 'Hentikan Audio Guide' : 'Putar Audio Guide',
              child: InkWell(
                onTap: _playAudioGuide,
                customBorder: const CircleBorder(),
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 180),
                  width: 46,
                  height: 46,
                  decoration: BoxDecoration(
                    color: isPlaying ? BmkgColors.green : BmkgColors.brown,
                    shape: BoxShape.circle,
                    border: Border.all(color: BmkgColors.brown, width: 2),
                  ),
                  child: Icon(
                    isPlaying ? Icons.stop_rounded : Icons.volume_up_rounded,
                    color: BmkgColors.cream,
                    size: 24,
                  ),
                ),
              ),
            );
          },
        ),
      ],
    );
  }

  Widget _tabPill(String label, int tabIndex) {
    final active = _activeTab == tabIndex;
    return InkWell(
      onTap: () => setState(() => _activeTab = tabIndex),
      borderRadius: BorderRadius.circular(14),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 160),
        padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 9),
        decoration: BoxDecoration(
          color: active ? BmkgColors.brown : BmkgColors.cream,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: BmkgColors.brown, width: 2),
        ),
        child: Text(
          label,
          style: BmkgTheme.displayStyle(
            fontSize: 15.5,
            color: active ? BmkgColors.cream : BmkgColors.brown,
          ),
        ),
      ),
    );
  }

  Widget _infoChip(IconData icon, String text, Color bg) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: BmkgColors.brown, width: 1.3),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 14, color: BmkgColors.brown),
          const SizedBox(width: 5),
          Flexible(
            child: Text(
              text,
              style: BmkgTheme.bodyStyle(
                fontSize: 11.5,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
