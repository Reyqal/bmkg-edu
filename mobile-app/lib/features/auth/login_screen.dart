import 'package:flutter/material.dart';
import '../../core/theme/app_theme.dart';
import '../../models/app_user.dart';
import '../../services/progress_service.dart';
import '../quiz/join_quiz_screen.dart';

class LoginScreen extends StatefulWidget {
  final ProgressService progress;

  const LoginScreen({super.key, required this.progress});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  bool _isRegisterTab = false;
  UserRole _selectedRole = UserRole.pelajarUmum;
  bool _obscurePassword = true;

  final _nameCtrl = TextEditingController();
  final _identifierCtrl = TextEditingController(text: 'rara.pelajar@email.com');
  final _passwordCtrl = TextEditingController(text: 'bmkgpalu123');
  final _schoolCtrl = TextEditingController(text: 'SMA Negeri 1 Palu');
  String _selectedLevel = 'SMA';

  @override
  void dispose() {
    _nameCtrl.dispose();
    _identifierCtrl.dispose();
    _passwordCtrl.dispose();
    _schoolCtrl.dispose();
    super.dispose();
  }

  Future<void> _submitAuth() async {
    final identifier = _identifierCtrl.text.trim();
    if (identifier.isEmpty) {
      _showNotice('Mohon isi email, nama pengguna, atau NIP terlebih dahulu.');
      return;
    }

    final displayName = _isRegisterTab && _nameCtrl.text.trim().isNotEmpty
        ? _nameCtrl.text.trim()
        : _selectedRole == UserRole.petugasBmkg
        ? 'Petugas BMKG Palu'
        : _deriveName(identifier);

    await widget.progress.signIn(
      AppUser(
        displayName: displayName,
        identifier: identifier,
        role: _selectedRole,
        schoolName: _selectedRole == UserRole.petugasBmkg
            ? 'Stamet Mutiara SIS Al-Jufri (WAML)'
            : (_schoolCtrl.text.trim().isEmpty
                  ? 'SMA Negeri 1 Palu'
                  : _schoolCtrl.text.trim()),
        educationLevel: _selectedRole == UserRole.petugasBmkg
            ? 'Petugas'
            : _selectedLevel,
      ),
    );
  }

  Future<void> _continueAsGuest() async {
    await widget.progress.signIn(
      const AppUser(
        displayName: 'Tamu Penjelajah',
        identifier: 'Mode Tanpa Akun · Privasi Aman',
        role: UserRole.tamu,
        schoolName: 'Pengunjung Umum Palu',
        educationLevel: 'Umum',
      ),
    );
  }

  Future<void> _signInGoogleDemo() async {
    await widget.progress.signIn(
      const AppUser(
        displayName: 'Raka Pratama',
        identifier: 'raka.pratama@gmail.com',
        role: UserRole.pelajarUmum,
        schoolName: 'SMA Negeri 1 Palu',
        educationLevel: 'SMA',
      ),
    );
  }

  void _openQuickQuizWithoutAccount() {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => JoinQuizScreen(progress: widget.progress),
      ),
    );
  }

  String _deriveName(String identifier) {
    final head = identifier.split('@').first.replaceAll(RegExp(r'[._]'), ' ');
    if (head.isEmpty) return 'Sobat BMKG';
    return head
        .split(' ')
        .where((s) => s.isNotEmpty)
        .map((s) => s[0].toUpperCase() + s.substring(1))
        .join(' ');
  }

  void _showNotice(String msg) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(msg, style: BmkgTheme.bodyStyle(color: BmkgColors.cream)),
        backgroundColor: BmkgColors.brown,
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: PastelBackdrop(
        child: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 20),
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 440),
                child: Column(
                  children: [
                    _buildBrandHeader(),
                    const SizedBox(height: 20),
                    CozyCard(
                      padding: const EdgeInsets.fromLTRB(20, 18, 20, 22),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          _buildModeTabs(),
                          const SizedBox(height: 16),
                          _buildRoleSelector(),
                          const SizedBox(height: 16),
                          if (_isRegisterTab) ...[
                            _fieldLabel('Nama Lengkap'),
                            const SizedBox(height: 6),
                            TextField(
                              controller: _nameCtrl,
                              decoration: const InputDecoration(
                                hintText: 'Contoh: Rara Puspita',
                              ),
                            ),
                            const SizedBox(height: 12),
                          ],
                          _fieldLabel(
                            _selectedRole == UserRole.petugasBmkg
                                ? 'NIP atau Username Petugas'
                                : 'Email atau Nama Pengguna',
                          ),
                          const SizedBox(height: 6),
                          TextField(
                            controller: _identifierCtrl,
                            decoration: InputDecoration(
                              hintText: _selectedRole == UserRole.petugasBmkg
                                  ? 'Contoh: 199504122020121001'
                                  : 'rara.pelajar@email.com',
                            ),
                          ),
                          const SizedBox(height: 12),
                          _fieldLabel('Kata Sandi'),
                          const SizedBox(height: 6),
                          TextField(
                            controller: _passwordCtrl,
                            obscureText: _obscurePassword,
                            decoration: InputDecoration(
                              hintText: 'Masukkan kata sandi',
                              suffixIcon: IconButton(
                                icon: Icon(
                                  _obscurePassword
                                      ? Icons.visibility_outlined
                                      : Icons.visibility_off_outlined,
                                  color: BmkgColors.brown,
                                ),
                                onPressed: () => setState(
                                  () => _obscurePassword = !_obscurePassword,
                                ),
                              ),
                            ),
                          ),
                          if (_isRegisterTab &&
                              _selectedRole == UserRole.pelajarUmum) ...[
                            const SizedBox(height: 12),
                            Row(
                              children: [
                                Expanded(
                                  flex: 3,
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      _fieldLabel('Asal Sekolah / Instansi'),
                                      const SizedBox(height: 6),
                                      TextField(
                                        controller: _schoolCtrl,
                                        decoration: const InputDecoration(
                                          hintText: 'SMAN 1 Palu',
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                                const SizedBox(width: 10),
                                Expanded(
                                  flex: 2,
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      _fieldLabel('Jenjang'),
                                      const SizedBox(height: 6),
                                      DropdownButtonFormField<String>(
                                        initialValue: _selectedLevel,
                                        isExpanded: true,
                                        items:
                                            const [
                                                  'SD',
                                                  'SMP',
                                                  'SMA',
                                                  'Mahasiswa',
                                                  'Umum',
                                                ]
                                                .map(
                                                  (e) => DropdownMenuItem(
                                                    value: e,
                                                    child: Text(e),
                                                  ),
                                                )
                                                .toList(),
                                        onChanged: (val) {
                                          if (val != null) {
                                            setState(
                                              () => _selectedLevel = val,
                                            );
                                          }
                                        },
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ],
                          const SizedBox(height: 18),
                          CozyPillButton(
                            label: _isRegisterTab
                                ? 'Daftar & Masuk BMKG Edu'
                                : 'Masuk ke BMKG Edu',
                            onPressed: _submitAuth,
                          ),
                          const SizedBox(height: 11),
                          if (_selectedRole == UserRole.pelajarUmum) ...[
                            CozyPillButton(
                              label: 'Masuk dengan Google',
                              icon: Icons.g_mobiledata_rounded,
                              backgroundColor: BmkgColors.cream,
                              onPressed: _signInGoogleDemo,
                            ),
                            const SizedBox(height: 11),
                          ],
                          CozyPillButton(
                            label: 'Lanjut sebagai Tamu (Tanpa Akun)',
                            icon: Icons.explore_outlined,
                            backgroundColor: BmkgColors.butter,
                            onPressed: _continueAsGuest,
                          ),
                          const SizedBox(height: 10),
                          TextButton.icon(
                            onPressed: _openQuickQuizWithoutAccount,
                            icon: const Icon(
                              Icons.qr_code_2_rounded,
                              size: 19,
                              color: BmkgColors.brown,
                            ),
                            label: Text(
                              'Masuk Kuis Tanpa Akun (Kode Sesi)',
                              style: BmkgTheme.bodyStyle(
                                fontSize: 13.5,
                                fontWeight: FontWeight.w700,
                                color: BmkgColors.brown,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),
                    Text(
                      'Petugas BMKG? Kelola sesi & analitik lengkap melalui Panel Web Admin.',
                      textAlign: TextAlign.center,
                      style: BmkgTheme.bodyStyle(
                        fontSize: 12.5,
                        color: BmkgColors.brownMuted,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildBrandHeader() {
    return Column(
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              width: 46,
              height: 46,
              decoration: BoxDecoration(
                color: BmkgColors.butter,
                shape: BoxShape.circle,
                border: Border.all(color: BmkgColors.brown, width: 2.2),
              ),
              child: const Icon(
                Icons.wb_sunny_outlined,
                color: BmkgColors.brown,
                size: 26,
              ),
            ),
            const SizedBox(width: 12),
            Text(
              'BMKG Edu',
              style: BmkgTheme.displayStyle(
                fontSize: 30,
                fontWeight: FontWeight.w700,
              ),
            ),
          ],
        ),
        const SizedBox(height: 6),
        Text(
          'Eksplorasi Taman Alat & Literasi Cuaca',
          style: BmkgTheme.bodyStyle(
            fontSize: 14,
            fontWeight: FontWeight.w500,
            color: BmkgColors.brownMuted,
          ),
        ),
      ],
    );
  }

  Widget _buildModeTabs() {
    return Row(
      children: [
        Expanded(
          child: InkWell(
            onTap: () => setState(() => _isRegisterTab = false),
            child: Column(
              children: [
                Text(
                  'Masuk',
                  style: BmkgTheme.displayStyle(
                    fontSize: 17,
                    color: !_isRegisterTab
                        ? BmkgColors.brown
                        : BmkgColors.brownMuted,
                  ),
                ),
                const SizedBox(height: 8),
                Container(
                  height: 3,
                  color: !_isRegisterTab
                      ? BmkgColors.brown
                      : BmkgColors.brown.withValues(alpha: 0.18),
                ),
              ],
            ),
          ),
        ),
        Expanded(
          child: InkWell(
            onTap: () => setState(() => _isRegisterTab = true),
            child: Column(
              children: [
                Text(
                  'Daftar Akun',
                  style: BmkgTheme.displayStyle(
                    fontSize: 17,
                    color: _isRegisterTab
                        ? BmkgColors.brown
                        : BmkgColors.brownMuted,
                  ),
                ),
                const SizedBox(height: 8),
                Container(
                  height: 3,
                  color: _isRegisterTab
                      ? BmkgColors.brown
                      : BmkgColors.brown.withValues(alpha: 0.18),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildRoleSelector() {
    return Row(
      children: [
        Expanded(
          child: _roleChip(
            role: UserRole.pelajarUmum,
            icon: Icons.school_outlined,
            label: 'Pelajar & Umum',
            activeBg: BmkgColors.sky,
          ),
        ),
        const SizedBox(width: 8),
        Expanded(
          child: _roleChip(
            role: UserRole.petugasBmkg,
            icon: Icons.badge_outlined,
            label: 'Petugas BMKG',
            activeBg: BmkgColors.greenSoft,
          ),
        ),
      ],
    );
  }

  Widget _roleChip({
    required UserRole role,
    required IconData icon,
    required String label,
    required Color activeBg,
  }) {
    final active = _selectedRole == role;
    return InkWell(
      onTap: () {
        setState(() {
          _selectedRole = role;
          if (role == UserRole.petugasBmkg &&
              _identifierCtrl.text.contains('@')) {
            _identifierCtrl.text = '199504122020121001';
          } else if (role == UserRole.pelajarUmum &&
              !_identifierCtrl.text.contains('@')) {
            _identifierCtrl.text = 'rara.pelajar@email.com';
          }
        });
      },
      borderRadius: BorderRadius.circular(20),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 180),
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
        decoration: BoxDecoration(
          color: active ? activeBg : BmkgColors.cream,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(
            color: active
                ? BmkgColors.brown
                : BmkgColors.brown.withValues(alpha: 0.35),
            width: active ? 2 : 1.4,
          ),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, size: 17, color: BmkgColors.brown),
            const SizedBox(width: 6),
            Flexible(
              child: Text(
                label,
                overflow: TextOverflow.ellipsis,
                style: BmkgTheme.bodyStyle(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _fieldLabel(String text) {
    return Text(
      text,
      style: BmkgTheme.bodyStyle(
        fontSize: 13,
        fontWeight: FontWeight.w700,
        color: BmkgColors.brown,
      ),
    );
  }
}
