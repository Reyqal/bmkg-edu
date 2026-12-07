import 'package:flutter/material.dart';
import '../../core/theme/app_theme.dart';
import '../../services/progress_service.dart';
import '../../services/quiz_service.dart';
import 'live_quiz_screen.dart';
import 'qr_scanner_screen.dart';

/// Layar Gabung Kuis (Input Room Code & Scan QR Sesi) — ui_references/Masuk Sesi Kuis — BMKG Edu.png
class JoinQuizScreen extends StatefulWidget {
  final ProgressService progress;
  final String? initialRoomCode;

  const JoinQuizScreen({
    super.key,
    required this.progress,
    this.initialRoomCode,
  });

  @override
  State<JoinQuizScreen> createState() => _JoinQuizScreenState();
}

class _JoinQuizScreenState extends State<JoinQuizScreen> {
  late final TextEditingController _codeCtrl;
  late final TextEditingController _nameCtrl;
  bool _joining = false;
  String? _errorText;

  @override
  void initState() {
    super.initState();
    _codeCtrl = TextEditingController(text: widget.initialRoomCode ?? '');
    _nameCtrl = TextEditingController(
      text: widget.progress.currentUser?.displayName ?? '',
    );
  }

  @override
  void dispose() {
    _codeCtrl.dispose();
    _nameCtrl.dispose();
    super.dispose();
  }

  Future<void> _scanQrSesi() async {
    final scanned = await Navigator.of(context).push<String>(
      MaterialPageRoute(
        builder: (_) => const QrScannerScreen(
          title: 'Scan QR Sesi Kuis',
          subtitle: 'Arahkan kamera ke QR Code di layar proyektor kelas.',
        ),
      ),
    );
    if (scanned == null || !mounted) return;
    await widget.progress.recordQrScanUsed();
    setState(() {
      _codeCtrl.text = QuizService.normalizeRoomCode(scanned);
      _errorText = null;
    });
  }

  Future<void> _joinSession() async {
    final code = QuizService.normalizeRoomCode(_codeCtrl.text);
    final nickname = _nameCtrl.text.trim();

    if (code.length < 4) {
      setState(
        () => _errorText = 'Masukkan 6 karakter Kode Sesi (contoh: PLU204).',
      );
      return;
    }
    if (nickname.isEmpty) {
      setState(
        () => _errorText = 'Mohon isi Nama Panggilan kamu terlebih dahulu.',
      );
      return;
    }

    setState(() {
      _joining = true;
      _errorText = null;
    });

    final result = await QuizService.instance.joinByRoomCode(code);
    if (!mounted) return;

    setState(() => _joining = false);

    if (result == null) {
      setState(() {
        _errorText =
            'Sesi "$code" tidak ditemukan. Pastikan kode benar atau coba kode demo: PLU204 / PALU01.';
      });
      return;
    }

    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => LiveQuizScreen(
          progress: widget.progress,
          session: result.session,
          questions: result.questions,
          nickname: nickname,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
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
                      'Gabung Kuis',
                      style: BmkgTheme.displayStyle(
                        fontSize: 23,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const Spacer(),
                    CozyCircleButton(
                      icon: Icons.help_outline_rounded,
                      backgroundColor: BmkgColors.butter,
                      onTap: () {
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            content: Text(
                              'Minta 6 digit Kode Sesi ke pemateri BMKG, atau coba kode demo PLU204 / PALU01.',
                              style: BmkgTheme.bodyStyle(
                                color: BmkgColors.cream,
                              ),
                            ),
                            backgroundColor: BmkgColors.brown,
                          ),
                        );
                      },
                    ),
                  ],
                ),
              ),
              Expanded(
                child: Center(
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 20,
                      vertical: 16,
                    ),
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 440),
                      child: CozyCard(
                        padding: const EdgeInsets.fromLTRB(20, 22, 20, 22),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            Center(
                              child: Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 14,
                                  vertical: 7,
                                ),
                                decoration: BoxDecoration(
                                  color: BmkgColors.sky,
                                  borderRadius: BorderRadius.circular(20),
                                  border: Border.all(
                                    color: BmkgColors.brown,
                                    width: 1.6,
                                  ),
                                ),
                                child: Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    const Icon(
                                      Icons.school_outlined,
                                      size: 17,
                                      color: BmkgColors.skyText,
                                    ),
                                    const SizedBox(width: 6),
                                    Text(
                                      'Kuis Kelas Langsung',
                                      style: BmkgTheme.bodyStyle(
                                        fontSize: 13,
                                        fontWeight: FontWeight.w700,
                                        color: BmkgColors.skyText,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                            const SizedBox(height: 14),
                            Text(
                              'Siap Adu Cepat Cuaca?',
                              textAlign: TextAlign.center,
                              style: BmkgTheme.displayStyle(
                                fontSize: 22,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            const SizedBox(height: 6),
                            Text(
                              'Masukkan kode sesi dari pemateri atau pindai QR di layar proyektor',
                              textAlign: TextAlign.center,
                              style: BmkgTheme.bodyStyle(
                                fontSize: 13.5,
                                color: BmkgColors.brownMuted,
                              ),
                            ),
                            const SizedBox(height: 18),
                            Text(
                              'Masukkan Kode Sesi (Room Code: PLU204)',
                              style: BmkgTheme.bodyStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            const SizedBox(height: 8),
                            TextField(
                              controller: _codeCtrl,
                              textAlign: TextAlign.center,
                              textCapitalization: TextCapitalization.characters,
                              style: BmkgTheme.displayStyle(
                                fontSize: 22,
                                fontWeight: FontWeight.w700,
                              ),
                              decoration: InputDecoration(
                                filled: true,
                                fillColor: BmkgColors.peach.withValues(
                                  alpha: 0.65,
                                ),
                                hintText: 'PLU204',
                                hintStyle: BmkgTheme.displayStyle(
                                  fontSize: 22,
                                  color: BmkgColors.brownMuted.withValues(
                                    alpha: 0.45,
                                  ),
                                ),
                              ),
                            ),
                            const SizedBox(height: 12),
                            CozyPillButton(
                              label: 'Scan QR Sesi',
                              icon: Icons.qr_code_scanner_rounded,
                              backgroundColor: BmkgColors.butter,
                              onPressed: _scanQrSesi,
                            ),
                            const SizedBox(height: 16),
                            Text(
                              'Nama Panggilan',
                              style: BmkgTheme.bodyStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            const SizedBox(height: 8),
                            TextField(
                              controller: _nameCtrl,
                              decoration: const InputDecoration(
                                hintText: 'Contoh: Bagas',
                              ),
                            ),
                            if (_errorText != null) ...[
                              const SizedBox(height: 10),
                              Container(
                                padding: const EdgeInsets.all(10),
                                decoration: BoxDecoration(
                                  color: BmkgColors.coralSoft,
                                  borderRadius: BorderRadius.circular(14),
                                  border: Border.all(
                                    color: BmkgColors.coral,
                                    width: 1.4,
                                  ),
                                ),
                                child: Text(
                                  _errorText!,
                                  style: BmkgTheme.bodyStyle(
                                    fontSize: 12.5,
                                    fontWeight: FontWeight.w600,
                                    color: BmkgColors.coral,
                                  ),
                                ),
                              ),
                            ],
                            const SizedBox(height: 18),
                            CozyPillButton(
                              label: 'Mulai Kuis',
                              isLoading: _joining,
                              onPressed: _joinSession,
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.only(bottom: 14),
                child: Text(
                  'Terhubung langsung dengan papan skor kelas (Web & Android)',
                  style: BmkgTheme.bodyStyle(
                    fontSize: 12.5,
                    color: BmkgColors.brownMuted,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
