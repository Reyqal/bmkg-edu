import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

/// Palet warna Cozy Pastel Hand-Drawn BMKG Edu (PRD Bagian 3 & ui_references)
class BmkgColors {
  BmkgColors._();

  static const Color cream = Color(0xFFFFFDF7);
  static const Color creamSoft = Color(0xFFF7F1E5);
  static const Color mintBg = Color(0xFFF4F9F2);
  static const Color skyBg = Color(0xFFEDF6FD);
  static const Color brown = Color(0xFF5C4B3B);
  static const Color brownMuted = Color(0xFF847261);
  static const Color green = Color(0xFF74A868);
  static const Color greenSoft = Color(0xFFE7F2E2);
  static const Color greenDark = Color(0xFF4F7B45);
  static const Color sky = Color(0xFFE3F1FA);
  static const Color skyText = Color(0xFF28557A);
  static const Color butter = Color(0xFFFDF0C8);
  static const Color butterDeep = Color(0xFFF5C96B);
  static const Color peach = Color(0xFFFBE9E1);
  static const Color peachBorder = Color(0xFFE4B9A6);
  static const Color coral = Color(0xFFD9534F);
  static const Color coralSoft = Color(0xFFFDECEB);
  static const Color progressTrack = Color(0xFFF7E9DC);
}

class BmkgTheme {
  BmkgTheme._();

  static TextStyle displayStyle({
    double fontSize = 24,
    FontWeight fontWeight = FontWeight.w600,
    Color color = BmkgColors.brown,
    double? height,
  }) {
    return GoogleFonts.fredoka(
      fontSize: fontSize,
      fontWeight: fontWeight,
      color: color,
      height: height,
    );
  }

  static TextStyle bodyStyle({
    double fontSize = 14,
    FontWeight fontWeight = FontWeight.w500,
    Color color = BmkgColors.brown,
    double? height,
  }) {
    return GoogleFonts.plusJakartaSans(
      fontSize: fontSize,
      fontWeight: fontWeight,
      color: color,
      height: height,
    );
  }

  static ThemeData buildTheme() {
    final baseText = GoogleFonts.plusJakartaSansTextTheme().apply(
      bodyColor: BmkgColors.brown,
      displayColor: BmkgColors.brown,
    );

    return ThemeData(
      useMaterial3: true,
      scaffoldBackgroundColor: BmkgColors.mintBg,
      colorScheme: ColorScheme.fromSeed(
        seedColor: BmkgColors.green,
        surface: BmkgColors.cream,
        primary: BmkgColors.green,
        secondary: BmkgColors.sky,
        onPrimary: BmkgColors.brown,
        onSurface: BmkgColors.brown,
      ),
      textTheme: baseText.copyWith(
        headlineLarge: displayStyle(fontSize: 28, fontWeight: FontWeight.w700),
        headlineMedium: displayStyle(fontSize: 22, fontWeight: FontWeight.w600),
        titleLarge: displayStyle(fontSize: 19, fontWeight: FontWeight.w600),
        titleMedium: displayStyle(fontSize: 16, fontWeight: FontWeight.w600),
        bodyLarge: bodyStyle(fontSize: 15, fontWeight: FontWeight.w500),
        bodyMedium: bodyStyle(fontSize: 14, fontWeight: FontWeight.w400),
        labelLarge: displayStyle(fontSize: 15, fontWeight: FontWeight.w600),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: BmkgColors.cream,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 18,
          vertical: 15,
        ),
        hintStyle: bodyStyle(
          fontSize: 14,
          color: BmkgColors.brownMuted.withValues(alpha: 0.7),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(24),
          borderSide: const BorderSide(color: BmkgColors.brown, width: 2),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(24),
          borderSide: const BorderSide(color: BmkgColors.green, width: 2.4),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(24),
          borderSide: const BorderSide(color: BmkgColors.coral, width: 2),
        ),
        focusedErrorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(24),
          borderSide: const BorderSide(color: BmkgColors.coral, width: 2.4),
        ),
      ),
    );
  }
}

/// Kartu bergaya pastel hangat dengan garis tepi cokelat khas BMKG Edu
class CozyCard extends StatelessWidget {
  final Widget child;
  final EdgeInsetsGeometry padding;
  final Color color;
  final Color borderColor;
  final double borderRadius;
  final double borderWidth;
  final VoidCallback? onTap;

  const CozyCard({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(20),
    this.color = BmkgColors.cream,
    this.borderColor = BmkgColors.brown,
    this.borderRadius = 28,
    this.borderWidth = 2.2,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final box = Container(
      padding: padding,
      decoration: BoxDecoration(
        color: color,
        borderRadius: BorderRadius.circular(borderRadius),
        border: Border.all(color: borderColor, width: borderWidth),
        boxShadow: [
          BoxShadow(
            color: BmkgColors.brown.withValues(alpha: 0.08),
            offset: const Offset(0, 4),
            blurRadius: 0,
          ),
        ],
      ),
      child: child,
    );

    if (onTap == null) return box;
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(borderRadius),
        child: box,
      ),
    );
  }
}

/// Tombol pil pastel dengan outline cokelat hangat
class CozyPillButton extends StatelessWidget {
  final String label;
  final IconData? icon;
  final VoidCallback? onPressed;
  final Color backgroundColor;
  final Color foregroundColor;
  final double height;
  final bool isLoading;

  const CozyPillButton({
    super.key,
    required this.label,
    this.icon,
    this.onPressed,
    this.backgroundColor = BmkgColors.green,
    this.foregroundColor = BmkgColors.brown,
    this.height = 54,
    this.isLoading = false,
  });

  @override
  Widget build(BuildContext context) {
    final disabled = onPressed == null || isLoading;
    return Opacity(
      opacity: disabled ? 0.65 : 1,
      child: Material(
        color: backgroundColor,
        shape: StadiumBorder(
          side: BorderSide(color: BmkgColors.brown, width: 2.2),
        ),
        elevation: 0,
        child: InkWell(
          onTap: disabled ? null : onPressed,
          customBorder: const StadiumBorder(),
          child: Container(
            height: height,
            padding: const EdgeInsets.symmetric(horizontal: 20),
            alignment: Alignment.center,
            child: isLoading
                ? SizedBox(
                    width: 22,
                    height: 22,
                    child: CircularProgressIndicator(
                      strokeWidth: 2.5,
                      color: foregroundColor,
                    ),
                  )
                : Row(
                    mainAxisSize: MainAxisSize.min,
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      if (icon != null) ...[
                        Icon(icon, color: foregroundColor, size: 21),
                        const SizedBox(width: 9),
                      ],
                      Flexible(
                        child: Text(
                          label,
                          overflow: TextOverflow.ellipsis,
                          style: BmkgTheme.displayStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w600,
                            color: foregroundColor,
                          ),
                        ),
                      ),
                    ],
                  ),
          ),
        ),
      ),
    );
  }
}

/// Tombol ikon bulat dengan border cokelat (Back, Sound, Help, Profile)
class CozyCircleButton extends StatelessWidget {
  final IconData icon;
  final VoidCallback onTap;
  final Color backgroundColor;
  final Color iconColor;
  final double size;
  final String? tooltip;

  const CozyCircleButton({
    super.key,
    required this.icon,
    required this.onTap,
    this.backgroundColor = BmkgColors.cream,
    this.iconColor = BmkgColors.brown,
    this.size = 44,
    this.tooltip,
  });

  @override
  Widget build(BuildContext context) {
    final btn = Material(
      color: backgroundColor,
      shape: const CircleBorder(
        side: BorderSide(color: BmkgColors.brown, width: 2),
      ),
      child: InkWell(
        onTap: onTap,
        customBorder: const CircleBorder(),
        child: SizedBox(
          width: size,
          height: size,
          child: Icon(icon, color: iconColor, size: size * 0.5),
        ),
      ),
    );
    return tooltip != null ? Tooltip(message: tooltip!, child: btn) : btn;
  }
}

/// Latar gradien pastel langit-rumput dengan dekorasi awan halus sesuai ui_references
class PastelBackdrop extends StatelessWidget {
  final Widget child;
  final bool skyTop;

  const PastelBackdrop({super.key, required this.child, this.skyTop = false});

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: skyTop
              ? const [Color(0xFFEAF5FD), Color(0xFFF6FAF4), Color(0xFFF2F6EA)]
              : const [Color(0xFFF3F8F1), Color(0xFFF8FBF5), Color(0xFFEEF4E9)],
        ),
      ),
      child: Stack(
        children: [
          Positioned(top: 86, left: 22, child: _DecorativeCloud(width: 68)),
          Positioned(top: 64, right: 28, child: _DecorativeCloud(width: 58)),
          child,
        ],
      ),
    );
  }
}

class _DecorativeCloud extends StatelessWidget {
  final double width;
  const _DecorativeCloud({required this.width});

  @override
  Widget build(BuildContext context) {
    return Opacity(
      opacity: 0.72,
      child: CustomPaint(
        size: Size(width, width * 0.56),
        painter: CloudPainter(),
      ),
    );
  }
}

class CloudPainter extends CustomPainter {
  final Color fillColor;
  final Color strokeColor;

  CloudPainter({
    this.fillColor = BmkgColors.cream,
    this.strokeColor = const Color(0xFFD6CEC2),
  });

  @override
  void paint(Canvas canvas, Size size) {
    final path = Path()
      ..moveTo(size.width * 0.22, size.height * 0.85)
      ..lineTo(size.width * 0.80, size.height * 0.85)
      ..cubicTo(
        size.width * 0.98,
        size.height * 0.85,
        size.width * 1.0,
        size.height * 0.42,
        size.width * 0.78,
        size.height * 0.40,
      )
      ..cubicTo(
        size.width * 0.76,
        size.height * 0.08,
        size.width * 0.36,
        size.height * 0.04,
        size.width * 0.30,
        size.height * 0.36,
      )
      ..cubicTo(
        size.width * 0.06,
        size.height * 0.34,
        size.width * 0.02,
        size.height * 0.85,
        size.width * 0.22,
        size.height * 0.85,
      )
      ..close();

    final fillPaint = Paint()
      ..color = fillColor
      ..style = PaintingStyle.fill;
    final strokePaint = Paint()
      ..color = strokeColor
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.6;

    canvas.drawPath(path, fillPaint);
    canvas.drawPath(path, strokePaint);
  }

  @override
  bool shouldRepaint(covariant CloudPainter oldDelegate) => false;
}
