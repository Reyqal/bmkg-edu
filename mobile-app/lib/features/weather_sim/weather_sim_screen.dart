import 'package:flutter/material.dart';
import '../../core/theme/app_theme.dart';
import '../../models/weather_scenario.dart';
import '../../services/progress_service.dart';

/// Simulator Keputusan Cuaca Lokal Mode Offline (PRD Bagian 4.A.4)
/// Mengacu pada ui_references/Simulasi Cuaca Lokal — BMKG Edu.png
class WeatherSimScreen extends StatefulWidget {
  final ProgressService progress;

  const WeatherSimScreen({super.key, required this.progress});

  @override
  State<WeatherSimScreen> createState() => _WeatherSimScreenState();
}

class _WeatherSimScreenState extends State<WeatherSimScreen> {
  final List<WeatherScenario> _cases = WeatherScenario.localCases;
  int _currentIndex = 0;
  int? _pickedOptionIndex;
  int _correctCount = 0;
  bool _completed = false;

  void _selectOption(int index) {
    if (_pickedOptionIndex != null) return;
    final opt = _cases[_currentIndex].options[index];
    setState(() {
      _pickedOptionIndex = index;
      if (opt.isRecommended) _correctCount += 1;
    });
  }

  Future<void> _nextCase() async {
    if (_currentIndex + 1 < _cases.length) {
      setState(() {
        _currentIndex += 1;
        _pickedOptionIndex = null;
      });
    } else {
      await widget.progress.recordWeatherSimCompleted(
        correctCount: _correctCount,
        totalCount: _cases.length,
      );
      if (!mounted) return;
      setState(() => _completed = true);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_completed) return _buildSummaryView();

    final scenario = _cases[_currentIndex];
    final picked = _pickedOptionIndex != null
        ? scenario.options[_pickedOptionIndex!]
        : null;

    return Scaffold(
      body: PastelBackdrop(
        skyTop: true,
        child: SafeArea(
          child: Column(
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(18, 12, 18, 8),
                child: Row(
                  children: [
                    CozyCircleButton(
                      icon: Icons.arrow_back_rounded,
                      onTap: () => Navigator.of(context).pop(),
                    ),
                    const Spacer(),
                    Text(
                      'Simulasi Cuaca',
                      style: BmkgTheme.displayStyle(
                        fontSize: 22,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const Spacer(),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 13,
                        vertical: 7,
                      ),
                      decoration: BoxDecoration(
                        color: BmkgColors.cream,
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(color: BmkgColors.brown, width: 2),
                      ),
                      child: Text(
                        'Kasus ${_currentIndex + 1}/${_cases.length}',
                        style: BmkgTheme.displayStyle(fontSize: 13.5),
                      ),
                    ),
                  ],
                ),
              ),
              Expanded(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.fromLTRB(18, 8, 18, 22),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      CozyCard(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            Row(
                              children: [
                                Expanded(
                                  child: Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 11,
                                      vertical: 6,
                                    ),
                                    decoration: BoxDecoration(
                                      color: BmkgColors.sky,
                                      borderRadius: BorderRadius.circular(18),
                                      border: Border.all(
                                        color: BmkgColors.brown,
                                        width: 1.5,
                                      ),
                                    ),
                                    child: Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Icon(
                                          scenario.badgeIcon,
                                          size: 16,
                                          color: BmkgColors.skyText,
                                        ),
                                        const SizedBox(width: 6),
                                        Flexible(
                                          child: Text(
                                            scenario.badgeLabel,
                                            overflow: TextOverflow.ellipsis,
                                            style: BmkgTheme.bodyStyle(
                                              fontSize: 12,
                                              fontWeight: FontWeight.w700,
                                              color: BmkgColors.skyText,
                                            ),
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 8),
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 10,
                                    vertical: 6,
                                  ),
                                  decoration: BoxDecoration(
                                    color: BmkgColors.peach,
                                    borderRadius: BorderRadius.circular(18),
                                    border: Border.all(
                                      color: BmkgColors.brown,
                                      width: 1.5,
                                    ),
                                  ),
                                  child: Row(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      const Icon(
                                        Icons.offline_bolt_outlined,
                                        size: 15,
                                        color: BmkgColors.brown,
                                      ),
                                      const SizedBox(width: 4),
                                      Text(
                                        'Offline',
                                        style: BmkgTheme.bodyStyle(
                                          fontSize: 12,
                                          fontWeight: FontWeight.w700,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 12),
                            // Ilustrasi skenario lokal
                            Container(
                              height: 155,
                              decoration: BoxDecoration(
                                gradient: LinearGradient(
                                  begin: Alignment.topCenter,
                                  end: Alignment.bottomCenter,
                                  colors: [
                                    scenario.sceneTopColor,
                                    scenario.sceneBottomColor,
                                  ],
                                ),
                                borderRadius: BorderRadius.circular(18),
                                border: Border.all(
                                  color: BmkgColors.brown,
                                  width: 2,
                                ),
                              ),
                              child: Stack(
                                children: [
                                  Positioned(
                                    top: 14,
                                    left: 16,
                                    child: CustomPaint(
                                      size: const Size(64, 34),
                                      painter: CloudPainter(),
                                    ),
                                  ),
                                  Positioned(
                                    top: 20,
                                    right: 22,
                                    child: CustomPaint(
                                      size: const Size(52, 28),
                                      painter: CloudPainter(),
                                    ),
                                  ),
                                  Center(
                                    child: Padding(
                                      padding: const EdgeInsets.all(14),
                                      child: Image.asset(
                                        scenario.spriteAsset,
                                        fit: BoxFit.contain,
                                      ),
                                    ),
                                  ),
                                  Positioned(
                                    bottom: 10,
                                    left: 12,
                                    child: Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 10,
                                        vertical: 4,
                                      ),
                                      decoration: BoxDecoration(
                                        color: BmkgColors.cream.withValues(
                                          alpha: 0.92,
                                        ),
                                        borderRadius: BorderRadius.circular(12),
                                        border: Border.all(
                                          color: BmkgColors.brown,
                                          width: 1.4,
                                        ),
                                      ),
                                      child: Text(
                                        scenario.title,
                                        style: BmkgTheme.displayStyle(
                                          fontSize: 13.5,
                                        ),
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            const SizedBox(height: 12),
                            // 3 Chip Parameter Cuaca
                            Row(
                              children: List.generate(scenario.metrics.length, (
                                i,
                              ) {
                                final m = scenario.metrics[i];
                                return Expanded(
                                  child: Container(
                                    margin: EdgeInsets.only(
                                      right: i < 2 ? 8 : 0,
                                    ),
                                    padding: const EdgeInsets.symmetric(
                                      vertical: 8,
                                      horizontal: 6,
                                    ),
                                    decoration: BoxDecoration(
                                      color: m.bgColor,
                                      borderRadius: BorderRadius.circular(16),
                                      border: Border.all(
                                        color: BmkgColors.brown,
                                        width: 1.6,
                                      ),
                                    ),
                                    child: Column(
                                      children: [
                                        Text(
                                          m.label,
                                          style: BmkgTheme.bodyStyle(
                                            fontSize: 11.5,
                                            color: BmkgColors.brownMuted,
                                          ),
                                        ),
                                        const SizedBox(height: 2),
                                        Text(
                                          m.value,
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: BmkgTheme.displayStyle(
                                            fontSize: 14.5,
                                            color: m.valueColor,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                );
                              }),
                            ),
                            const SizedBox(height: 14),
                            Text(
                              scenario.prompt,
                              style: BmkgTheme.bodyStyle(
                                fontSize: 14,
                                fontWeight: FontWeight.w500,
                                height: 1.45,
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 14),
                      // 3 Pilihan Keputusan Bernomor (1, 2, 3)
                      for (int i = 0; i < scenario.options.length; i++) ...[
                        _decisionCard(scenario.options[i], i),
                        const SizedBox(height: 10),
                      ],
                      if (picked != null)
                        CozyCard(
                          padding: const EdgeInsets.all(16),
                          borderRadius: 22,
                          color: picked.isRecommended
                              ? BmkgColors.greenSoft
                              : BmkgColors.coralSoft,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: [
                              Row(
                                children: [
                                  Icon(
                                    picked.isRecommended
                                        ? Icons.check_circle_rounded
                                        : Icons.info_outline_rounded,
                                    color: picked.isRecommended
                                        ? BmkgColors.greenDark
                                        : BmkgColors.coral,
                                  ),
                                  const SizedBox(width: 8),
                                  Expanded(
                                    child: Text(
                                      picked.isRecommended
                                          ? 'Keputusan Mitigasi Tepat!'
                                          : 'Perlu Evaluasi Mitigasi',
                                      style: BmkgTheme.displayStyle(
                                        fontSize: 16.5,
                                        color: picked.isRecommended
                                            ? BmkgColors.greenDark
                                            : BmkgColors.coral,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 6),
                              Text(
                                picked.feedback,
                                style: BmkgTheme.bodyStyle(
                                  fontSize: 13.5,
                                  height: 1.45,
                                ),
                              ),
                              const SizedBox(height: 12),
                              CozyPillButton(
                                label: _currentIndex + 1 < _cases.length
                                    ? 'Lanjut ke Kasus Berikutnya'
                                    : 'Lihat Ringkasan Simulasi',
                                height: 46,
                                onPressed: _nextCase,
                              ),
                            ],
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
    );
  }

  Widget _decisionCard(WeatherDecisionOption option, int index) {
    final answered = _pickedOptionIndex != null;
    final isPicked = _pickedOptionIndex == index;

    final badgeColors = [
      BmkgColors.greenSoft,
      BmkgColors.butter,
      BmkgColors.peach,
    ];

    Color cardBg = BmkgColors.cream;
    Color borderColor = BmkgColors.brown;

    if (answered) {
      if (option.isRecommended) {
        cardBg = BmkgColors.greenSoft;
        borderColor = BmkgColors.greenDark;
      } else if (isPicked) {
        cardBg = BmkgColors.coralSoft;
        borderColor = BmkgColors.coral;
      }
    }

    return CozyCard(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
      borderRadius: 22,
      color: cardBg,
      borderColor: borderColor,
      borderWidth: isPicked || (answered && option.isRecommended) ? 2.5 : 2,
      onTap: answered ? null : () => _selectOption(index),
      child: Row(
        children: [
          Container(
            width: 34,
            height: 34,
            decoration: BoxDecoration(
              color: badgeColors[index % badgeColors.length],
              shape: BoxShape.circle,
              border: Border.all(color: borderColor, width: 1.8),
            ),
            alignment: Alignment.center,
            child: Text(
              '${option.nomor}',
              style: BmkgTheme.displayStyle(fontSize: 15),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              option.text,
              style: BmkgTheme.bodyStyle(
                fontSize: 14,
                fontWeight: FontWeight.w600,
                height: 1.35,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSummaryView() {
    final earnedBadge = _correctCount >= 3;
    return Scaffold(
      body: PastelBackdrop(
        child: SafeArea(
          child: Center(
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 420),
                child: CozyCard(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        width: 78,
                        height: 78,
                        decoration: BoxDecoration(
                          color: earnedBadge
                              ? BmkgColors.greenSoft
                              : BmkgColors.butter,
                          shape: BoxShape.circle,
                          border: Border.all(
                            color: BmkgColors.brown,
                            width: 2.4,
                          ),
                        ),
                        child: Icon(
                          earnedBadge
                              ? Icons.waves_rounded
                              : Icons.cloud_done_outlined,
                          size: 42,
                          color: BmkgColors.brown,
                        ),
                      ),
                      const SizedBox(height: 12),
                      Text(
                        'Simulasi Selesai!',
                        style: BmkgTheme.displayStyle(
                          fontSize: 24,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        'Kamu mengambil $_correctCount dari ${_cases.length} keputusan mitigasi cuaca Palu dengan tepat (+${_correctCount * 60} poin).',
                        textAlign: TextAlign.center,
                        style: BmkgTheme.bodyStyle(
                          fontSize: 14,
                          color: BmkgColors.brownMuted,
                          height: 1.4,
                        ),
                      ),
                      if (earnedBadge) ...[
                        const SizedBox(height: 12),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 14,
                            vertical: 8,
                          ),
                          decoration: BoxDecoration(
                            color: BmkgColors.butter,
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(
                              color: BmkgColors.brown,
                              width: 1.6,
                            ),
                          ),
                          child: Text(
                            'Lencana "Siaga Teluk Palu" Terbuka!',
                            style: BmkgTheme.displayStyle(fontSize: 14.5),
                          ),
                        ),
                      ],
                      const SizedBox(height: 18),
                      Row(
                        children: [
                          Expanded(
                            child: CozyPillButton(
                              label: 'Ulangi',
                              backgroundColor: BmkgColors.cream,
                              onPressed: () {
                                setState(() {
                                  _currentIndex = 0;
                                  _pickedOptionIndex = null;
                                  _correctCount = 0;
                                  _completed = false;
                                });
                              },
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: CozyPillButton(
                              label: 'Ke Beranda',
                              onPressed: () => Navigator.of(context).pop(),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
