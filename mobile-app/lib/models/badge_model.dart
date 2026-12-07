import 'package:flutter/material.dart';
import '../core/theme/app_theme.dart';

class EduBadge {
  final String id;
  final String title;
  final String shortTitle;
  final String description;
  final String requirementHint;
  final IconData icon;
  final Color accentBg;
  final Color iconColor;

  const EduBadge({
    required this.id,
    required this.title,
    required this.shortTitle,
    required this.description,
    required this.requirementHint,
    required this.icon,
    required this.accentBg,
    required this.iconColor,
  });

  static const List<EduBadge> catalog = [
    EduBadge(
      id: 'penjelajah_pemula',
      title: 'Penjelajah Pemula',
      shortTitle: 'Penjelajah',
      description:
          'Berhasil membuka informasi alat pertama di Tur Virtual Taman Alat BMKG Palu.',
      requirementHint: '1/7 Alat',
      icon: Icons.explore_rounded,
      accentBg: BmkgColors.greenSoft,
      iconColor: BmkgColors.greenDark,
    ),
    EduBadge(
      id: 'pendengar_setia',
      title: 'Pendengar Setia',
      shortTitle: 'Pendengar',
      description:
          'Memutar Audio Guide Bahasa Indonesia saat mempelajari instrumen meteorologi.',
      requirementHint: 'Audio Guide',
      icon: Icons.headphones_rounded,
      accentBg: BmkgColors.sky,
      iconColor: BmkgColors.skyText,
    ),
    EduBadge(
      id: 'pawang_angin',
      title: 'Pawang Angin',
      shortTitle: 'Pawang Angin',
      description:
          'Menjelajahi Anemometer dan memahami risiko windshear di Lembah Palu.',
      requirementHint: 'Anemometer',
      icon: Icons.air_rounded,
      accentBg: BmkgColors.butter,
      iconColor: BmkgColors.brown,
    ),
    EduBadge(
      id: 'junior_observer',
      title: 'Junior Observer BMKG Edu',
      shortTitle: 'Junior Observer',
      description:
          'Menuntaskan eksplorasi seluruh 7 instrumen utama Taman Alat Stasiun Meteorologi Palu!',
      requirementHint: '7/7 Alat',
      icon: Icons.workspace_premium_rounded,
      accentBg: BmkgColors.butter,
      iconColor: BmkgColors.greenDark,
    ),
    EduBadge(
      id: 'pemindai_lokasi',
      title: 'Pemindai Lokasi',
      shortTitle: 'Pemindai',
      description:
          'Menggunakan pemindai QR Code kamera untuk sesi kuis atau instrumen Taman Alat.',
      requirementHint: 'Scan QR',
      icon: Icons.qr_code_scanner_rounded,
      accentBg: BmkgColors.sky,
      iconColor: BmkgColors.brown,
    ),
    EduBadge(
      id: 'siaga_teluk_palu',
      title: 'Siaga Teluk Palu',
      shortTitle: 'Siaga Cuaca',
      description:
          'Menyelesaikan Simulator Keputusan Cuaca Lokal dengan keputusan mitigasi tepat.',
      requirementHint: 'Simulasi',
      icon: Icons.waves_rounded,
      accentBg: BmkgColors.peach,
      iconColor: BmkgColors.brown,
    ),
  ];
}
