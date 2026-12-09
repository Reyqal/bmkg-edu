import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../../../core/theme/app_theme.dart';

/// Sprite Anemometer dengan animasi putaran 360° perspektif isometrik scaleY(0.55)
/// Mendukung `assets/images/sprites/sprite_mangkuk_anemo.png` bila tersedia,
/// serta otomatis memisahkan tiang & merender rotor 3-mangkuk pastel bila hanya
/// `sprite_anemometer.png` yang tersedia.
class AnimatedAnemometerSprite extends StatefulWidget {
  final String poleAssetPath;
  final double width;
  final bool highlighted;

  const AnimatedAnemometerSprite({
    super.key,
    required this.poleAssetPath,
    required this.width,
    this.highlighted = false,
  });

  @override
  State<AnimatedAnemometerSprite> createState() =>
      _AnimatedAnemometerSpriteState();
}

class _AnimatedAnemometerSpriteState extends State<AnimatedAnemometerSprite>
    with SingleTickerProviderStateMixin {
  late final AnimationController _spinCtrl;

  @override
  void initState() {
    super.initState();
    _spinCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2200),
    )..repeat();
  }

  @override
  void dispose() {
    _spinCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final totalHeight = widget.width * 3.2;
    final cupSize = widget.width * 0.92;

    return SizedBox(
      width: widget.width,
      height: totalHeight,
      child: Stack(
        alignment: Alignment.bottomCenter,
        clipBehavior: Clip.none,
        children: [
          // Tiang anemometer (memotong area kepala statis teratas agar diganti rotor berputar)
          Positioned.fill(
            child: ClipRect(
              clipper: const _TopCropClipper(cropTopFraction: 0.12),
              child: Image.asset(
                widget.poleAssetPath,
                fit: BoxFit.contain,
                alignment: Alignment.bottomCenter,
                color: widget.highlighted
                    ? BmkgColors.butter.withValues(alpha: 0.25)
                    : null,
                colorBlendMode: widget.highlighted ? BlendMode.srcATop : null,
              ),
            ),
          ),

          // Rotor mangkuk anemometer berotasi 360° dengan perspektif isometrik scaleY(0.55)
          Positioned(
            left: widget.width * 0.47 - cupSize / 2,
            top: totalHeight * 0.015,
            child: AnimatedBuilder(
              animation: _spinCtrl,
              builder: (context, child) {
                final angle = _spinCtrl.value * 2 * math.pi;
                final matrix = Matrix4.identity()
                  ..scaleByDouble(1.0, 0.55, 1.0, 1.0)
                  ..rotateZ(angle);

                return Transform(
                  alignment: Alignment.center,
                  transform: matrix,
                  child: child,
                );
              },
              child: SizedBox(
                width: cupSize,
                height: cupSize,
                child: Image.asset(
                  'assets/images/sprites/sprite_mangkuk_anemo.png',
                  fit: BoxFit.contain,
                  errorBuilder: (_, __, ___) => CustomPaint(
                    size: Size(cupSize, cupSize),
                    painter: _IsometricCupsPainter(),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _TopCropClipper extends CustomClipper<Rect> {
  final double cropTopFraction;
  const _TopCropClipper({required this.cropTopFraction});

  @override
  Rect getClip(Size size) {
    final top = size.height * cropTopFraction;
    return Rect.fromLTRB(0, top, size.width, size.height);
  }

  @override
  bool shouldReclip(covariant _TopCropClipper oldClipper) =>
      oldClipper.cropTopFraction != cropTopFraction;
}

/// Rotor 3-mangkuk bergaya ilustrasi pastel hand-drawn yang selaras dengan sprite_anemometer.png
class _IsometricCupsPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final armRadius = size.width * 0.34;
    final cupRadius = size.width * 0.14;

    final stroke = Paint()
      ..color = BmkgColors.brown
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.0
      ..strokeCap = StrokeCap.round;

    final cupFill = Paint()
      ..color = const Color(0xFF8C8C87)
      ..style = PaintingStyle.fill;

    final cupHighlight = Paint()
      ..color = const Color(0xFFC9C7BE)
      ..style = PaintingStyle.fill;

    for (int i = 0; i < 3; i++) {
      final theta = (i * 2 * math.pi / 3);
      final tip = Offset(
        center.dx + armRadius * math.cos(theta),
        center.dy + armRadius * math.sin(theta),
      );

      canvas.drawLine(center, tip, stroke);

      canvas.drawCircle(tip, cupRadius, cupFill);
      canvas.drawCircle(
        Offset(tip.dx - cupRadius * 0.22, tip.dy - cupRadius * 0.22),
        cupRadius * 0.48,
        cupHighlight,
      );
      canvas.drawCircle(tip, cupRadius, stroke);
    }

    // Poros tengah rotor
    final hubFill = Paint()..color = const Color(0xFFA7A59D);
    canvas.drawCircle(center, size.width * 0.11, hubFill);
    canvas.drawCircle(center, size.width * 0.11, stroke);
  }

  @override
  bool shouldRepaint(covariant _IsometricCupsPainter oldDelegate) => false;
}
