import 'package:flutter_test/flutter_test.dart';
import 'package:bmkg_edu_mobile/main.dart';
import 'package:bmkg_edu_mobile/services/progress_service.dart';

void main() {
  testWidgets('BMKG Edu menampilkan layar masuk awal', (tester) async {
    final progress = ProgressService();
    await tester.pumpWidget(BmkgEduApp(progress: progress));
    await tester.pump();

    expect(find.text('BMKG Edu'), findsOneWidget);
    expect(find.text('Lanjut sebagai Tamu (Tanpa Akun)'), findsOneWidget);
  });
}
