import 'package:flutter/material.dart';
import '../../core/theme/app_theme.dart';
import '../../models/app_user.dart';
import '../../models/badge_model.dart';
import '../../services/progress_service.dart';
import '../badges/badges_screen.dart';

class ProfileScreen extends StatelessWidget {
  final ProgressService progress;

  const ProfileScreen({super.key, required this.progress});

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: progress,
      builder: (context, _) {
        final user = progress.currentUser;
        final badgeCount = progress.unlockedBadges.length;
        final totalBadges = EduBadge.catalog.length;

        return Scaffold(
          body: PastelBackdrop(
            child: SafeArea(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(18, 12, 18, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    _buildTopBar(context),
                    const SizedBox(height: 16),
                    _buildIdentityCard(user),
                    const SizedBox(height: 14),
                    _buildStatsRow(badgeCount, totalBadges),
                    const SizedBox(height: 14),
                    _buildRecentBadgesCard(context),
                    const SizedBox(height: 14),
                    _buildSettingsCard(context, user),
                    const SizedBox(height: 16),
                    CozyPillButton(
                      label: 'Keluar dari Akun',
                      icon: Icons.logout_rounded,
                      backgroundColor: BmkgColors.peach,
                      foregroundColor: const Color(0xFF7D2E28),
                      onPressed: () async {
                        await progress.signOut();
                        if (context.mounted) {
                          Navigator.of(context).popUntil((r) => r.isFirst);
                        }
                      },
                    ),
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
        Text('Profil Saya', style: BmkgTheme.displayStyle(fontSize: 22)),
        const Spacer(),
        CozyCircleButton(
          icon: Icons.edit_outlined,
          tooltip: 'Ubah Asal Sekolah',
          onTap: () => _showEditSchoolDialog(context),
        ),
      ],
    );
  }

  Widget _buildIdentityCard(AppUser? user) {
    final role = user?.role ?? UserRole.tamu;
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
                  Icons.face_retouching_natural_rounded,
                  size: 34,
                  color: BmkgColors.brown,
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Wrap(
                      spacing: 6,
                      runSpacing: 4,
                      children: [
                        _miniTag(
                          role.badgeTitle,
                          BmkgColors.greenSoft,
                          BmkgColors.greenDark,
                        ),
                        _miniTag(
                          role.label,
                          BmkgColors.sky,
                          BmkgColors.skyText,
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(
                      user?.displayName ?? 'Tamu Penjelajah',
                      style: BmkgTheme.displayStyle(fontSize: 20),
                    ),
                    Text(
                      '${user?.schoolName ?? "Pengunjung Umum"} · ${user?.educationLevel ?? "Umum"}',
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
          const SizedBox(height: 14),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            decoration: BoxDecoration(
              color: BmkgColors.peach.withValues(alpha: 0.45),
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: BmkgColors.peachBorder, width: 1.5),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    user?.identifier ?? 'Mode Tanpa Akun',
                    overflow: TextOverflow.ellipsis,
                    style: BmkgTheme.bodyStyle(
                      fontSize: 13,
                      color: BmkgColors.brown,
                    ),
                  ),
                ),
                Text(
                  'Aktif',
                  style: BmkgTheme.bodyStyle(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w800,
                    color: BmkgColors.greenDark,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _miniTag(String label, Color bg, Color fg) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: BmkgColors.brown, width: 1.3),
      ),
      child: Text(
        label,
        style: BmkgTheme.bodyStyle(
          fontSize: 11.5,
          fontWeight: FontWeight.w700,
          color: fg,
        ),
      ),
    );
  }

  Widget _buildStatsRow(int badgeCount, int totalBadges) {
    return Row(
      children: [
        Expanded(
          child: CozyCard(
            padding: const EdgeInsets.symmetric(vertical: 14),
            borderRadius: 22,
            child: Column(
              children: [
                Text(
                  '${progress.totalPoints}',
                  style: BmkgTheme.displayStyle(
                    fontSize: 22,
                    color: BmkgColors.greenDark,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  'Total Poin',
                  style: BmkgTheme.bodyStyle(
                    fontSize: 12,
                    color: BmkgColors.brownMuted,
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: CozyCard(
            padding: const EdgeInsets.symmetric(vertical: 14),
            borderRadius: 22,
            child: Column(
              children: [
                Text(
                  '${progress.quizSessionsCount}',
                  style: BmkgTheme.displayStyle(fontSize: 22),
                ),
                const SizedBox(height: 2),
                Text(
                  'Sesi Kuis',
                  style: BmkgTheme.bodyStyle(
                    fontSize: 12,
                    color: BmkgColors.brownMuted,
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: CozyCard(
            padding: const EdgeInsets.symmetric(vertical: 14),
            borderRadius: 22,
            color: BmkgColors.butter,
            child: Column(
              children: [
                Text(
                  '$badgeCount/$totalBadges',
                  style: BmkgTheme.displayStyle(fontSize: 22),
                ),
                const SizedBox(height: 2),
                Text(
                  'Lencana',
                  style: BmkgTheme.bodyStyle(
                    fontSize: 12,
                    color: BmkgColors.brownMuted,
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildRecentBadgesCard(BuildContext context) {
    final preview = EduBadge.catalog.take(3).toList();
    return CozyCard(
      padding: const EdgeInsets.all(16),
      child: Column(
        children: [
          Row(
            children: [
              Text(
                'Lencana Terbaru',
                style: BmkgTheme.displayStyle(fontSize: 17),
              ),
              const Spacer(),
              TextButton(
                onPressed: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => BadgesScreen(progress: progress),
                    ),
                  );
                },
                child: Text(
                  'Lihat Semua →',
                  style: BmkgTheme.bodyStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                    color: BmkgColors.greenDark,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Row(
            children: preview.map((b) {
              final open = progress.unlockedBadges.containsKey(b.id);
              return Expanded(
                child: Container(
                  margin: const EdgeInsets.symmetric(horizontal: 4),
                  padding: const EdgeInsets.symmetric(
                    vertical: 12,
                    horizontal: 6,
                  ),
                  decoration: BoxDecoration(
                    color: open ? b.accentBg : BmkgColors.creamSoft,
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(color: BmkgColors.brown, width: 1.6),
                  ),
                  child: Column(
                    children: [
                      Icon(
                        open ? b.icon : Icons.lock_outline_rounded,
                        color: open ? b.iconColor : BmkgColors.brownMuted,
                        size: 24,
                      ),
                      const SizedBox(height: 6),
                      Text(
                        b.shortTitle,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: BmkgTheme.bodyStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ],
                  ),
                ),
              );
            }).toList(),
          ),
        ],
      ),
    );
  }

  Widget _buildSettingsCard(BuildContext context, AppUser? user) {
    return CozyCard(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      child: Column(
        children: [
          ListTile(
            contentPadding: EdgeInsets.zero,
            leading: const Icon(
              Icons.school_outlined,
              color: BmkgColors.greenDark,
            ),
            title: Text(
              'Asal Sekolah & Jenjang',
              style: BmkgTheme.bodyStyle(
                fontSize: 14,
                fontWeight: FontWeight.w700,
              ),
            ),
            subtitle: Text(
              '${user?.schoolName ?? "Pengunjung Umum"} · ${user?.educationLevel ?? "Umum"}',
              style: BmkgTheme.bodyStyle(
                fontSize: 12.5,
                color: BmkgColors.brownMuted,
              ),
            ),
            trailing: const Icon(
              Icons.chevron_right_rounded,
              color: BmkgColors.brown,
            ),
            onTap: () => _showEditSchoolDialog(context),
          ),
          const Divider(height: 1),
          SwitchListTile(
            contentPadding: EdgeInsets.zero,
            secondary: const Icon(
              Icons.volume_up_outlined,
              color: BmkgColors.greenDark,
            ),
            title: Text(
              'Audio Guide Otomatis',
              style: BmkgTheme.bodyStyle(
                fontSize: 14,
                fontWeight: FontWeight.w700,
              ),
            ),
            subtitle: Text(
              'Aktif otomatis saat membuka detail alat',
              style: BmkgTheme.bodyStyle(
                fontSize: 12.5,
                color: BmkgColors.brownMuted,
              ),
            ),
            activeThumbColor: BmkgColors.cream,
            activeTrackColor: BmkgColors.green,
            value: progress.autoAudioGuide,
            onChanged: (v) => progress.toggleAutoAudioGuide(v),
          ),
          const Divider(height: 1),
          ListTile(
            contentPadding: EdgeInsets.zero,
            leading: const Icon(
              Icons.history_rounded,
              color: BmkgColors.greenDark,
            ),
            title: Text(
              'Riwayat Kuis Terakhir',
              style: BmkgTheme.bodyStyle(
                fontSize: 14,
                fontWeight: FontWeight.w700,
              ),
            ),
            subtitle: Text(
              progress.lastQuizSummary,
              style: BmkgTheme.bodyStyle(
                fontSize: 12.5,
                color: BmkgColors.brownMuted,
              ),
            ),
          ),
        ],
      ),
    );
  }

  void _showEditSchoolDialog(BuildContext context) {
    final user = progress.currentUser;
    final schoolCtrl = TextEditingController(
      text: user?.schoolName ?? 'SMA Negeri 1 Palu',
    );
    String level = user?.educationLevel ?? 'SMA';
    if (!const ['SD', 'SMP', 'SMA', 'Mahasiswa', 'Umum'].contains(level)) {
      level = 'Umum';
    }

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => Dialog(
          backgroundColor: Colors.transparent,
          child: CozyCard(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  'Ubah Asal Sekolah & Jenjang',
                  style: BmkgTheme.displayStyle(fontSize: 18),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: schoolCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Nama Sekolah / Instansi',
                  ),
                ),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  initialValue: level,
                  decoration: const InputDecoration(labelText: 'Jenjang'),
                  items: const ['SD', 'SMP', 'SMA', 'Mahasiswa', 'Umum']
                      .map((e) => DropdownMenuItem(value: e, child: Text(e)))
                      .toList(),
                  onChanged: (val) {
                    if (val != null) setModalState(() => level = val);
                  },
                ),
                const SizedBox(height: 16),
                CozyPillButton(
                  label: 'Simpan Perubahan',
                  onPressed: () async {
                    await progress.updateSchoolInfo(
                      schoolName: schoolCtrl.text.trim().isEmpty
                          ? 'Pengunjung Umum'
                          : schoolCtrl.text.trim(),
                      educationLevel: level,
                    );
                    if (ctx.mounted) Navigator.of(ctx).pop();
                  },
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
