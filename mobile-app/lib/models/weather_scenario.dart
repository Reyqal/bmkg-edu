import 'package:flutter/material.dart';
import '../core/theme/app_theme.dart';

class WeatherMetric {
  final String label;
  final String value;
  final Color bgColor;
  final Color valueColor;

  const WeatherMetric({
    required this.label,
    required this.value,
    required this.bgColor,
    this.valueColor = BmkgColors.brown,
  });
}

class WeatherDecisionOption {
  final int nomor;
  final String text;
  final bool isRecommended;
  final String feedback;

  const WeatherDecisionOption({
    required this.nomor,
    required this.text,
    required this.isRecommended,
    required this.feedback,
  });
}

class WeatherScenario {
  final String id;
  final String badgeLabel;
  final IconData badgeIcon;
  final String title;
  final String prompt;
  final String spriteAsset;
  final Color sceneTopColor;
  final Color sceneBottomColor;
  final List<WeatherMetric> metrics;
  final List<WeatherDecisionOption> options;

  const WeatherScenario({
    required this.id,
    required this.badgeLabel,
    required this.badgeIcon,
    required this.title,
    required this.prompt,
    required this.spriteAsset,
    required this.sceneTopColor,
    required this.sceneBottomColor,
    required this.metrics,
    required this.options,
  });

  /// 5 studi kasus nyata cuaca lokal Palu (100% offline-ready)
  static const List<WeatherScenario> localCases = [
    WeatherScenario(
      id: 'maritim_teluk_palu',
      badgeLabel: 'Cuaca Maritim · Teluk Palu',
      badgeIcon: Icons.sailing_rounded,
      title: 'Gelombang Tinggi Teluk Palu',
      prompt:
          'Nelayan hendak melaut di Teluk Palu sore ini. Data anemometer dan prakiraan maritim menunjukkan angin kencang 24 knot dan gelombang 2,5 m. Langkah mitigasi apa yang paling tepat?',
      spriteAsset: 'assets/images/sprites/sprite_anemometer.png',
      sceneTopColor: Color(0xFFDFF0FA),
      sceneBottomColor: Color(0xFFB5DCF0),
      metrics: [
        WeatherMetric(
          label: 'Angin',
          value: '24 knot',
          bgColor: BmkgColors.butter,
        ),
        WeatherMetric(
          label: 'Gelombang',
          value: '2,5 m',
          bgColor: BmkgColors.peach,
          valueColor: Color(0xFF9C2F2B),
        ),
        WeatherMetric(
          label: 'Arah',
          value: 'Barat Laut',
          bgColor: BmkgColors.sky,
          valueColor: BmkgColors.skyText,
        ),
      ],
      options: [
        WeatherDecisionOption(
          nomor: 1,
          text: 'Tunda melaut & pantau peringatan dini maritim BMKG',
          isRecommended: true,
          feedback:
              'Tepat sekali! Angin > 15 knot dan gelombang mencapai 2,5 meter sangat berisiko bagi perahu nelayan. Menunda pelayaran adalah langkah keselamatan utama.',
        ),
        WeatherDecisionOption(
          nomor: 2,
          text: 'Tetap melaut di pinggir teluk tanpa alat keselamatan',
          isRecommended: false,
          feedback:
              'Berbahaya! Gelombang 2,5 m disertai hembusan angin 24 knot dapat membalikkan perahu kecil bahkan di area dekat pesisir.',
        ),
        WeatherDecisionOption(
          nomor: 3,
          text: 'Berangkat lebih cepat agar segera kembali ke darat',
          isRecommended: false,
          feedback:
              'Kurang tepat. Kondisi gelombang sudah tinggi sejak sore hari; memaksakan berangkat justru meningkatkan risiko kecelakaan laut.',
        ),
      ],
    ),
    WeatherScenario(
      id: 'windshear_bandara_palu',
      badgeLabel: 'Cuaca Penerbangan · WAML',
      badgeIcon: Icons.flight_land_rounded,
      title: 'Potensi Windshear Lembah Palu',
      prompt:
          'Pesawat bersiap mendarat di Bandara Mutiara SIS Al-Jufri Palu. Anemometer mencatat perubahan arah angin mendadak dari 340° ke 160° dengan hembusan 28 knot di bawah awan Cumulonimbus. Apa keputusan terbaik?',
      spriteAsset: 'assets/images/sprites/sprite_anemometer.png',
      sceneTopColor: Color(0xFFE6EEF6),
      sceneBottomColor: Color(0xFFD4E6D1),
      metrics: [
        WeatherMetric(
          label: 'Hembusan',
          value: '28 knot',
          bgColor: BmkgColors.peach,
          valueColor: Color(0xFF9C2F2B),
        ),
        WeatherMetric(
          label: 'Awan',
          value: 'Cb Aktif',
          bgColor: BmkgColors.butter,
        ),
        WeatherMetric(
          label: 'Geser Arah',
          value: '180°',
          bgColor: BmkgColors.sky,
          valueColor: BmkgColors.skyText,
        ),
      ],
      options: [
        WeatherDecisionOption(
          nomor: 1,
          text:
              'Terbitkan SPECI/peringatan windshear & sarankan pilot go-around/holding',
          isRecommended: true,
          feedback:
              'Benar! Perubahan arah angin 180° secara tiba-tiba di bawah awan Cumulonimbus adalah tanda kuat low-level windshear. Informasi SPECI segera membantu pilot melakukan go-around atau holding.',
        ),
        WeatherDecisionOption(
          nomor: 2,
          text:
              'Tunggu laporan METAR rutin 1 jam lagi baru mengabari menara ATC',
          isRecommended: false,
          feedback:
              'Terlalu lambat! Perubahan cuaca signifikan untuk penerbangan wajib segera dilaporkan melalui sandi khusus SPECI, bukan menunggu jadwal rutin.',
        ),
        WeatherDecisionOption(
          nomor: 3,
          text: 'Minta pesawat mendarat lebih cepat menembus hembusan angin',
          isRecommended: false,
          feedback:
              'Sangat berisiko! Menembus microburst/windshear saat final approach dapat menyebabkan kehilangan gaya angkat secara mendadak.',
        ),
      ],
    ),
    WeatherScenario(
      id: 'suhu_lembah_palu',
      badgeLabel: 'Iklim Lokal · Lembah Palu',
      badgeIcon: Icons.wb_sunny_rounded,
      title: 'Suhu Maksimum & Evaporasi Tinggi',
      prompt:
          'Termometer maksimum di dalam Sangkar Meteorologi mencatat suhu 36,2°C, Campbell-Stokes merekam 9,5 jam penyinaran cerah, dan Panci Penguapan menunjukkan laju penguapan 7,8 mm/hari. Apa saran terbaik bagi masyarakat & petani?',
      spriteAsset: 'assets/images/sprites/sprite_sangkar_meteorologi.png',
      sceneTopColor: Color(0xFFFFF2D6),
      sceneBottomColor: Color(0xFFF6E7C8),
      metrics: [
        WeatherMetric(
          label: 'Suhu Maks',
          value: '36,2°C',
          bgColor: BmkgColors.peach,
          valueColor: Color(0xFF9C2F2B),
        ),
        WeatherMetric(
          label: 'Penyinaran',
          value: '9,5 jam',
          bgColor: BmkgColors.butter,
        ),
        WeatherMetric(
          label: 'Penguapan',
          value: '7,8 mm',
          bgColor: BmkgColors.sky,
          valueColor: BmkgColors.skyText,
        ),
      ],
      options: [
        WeatherDecisionOption(
          nomor: 1,
          text:
              'Perbanyak minum air, hindari aktivitas berat siang hari, dan jadwalkan irigasi pagi/sore',
          isRecommended: true,
          feedback:
              'Cerdas! Saat suhu dan evaporasi tinggi di Lembah Palu, menjaga hidrasi mencegah heat exhaustion dan penyiraman pagi/sore meminimalkan air terbuang menguap.',
        ),
        WeatherDecisionOption(
          nomor: 2,
          text:
              'Siram tanaman tepat pukul 12.30 siang saat matahari paling terik',
          isRecommended: false,
          feedback:
              'Kurang efisien. Pada tengah hari laju evaporasi paling tinggi sehingga sebagian besar air irigasi langsung menguap sebelum diserap akar.',
        ),
        WeatherDecisionOption(
          nomor: 3,
          text:
              'Cat ulang Sangkar Meteorologi menjadi hitam agar lebih cepat menyerap panas',
          isRecommended: false,
          feedback:
              'Keliru! Sangkar Meteorologi wajib berwarna putih untuk memantulkan radiasi matahari sehingga pembacaan suhu tetap akurat.',
        ),
      ],
    ),
    WeatherScenario(
      id: 'hujan_lebat_banjir',
      badgeLabel: 'Mitigasi · Sulawesi Tengah',
      badgeIcon: Icons.thunderstorm_rounded,
      title: 'Hujan Sangat Lebat & Radar Cuaca',
      prompt:
          'Citra Radar Cuaca menunjukkan gumpalan warna merah pekat (55 dBZ) bertahan di hulu sungai, sementara Penangkar Hujan Hellmann sudah mencatat 112 mm dalam 6 jam. Tindakan warga di bantaran sungai yang tepat adalah...',
      spriteAsset: 'assets/images/sprites/sprite_penangkar_hujan.png',
      sceneTopColor: Color(0xFFE0E9F1),
      sceneBottomColor: Color(0xFFD5E3D8),
      metrics: [
        WeatherMetric(
          label: 'Curah Hujan',
          value: '112 mm',
          bgColor: BmkgColors.peach,
          valueColor: Color(0xFF9C2F2B),
        ),
        WeatherMetric(
          label: 'Radar',
          value: '55 dBZ',
          bgColor: BmkgColors.butter,
        ),
        WeatherMetric(
          label: 'Status',
          value: 'Siaga',
          bgColor: BmkgColors.sky,
          valueColor: BmkgColors.skyText,
        ),
      ],
      options: [
        WeatherDecisionOption(
          nomor: 1,
          text:
              'Segera amankan dokumen/tas siaga dan menjauh dari bantaran sungai serta lereng curam',
          isRecommended: true,
          feedback:
              'Sangat tepat! Hujan > 100 mm dengan reflektivitas radar tinggi di hulu berpotensi besar memicu banjir bandang dan longsor secara cepat.',
        ),
        WeatherDecisionOption(
          nomor: 2,
          text:
              'Berkumpul di jembatan sungai untuk memotret kenaikan debit air',
          isRecommended: false,
          feedback:
              'Berbahaya! Banjir bandang dapat datang tiba-tiba membawa material batu dan kayu yang merusak jembatan atau bantaran.',
        ),
        WeatherDecisionOption(
          nomor: 3,
          text:
              'Mengabaikan peringatan karena hujan di halaman rumah mulai reda',
          isRecommended: false,
          feedback:
              'Waspada! Meskipun di hilir hujan mereda, curah hujan sangat lebat di hulu sungai tetap dapat mengirim aliran banjir bandang ke hilir.',
        ),
      ],
    ),
    WeatherScenario(
      id: 'kalibrasi_taman_alat',
      badgeLabel: 'Etika Kunjungan · Taman Alat',
      badgeIcon: Icons.park_rounded,
      title: 'Menjaga Akurasi Sensor Taman Alat',
      prompt:
          'Saat kunjungan sekolah ke Taman Alat BMKG Palu, temanmu ingin menyentuh bola kaca Campbell-Stokes dan menuangkan air minum ke Penangkar Hujan OBS untuk melihat cara kerjanya. Apa yang sebaiknya kamu lakukan?',
      spriteAsset: 'assets/images/sprites/sprite_campbell.png',
      sceneTopColor: Color(0xFFEAF5FD),
      sceneBottomColor: Color(0xFFDFEDD9),
      metrics: [
        WeatherMetric(
          label: 'Standar',
          value: 'WMO',
          bgColor: BmkgColors.sky,
          valueColor: BmkgColors.skyText,
        ),
        WeatherMetric(
          label: 'Sensitivitas',
          value: 'Tinggi',
          bgColor: BmkgColors.butter,
        ),
        WeatherMetric(
          label: 'Aturan',
          value: 'No Touch',
          bgColor: BmkgColors.peach,
        ),
      ],
      options: [
        WeatherDecisionOption(
          nomor: 1,
          text:
              'Ingatkan dengan sopan agar tidak menyentuh alat dan ajak melihat animasi cara kerja di BMKG Edu',
          isRecommended: true,
          feedback:
              'Keren! Menjaga jarak dari sensor memastikan data cuaca resmi BMKG tetap akurat, sementara aplikasi BMKG Edu memvisualisasikan cara kerjanya secara aman.',
        ),
        WeatherDecisionOption(
          nomor: 2,
          text:
              'Biarkan saja menuangkan sedikit air karena tidak akan tercatat di gelas ukur',
          isRecommended: false,
          feedback:
              'Jangan dilakukan! Air tambahan akan mencemari data curah hujan harian resmi yang dilaporkan pukul 07.00 ke jaringan nasional dan internasional.',
        ),
        WeatherDecisionOption(
          nomor: 3,
          text:
              'Putar posisi kertas pias Campbell-Stokes agar terlihat lebih dekat',
          isRecommended: false,
          feedback:
              'Tidak boleh! Menggeser kertas pias mengacaukan garis jam penyinaran matahari dan bola kaca fokus dapat sangat panas saat terik.',
        ),
      ],
    ),
  ];
}
