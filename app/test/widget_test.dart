import 'package:evalio/app.dart';
import 'package:evalio/core/di/get_it.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  setUp(() {
    setupLocator();
  });

  testWidgets('shows login screen when unauthenticated', (tester) async {
    await tester.pumpWidget(const EvalioApp());
    await tester.pumpAndSettle();
    expect(find.text('Content de vous revoir'), findsOneWidget);
  });
}
