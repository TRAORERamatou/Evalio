import 'package:evalio/core/widgets/loading_view.dart';
import 'package:evalio/core/widgets/offline_banner.dart';
import 'package:evalio/core/widgets/state_screens.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  Widget wrap(Widget child) => MaterialApp(home: Scaffold(body: child));

  group('États STA-01 à STA-13', () {
    testWidgets('STA-01 cours vide étudiant propose de rejoindre', (
      tester,
    ) async {
      var actions = 0;
      await tester.pumpWidget(
        wrap(Sta01EmptyCoursesStudent(onAction: () => actions++)),
      );

      expect(find.text('Rejoignez votre premier cours'), findsOneWidget);
      expect(
        find.text('Demandez un code de participation à votre enseignant.'),
        findsOneWidget,
      );
      final button = find.text('Rejoindre un cours');
      await tester.ensureVisible(button);
      await tester.tap(button);
      expect(actions, 1);
    });

    testWidgets('STA-02 cours vide enseignant propose de créer', (
      tester,
    ) async {
      var actions = 0;
      await tester.pumpWidget(
        wrap(Sta02EmptyCoursesTeacher(onAction: () => actions++)),
      );

      expect(find.text('Créez votre premier cours'), findsOneWidget);
      expect(
          find.text('Vos étudiants rejoignent avec un code.'), findsOneWidget);
      await tester.tap(find.text('Créer un cours'));
      expect(actions, 1);
    });

    testWidgets('STA-03 hors ligne affiche la bannière et le cache', (
      tester,
    ) async {
      var retries = 0;
      await tester.pumpWidget(
        wrap(Sta03OfflineWithCache(onAction: () => retries++)),
      );

      expect(find.byType(OfflineBanner), findsOneWidget);
      expect(find.text('Hors ligne — cours en cache'), findsOneWidget);
      expect(find.text('Vos cours enregistrés'), findsOneWidget);
      expect(
        find.text('Les données affichées proviennent du cache.'),
        findsOneWidget,
      );
      await tester.tap(find.text('Réessayer'));
      expect(retries, 1);
    });

    testWidgets('STA-04 cours sans évaluation', (tester) async {
      await tester.pumpWidget(wrap(const Sta04NoAssessment()));

      expect(find.text('Aucune évaluation'), findsOneWidget);
      expect(
        find.text('Votre enseignant n’a pas encore publié d’évaluation.'),
        findsOneWidget,
      );
    });

    testWidgets('STA-05 chargement avec squelettes', (tester) async {
      await tester.pumpWidget(wrap(const Sta05Loading()));

      expect(find.byType(LoadingView), findsOneWidget);
      expect(find.text('Chargement en cours…'), findsOneWidget);
    });

    testWidgets('STA-06 erreur avec réessai', (tester) async {
      var retries = 0;
      await tester.pumpWidget(
        wrap(Sta06ErrorWithRetry(onAction: () => retries++)),
      );

      expect(find.text('Une erreur est survenue'), findsOneWidget);
      expect(
          find.text('Vérifiez votre connexion et réessayez.'), findsOneWidget);
      await tester.tap(find.text('Réessayer'));
      expect(retries, 1);
    });

    testWidgets('STA-07 rien à corriger', (tester) async {
      await tester.pumpWidget(wrap(Sta07NothingToGrade(onAction: () {})));

      expect(find.text('Rien à corriger'), findsOneWidget);
      expect(
          find.text('Vous pouvez passer à la délibération.'), findsOneWidget);
      expect(find.text('Aller à la délibération'), findsOneWidget);
    });

    testWidgets('STA-08 live en attente de l’hôte', (tester) async {
      await tester.pumpWidget(wrap(const Sta08LiveWaiting()));

      expect(find.text('En attente de l’hôte'), findsOneWidget);
      expect(find.text('La première question apparaîtra ici.'), findsOneWidget);
    });

    testWidgets('STA-09 live en reconnexion', (tester) async {
      await tester.pumpWidget(wrap(const Sta09LiveReconnecting()));

      expect(find.text('Q3'), findsOneWidget);
      expect(find.text('Reconnexion en cours…'), findsOneWidget);
    });

    testWidgets('STA-10 aucune réclamation', (tester) async {
      await tester.pumpWidget(wrap(const Sta10NoAppeal()));

      expect(find.text('Aucune réclamation'), findsOneWidget);
      expect(
        find.text('Vous n’avez déposé aucune réclamation.'),
        findsOneWidget,
      );
    });

    testWidgets('STA-11 réclamation close', (tester) async {
      var backs = 0;
      await tester.pumpWidget(
        wrap(Sta11AppealClosed(onAction: () => backs++)),
      );

      expect(find.text('Réclamation close'), findsOneWidget);
      expect(
        find.text('Le délai est dépassé. Contactez votre enseignant '
            'personnellement.'),
        findsOneWidget,
      );
      await tester.tap(find.text('Retour'));
      expect(backs, 1);
    });

    testWidgets('STA-12 fenêtre fermée', (tester) async {
      var backs = 0;
      await tester.pumpWidget(
        wrap(Sta12WindowClosed(onAction: () => backs++)),
      );

      expect(find.text('Évaluation fermée'), findsOneWidget);
      expect(
        find.text('Vous ne pouvez plus démarrer de tentative.'),
        findsOneWidget,
      );
      await tester.tap(find.text('Retour au cours'));
      expect(backs, 1);
    });

    testWidgets('STA-13 dialogue de retour pendant tentative', (
      tester,
    ) async {
      var stays = 0;
      var leaves = 0;
      await tester.pumpWidget(
        wrap(
          Sta13BackDuringAttempt(
            onStay: () => stays++,
            onLeave: () => leaves++,
          ),
        ),
      );

      expect(find.byType(AlertDialog), findsOneWidget);
      expect(find.text('Quitter le devoir ?'), findsOneWidget);
      expect(
        find.text('Vos réponses sont enregistrées. Le minuteur continue. '
            'Partir compte comme une sortie.'),
        findsOneWidget,
      );

      await tester.tap(find.text('Rester dans le devoir'));
      expect(stays, 1);

      await tester.tap(find.text('Quitter'));
      expect(leaves, 1);
    });

    testWidgets('showBackDuringAttemptDialog renvoie le choix', (
      tester,
    ) async {
      bool? result;
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: Builder(
              builder: (context) => FilledButton(
                onPressed: () async {
                  result = await showBackDuringAttemptDialog(context: context);
                },
                child: const Text('Ouvrir'),
              ),
            ),
          ),
        ),
      );

      await tester.tap(find.text('Ouvrir'));
      await tester.pumpAndSettle();
      expect(find.byType(AlertDialog), findsOneWidget);

      await tester.tap(find.text('Quitter'));
      await tester.pumpAndSettle();
      expect(find.byType(AlertDialog), findsNothing);
      expect(result, isTrue);
    });
  });

  group('Fabrique stateScreen', () {
    testWidgets('les treize états sont instanciables', (tester) async {
      for (final kind in StateScreenKind.values) {
        await tester.pumpWidget(wrap(stateScreen(kind)));
        // `pump` et non `pumpAndSettle` : STA-05 contient un indicateur
        // circulaire animé en permanence.
        await tester.pump();
        expect(tester.takeException(), isNull, reason: 'état $kind');
      }
    });

    testWidgets('les libellés injectés remplacent les valeurs par défaut', (
      tester,
    ) async {
      await tester.pumpWidget(
        wrap(
          stateScreen(
            StateScreenKind.errorWithRetry,
            title: 'Titre sur mesure',
            message: 'Message sur mesure',
            actionLabel: 'Réessayer maintenant',
            onAction: () {},
          ),
        ),
      );

      expect(find.text('Titre sur mesure'), findsOneWidget);
      expect(find.text('Message sur mesure'), findsOneWidget);
      expect(find.text('Réessayer maintenant'), findsOneWidget);
      expect(find.text('Une erreur est survenue'), findsNothing);
    });
  });
}
