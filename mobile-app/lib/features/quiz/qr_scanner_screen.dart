import 'package:flutter/material.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import '../../core/theme/app_theme.dart';

/// Pemindai QR Code kamera (mobile_scanner) untuk Room Code sesi kuis & QR fisik Taman Alat
class QrScannerScreen extends StatefulWidget {
  final String title;
  final String subtitle;

  const QrScannerScreen({
    super.key,
    this.title = 'Scan QR Code',
    this.subtitle =
        'Arahkan kamera ke kode QR sesi kuis atau papan Taman Alat.',
  });

  @override
  State<QrScannerScreen> createState() => _QrScannerScreenState();
}

class _QrScannerScreenState extends State<QrScannerScreen> {
  final MobileScannerController _controller = MobileScannerController(
    detectionSpeed: DetectionSpeed.noDuplicates,
  );
  bool _handled = false;
  bool _torchOn = false;

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  String _extractCode(String raw) {
    final trimmed = raw.trim();
    // Jika QR berupa URL seperti https://bmkg-edu.vercel.app/?code=PLU204
    final uri = Uri.tryParse(trimmed);
    if (uri != null && uri.queryParameters.containsKey('code')) {
      return uri.queryParameters['code']!.trim().toUpperCase();
    }
    return trimmed.toUpperCase();
  }

  void _onDetect(BarcodeCapture capture) {
    if (_handled) return;
    for (final barcode in capture.barcodes) {
      final raw = barcode.rawValue;
      if (raw != null && raw.trim().isNotEmpty) {
        _handled = true;
        Navigator.of(context).pop(_extractCode(raw));
        return;
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.black,
      body: Stack(
        children: [
          MobileScanner(
            controller: _controller,
            onDetect: _onDetect,
            errorBuilder: (context, error, child) {
              return Container(
                color: BmkgColors.mintBg,
                padding: const EdgeInsets.all(24),
                alignment: Alignment.center,
                child: CozyCard(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(
                        Icons.camera_alt_outlined,
                        size: 46,
                        color: BmkgColors.brown,
                      ),
                      const SizedBox(height: 12),
                      Text(
                        'Kamera Belum Tersedia',
                        style: BmkgTheme.displayStyle(fontSize: 19),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        'Pastikan izin kamera diberikan pada perangkat Android, atau kembali untuk memasukkan kode secara manual.',
                        textAlign: TextAlign.center,
                        style: BmkgTheme.bodyStyle(
                          fontSize: 13,
                          color: BmkgColors.brownMuted,
                        ),
                      ),
                      const SizedBox(height: 16),
                      CozyPillButton(
                        label: 'Kembali',
                        onPressed: () => Navigator.of(context).pop(),
                      ),
                    ],
                  ),
                ),
              );
            },
          ),

          // Bingkai bidik QR pastel hangat
          Center(
            child: Container(
              width: 250,
              height: 250,
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(28),
                border: Border.all(color: BmkgColors.butterDeep, width: 4),
                boxShadow: [
                  BoxShadow(
                    color: BmkgColors.butterDeep.withValues(alpha: 0.25),
                    blurRadius: 16,
                  ),
                ],
              ),
            ),
          ),

          // Header atas
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
              child: Row(
                children: [
                  CozyCircleButton(
                    icon: Icons.arrow_back_rounded,
                    onTap: () => Navigator.of(context).pop(),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 14,
                        vertical: 9,
                      ),
                      decoration: BoxDecoration(
                        color: BmkgColors.cream.withValues(alpha: 0.94),
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(color: BmkgColors.brown, width: 2),
                      ),
                      child: Text(
                        widget.title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: BmkgTheme.displayStyle(fontSize: 16),
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  CozyCircleButton(
                    icon: _torchOn
                        ? Icons.flash_on_rounded
                        : Icons.flash_off_rounded,
                    backgroundColor: _torchOn
                        ? BmkgColors.butter
                        : BmkgColors.cream,
                    onTap: () async {
                      await _controller.toggleTorch();
                      setState(() => _torchOn = !_torchOn);
                    },
                  ),
                ],
              ),
            ),
          ),

          // Kartu petunjuk bawah
          Align(
            alignment: Alignment.bottomCenter,
            child: SafeArea(
              child: Padding(
                padding: const EdgeInsets.all(20),
                child: CozyCard(
                  padding: const EdgeInsets.all(14),
                  borderRadius: 20,
                  child: Text(
                    widget.subtitle,
                    textAlign: TextAlign.center,
                    style: BmkgTheme.bodyStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                    ),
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
