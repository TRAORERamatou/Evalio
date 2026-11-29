import 'package:evalio/features/attempts/presentation/screens/attempt_ended_screen.dart';
import 'package:evalio/features/attempts/presentation/screens/rules_screen.dart';
import 'package:evalio/features/attempts/presentation/screens/submitted_screen.dart';
import 'package:evalio/features/attempts/presentation/screens/warning_dialog.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('ST-05 rules: start disabled until understood', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: RulesScreen(courseId: 'c1', quizId: 'q1'),
      ),
    );
    expect(find.text('Avant de commencer'), findsOneWidget);
    expect(find.text('Je comprends les règles'), findsOneWidget);
    final button = tester.widget<FilledButton>(find.byType(FilledButton));
    expect(button.onPressed, isNull);
    await tester.tap(find.byType(Checkbox));
    await tester.pump();
    final enabled = tester.widget<FilledButton>(find.byType(FilledButton));
    expect(enabled.onPressed, isNotNull);
  });

  testWidgets('ST-09 warning dialog shows count and return', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(body: WarningDialog(warningCount: 2, maxWarnings: 3)),
      ),
    );
    expect(find.text('Vous avez quitté le test'), findsOneWidget);
    expect(find.text('Avertissement 2 sur 3'), findsOneWidget);
    expect(find.text('Retour au test'), findsOneWidget);
  });

  testWidgets('ST-10 ended and ST-11 submitted render', (tester) async {
    await tester.pumpWidget(const MaterialApp(home: AttemptEndedScreen()));
    expect(find.text('Votre tentative est terminée'), findsOneWidget);
    await tester.pumpWidget(const MaterialApp(home: SubmittedScreen()));
    expect(find.text('Devoir remis'), findsOneWidget);
  });
}
