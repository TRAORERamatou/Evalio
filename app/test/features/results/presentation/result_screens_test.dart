import 'dart:async';

import 'package:evalio/core/widgets/empty_view.dart';
import 'package:evalio/core/widgets/error_view.dart';
import 'package:evalio/core/widgets/loading_view.dart';
import 'package:evalio/features/results/domain/entities/quiz_result.dart';
import 'package:evalio/features/results/presentation/screens/correction_screen.dart';
import 'package:evalio/features/results/presentation/screens/result_not_released_screen.dart';
import 'package:evalio/features/results/presentation/screens/result_screen.dart';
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
              path: '/courses',
              builder: (context, state) =>
                  const Scaffold(body: Text('Page cours')),
            ),
            GoRoute(
              path: '/appeals/new',
              builder: (context, state) =>
                  const Scaffold(body: Text('Formulaire réclamation')),
            ),
          ],
        ),
      );

  Finder findRich(String fragment) => find.byWidgetPredicate(
        (widget) =>
            widget is Text &&
            (widget.textSpan?.toPlainText().contains(fragment) ?? false),
      );

  group('ResultScreen (ST-12)', () {
    testWidgets('affiche la note, la mention et le détail des questions', (
      tester,
    ) async {
      await tester.pumpWidget(createApp(const ResultScreen(attemptId: 'a1')));
      await tester.pumpAndSettle();

      expect(find.text('Devoir 1'), findsWidgets);
      expect(find.text('CLÔTURÉ'), findsOneWidget);
      expect(find.text('Note finale délibérée'), findsOneWidget);
      expect(findRich('15,50'), findsOneWidget);
      expect(findRich('/ 20'), findsOneWidget);
      expect(find.text('B+'), findsOneWidget);
      expect(find.text('Coeff. 3'), findsOneWidget);
      expect(
        find.text('Moyenne de la classe : 13,40 / 20'),
        findsOneWidget,
      );
      expect(find.text('Rang 3e / 42'), findsOneWidget);
      expect(find.text('Période de recours ouverte'), findsOneWidget);
      expect(
        find.text('Réclamation possible jusqu’au 18 déc.'),
        findsOneWidget,
      );
      expect(find.text('Détail des questions'), findsOneWidget);
      expect(find.text('9 questions'), findsOneWidget);
      expect(find.textContaining('Q1 Choix'), findsOneWidget);
      expect(find.text('2 / 2'), findsOneWidget);
      expect(find.text('Correct'), findsOneWidget);
      expect(find.text('0 / 2'), findsOneWidget);
      expect(find.text('Faux'), findsOneWidget);
      expect(find.text('3,5 / 5'), findsOneWidget);
      expect(find.text('Partiel'), findsOneWidget);
      expect(
        find.textContaining('COMMENTAIRE DE L’ÉVALUATEUR'),
        findsOneWidget,
      );
      expect(find.text('Compétence débloquée'), findsOneWidget);
      expect(find.text('Contester une note'), findsOneWidget);
    });

    testWidgets('la réponse attendue se déplie', (tester) async {
      await tester.pumpWidget(createApp(const ResultScreen(attemptId: 'a1')));
      await tester.pumpAndSettle();

      final answer = find.text('Réponse attendue : Dispatchers.IO');
      expect(answer, findsOneWidget);
      expect(find.textContaining('Les coroutines s’exécutent'), findsNothing);

      await tester.ensureVisible(answer);
      await tester.tap(answer);
      await tester.pumpAndSettle();
      expect(find.textContaining('Les coroutines s’exécutent'), findsOneWidget);
    });

    testWidgets('le bouton de réclamation ouvre /appeals/new', (
      tester,
    ) async {
      await tester.pumpWidget(createApp(const ResultScreen(attemptId: 'a1')));
      await tester.pumpAndSettle();

      final button = find.text('Contester une note');
      await tester.ensureVisible(button);
      await tester.tap(button);
      await tester.pumpAndSettle();

      expect(find.text('Formulaire réclamation'), findsOneWidget);
    });

    testWidgets('le bouton bas retourne au cours', (tester) async {
      await tester.pumpWidget(createApp(const ResultScreen(attemptId: 'a1')));
      await tester.pumpAndSettle();

      final button = find.text('Retour au cours');
      await tester.ensureVisible(button);
      await tester.tap(button);
      await tester.pumpAndSettle();

      expect(find.text('Page cours'), findsOneWidget);
    });

    testWidgets('une question ouvre sa correction', (tester) async {
      await tester.pumpWidget(createApp(const ResultScreen(attemptId: 'a1')));
      await tester.pumpAndSettle();

      final question = find.text(
        'Gestion des threads asynchrones via Coroutines.',
      );
      await tester.ensureVisible(question);
      await tester.tap(question);
      await tester.pumpAndSettle();

      expect(find.text('Correction du devoir'), findsOneWidget);
      expect(
        find.text('Gestion des threads asynchrones via Coroutines.'),
        findsOneWidget,
      );
    });

    testWidgets('affiche le chargement tant que le loader est pending', (
      tester,
    ) async {
      await tester.pumpWidget(
        createApp(
          ResultScreen(
            attemptId: 'a1',
            loader: () => Completer<QuizResult?>().future,
          ),
        ),
      );
      await tester.pump();

      expect(find.byType(LoadingView), findsOneWidget);
      expect(find.text('Chargement du résultat'), findsOneWidget);
    });

    testWidgets('un loader à null affiche un état vide explicite', (
      tester,
    ) async {
      await tester.pumpWidget(
        createApp(
          ResultScreen(attemptId: 'a1', loader: () async => null),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.byType(EmptyView), findsOneWidget);
      expect(find.text('Résultat indisponible'), findsOneWidget);
    });

    testWidgets('une erreur recharge au bouton Réessayer', (tester) async {
      var calls = 0;
      Future<QuizResult?> failingLoader() async {
        calls++;
        throw StateError('réseau indisponible');
      }

      await tester.pumpWidget(
        createApp(ResultScreen(attemptId: 'a1', loader: failingLoader)),
      );
      await tester.pumpAndSettle();

      expect(find.byType(ErrorView), findsOneWidget);
      expect(find.text('Impossible de charger le résultat.'), findsOneWidget);
      expect(calls, 1);

      await tester.tap(find.text('Réessayer'));
      await tester.pumpAndSettle();
      expect(calls, 2);
    });

    testWidgets('les données injectées remplacent la démo', (tester) async {
      const injected = QuizResult(
        attemptId: 'a2',
        quizTitle: 'Interrogation 2',
        courseTitle: 'Algorithmique',
        score: 8,
        maxScore: 10,
        questions: <QuestionResult>[],
      );

      await tester.pumpWidget(
        createApp(const ResultScreen(attemptId: 'a2', result: injected)),
      );
      await tester.pumpAndSettle();

      expect(find.text('Interrogation 2'), findsWidgets);
      expect(find.text('Algorithmique · Résultats'), findsOneWidget);
      expect(findRich('8,00'), findsOneWidget);
      expect(find.text('0 questions'), findsOneWidget);
    });
  });

  group('ResultNotReleasedScreen (ST-13)', () {
    testWidgets('explique que la correction est en cours', (tester) async {
      await tester.pumpWidget(
        createApp(const ResultNotReleasedScreen(attemptId: 'a1')),
      );
      await tester.pumpAndSettle();

      expect(find.text('En cours de correction'), findsOneWidget);
      expect(find.text('Résultat pas encore disponible'), findsOneWidget);
      expect(
        find.text(
          'Votre enseignant corrige encore. Il apparaîtra ici dès sa '
          'publication.',
        ),
        findsOneWidget,
      );
      expect(find.text('Devoir 1 · Développement mobile'), findsOneWidget);
      expect(find.text('Évaluateur : M. Salif Ouedraogo'), findsOneWidget);
      expect(find.text('Copie remise le'), findsOneWidget);
      expect(find.text('10 déc. à 09:28'), findsOneWidget);
      expect(find.text('Questions à réponse rédigée'), findsOneWidget);
      expect(find.text('1 question en relecture'), findsOneWidget);
      expect(find.text('Délibération estimée'), findsOneWidget);
      expect(find.text('Sous 48 heures'), findsOneWidget);
      expect(
        find.text('Notification automatique activée'),
        findsOneWidget,
      );
      expect(find.text('Actualiser le statut'), findsOneWidget);
      expect(find.text('Retour au cours'), findsOneWidget);
    });

    testWidgets('actualiser déclenche le callback injecté', (tester) async {
      var refreshes = 0;
      await tester.pumpWidget(
        createApp(
          ResultNotReleasedScreen(
            attemptId: 'a1',
            onRefresh: () => refreshes++,
          ),
        ),
      );
      await tester.pumpAndSettle();

      final button = find.text('Actualiser le statut');
      await tester.ensureVisible(button);
      await tester.tap(button);
      await tester.pumpAndSettle();
      expect(refreshes, 1);
    });

    testWidgets('le retour ramène au cours', (tester) async {
      await tester.pumpWidget(
        createApp(const ResultNotReleasedScreen(attemptId: 'a1')),
      );
      await tester.pumpAndSettle();

      final button = find.text('Retour au cours');
      await tester.ensureVisible(button);
      await tester.tap(button);
      await tester.pumpAndSettle();
      expect(find.text('Page cours'), findsOneWidget);
    });
  });

  group('CorrectionScreen (ST-14)', () {
    testWidgets('affiche la copie corrigée Q2', (tester) async {
      await tester.pumpWidget(
        createApp(const CorrectionScreen(attemptId: 'a1')),
      );
      await tester.pumpAndSettle();

      expect(find.text('En cours de correction'), findsOneWidget);
      expect(find.text('Correction du devoir'), findsOneWidget);
      expect(find.text('Devoir 1 · Q2 sur 20'), findsOneWidget);
      expect(find.text('0 / 2 pt'), findsOneWidget);
      expect(find.text('CHOIX UNIQUE'), findsOneWidget);
      expect(find.text('Barème : 2 pts'), findsOneWidget);
      expect(find.text('Quel paquet contient les DTO ?'), findsOneWidget);
      expect(find.text('data'), findsOneWidget);
      expect(find.text('Votre réponse (Incorrecte)'), findsOneWidget);
      expect(
        find.text('Vous avez sélectionné ce paquet lors de votre soumission.'),
        findsOneWidget,
      );
      expect(find.text('domain'), findsOneWidget);
      expect(find.text('Réponse attendue'), findsOneWidget);
      expect(find.text('presentation'), findsOneWidget);
      expect(find.text('Non retenu'), findsOneWidget);
      expect(find.text('Explication pédagogique'), findsOneWidget);
      expect(find.text('Consulter la leçon 4 (PDF)'), findsOneWidget);
      expect(find.text('Précédent'), findsOneWidget);
      expect(find.text('Suivant'), findsOneWidget);
    });

    testWidgets('navigue entre les questions avec Précédent / Suivant', (
      tester,
    ) async {
      final questions = <QuestionResult>[
        QuestionResult.correctionDemo(),
        const QuestionResult(
          id: 'Q3',
          kind: 'Rédigée',
          kindDetail: 'Réponse libre',
          statement: 'Expliquez le pattern MVVM.',
          points: 4,
          maxPoints: 5,
          outcome: QuestionOutcome.partial,
          studentAnswer: 'Un modèle et une vue.',
          correctAnswer: 'Modèle, vue et viewModel.',
        ),
      ];
      final visited = <int>[];

      await tester.pumpWidget(
        createApp(
          CorrectionScreen(
            attemptId: 'a1',
            questions: questions,
            onQuestionChanged: visited.add,
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Expliquez le pattern MVVM.'), findsNothing);
      final next = find.text('Suivant');
      await tester.ensureVisible(next);
      await tester.tap(next);
      await tester.pumpAndSettle();

      expect(find.text('Expliquez le pattern MVVM.'), findsOneWidget);
      expect(find.text('Devoir 1 · Q3 sur 20'), findsOneWidget);
      expect(find.text('4 / 5 pt'), findsOneWidget);
      expect(find.text('Votre réponse'), findsOneWidget);
      expect(find.text('Modèle, vue et viewModel.'), findsOneWidget);
      expect(visited, <int>[1]);

      final previous = find.text('Précédent');
      await tester.ensureVisible(previous);
      await tester.tap(previous);
      await tester.pumpAndSettle();
      expect(find.text('Quel paquet contient les DTO ?'), findsOneWidget);
      expect(visited, <int>[1, 0]);
    });

    testWidgets('la ressource pédagogique affiche un dialogue dédié', (
      tester,
    ) async {
      await tester.pumpWidget(
        createApp(const CorrectionScreen(attemptId: 'a1')),
      );
      await tester.pumpAndSettle();

      final link = find.text('Consulter la leçon 4 (PDF)');
      await tester.ensureVisible(link);
      await tester.tap(link);
      await tester.pumpAndSettle();

      expect(find.text('Ressource bientôt disponible'), findsOneWidget);
    });

    testWidgets('le bouton retour appelle le callback injecté', (
      tester,
    ) async {
      var backs = 0;
      await tester.pumpWidget(
        createApp(
          CorrectionScreen(attemptId: 'a1', onBack: () => backs++),
        ),
      );
      await tester.pumpAndSettle();

      await tester.tap(find.byType(ScreenBackButton));
      await tester.pumpAndSettle();
      expect(backs, 1);
    });
  });
}
