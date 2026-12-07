-- =============================================================================
-- BMKG Edu — Initial Seed Data (OLTP + Audit Log + Star Schema BI)
-- Stasiun Percontohan: Stasiun Meteorologi Kelas I Mutiara SIS Al-Jufri Palu (WAML)
-- Catatan: Jalankan file ini SETELAH supabase/schema.sql berhasil dieksekusi.
-- =============================================================================

BEGIN;

-- =============================================================================
-- 1. PETUGAS BMKG (users_petugas)
-- =============================================================================
INSERT INTO public.users_petugas (id, nama, nip_username, kode_stasiun, role)
VALUES
    ('11111111-1111-4111-8111-000000000001', 'Andi Pratama, S.Tr.', '199504122020121001', 'WAML', 'admin_datin'),
    ('11111111-1111-4111-8111-000000000002', 'Budi Santoso, S.Si.', '199308202019021002', 'WAML', 'pemateri')
ON CONFLICT (nip_username) DO NOTHING;

-- =============================================================================
-- 2. PAKET SOAL (4 Paket: 3 Terbit, 1 Draft AI-Generated)
-- =============================================================================
INSERT INTO public.paket_soal (id, judul_paket, deskripsi, kategori_topik, target_jenjang, status, created_by)
VALUES
    (
        '22222222-2222-4222-8222-000000000001',
        'Taman Alat & Windshear Lembah Palu',
        'Studi kasus perubahan angin mendadak di Bandara Mutiara SIS Al-Jufri dan pengenalan fungsi anemometer.',
        'Cuaca Penerbangan',
        'SMA / Umum',
        'terbit',
        '11111111-1111-4111-8111-000000000001'
    ),
    (
        '22222222-2222-4222-8222-000000000002',
        'Mitigasi Gelombang Teluk Palu',
        'Pemahaman peringatan dini gelombang tinggi, pasang surut pesisir, dan keselamatan pelayaran nelayan.',
        'Cuaca Maritim',
        'SMP / SMA',
        'terbit',
        '11111111-1111-4111-8111-000000000002'
    ),
    (
        '22222222-2222-4222-8222-000000000003',
        'Pengenalan Instrumen Taman Alat',
        'Mengenal Sangkar Meteorologi, Campbell-Stokes, dan Penangkar Hujan Hellmann untuk pelajar pemula.',
        'Instrumen',
        'SD / SMP',
        'terbit',
        '11111111-1111-4111-8111-000000000001'
    ),
    (
        '22222222-2222-4222-8222-000000000004',
        'Cuaca Ekstrem & Kesiapsiagaan Banjir',
        'Membaca radar cuaca dan langkah evakuasi dini saat curah hujan tinggi di wilayah Sulawesi Tengah.',
        'Mitigasi',
        'Umum',
        'draft',
        '11111111-1111-4111-8111-000000000002'
    )
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- 3. BANK SOAL (33 Butir Soal Lengkap)
-- =============================================================================

-- 3A. Paket 1: Taman Alat & Windshear Lembah Palu (10 Soal)
INSERT INTO public.bank_soal (
    id, paket_id, kode_alat_terkait, kategori_topik, pertanyaan,
    opsi_a, opsi_b, opsi_c, opsi_d, jawaban_benar, penjelasan_edukasi, sumber_input, urutan
) VALUES
    (
        '33333333-3333-4333-8333-000000000101',
        '22222222-2222-4222-8222-000000000001',
        'anemometer', 'Cuaca Penerbangan',
        'Apa yang dimaksud dengan fenomena windshear yang sering diwaspadai pilot saat mendarat di Bandara Mutiara SIS Al-Jufri Palu?',
        'Perubahan arah dan/atau kecepatan angin secara mendadak pada jarak yang pendek',
        'Kondisi langit cerah tanpa awan sepanjang siang hari',
        'Kenaikan suhu tanah secara perlahan pada malam hari',
        'Hujan gerimis merata dengan kecepatan angin nol knot',
        'A',
        'Windshear adalah perubahan mendadak kecepatan atau arah angin dalam ruang singkat yang dapat memengaruhi gaya angkat pesawat saat lepas landas dan mendarat.',
        'manual', 1
    ),
    (
        '33333333-3333-4333-8333-000000000102',
        '22222222-2222-4222-8222-000000000001',
        'anemometer', 'Cuaca Penerbangan',
        'Instrumen utama di Taman Alat BMKG yang mengukur arah dan kecepatan angin permukaan untuk informasi penerbangan adalah...',
        'Campbell-Stokes',
        'Cup Anemometer dan Wind Vane',
        'Panci Penguapan Terbuka',
        'Penangkar Hujan OBS',
        'B',
        'Cup Anemometer mengukur kecepatan angin melalui putaran mangkuk, sedangkan Wind Vane menentukan arah datangnya angin dalam derajat.',
        'manual', 2
    ),
    (
        '33333333-3333-4333-8333-000000000103',
        '22222222-2222-4222-8222-000000000001',
        'anemometer', 'Cuaca Penerbangan',
        'Berapakah ketinggian pemasangan standar tiang Anemometer meteorologi sinoptik dan penerbangan menurut standar WMO/BMKG?',
        '1,2 meter di atas permukaan tanah',
        '2 meter di atas permukaan tanah',
        '10 meter di atas permukaan tanah terbuka',
        '50 meter di puncak gunung terdekat',
        'C',
        'Standar WMO menetapkan tinggi sensor angin permukaan 10 meter di area terbuka agar bebas dari hambatan bangunan atau pepohonan.',
        'manual', 3
    ),
    (
        '33333333-3333-4333-8333-000000000104',
        '22222222-2222-4222-8222-000000000001',
        'anemometer', 'Cuaca Penerbangan',
        'Satuan kecepatan angin yang lazim digunakan dalam laporan cuaca penerbangan (METAR/SPECI) di Bandara Palu adalah...',
        'Milimeter (mm)',
        'Knot (kt)',
        'Hektopaskal (hPa)',
        'Persen (%)',
        'B',
        'Dalam penerbangan internasional, kecepatan angin dilaporkan dalam satuan knot (1 knot ≈ 1,852 km/jam).',
        'import_csv', 4
    ),
    (
        '33333333-3333-4333-8333-000000000105',
        '22222222-2222-4222-8222-000000000001',
        'gedung_operasional_radar', 'Cuaca Penerbangan',
        'Jenis awan konvektif besar yang dapat memicu downdraft, turbulensi hebat, dan low-level windshear di sekitar landasan pacu adalah...',
        'Awan Cirrus',
        'Awan Stratus tipis',
        'Awan Cumulonimbus (Cb)',
        'Awan Altostratus',
        'C',
        'Awan Cumulonimbus menghasilkan arus udara turun kuat (downdraft/microburst), petir, hujan lebat, dan windshear berbahaya bagi penerbangan.',
        'ai_generated', 5
    ),
    (
        '33333333-3333-4333-8333-000000000106',
        '22222222-2222-4222-8222-000000000001',
        'gedung_operasional_radar', 'Cuaca Penerbangan',
        'Apa kode lokasi ICAO untuk Stasiun Meteorologi Kelas I Mutiara SIS Al-Jufri Palu?',
        'WIII',
        'WAAA',
        'WAML',
        'WARR',
        'C',
        'WAML adalah kode ICAO resmi Bandara dan Stasiun Meteorologi Kelas I Mutiara SIS Al-Jufri di Palu, Sulawesi Tengah.',
        'manual', 6
    ),
    (
        '33333333-3333-4333-8333-000000000107',
        '22222222-2222-4222-8222-000000000001',
        'anemometer', 'Cuaca Penerbangan',
        'Mengapa topografi Lembah Palu membuat pola angin lokal di sekitar bandara bersifat unik?',
        'Lembah Palu dikelilingi pegunungan tinggi di sisi barat dan timur serta menghadap Teluk Palu di utara',
        'Kota Palu berada di tengah samudra tanpa daratan di sekitarnya',
        'Tidak pernah ada angin laut di wilayah Teluk Palu',
        'Suhu udara di Palu selalu di bawah 10°C',
        'A',
        'Efek penyaluran (channeling) lembah serta interaksi angin laut-darat dan angin gunung-lembah memicu variasi arah dan kecepatan angin yang cepat.',
        'ai_generated', 7
    ),
    (
        '33333333-3333-4333-8333-000000000108',
        '22222222-2222-4222-8222-000000000001',
        'gedung_operasional_radar', 'Cuaca Penerbangan',
        'Laporan pengamatan cuaca rutin setiap 30 menit atau 1 jam yang dikirim petugas BMKG untuk pilot disebut...',
        'METAR',
        'NOTAM',
        'EPIRB',
        'NAVTEX',
        'A',
        'METAR (Meteorological Aerodrome Report) memuat informasi angin, jarak pandang, cuaca, awan, suhu, titik embun, dan tekanan udara (QNH).',
        'ai_generated', 8
    ),
    (
        '33333333-3333-4333-8333-000000000109',
        '22222222-2222-4222-8222-000000000001',
        'sangkar_meteorologi', 'Cuaca Penerbangan',
        'Mengapa data suhu udara yang akurat dari Sangkar Meteorologi penting untuk perhitungan lepas landas pesawat?',
        'Suhu udara yang tinggi menurunkan kerapatan udara sehingga pesawat memerlukan jarak pacu lebih panjang',
        'Suhu udara hanya memengaruhi warna cat pesawat',
        'Suhu udara tidak berhubungan dengan performa mesin pesawat',
        'Suhu udara menentukan jumlah kursi penumpang',
        'A',
        'Udara panas memiliki kerapatan (densitas) lebih rendah sehingga gaya angkat sayap dan daya dorong mesin berkurang saat lepas landas.',
        'ai_generated', 9
    ),
    (
        '33333333-3333-4333-8333-000000000110',
        '22222222-2222-4222-8222-000000000001',
        'anemometer', 'Cuaca Penerbangan',
        'Jika anemometer menunjukkan angin berhembus kencang dengan arah berubah-ubah drastis dan awan gelap mendekati landasan, tindakan paling tepat bagi operasional penerbangan adalah...',
        'Tetap mendarat tanpa memeriksa laporan cuaca',
        'Memantau peringatan SPECI/Windshear BMKG dan mempertimbangkan penundaan atau go-around',
        'Mematikan seluruh sensor angin di taman alat',
        'Mengabaikan arah angin karena pesawat tidak terpengaruh angin samping',
        'B',
        'Informasi SPECI dan peringatan windshear dari BMKG membantu pilot serta ATC mengambil keputusan keselamatan seperti holding atau go-around.',
        'manual', 10
    ),

-- 3B. Paket 2: Mitigasi Gelombang Teluk Palu (8 Soal)
    (
        '33333333-3333-4333-8333-000000000201',
        '22222222-2222-4222-8222-000000000002',
        'anemometer', 'Cuaca Maritim',
        'Faktor meteorologi utama yang paling sering memicu peningkatan tinggi gelombang permukaan laut di perairan Teluk Palu adalah...',
        'Kecepatan dan durasi hembusan angin di atas permukaan laut',
        'Perubahan warna pasir di pantai',
        'Banyaknya perahu nelayan yang bersandar',
        'Suhu di dalam sangkar meteorologi saja',
        'A',
        'Gesekan angin yang bertiup kencang dan berkelanjutan di atas permukaan laut memindahkan energi ke air sehingga membentuk gelombang tinggi.',
        'manual', 1
    ),
    (
        '33333333-3333-4333-8333-000000000202',
        '22222222-2222-4222-8222-000000000002',
        NULL, 'Cuaca Maritim',
        'Pada kategori tinggi gelombang BMKG, gelombang setinggi 1,25 hingga 2,50 meter termasuk kategori...',
        'Tenang',
        'Rendah',
        'Sedang (berisiko bagi perahu nelayan)',
        'Sangat Ekstrem',
        'C',
        'Gelombang kategori Sedang (1,25–2,50 m) sudah berbahaya bagi perahu nelayan berukuran kecil, terutama bila disertai angin di atas 15 knot.',
        'manual', 2
    ),
    (
        '33333333-3333-4333-8333-000000000203',
        '22222222-2222-4222-8222-000000000002',
        'gedung_operasional_radar', 'Cuaca Maritim',
        'Alat apa di stasiun BMKG yang mampu memantau pergerakan awan hujan lebat dan potensi angin kencang yang mengarah ke Teluk Palu?',
        'Radar Cuaca Doppler',
        'Termometer tanah',
        'Gelas ukur OBS',
        'Bola kaca Campbell-Stokes',
        'A',
        'Radar Cuaca Doppler memindai sebaran awan hujan, intensitas curah hujan (dBZ), dan pola angin di sekitar wilayah perairan.',
        'ai_generated', 3
    ),
    (
        '33333333-3333-4333-8333-000000000204',
        '22222222-2222-4222-8222-000000000002',
        NULL, 'Cuaca Maritim',
        'Tindakan mitigasi paling bijak bagi nelayan perahu kecil ketika BMKG mengeluarkan peringatan dini gelombang tinggi > 2,0 meter dan angin > 15 knot adalah...',
        'Tetap melaut lebih jauh ke tengah Selat Makassar',
        'Menunda keberangkatan melaut hingga kondisi perairan kembali aman',
        'Melepas pelampung keselamatan agar perahu lebih ringan',
        'Berlayar pada malam hari tanpa penerangan',
        'B',
        'Menunda pelayaran saat peringatan dini gelombang tinggi berlaku merupakan langkah utama mencegah kecelakaan laut.',
        'manual', 4
    ),
    (
        '33333333-3333-4333-8333-000000000205',
        '22222222-2222-4222-8222-000000000002',
        NULL, 'Cuaca Maritim',
        'Apa yang dimaksud dengan banjir rob di kawasan pesisir?',
        'Banjir akibat luapan air laut ke daratan pesisir saat pasang maksimum',
        'Genangan air karena kebocoran pipa air minum',
        'Hujan es yang turun di puncak pegunungan',
        'Penguapan air laut pada siang terik',
        'A',
        'Banjir rob terjadi ketika air laut pasang maksimum (sering diperkuat fase bulan purnama/baru dan gelombang tinggi) melimpas ke daratan pantai.',
        'import_csv', 5
    ),
    (
        '33333333-3333-4333-8333-000000000206',
        '22222222-2222-4222-8222-000000000002',
        'anemometer', 'Cuaca Maritim',
        'Di wilayah pesisir seperti Teluk Palu, angin laut umumnya bertiup pada waktu...',
        'Siang hari dari laut menuju darat',
        'Tengah malam dari darat menuju laut',
        'Hanya saat terjadi gerhana bulan',
        'Hanya pada bulan Desember',
        'A',
        'Pada siang hari daratan memanas lebih cepat daripada laut sehingga tekanan di darat lebih rendah dan angin bertiup dari laut ke darat.',
        'manual', 6
    ),
    (
        '33333333-3333-4333-8333-000000000207',
        '22222222-2222-4222-8222-000000000002',
        'panci_penguapan', 'Cuaca Maritim',
        'Mengapa penguapan air permukaan yang tinggi di perairan hangat dapat mendukung pertumbuhan awan hujan?',
        'Uap air yang naik ke atmosfer akan mengalami kondensasi membentuk awan',
        'Penguapan menghilangkan seluruh oksigen di udara',
        'Penguapan membuat laut membeku',
        'Penguapan mencegah angin bertiup',
        'A',
        'Uap air hasil evaporasi merupakan bahan bakar utama pembentukan awan ketika naik, mendingin, dan mengembun di atmosfer.',
        'ai_generated', 7
    ),
    (
        '33333333-3333-4333-8333-000000000208',
        '22222222-2222-4222-8222-000000000002',
        NULL, 'Cuaca Maritim',
        'Di mana masyarakat dan nelayan dapat memantau informasi resmi prakiraan cuaca maritim Indonesia?',
        'Kanal resmi InfoBMKG (aplikasi/web maritim.bmkg.go.id) dan stasiun BMKG setempat',
        'Pesan berantai tanpa sumber jelas di grup chat',
        'Ramalan bintang harian',
        'Menebak dari arah asap kendaraan',
        'A',
        'Selalu gunakan sumber resmi BMKG seperti aplikasi InfoBMKG dan portal maritim.bmkg.go.id untuk informasi keselamatan pelayaran.',
        'manual', 8
    ),

-- 3C. Paket 3: Pengenalan Instrumen Taman Alat (12 Soal)
    (
        '33333333-3333-4333-8333-000000000301',
        '22222222-2222-4222-8222-000000000003',
        'sangkar_meteorologi', 'Instrumen',
        'Mengapa Sangkar Meteorologi (Stevenson Screen) selalu dicat berwarna putih?',
        'Agar terlihat serasi dengan warna awan',
        'Untuk memantulkan radiasi panas matahari sehingga suhu di dalam tidak terpengaruh panas dinding',
        'Agar menarik perhatian burung untuk bersarang',
        'Karena cat warna lain tidak tahan hujan',
        'B',
        'Warna putih memiliki daya pantul (albedo) tinggi sehingga meminimalkan penyerapan panas matahari dan menjaga akurasi termometer di dalamnya.',
        'manual', 1
    ),
    (
        '33333333-3333-4333-8333-000000000302',
        '22222222-2222-4222-8222-000000000003',
        'sangkar_meteorologi', 'Instrumen',
        'Apa fungsi dinding berkisi-kisi (jalusi ganda) pada Sangkar Meteorologi?',
        'Mengalirkan udara bebas melewati sensor sekaligus menghalangi sinar matahari langsung',
        'Menampung air hujan sebanyak mungkin',
        'Mempercepat penguapan air kolam',
        'Memutar mangkuk pengukur angin',
        'A',
        'Jalusi ganda memungkinkan sirkulasi udara alami agar suhu udara sekitar terukur murni tanpa terkena radiasi langsung atau cipratan hujan.',
        'manual', 2
    ),
    (
        '33333333-3333-4333-8333-000000000303',
        '22222222-2222-4222-8222-000000000003',
        'campbell_stokes', 'Instrumen',
        'Bagaimana cara kerja alat Campbell-Stokes dalam mengukur lama penyinaran matahari?',
        'Menampung air hujan pada gelas ukur',
        'Bola kaca memfokuskan sinar matahari hingga membakar jejak pada kertas pias berskala jam',
        'Memutar baling-baling logam searah jarum jam',
        'Menimbang berat debu yang menempel pada bola kaca',
        'B',
        'Bola kaca pejal bertindak seperti lensa cembung yang memfokuskan cahaya matahari untuk membakar kertas pias khusus sesuai durasi matahari bersinar cerah.',
        'manual', 3
    ),
    (
        '33333333-3333-4333-8333-000000000304',
        '22222222-2222-4222-8222-000000000003',
        'campbell_stokes', 'Instrumen',
        'Apa yang terjadi pada kertas pias Campbell-Stokes ketika langit tertutup awan mendung tebal?',
        'Kertas pias terbakar dua kali lebih cepat',
        'Pembakaran jejak terhenti sementara hingga matahari kembali bersinar',
        'Bola kaca berubah warna menjadi hitam',
        'Kertas pias otomatis terlipat sendiri',
        'B',
        'Saat awan menghalangi sinar matahari langsung, fokus cahaya tidak cukup panas untuk membakar pias sehingga terlihat jeda tanpa jejak bakar.',
        'manual', 4
    ),
    (
        '33333333-3333-4333-8333-000000000305',
        '22222222-2222-4222-8222-000000000003',
        'penangkar_hujan_hellmann', 'Instrumen',
        'Apa keunggulan utama Penangkar Hujan Hellmann dibandingkan penangkar hujan manual OBS?',
        'Mampu merekam waktu mulai, selesai, dan intensitas hujan secara otomatis pada grafik pias',
        'Dapat mengukur kecepatan angin di puncak gunung',
        'Tidak memerlukan corong penangkap hujan',
        'Hanya bekerja di dalam ruangan tertutup',
        'A',
        'Hellmann dilengkapi pelampung, pena, jam pemutar grafik, dan pipa siphon sehingga seluruh riwayat intensitas hujan terekam otomatis selama 24 jam.',
        'manual', 5
    ),
    (
        '33333333-3333-4333-8333-000000000306',
        '22222222-2222-4222-8222-000000000003',
        'penangkar_hujan_hellmann', 'Instrumen',
        'Pada Penangkar Hujan Hellmann, mekanisme pipa siphon akan menguras air tabung secara otomatis setiap kali curah hujan mencapai...',
        '1 mm',
        '10 mm',
        '100 mm',
        '500 mm',
        'B',
        'Setiap 10 mm hujan, pipa siphon mengosongkan tabung pelampung sehingga pena kembali ke garis 0 mm untuk melanjutkan pencatatan.',
        'import_csv', 6
    ),
    (
        '33333333-3333-4333-8333-000000000307',
        '22222222-2222-4222-8222-000000000003',
        'penangkar_hujan_obs', 'Instrumen',
        'Jika Penangkar Hujan OBS mencatat curah hujan sebesar 1 milimeter (1 mm), artinya...',
        'Terdapat 1 liter air hujan yang merata pada luas 1 meter persegi lahan datar',
        'Hujan hanya turun selama 1 menit',
        'Tinggi banjir di jalan raya pasti 1 meter',
        'Air hujan hanya membasahi 1 helai daun',
        'A',
        'Secara matematis, tinggi air 1 mm (0,001 m) di atas luas 1 m² menghasilkan volume 0,001 m³ = 1 liter air.',
        'manual', 7
    ),
    (
        '33333333-3333-4333-8333-000000000308',
        '22222222-2222-4222-8222-000000000003',
        'penangkar_hujan_obs', 'Instrumen',
        'Kapan waktu standar harian bagi petugas observer BMKG menakar air hujan dari Penangkar Hujan OBS?',
        'Setiap pukul 07.00 waktu setempat',
        'Setiap tengah malam pukul 00.00 saja',
        'Seminggu sekali setiap hari Minggu',
        'Sebulan sekali di akhir bulan',
        'A',
        'Pengukuran curah hujan harian standar dilakukan serentak pada pukul 07.00 waktu setempat agar data antarstasiun dapat dibandingkan.',
        'manual', 8
    ),
    (
        '33333333-3333-4333-8333-000000000309',
        '22222222-2222-4222-8222-000000000003',
        'panci_penguapan', 'Instrumen',
        'Parameter cuaca apakah yang diukur oleh Panci Penguapan Terbuka (Open Pan Evaporimeter)?',
        'Kecepatan putaran awan',
        'Laju penguapan air permukaan (evaporasi) dalam mm/hari',
        'Kekuatan getaran gempa bumi',
        'Kadar garam air sungai',
        'B',
        'Panci Penguapan Terbuka mengukur penurunan permukaan air akibat penguapan alami oleh matahari dan angin setiap hari.',
        'manual', 9
    ),
    (
        '33333333-3333-4333-8333-000000000310',
        '22222222-2222-4222-8222-000000000003',
        'panci_penguapan', 'Instrumen',
        'Alat pengukur presisi yang diletakkan di dalam bejana penenang (stilling well) pada Panci Penguapan untuk membaca perubahan tinggi muka air disebut...',
        'Hook Gauge',
        'Barograf',
        'Kompas Magnet',
        'Seismograf',
        'A',
        'Hook Gauge memiliki ujung kait logam dan skala mikrometer untuk menentukan ketinggian permukaan air hingga ketelitian sepersepuluh milimeter.',
        'ai_generated', 10
    ),
    (
        '33333333-3333-4333-8333-000000000311',
        '22222222-2222-4222-8222-000000000003',
        'anemometer', 'Instrumen',
        'Mengapa pengunjung Taman Alat BMKG tidak diperbolehkan menyentuh atau bersandar pada sensor instrumen?',
        'Dapat mengganggu kalibrasi dan keakuratan data pengamatan cuaca resmi',
        'Karena alat akan langsung berpindah tempat',
        'Karena taman alat hanya hiasan pajangan',
        'Agar rumput taman tidak tumbuh',
        'A',
        'Sensor meteorologi sangat sensitif dan terkalibrasi standar WMO; sentuhan fisik dapat menyebabkan kesalahan baca data operasional.',
        'manual', 11
    ),
    (
        '33333333-3333-4333-8333-000000000312',
        '22222222-2222-4222-8222-000000000003',
        'gedung_operasional_radar', 'Instrumen',
        'Apa kepanjangan dari AWS yang terpasang di Taman Alat modern BMKG?',
        'Automatic Weather Station',
        'Air Water System',
        'Aviation Warning Satellite',
        'Annual Wind Scale',
        'A',
        'Automatic Weather Station (AWS) adalah stasiun cuaca otomatis yang merekam dan mengirim berbagai parameter cuaca secara real-time.',
        'manual', 12
    ),

-- 3D. Paket 4 (DRAFT AI-GENERATED): Cuaca Ekstrem & Kesiapsiagaan Banjir (3 Soal)
    (
        '33333333-3333-4333-8333-000000000401',
        '22222222-2222-4222-8222-000000000004',
        'gedung_operasional_radar', 'Mitigasi',
        'Pada citra Radar Cuaca BMKG, warna merah hingga ungu pekat umumnya menandakan...',
        'Langit cerah tanpa awan',
        'Awan hujan dengan intensitas sangat lebat yang berpotensi memicu angin kencang dan genangan',
        'Suhu udara di bawah nol derajat',
        'Area tanpa sinyal listrik',
        'B',
        'Nilai reflektivitas radar tinggi (ditampilkan merah/ungu) menunjukkan tetes hujan berukuran besar dan padat khas awan badai Cumulonimbus.',
        'ai_generated', 1
    ),
    (
        '33333333-3333-4333-8333-000000000402',
        '22222222-2222-4222-8222-000000000004',
        'penangkar_hujan_hellmann', 'Mitigasi',
        'Curah hujan kategori "Sangat Lebat" menurut ambang batas BMKG dalam 24 jam berada pada kisaran...',
        '0,5 – 5 mm/hari',
        '5 – 20 mm/hari',
        '100 – 150 mm/hari',
        'Kurang dari 0,1 mm/hari',
        'C',
        'BMKG mengklasifikasikan hujan 100–150 mm/hari sebagai hujan sangat lebat dan >150 mm/hari sebagai hujan ekstrem.',
        'ai_generated', 2
    ),
    (
        '33333333-3333-4333-8333-000000000403',
        '22222222-2222-4222-8222-000000000004',
        NULL, 'Mitigasi',
        'Langkah kesiapsiagaan pertama yang dianjurkan saat menerima Peringatan Dini Cuaca Ekstrem BMKG di wilayah rawan banjir bandang adalah...',
        'Mendekati bantaran sungai untuk merekam arus deras',
        'Memantau debit sungai/saluran sekitar, menyiapkan tas siaga, dan menjauhi area lereng atau bantaran sungai',
        'Mematikan seluruh sumber informasi berita',
        'Menunggu air masuk rumah sebelum mencari tempat tinggi',
        'B',
        'Kesiapsiagaan dini dan menjauhi bantaran sungai serta lereng curam saat hujan deras dapat menyelamatkan jiwa dari banjir bandang maupun longsor.',
        'ai_generated', 3
    )
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- 4. SESI KUNJUNGAN & KUIS (sesi_kunjungan)
-- =============================================================================
INSERT INTO public.sesi_kunjungan (
    id, room_code, paket_id, kode_stasiun, nama_instansi_sekolah,
    jenjang, jenis_kegiatan, tanggal_kegiatan, status_sesi, created_by
) VALUES
    (
        '44444444-4444-4444-8444-000000000204', 'PLU204',
        '22222222-2222-4222-8222-000000000001', 'WAML', 'SMAN 1 Palu',
        'SMA', 'Goes to School', '2026-06-18', 'selesai',
        '11111111-1111-4111-8111-000000000001'
    ),
    (
        '44444444-4444-4444-8444-000000000203', 'PLU203',
        '22222222-2222-4222-8222-000000000002', 'WAML', 'SMPN 2 Palu',
        'SMP', 'Kunjungan Kantor', '2026-06-12', 'selesai',
        '11111111-1111-4111-8111-000000000002'
    ),
    (
        '44444444-4444-4444-8444-000000000202', 'PLU202',
        '22222222-2222-4222-8222-000000000001', 'WAML', 'Universitas Tadulako',
        'Mahasiswa', 'Kunjungan Kantor', '2026-05-25', 'selesai',
        '11111111-1111-4111-8111-000000000001'
    ),
    (
        '44444444-4444-4444-8444-000000000201', 'PLU201',
        '22222222-2222-4222-8222-000000000003', 'WAML', 'SDN Inpres 1 Birobuli',
        'SD', 'Goes to School', '2026-05-14', 'selesai',
        '11111111-1111-4111-8111-000000000002'
    ),
    (
        '44444444-4444-4444-8444-000000000200', 'PLU200',
        '22222222-2222-4222-8222-000000000003', 'WAML', 'SMKN 3 Palu',
        'SMA', 'Kunjungan Kantor', '2026-04-22', 'selesai',
        '11111111-1111-4111-8111-000000000001'
    ),
    (
        '44444444-4444-4444-8444-000000000299', 'PALU01',
        '22222222-2222-4222-8222-000000000003', 'WAML', 'SMAN 2 Palu (Demo Lobby)',
        'SMA', 'Goes to School', '2026-06-20', 'menunggu',
        '11111111-1111-4111-8111-000000000001'
    )
ON CONFLICT (room_code) DO NOTHING;

-- =============================================================================
-- 5. SAMPEL LOG JAWABAN KUIS & SURVEI KEPUASAN (Lintas Web & Mobile)
-- =============================================================================
INSERT INTO public.log_jawaban_kuis (
    sesi_id, nama_peserta, platform_akses, soal_id, jawaban_dipilih, is_correct, waktu_jawab_detik
) VALUES
    -- Sesi PLU204 (SMAN 1 Palu)
    ('44444444-4444-4444-8444-000000000204', 'Alya_XI_IPA1',   'web_browser',    '33333333-3333-4333-8333-000000000101', 'A', TRUE,  12),
    ('44444444-4444-4444-8444-000000000204', 'Alya_XI_IPA1',   'web_browser',    '33333333-3333-4333-8333-000000000102', 'B', TRUE,  9),
    ('44444444-4444-4444-8444-000000000204', 'Alya_XI_IPA1',   'web_browser',    '33333333-3333-4333-8333-000000000103', 'C', TRUE,  14),
    ('44444444-4444-4444-8444-000000000204', 'Rizky_Palu',     'mobile_android', '33333333-3333-4333-8333-000000000101', 'B', FALSE, 18),
    ('44444444-4444-4444-8444-000000000204', 'Rizky_Palu',     'mobile_android', '33333333-3333-4333-8333-000000000102', 'B', TRUE,  11),
    ('44444444-4444-4444-8444-000000000204', 'Rizky_Palu',     'mobile_android', '33333333-3333-4333-8333-000000000103', 'A', FALSE, 16),
    ('44444444-4444-4444-8444-000000000204', 'Nabila_Sains',   'web_browser',    '33333333-3333-4333-8333-000000000101', 'A', TRUE,  10),
    ('44444444-4444-4444-8444-000000000204', 'Nabila_Sains',   'web_browser',    '33333333-3333-4333-8333-000000000105', 'C', TRUE,  8),
    -- Sesi PLU203 (SMPN 2 Palu)
    ('44444444-4444-4444-8444-000000000203', 'Fajar_8B',       'web_browser',    '33333333-3333-4333-8333-000000000201', 'A', TRUE,  13),
    ('44444444-4444-4444-8444-000000000203', 'Fajar_8B',       'web_browser',    '33333333-3333-4333-8333-000000000202', 'B', FALSE, 19),
    ('44444444-4444-4444-8444-000000000203', 'Siti_8A',        'mobile_android', '33333333-3333-4333-8333-000000000201', 'A', TRUE,  11),
    ('44444444-4444-4444-8444-000000000203', 'Siti_8A',        'mobile_android', '33333333-3333-4333-8333-000000000202', 'C', TRUE,  15),
    -- Sesi PLU201 (SDN Inpres 1 Birobuli)
    ('44444444-4444-4444-8444-000000000201', 'Bintang_5A',     'web_browser',    '33333333-3333-4333-8333-000000000301', 'B', TRUE,  14),
    ('44444444-4444-4444-8444-000000000201', 'Bintang_5A',     'web_browser',    '33333333-3333-4333-8333-000000000303', 'C', FALSE, 21),
    ('44444444-4444-4444-8444-000000000201', 'Cinta_5B',       'mobile_android', '33333333-3333-4333-8333-000000000301', 'B', TRUE,  12),
    ('44444444-4444-4444-8444-000000000201', 'Cinta_5B',       'mobile_android', '33333333-3333-4333-8333-000000000303', 'B', TRUE,  17)
ON CONFLICT (sesi_id, nama_peserta, soal_id) DO NOTHING;

INSERT INTO public.log_survei_kepuasan (sesi_id, nama_peserta, platform_akses, rating_kepuasan, komentar)
VALUES
    ('44444444-4444-4444-8444-000000000204', 'Alya_XI_IPA1', 'web_browser',    5, 'Seru sekali kuisnya dan penjelasannya mudah dipahami!'),
    ('44444444-4444-4444-8444-000000000204', 'Rizky_Palu',   'mobile_android', 5, 'Fitur gabung kuis lewat QR langsung jalan di HP.'),
    ('44444444-4444-4444-8444-000000000204', 'Nabila_Sains', 'web_browser',    5, 'Baru tahu soal windshear di Lembah Palu.'),
    ('44444444-4444-4444-8444-000000000203', 'Fajar_8B',     'web_browser',    5, 'Materi gelombang Teluk Palu sangat bermanfaat.'),
    ('44444444-4444-4444-8444-000000000203', 'Siti_8A',      'mobile_android', 4, 'Tampilannya lucu dan tidak membosankan.'),
    ('44444444-4444-4444-8444-000000000201', 'Bintang_5A',   'web_browser',    5, 'Suka sekali belajar alat BMKG!'),
    ('44444444-4444-4444-8444-000000000201', 'Cinta_5B',     'mobile_android', 5, 'Audio Guide-nya jelas banget.')
ON CONFLICT (sesi_id, nama_peserta) DO NOTHING;

-- =============================================================================
-- 6. SAMPEL LOG EKSPLORASI MOBILE & AUDIT LOG SISTEM
-- =============================================================================
INSERT INTO public.log_eksplorasi_mobile (device_hash, kode_alat, metode_akses, is_completed_all)
VALUES
    ('dev_sha256_palu_001', 'sangkar_meteorologi',      'virtual_game', FALSE),
    ('dev_sha256_palu_001', 'penangkar_hujan_hellmann', 'virtual_game', FALSE),
    ('dev_sha256_palu_001', 'penangkar_hujan_obs',      'virtual_game', FALSE),
    ('dev_sha256_palu_001', 'panci_penguapan',          'virtual_game', FALSE),
    ('dev_sha256_palu_001', 'campbell_stokes',          'virtual_game', FALSE),
    ('dev_sha256_palu_001', 'anemometer',               'virtual_game', FALSE),
    ('dev_sha256_palu_001', 'gedung_operasional_radar', 'virtual_game', TRUE),
    ('dev_sha256_palu_002', 'sangkar_meteorologi',      'scan_qr',      FALSE),
    ('dev_sha256_palu_002', 'anemometer',               'scan_qr',      FALSE),
    ('dev_sha256_palu_003', 'campbell_stokes',          'virtual_game', FALSE);

INSERT INTO public.audit_log_sistem (petugas_id, aksi, entitas_target, detail_aktivitas)
VALUES
    (
        '11111111-1111-4111-8111-000000000001',
        'CREATE_PAKET',
        'paket_soal:22222222-2222-4222-8222-000000000001',
        '{"judul": "Taman Alat & Windshear Lembah Palu", "kategori": "Cuaca Penerbangan", "status_awal": "draft"}'::jsonb
    ),
    (
        '11111111-1111-4111-8111-000000000001',
        'PUBLISH_PAKET',
        'paket_soal:22222222-2222-4222-8222-000000000001',
        '{"judul": "Taman Alat & Windshear Lembah Palu", "jumlah_soal": 10, "verifikasi_petugas": true}'::jsonb
    ),
    (
        '11111111-1111-4111-8111-000000000002',
        'AI_GENERATE_SOAL',
        'paket_soal:22222222-2222-4222-8222-000000000004',
        '{"sumber_dokumen": "Sosialisasi_Cuaca_Ekstrem_Sulteng_2026.pptx", "jumlah_soal_dihasilkan": 3, "status_paket": "draft"}'::jsonb
    ),
    (
        '11111111-1111-4111-8111-000000000001',
        'CREATE_SESI',
        'sesi_kunjungan:PLU204',
        '{"room_code": "PLU204", "instansi": "SMAN 1 Palu", "jenjang": "SMA", "jenis_kegiatan": "Goes to School"}'::jsonb
    );

-- =============================================================================
-- 7. DATA ANALITIK AWAL STAR SCHEMA (BI — PRD Bagian 5.3)
-- Selaras dengan referensi visual Dashboard Analitik Literasi Tim DATIN
-- =============================================================================

-- 7.1 Dimensi Platform
INSERT INTO public.dim_platform (nama_platform)
VALUES
    ('Web Instant Quiz'),
    ('Mobile Android Quiz'),
    ('Mobile Virtual Tour')
ON CONFLICT (nama_platform) DO NOTHING;

-- 7.2 Dimensi Waktu (Januari - Juni 2026)
INSERT INTO public.dim_waktu (tanggal, bulan, nama_bulan, kuartal, tahun)
VALUES
    ('2026-01-20', 1, 'Januari',  1, 2026),
    ('2026-02-18', 2, 'Februari', 1, 2026),
    ('2026-03-14', 3, 'Maret',    1, 2026),
    ('2026-04-22', 4, 'April',    2, 2026),
    ('2026-05-14', 5, 'Mei',      2, 2026),
    ('2026-05-25', 5, 'Mei',      2, 2026),
    ('2026-06-12', 6, 'Juni',     2, 2026),
    ('2026-06-18', 6, 'Juni',     2, 2026)
ON CONFLICT (tanggal) DO NOTHING;

-- 7.3 Dimensi Instansi (Multi-jenjang di Palu & Sulawesi Tengah)
INSERT INTO public.dim_instansi (kode_stasiun, nama_sekolah_instansi, jenjang_pendidikan, jenis_kegiatan)
VALUES
    ('WAML', 'SMAN 1 Palu',                 'SMA',       'Goes to School'),
    ('WAML', 'SMPN 2 Palu',                 'SMP',       'Kunjungan Kantor'),
    ('WAML', 'Universitas Tadulako',        'Mahasiswa', 'Kunjungan Kantor'),
    ('WAML', 'SDN Inpres 1 Birobuli',       'SD',        'Goes to School'),
    ('WAML', 'SMKN 3 Palu',                 'SMA',       'Kunjungan Kantor'),
    ('WAML', 'SMPN 1 Palu',                 'SMP',       'Goes to School'),
    ('WAML', 'MAN 2 Kota Palu',             'SMA',       'Kunjungan Kantor'),
    ('WAML', 'SDN 3 Palu',                  'SD',        'Kunjungan Kantor'),
    ('WAML', 'Komunitas Nelayan Teluk Palu','Umum',      'Goes to School'),
    ('WAML', 'Poltekkes Kemenkes Palu',     'Mahasiswa', 'Kunjungan Kantor')
ON CONFLICT (kode_stasiun, nama_sekolah_instansi, jenjang_pendidikan, jenis_kegiatan) DO NOTHING;

-- 7.4 Dimensi Topik Materi & Instrumen (Untuk Knowledge Gap Analysis)
INSERT INTO public.dim_topik_materi (kategori_topik, nama_alat_terkait)
VALUES
    ('Cuaca Penerbangan', 'Windshear (Lembah Palu)'),
    ('Instrumen',         'Campbell-Stokes (Penyinaran Matahari)'),
    ('Cuaca Maritim',     'Gelombang Tinggi (Teluk Palu)'),
    ('Instrumen',         'Anemometer & Arah Angin'),
    ('Instrumen',         'Sangkar Meteorologi'),
    ('Instrumen',         'Penangkar Hujan Hellmann & OBS'),
    ('Mitigasi',          'Panci Penguapan & Radar Cuaca')
ON CONFLICT (kategori_topik, nama_alat_terkait) DO NOTHING;

-- 7.5 Tabel Fakta Literasi Edukasi (Data Historis Multi-Bulan, Jenjang & Kanal)
-- Dirancang menghasilkan profil Knowledge Gap realistis:
-- Windshear (~42% salah), Campbell-Stokes (~36% salah), Gelombang Tinggi (~29% salah),
-- Anemometer (~21% salah), Sangkar Meteorologi (~14% salah).
INSERT INTO public.fact_literasi_edukasi (
    waktu_id, instansi_id, topik_id, platform_id,
    jumlah_peserta, total_percobaan, total_jawaban_benar, skor_persentase, rating_kepuasan
)
SELECT
    w.waktu_id, i.instansi_id, t.topik_id, p.platform_id,
    v.jumlah_peserta, v.total_percobaan, v.total_jawaban_benar,
    ROUND((v.total_jawaban_benar::NUMERIC / v.total_percobaan) * 100, 2),
    v.rating_kepuasan
FROM (
    VALUES
        -- Januari 2026
        ('2026-01-20'::DATE, 'SDN 3 Palu',                   'Instrumen',         'Sangkar Meteorologi',                  'Mobile Android Quiz', 45, 180, 155, 4.80),
        ('2026-01-20'::DATE, 'SDN 3 Palu',                   'Instrumen',         'Campbell-Stokes (Penyinaran Matahari)','Mobile Virtual Tour', 45, 135,  85, 4.75),
        -- Februari 2026
        ('2026-02-18'::DATE, 'SMPN 1 Palu',                  'Cuaca Maritim',     'Gelombang Tinggi (Teluk Palu)',        'Web Instant Quiz',    68, 272, 194, 4.80),
        ('2026-02-18'::DATE, 'SMPN 1 Palu',                  'Instrumen',         'Anemometer & Arah Angin',              'Web Instant Quiz',    68, 204, 162, 4.85),
        -- Maret 2026
        ('2026-03-14'::DATE, 'MAN 2 Kota Palu',              'Cuaca Penerbangan', 'Windshear (Lembah Palu)',              'Web Instant Quiz',    74, 296, 170, 4.70),
        ('2026-03-14'::DATE, 'Komunitas Nelayan Teluk Palu', 'Cuaca Maritim',     'Gelombang Tinggi (Teluk Palu)',        'Mobile Android Quiz', 56, 224, 160, 4.90),
        -- April 2026
        ('2026-04-22'::DATE, 'SMKN 3 Palu',                  'Instrumen',         'Campbell-Stokes (Penyinaran Matahari)','Web Instant Quiz',    58, 232, 149, 4.80),
        ('2026-04-22'::DATE, 'SMKN 3 Palu',                  'Instrumen',         'Penangkar Hujan Hellmann & OBS',       'Mobile Android Quiz', 58, 174, 143, 4.80),
        -- Mei 2026
        ('2026-05-14'::DATE, 'SDN Inpres 1 Birobuli',        'Instrumen',         'Sangkar Meteorologi',                  'Web Instant Quiz',    42, 168, 144, 4.70),
        ('2026-05-14'::DATE, 'SDN Inpres 1 Birobuli',        'Instrumen',         'Campbell-Stokes (Penyinaran Matahari)','Mobile Virtual Tour', 42, 126,  81, 4.75),
        ('2026-05-25'::DATE, 'Universitas Tadulako',         'Cuaca Penerbangan', 'Windshear (Lembah Palu)',              'Web Instant Quiz',    52, 208, 125, 4.90),
        ('2026-05-25'::DATE, 'Poltekkes Kemenkes Palu',      'Mitigasi',          'Panci Penguapan & Radar Cuaca',        'Mobile Android Quiz', 48, 192, 165, 4.85),
        -- Juni 2026
        ('2026-06-12'::DATE, 'SMPN 2 Palu',                  'Cuaca Maritim',     'Gelombang Tinggi (Teluk Palu)',        'Web Instant Quiz',    48, 192, 136, 4.80),
        ('2026-06-12'::DATE, 'SMPN 2 Palu',                  'Instrumen',         'Anemometer & Arah Angin',              'Mobile Android Quiz', 48, 144, 114, 4.85),
        ('2026-06-18'::DATE, 'SMAN 1 Palu',                  'Cuaca Penerbangan', 'Windshear (Lembah Palu)',              'Web Instant Quiz',    64, 256, 148, 4.90),
        ('2026-06-18'::DATE, 'SMAN 1 Palu',                  'Instrumen',         'Sangkar Meteorologi',                  'Mobile Android Quiz', 64, 192, 166, 4.95)
) AS v(tanggal, instansi, kategori, alat, platform, jumlah_peserta, total_percobaan, total_jawaban_benar, rating_kepuasan)
JOIN public.dim_waktu w        ON w.tanggal = v.tanggal
JOIN public.dim_instansi i     ON i.nama_sekolah_instansi = v.instansi
JOIN public.dim_topik_materi t ON t.kategori_topik = v.kategori AND t.nama_alat_terkait = v.alat
JOIN public.dim_platform p     ON p.nama_platform = v.platform
ON CONFLICT (waktu_id, instansi_id, topik_id, platform_id) DO NOTHING;

COMMIT;
