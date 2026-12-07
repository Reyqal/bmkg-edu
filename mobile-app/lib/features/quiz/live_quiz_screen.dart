import 'dart:async';
import 'package:flutter/material.dart';
import '../../core/theme/app_theme.dart';
import '../../models/quiz_models.dart';
import '../../services/progress_service.dart';
import '../../services/quiz_service.dart';

/// Layar Soal Kuis & Live Leaderboard + Survei Kepuasan 1-5 di akhir sesi
/// Mengacu pada ui_references/Soal Kuis & Live Leaderboard — BMKG Edu.png
class LiveQuizScreen extends StatefulWidget {
  final ProgressService progress;
  final QuizSession session;
  final List<QuizQuestion> questions;
  final String nickname;

  const LiveQuizScreen({
    super.key,
    required this.progress,
    required this.session,
    required this.questions,
    required this.nickname,
  });

  @override
  State<LiveQuizScreen> createState() => _LiveQuizScreenState();
}

class _LiveQuizScreenState extends State<LiveQuizScreen> {
  static const int _secondsPerQuestion = 25;

  int _currentIndex = 0;
  int _secondsLeft = _secondsPerQuestion;
  Timer? _timer;
  String? _selectedOption;
  int _totalScore = 0;
  int _correctCount = 0;
  bool _finished = false;
  int _rating = 5;
  bool _ratingSent = false;
  List<LeaderboardEntry> _leaderboard = const [];

  @override
  void initState() {
    super.initState();
    _startTimer();
    _refreshLeaderboard();
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  void _startTimer() {
    _timer?.cancel();
    setState(() => _secondsLeft = _secondsPerQuestion);
    _timer = Timer.periodic(const Duration(seconds: 1), (t) {
      if (!mounted) {
        t.cancel();
        return;
      }
      if (_secondsLeft <= 1) {
        t.cancel();
        if (_selectedOption == null) {
          _chooseOption('TIMEOUT');
        }
      } else {
        setState(() => _secondsLeft -= 1);
      }
    });
  }

  Future<void> _chooseOption(String optionKey) async {
    if (_selectedOption != null) return;
    _timer?.cancel();

    final q = widget.questions[_currentIndex];
    final elapsed = _secondsPerQuestion - _secondsLeft;
    final isCorrect = optionKey == q.jawabanBenar;
    final speedBonus = isCorrect ? (_secondsLeft.clamp(0, 15) * 5) : 0;

    setState(() {
      _selectedOption = optionKey;
      if (isCorrect) {
        _correctCount += 1;
        _totalScore += 200 + speedBonus;
      }
    });

    if (optionKey != 'TIMEOUT') {
      await QuizService.instance.submitAnswer(
        session: widget.session,
        namaPeserta: widget.nickname,
        question: q,
        jawabanDipilih: optionKey,
        isCorrect: isCorrect,
        waktuJawabDetik: elapsed,
      );
    }

    await _refreshLeaderboard();
  }

  Future<void> _refreshLeaderboard() async {
    final rows = await QuizService.instance.fetchLeaderboard(
      session: widget.session,
      currentUserName: widget.nickname,
      localScore: _totalScore,
      localCorrect: _correctCount,
    );
    if (!mounted) return;
    setState(() => _leaderboard = rows);
  }

  Future<void> _nextQuestion() async {
    if (_currentIndex + 1 < widget.questions.length) {
      setState(() {
        _currentIndex += 1;
        _selectedOption = null;
      });
      _startTimer();
    } else {
      final pct = ((_correctCount / widget.questions.length) * 100).round();
      await widget.progress.recordQuizCompleted(
        quizTitle: widget.session.judulPaket,
        earnedPoints: _totalScore,
        percentScore: pct,
      );
      if (!mounted) return;
      setState(() => _finished = true);
    }
  }

  Future<void> _submitRating() async {
    await QuizService.instance.submitSatisfactionRating(
      session: widget.session,
      namaPeserta: widget.nickname,
      rating: _rating,
    );
    if (!mounted) return;
    setState(() => _ratingSent = true);
  }

  @override
  Widget build(BuildContext context) {
    if (_finished) return _buildResultView();

    final q = widget.questions[_currentIndex];
    final progressRatio = (_currentIndex + 1) / widget.questions.length;
    final formattedTime = '00:${_secondsLeft.toString().padLeft(2, '0')}';

    return Scaffold(
      body: PastelBackdrop(
        skyTop: true,
        child: SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(18, 12, 18, 14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // Baris HUD atas: Soal X/N & Timer
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 14,
                        vertical: 8,
                      ),
                      decoration: BoxDecoration(
                        color: BmkgColors.cream,
                        borderRadius: BorderRadius.circular(22),
                        border: Border.all(color: BmkgColors.brown, width: 2),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(
                            Icons.fact_check_outlined,
                            size: 18,
                            color: BmkgColors.brown,
                          ),
                          const SizedBox(width: 6),
                          Text(
                            'Soal ${_currentIndex + 1}/${widget.questions.length}',
                            style: BmkgTheme.displayStyle(fontSize: 15),
                          ),
                        ],
                      ),
                    ),
                    const Spacer(),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 14,
                        vertical: 8,
                      ),
                      decoration: BoxDecoration(
                        color: _secondsLeft <= 7
                            ? BmkgColors.coralSoft
                            : BmkgColors.butter,
                        borderRadius: BorderRadius.circular(22),
                        border: Border.all(color: BmkgColors.brown, width: 2),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            Icons.timer_outlined,
                            size: 18,
                            color: _secondsLeft <= 7
                                ? BmkgColors.coral
                                : BmkgColors.brown,
                          ),
                          const SizedBox(width: 6),
                          Text(
                            formattedTime,
                            style: BmkgTheme.displayStyle(
                              fontSize: 15,
                              color: _secondsLeft <= 7
                                  ? BmkgColors.coral
                                  : BmkgColors.brown,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                // Progress bar soal
                Container(
                  height: 12,
                  padding: const EdgeInsets.all(1.5),
                  decoration: BoxDecoration(
                    color: BmkgColors.cream,
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: BmkgColors.brown, width: 1.6),
                  ),
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(8),
                    child: LinearProgressIndicator(
                      value: progressRatio,
                      backgroundColor: Colors.transparent,
                      valueColor: const AlwaysStoppedAnimation(
                        BmkgColors.green,
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 14),
                Expanded(
                  child: SingleChildScrollView(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        // Kartu Pertanyaan
                        CozyCard(
                          padding: const EdgeInsets.all(18),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Flexible(
                                    child: Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 11,
                                        vertical: 5,
                                      ),
                                      decoration: BoxDecoration(
                                        color: BmkgColors.sky,
                                        borderRadius: BorderRadius.circular(16),
                                        border: Border.all(
                                          color: BmkgColors.brown,
                                          width: 1.4,
                                        ),
                                      ),
                                      child: Text(
                                        q.kategoriTopik,
                                        overflow: TextOverflow.ellipsis,
                                        style: BmkgTheme.bodyStyle(
                                          fontSize: 12,
                                          fontWeight: FontWeight.w700,
                                          color: BmkgColors.skyText,
                                        ),
                                      ),
                                    ),
                                  ),
                                  const SizedBox(width: 8),
                                  Text(
                                    '+200 Poin',
                                    style: BmkgTheme.bodyStyle(
                                      fontSize: 12.5,
                                      fontWeight: FontWeight.w700,
                                      color: BmkgColors.brownMuted,
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 14),
                              Text(
                                q.pertanyaan,
                                style: BmkgTheme.displayStyle(
                                  fontSize: 18.5,
                                  fontWeight: FontWeight.w600,
                                  height: 1.32,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 12),
                        _optionButton('A', q.opsiA, BmkgColors.sky, q),
                        const SizedBox(height: 9),
                        _optionButton('B', q.opsiB, BmkgColors.greenSoft, q),
                        const SizedBox(height: 9),
                        _optionButton('C', q.opsiC, BmkgColors.butter, q),
                        const SizedBox(height: 9),
                        _optionButton('D', q.opsiD, BmkgColors.peach, q),
                        if (_selectedOption != null) ...[
                          const SizedBox(height: 12),
                          CozyCard(
                            padding: const EdgeInsets.all(14),
                            borderRadius: 20,
                            color: _selectedOption == q.jawabanBenar
                                ? BmkgColors.greenSoft
                                : BmkgColors.coralSoft,
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  _selectedOption == q.jawabanBenar
                                      ? 'Jawaban Benar! Hebat sekali!'
                                      : _selectedOption == 'TIMEOUT'
                                      ? 'Waktu Habis! Kunci: ${q.jawabanBenar}'
                                      : 'Belum Tepat · Kunci Jawaban: ${q.jawabanBenar}',
                                  style: BmkgTheme.displayStyle(
                                    fontSize: 15.5,
                                    color: _selectedOption == q.jawabanBenar
                                        ? BmkgColors.greenDark
                                        : BmkgColors.coral,
                                  ),
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  q.penjelasanEdukasi,
                                  style: BmkgTheme.bodyStyle(
                                    fontSize: 13,
                                    height: 1.4,
                                  ),
                                ),
                                const SizedBox(height: 10),
                                CozyPillButton(
                                  label:
                                      _currentIndex + 1 <
                                          widget.questions.length
                                      ? 'Soal Berikutnya'
                                      : 'Lihat Hasil Akhir',
                                  height: 44,
                                  onPressed: _nextQuestion,
                                ),
                              ],
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 10),
                _buildLiveLeaderboardStrip(),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _optionButton(
    String letter,
    String text,
    Color baseColor,
    QuizQuestion q,
  ) {
    final answered = _selectedOption != null;
    final isPicked = _selectedOption == letter;
    final isRight = q.jawabanBenar == letter;

    Color bg = baseColor;
    Color border = BmkgColors.brown;
    if (answered) {
      if (isRight) {
        bg = BmkgColors.green.withValues(alpha: 0.45);
        border = BmkgColors.greenDark;
      } else if (isPicked) {
        bg = BmkgColors.coralSoft;
        border = BmkgColors.coral;
      } else {
        bg = BmkgColors.cream;
      }
    }

    return CozyCard(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      borderRadius: 22,
      color: bg,
      borderColor: border,
      borderWidth: isPicked || (answered && isRight) ? 2.6 : 2,
      onTap: answered ? null : () => _chooseOption(letter),
      child: Row(
        children: [
          Container(
            width: 34,
            height: 34,
            decoration: BoxDecoration(
              color: BmkgColors.cream,
              shape: BoxShape.circle,
              border: Border.all(color: border, width: 1.8),
            ),
            alignment: Alignment.center,
            child: Text(letter, style: BmkgTheme.displayStyle(fontSize: 15)),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              text,
              style: BmkgTheme.bodyStyle(
                fontSize: 14,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
          if (answered && isRight)
            const Icon(Icons.check_circle_rounded, color: BmkgColors.greenDark),
          if (answered && isPicked && !isRight)
            const Icon(Icons.cancel_rounded, color: BmkgColors.coral),
        ],
      ),
    );
  }

  Widget _buildLiveLeaderboardStrip() {
    return CozyCard(
      padding: const EdgeInsets.fromLTRB(14, 10, 14, 12),
      borderRadius: 22,
      child: Column(
        children: [
          Row(
            children: [
              const Icon(
                Icons.bar_chart_rounded,
                size: 18,
                color: BmkgColors.brown,
              ),
              const SizedBox(width: 6),
              Text(
                'Peringkat Skor Sementara',
                style: BmkgTheme.displayStyle(fontSize: 14.5),
              ),
              const Spacer(),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 3,
                ),
                decoration: BoxDecoration(
                  color: BmkgColors.greenSoft,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: BmkgColors.brown, width: 1.3),
                ),
                child: Text(
                  widget.session.isDemoOffline ? 'Simulasi' : 'Langsung',
                  style: BmkgTheme.bodyStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w700,
                    color: BmkgColors.greenDark,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Row(
            children: List.generate(_leaderboard.take(3).length, (i) {
              final entry = _leaderboard[i];
              final pillColor = entry.isCurrentUser
                  ? BmkgColors.green
                  : (i == 0 ? BmkgColors.butter : BmkgColors.peach);
              return Expanded(
                child: Container(
                  margin: EdgeInsets.only(right: i < 2 ? 8 : 0),
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 7,
                  ),
                  decoration: BoxDecoration(
                    color: pillColor,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: BmkgColors.brown, width: 1.6),
                  ),
                  child: Column(
                    children: [
                      Text(
                        '${i + 1}. ${entry.namaPeserta}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: BmkgTheme.bodyStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      Text(
                        '${entry.totalSkor}',
                        style: BmkgTheme.displayStyle(fontSize: 15),
                      ),
                    ],
                  ),
                ),
              );
            }),
          ),
        ],
      ),
    );
  }

  Widget _buildResultView() {
    final pct = ((_correctCount / widget.questions.length) * 100).round();
    return Scaffold(
      body: PastelBackdrop(
        child: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(20),
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 440),
                child: CozyCard(
                  child: Column(
                    children: [
                      Container(
                        width: 76,
                        height: 76,
                        decoration: BoxDecoration(
                          color: BmkgColors.butter,
                          shape: BoxShape.circle,
                          border: Border.all(
                            color: BmkgColors.brown,
                            width: 2.4,
                          ),
                        ),
                        child: const Icon(
                          Icons.emoji_events_rounded,
                          size: 42,
                          color: BmkgColors.brown,
                        ),
                      ),
                      const SizedBox(height: 12),
                      Text(
                        'Kuis Selesai!',
                        style: BmkgTheme.displayStyle(
                          fontSize: 25,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        '${widget.session.judulPaket} · ${widget.session.namaInstansi}',
                        textAlign: TextAlign.center,
                        style: BmkgTheme.bodyStyle(
                          fontSize: 13,
                          color: BmkgColors.brownMuted,
                        ),
                      ),
                      const SizedBox(height: 16),
                      Row(
                        children: [
                          Expanded(
                            child: _resultStat('Skor Total', '$_totalScore'),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: _resultStat(
                              'Benar',
                              '$_correctCount/${widget.questions.length} ($pct%)',
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 18),
                      Container(
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: BmkgColors.sky.withValues(alpha: 0.5),
                          borderRadius: BorderRadius.circular(18),
                          border: Border.all(
                            color: BmkgColors.brown,
                            width: 1.6,
                          ),
                        ),
                        child: Column(
                          children: [
                            Text(
                              'Bagaimana keseruan kuis BMKG Edu hari ini?',
                              textAlign: TextAlign.center,
                              style: BmkgTheme.bodyStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            const SizedBox(height: 8),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: List.generate(5, (i) {
                                final star = i + 1;
                                return IconButton(
                                  onPressed: _ratingSent
                                      ? null
                                      : () => setState(() => _rating = star),
                                  icon: Icon(
                                    star <= _rating
                                        ? Icons.star_rounded
                                        : Icons.star_outline_rounded,
                                    color: const Color(0xFFE9A825),
                                    size: 32,
                                  ),
                                );
                              }),
                            ),
                            if (!_ratingSent)
                              CozyPillButton(
                                label: 'Kirim Penilaian ($_rating/5)',
                                height: 42,
                                backgroundColor: BmkgColors.butter,
                                onPressed: _submitRating,
                              )
                            else
                              Text(
                                'Terima kasih atas penilaianmu!',
                                style: BmkgTheme.bodyStyle(
                                  fontSize: 13,
                                  fontWeight: FontWeight.w700,
                                  color: BmkgColors.greenDark,
                                ),
                              ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 16),
                      CozyPillButton(
                        label: 'Kembali ke Beranda',
                        onPressed: () {
                          Navigator.of(context).popUntil((r) => r.isFirst);
                        },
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

  Widget _resultStat(String label, String value) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 10),
      decoration: BoxDecoration(
        color: BmkgColors.creamSoft,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: BmkgColors.brown, width: 1.8),
      ),
      child: Column(
        children: [
          Text(
            value,
            style: BmkgTheme.displayStyle(
              fontSize: 20,
              color: BmkgColors.greenDark,
            ),
          ),
          Text(
            label,
            style: BmkgTheme.bodyStyle(
              fontSize: 12,
              color: BmkgColors.brownMuted,
            ),
          ),
        ],
      ),
    );
  }
}
