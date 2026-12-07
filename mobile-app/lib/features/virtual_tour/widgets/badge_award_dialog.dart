import 'package:flutter/material.dart';
import '../../../core/theme/app_theme.dart';

/// Pop-up penghargaan lencana "Junior Observer BMKG Edu" saat 7/7 alat selesai dieksplorasi
class JuniorObserverAwardDialog extends StatelessWidget {
  final VoidCallback onViewBadges;

  const JuniorObserverAwardDialog({super.key, required this.onViewBadges});

  @override
  Widget build(BuildContext context) {
    return Dialog(
      backgroundColor: Colors.transparent,
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 420),
        child: CozyCard(
          color: BmkgColors.cream,
          padding: const EdgeInsets.fromLTRB(22, 22, 22, 20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 84,
                height: 84,
                decoration: BoxDecoration(
                  color: BmkgColors.butter,
                  shape: BoxShape.circle,
                  border: Border.all(color: BmkgColors.brown, width: 2.6),
                  boxShadow: [
                    BoxShadow(
                      color: BmkgColors.butterDeep.withValues(alpha: 0.6),
                      blurRadius: 16,
                      spreadRadius: 2,
                    ),
                  ],
                ),
                child: const Icon(
                  Icons.workspace_premium_rounded,
                  size: 48,
                  color: BmkgColors.brown,
                ),
              ),
              const SizedBox(height: 14),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 4,
                ),
                decoration: BoxDecoration(
                  color: BmkgColors.greenSoft,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: BmkgColors.brown, width: 1.5),
                ),
                child: Text(
                  '7/7 INSTRUMEN SELESAI · +250 POIN',
                  style: BmkgTheme.bodyStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w800,
                    color: BmkgColors.greenDark,
                  ),
                ),
              ),
              const SizedBox(height: 10),
              Text(
                'Junior Observer BMKG Edu',
                textAlign: TextAlign.center,
                style: BmkgTheme.displayStyle(
                  fontSize: 23,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                'Selamat! Kamu telah mengeksplorasi seluruh 7 instrumen utama Taman Alat Stasiun Meteorologi Kelas I Mutiara SIS Al-Jufri Palu.',
                textAlign: TextAlign.center,
                style: BmkgTheme.bodyStyle(
                  fontSize: 13.5,
                  color: BmkgColors.brownMuted,
                  height: 1.4,
                ),
              ),
              const SizedBox(height: 18),
              Row(
                children: [
                  Expanded(
                    child: CozyPillButton(
                      label: 'Lanjut Tur',
                      height: 46,
                      backgroundColor: BmkgColors.cream,
                      onPressed: () => Navigator.of(context).pop(),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: CozyPillButton(
                      label: 'Lihat Lencana',
                      height: 46,
                      onPressed: () {
                        Navigator.of(context).pop();
                        onViewBadges();
                      },
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
