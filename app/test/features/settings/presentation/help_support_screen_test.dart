import 'package:evalio/features/settings/presentation/screens/help_support_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('portail affiche les contacts, la modération et la FAQ',
      (tester) async {
    tester.view.physicalSize = const Size(800, 1800);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(const MaterialApp(home: HelpSupportScreen()));
    await tester.pumpAndSettle();

    expect(find.text('Contacter votre établissement'), findsOneWidget);
    expect(find.text('Signaler à la modération'), findsOneWidget);
    expect(find.text('Questions fréquentes'), findsOneWidget);
    expect(find.text('Bug technique'), findsOneWidget);
    expect(find.textContaining('moderation@evalio.bf'), findsOneWidget);
  });

  testWidgets('signalement incomplet refuse et complet confirme',
      (tester) async {
    tester.view.physicalSize = const Size(800, 1800);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(const MaterialApp(home: HelpSupportScreen()));
    await tester.pumpAndSettle();

    await tester.tap(find.text('Envoyer le signalement'));
    await tester.pumpAndSettle();
    expect(
      find.text('Renseignez la catégorie, le sujet et le message.'),
      findsOneWidget,
    );

    await tester.tap(find.text('Bug technique'));
    await tester.enterText(
      find.byWidgetPredicate(
        (w) => w is TextField && w.decoration?.labelText == 'Sujet',
      ),
      'Connexion impossible',
    );
    await tester.enterText(
      find.byWidgetPredicate(
        (w) =>
            w is TextField && w.decoration?.labelText == 'Décrivez le problème',
      ),
      'Je ne peux pas me connecter depuis ce matin.',
    );
    await tester.tap(find.text('Envoyer le signalement'));
    await tester.pumpAndSettle();

    expect(find.text('Signalement enregistré'), findsOneWidget);
  });
}
