import 'package:flutter/material.dart';
import '../../core/theme/app_theme.dart';
import '../../models/badge_model.dart';
import '../../services/progress_service.dart';

class BadgesScreen extends StatefulWidget {
  final ProgressService progress;

  const BadgesScreen({super.key, required this.progress});

  @override
  State<BadgesScreen> createState() => _BadgesScreenState();
}

class _BadgesScreenState extends State<BadgesScreen> {
  int _filterIndex = 0; // 0: Semua, 1: Terbuka, 2: Terkunci
  String _selectedBadgeId = EduBadge.catalog.first.id;

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: widget.progress,
      builder: (context, _) {
        final unlocked = widget.progress.unlockedBadges;
        final total = EduBadge.catalog.length;
        final unlockedCount = unlocked.length;
        final pct = ((unlockedCount / total) * 100).round();

        final filtered = EduBadge.catalog.where((b) {
          final isOpen = unlocked.containsKey(b.id);
          if (_filterIndex == 1) return isOpen;
          if (_filterIndex == 2) return !isOpen;
          return true;
        }).toList();

        final selectedBadge = EduBadge.catalog.firstWhere(
          (b) => b.id == _selectedBadgeId,
          orElse: () => EduBadge.catalog.first,
        );
        final selectedDate = unlocked[selectedBadge.id];

        return Scaffold(
          body: PastelBackdrop(
            child: SafeArea(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(18, 12, 18, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    _buildTopBar(context, unlockedCount, total),
                    const SizedBox(height: 16),
                    _buildSummaryCard(unlockedCount, total, pct),
                    const SizedBox(height: 14),
                    _buildFilterTabs(total, unlockedCount),
                    const SizedBox(height: 16),
                    Row(
                      children: [
                        Text(
                          'Koleksi Penghargaan',
                          style: BmkgTheme.displayStyle(fontSize: 18),
                        ),
                        const Spacer(),
                        Text(
                          'Ketuk untuk detail',
                          style: BmkgTheme.bodyStyle(
                            fontSize: 12.5,
                            color: BmkgColors.brownMuted,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    GridView.builder(
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      itemCount: filtered.length,
                      gridDelegate:
                          const SliverGridDelegateWithFixedCrossAxisCount(
                            crossAxisCount: 2,
                            crossAxisSpacing: 12,
                            mainAxisSpacing: 12,
                            childAspectRatio: 1.05,
                          ),
                      itemBuilder: (context, index) {
                        final badge = filtered[index];
                        final isOpen = unlocked.containsKey(badge.id);
                        final isSelected = badge.id == _selectedBadgeId;
                        return _badgeTile(badge, isOpen, isSelected);
                      },
                    ),
                    const SizedBox(height: 16),
                    _buildSelectedDetailCard(selectedBadge, selectedDate),
                  ],
                ),
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _buildTopBar(BuildContext context, int unlocked, int total) {
    return Row(
      children: [
        InkWell(
          onTap: () => Navigator.of(context).pop(),
          borderRadius: BorderRadius.circular(24),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
            decoration: BoxDecoration(
              color: BmkgColors.cream,
              borderRadius: BorderRadius.circular(24),
              border: Border.all(color: BmkgColors.brown, width: 2),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(
                  Icons.arrow_back_rounded,
                  size: 18,
                  color: BmkgColors.brown,
                ),
                const SizedBox(width: 6),
                Text('Kembali', style: BmkgTheme.displayStyle(fontSize: 14.5)),
              ],
            ),
          ),
        ),
        const Spacer(),
        Text('Lencana Saya', style: BmkgTheme.displayStyle(fontSize: 22)),
        const Spacer(),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 8),
          decoration: BoxDecoration(
            color: BmkgColors.butter,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: BmkgColors.brown, width: 2),
          ),
          child: Text(
            '$unlocked/$total',
            style: BmkgTheme.displayStyle(fontSize: 14),
          ),
        ),
      ],
    );
  }

  Widget _buildSummaryCard(int unlocked, int total, int pct) {
    final remaining = total - unlocked;
    final titleRank = widget.progress.isJuniorObserverUnlocked
        ? 'Junior Observer BMKG Edu'
        : 'Calon Pengamat';

    return CozyCard(
      padding: const EdgeInsets.all(18),
      child: Column(
        children: [
          Row(
            children: [
              Container(
                width: 64,
                height: 64,
                decoration: BoxDecoration(
                  color: BmkgColors.butter,
                  shape: BoxShape.circle,
                  border: Border.all(color: BmkgColors.brown, width: 2),
                ),
                child: const Icon(
                  Icons.workspace_premium_rounded,
                  size: 36,
                  color: BmkgColors.brown,
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 10,
                        vertical: 4,
                      ),
                      decoration: BoxDecoration(
                        color: BmkgColors.greenSoft,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: BmkgColors.brown, width: 1.4),
                      ),
                      child: Text(
                        titleRank,
                        style: BmkgTheme.bodyStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                          color: BmkgColors.greenDark,
                        ),
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      'Junior Observer Palu',
                      style: BmkgTheme.displayStyle(fontSize: 20),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: BmkgColors.peach.withValues(alpha: 0.45),
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: BmkgColors.brown, width: 1.8),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Text(
                      '$unlocked dari $total Lencana Terkumpul',
                      style: BmkgTheme.bodyStyle(
                        fontSize: 13.5,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const Spacer(),
                    Text(
                      '$pct%',
                      style: BmkgTheme.bodyStyle(
                        fontSize: 13.5,
                        fontWeight: FontWeight.w800,
                        color: BmkgColors.greenDark,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Container(
                  height: 14,
                  padding: const EdgeInsets.all(2),
                  decoration: BoxDecoration(
                    color: BmkgColors.cream,
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: BmkgColors.brown, width: 1.5),
                  ),
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(8),
                    child: LinearProgressIndicator(
                      value: unlocked / total,
                      backgroundColor: Colors.transparent,
                      valueColor: const AlwaysStoppedAnimation(
                        BmkgColors.green,
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  remaining == 0
                      ? 'Selamat! Seluruh lencana Pengamat Junior telah kamu raih!'
                      : 'Kumpulkan $remaining lencana lagi untuk melengkapi koleksi Pengamat Junior!',
                  style: BmkgTheme.bodyStyle(
                    fontSize: 12.5,
                    color: BmkgColors.brownMuted,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildFilterTabs(int total, int unlocked) {
    final locked = total - unlocked;
    final labels = [
      'Semua ($total)',
      'Terbuka ($unlocked)',
      'Terkunci ($locked)',
    ];
    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: BmkgColors.cream,
        borderRadius: BorderRadius.circular(26),
        border: Border.all(color: BmkgColors.brown, width: 2),
      ),
      child: Row(
        children: List.generate(3, (i) {
          final active = _filterIndex == i;
          return Expanded(
            child: InkWell(
              onTap: () => setState(() => _filterIndex = i),
              borderRadius: BorderRadius.circular(22),
              child: Container(
                padding: const EdgeInsets.symmetric(vertical: 8),
                decoration: BoxDecoration(
                  color: active ? BmkgColors.green : Colors.transparent,
                  borderRadius: BorderRadius.circular(22),
                  border: active
                      ? Border.all(color: BmkgColors.brown, width: 1.6)
                      : null,
                ),
                alignment: Alignment.center,
                child: Text(
                  labels[i],
                  style: BmkgTheme.bodyStyle(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ),
          );
        }),
      ),
    );
  }

  Widget _badgeTile(EduBadge badge, bool isOpen, bool isSelected) {
    final hint = badge.id == 'junior_observer'
        ? '${widget.progress.exploredCount}/7 Alat'
        : badge.requirementHint;

    return CozyCard(
      padding: const EdgeInsets.all(14),
      borderRadius: 24,
      color: isOpen
          ? BmkgColors.cream
          : BmkgColors.peach.withValues(alpha: 0.72),
      borderColor: isSelected
          ? BmkgColors.greenDark
          : (isOpen ? BmkgColors.brown : BmkgColors.peachBorder),
      borderWidth: isSelected ? 2.6 : 2,
      onTap: () => setState(() => _selectedBadgeId = badge.id),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Container(
            width: 50,
            height: 50,
            decoration: BoxDecoration(
              color: isOpen ? badge.accentBg : BmkgColors.cream,
              shape: BoxShape.circle,
              border: Border.all(
                color: isOpen ? BmkgColors.brown : BmkgColors.brownMuted,
                width: 1.8,
              ),
            ),
            child: Icon(
              isOpen ? badge.icon : Icons.lock_outline_rounded,
              color: isOpen ? badge.iconColor : BmkgColors.brownMuted,
              size: 25,
            ),
          ),
          const SizedBox(height: 10),
          Text(
            badge.shortTitle,
            textAlign: TextAlign.center,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: BmkgTheme.displayStyle(fontSize: 15.5),
          ),
          const SizedBox(height: 8),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
            decoration: BoxDecoration(
              color: isOpen ? BmkgColors.greenSoft : BmkgColors.cream,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(
                color: isOpen ? BmkgColors.brown : BmkgColors.peachBorder,
                width: 1.4,
              ),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                if (isOpen) ...[
                  const Icon(
                    Icons.check_circle_outline_rounded,
                    size: 14,
                    color: BmkgColors.greenDark,
                  ),
                  const SizedBox(width: 4),
                ],
                Text(
                  isOpen ? 'Terbuka' : hint,
                  style: BmkgTheme.bodyStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w700,
                    color: isOpen
                        ? BmkgColors.greenDark
                        : BmkgColors.brownMuted,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSelectedDetailCard(EduBadge badge, String? date) {
    final isOpen = date != null;
    return CozyCard(
      padding: const EdgeInsets.all(16),
      borderRadius: 22,
      color: isOpen ? BmkgColors.butter : BmkgColors.cream,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  badge.title,
                  style: BmkgTheme.displayStyle(fontSize: 17),
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 4,
                ),
                decoration: BoxDecoration(
                  color: isOpen ? BmkgColors.greenSoft : BmkgColors.creamSoft,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: BmkgColors.brown, width: 1.4),
                ),
                child: Text(
                  isOpen ? 'Diraih · $date' : 'Belum Diraih',
                  style: BmkgTheme.bodyStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w700,
                    color: isOpen
                        ? BmkgColors.greenDark
                        : BmkgColors.brownMuted,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Text(
            badge.description,
            style: BmkgTheme.bodyStyle(
              fontSize: 13.5,
              color: BmkgColors.brown,
              height: 1.4,
            ),
          ),
        ],
      ),
    );
  }
}
