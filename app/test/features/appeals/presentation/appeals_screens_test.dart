import 'dart:async';

import 'package:evalio/core/widgets/empty_view.dart';
import 'package:evalio/features/appeals/presentation/screens/appeal_form_screen.dart';
import 'package:evalio/features/appeals/presentation/screens/appeals_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

void main() {
  Widget createApp(Widget screen) => MaterialApp.router(
        routerConfig: GoRouter(
          initialLocation: '/',
          routes: [
            GoRoute(path: '/', builder: (context, state) => screen),
            GoRoute(
              path: '/appeals/new',
              builder: (context, state) =>
                  const Scaffold(body: Text('Formulaire réclamation')),
            ),
          ],
        ),
      );

  group('AppealsScreen (ST-16)', () {
    testWidgets('affiche l en-tête, les filtres et l etat vide', (
      tester,
    ) async {
      await tester.pumpWidget(createApp(const AppealsScreen()));
      await tester.pumpAndSettle();

      expect(find.text('Réclamations'), findsOneWidget);
      expect(find.text('ESPACE ÉTUDIANT'), findsOneWidget);
      expect(find.text('0 requête active'), findsOneWidget);
      expect(find.text('En cours'), findsOneWidget);
      expect(find.text('Traitées'), findsOneWidget);
      expect(find.byType(EmptyView), findsOneWidget);
      expect(find.text('Aucune réclamation'), findsOneWidget);
      expect(find.text('Délai moyen d\'arbitrage'), findsOneWidget);
    });

    testWidgets('le bouton vide ouvre le formulaire', (tester) async {
      await tester.pumpWidget(createApp(const AppealsScreen()));
      await tester.pumpAndSettle();

      await tester.tap(find.text('Nouvelle réclamation'));
      await tester.pumpAndSettle();

      expect(find.text('Formulaire réclamation'), findsOneWidget);
    });

    testWidgets('affiche le chargement pendant le loader', (tester) async {
      await tester.pumpWidget(
        createApp(
          AppealsScreen(loader: () => Completer<void>().future),
        ),
      );
      await tester.pump();

      expect(find.text('Chargement des réclamations'), findsOneWidget);
      expect(find.byType(EmptyView), findsNothing);
    });

    testWidgets('affiche une erreur et recharge au bouton Réessayer', (
      tester,
    ) async {
      var calls = 0;
      Future<void> failingLoader() async {
        calls++;
        throw StateError('réseau indisponible');
      }

      await tester.pumpWidget(
        createApp(AppealsScreen(loader: failingLoader)),
      );
      await tester.pumpAndSettle();

      expect(
          find.text('Impossible de charger vos réclamations.'), findsOneWidget);
      expect(calls, 1);

      await tester.tap(find.text('Réessayer'));
      await tester.pumpAndSettle();
      expect(calls, 2);
    });
  });

  group('AppealFormScreen (ST-15)', () {
    testWidgets('affiche le formulaire complet', (tester) async {
      await tester.pumpWidget(createApp(const AppealFormScreen()));
      await tester.pumpAndSettle();

      expect(find.text('Nouvelle réclamation'), findsOneWidget);
      expect(find.text('Devoir 1 · Développement mobile'), findsWidgets);
      expect(find.text('Période de recours active'), findsOneWidget);
      expect(find.text('QUESTION CONCERNÉE'), findsOneWidget);
      expect(find.text('Verrouillée'), findsOneWidget);
      expect(find.text('VOTRE ARGUMENTATION PÉDAGOGIQUE'), findsOneWidget);
      expect(find.text('Joindre une capture'), findsOneWidget);
      expect(find.text('Envoyer la réclamation'), findsOneWidget);
    });

    testWidgets('valide les champs obligatoires', (tester) async {
      await tester.pumpWidget(createApp(const AppealFormScreen()));
      await tester.pumpAndSettle();

      final button = find.text('Envoyer la réclamation');
      await tester.ensureVisible(button);
      await tester.tap(button);
      await tester.pumpAndSettle();

      expect(find.text('Indiquez le devoir concerné.'), findsOneWidget);
      expect(find.text('Choisissez un motif.'), findsOneWidget);
      expect(
        find.text('Développez votre argumentation (10 caractères minimum).'),
        findsOneWidget,
      );
    });

    testWidgets('un envoi valide affiche le dialogue à venir', (
      tester,
    ) async {
      await tester.pumpWidget(createApp(const AppealFormScreen()));
      await tester.pumpAndSettle();

      final fields = find.byType(TextFormField);
      await tester.ensureVisible(fields.at(0));
      await tester.enterText(fields.at(0), 'Devoir 1 · Développement mobile');

      await tester.ensureVisible(fields.at(1));
      await tester.tap(fields.at(1));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Correction de note'));
      await tester.pumpAndSettle();

      await tester.ensureVisible(fields.at(2));
      await tester.enterText(
        fields.at(2),
        'Ma réponse couvre les trois couches demandées par le barème.',
      );

      final button = find.text('Envoyer la réclamation');
      await tester.ensureVisible(button);
      await tester.tap(button);
      await tester.pumpAndSettle();

      expect(find.text('Envoi bientôt disponible'), findsOneWidget);
      await tester.tap(find.text('Compris'));
      await tester.pumpAndSettle();
      expect(find.text('Envoi bientôt disponible'), findsNothing);
    });
  });
}
