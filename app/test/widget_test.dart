import 'package:evalio/app.dart';
import 'package:evalio/core/di/get_it.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  setUp(() {
    TestWidgetsFlutterBinding.ensureInitialized();
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockMethodCallHandler(
      const MethodChannel('plugins.it_nomads.com/flutter_secure_storage'),
      (call) async => null,
    );
    setupLocator();
  });

  testWidgets('shows login screen when unauthenticated', (tester) async {
    await tester.pumpWidget(const EvalioApp());
    await tester.pumpAndSettle();
    expect(find.text('Content de vous revoir'), findsOneWidget);
  });
}
