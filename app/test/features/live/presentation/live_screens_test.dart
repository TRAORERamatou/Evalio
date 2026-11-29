import 'dart:async';

import 'package:evalio/core/widgets/empty_view.dart';
import 'package:evalio/core/widgets/error_view.dart';
import 'package:evalio/core/widgets/loading_view.dart';
import 'package:evalio/features/live/domain/entities/grade_sheet.dart';
import 'package:evalio/features/live/domain/entities/live_session.dart';
import 'package:evalio/features/live/presentation/screens/grade_sheet_screen.dart';
import 'package:evalio/features/live/presentation/screens/join_live_screen.dart';
import 'package:evalio/features/live/presentation/screens/live_leaderboard_screen.dart';
import 'package:evalio/features/live/presentation/screens/live_question_screen.dart';
import 'package:evalio/features/live/presentation/screens/live_review_screen.dart';
import 'package:evalio/features/live/presentation/screens/live_widgets.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

void main() {
  Widget createApp(Widget screen) => MaterialApp.router(
        routerConfig: GoRouter(
          initialLocation: '/',
          routes: [
            GoRoute(path: '/', builder: (_, __) => screen),
            GoRoute(
              path: '/courses',
              builder: (_, __) => const Scaffold(body: Text('Page cours')),
            ),
            GoRoute(
              path: '/profile',
              builder: (_, __) => const Scaffold(body: Text('Profil')),
            ),
            GoRoute(
              path: '/notifications',
              builder: (_, __) => const Scaffold(body: Text('Notifications')),
            ),
          ],
        ),
      );

  Future<void> joinWith(WidgetTester tester, String pin) async {
    await tester.enterText(find.byType(TextField), pin);
    final button = find.text('Rejoindre');
    await tester.ensureVisible(button);
    await tester.tap(button);
  }

  group('JoinLiveScreen (ST-17)', () {
    testWidgets('affiche le formulaire PIN et le bouton lime', (tester) async {
      await tester.pumpWidget(createScreen());
      await tester.pumpAndSettle();

      expect(find.text('Quiz en direct'), findsWidgets);
      expect(
        find.text(
          'Saisissez le code PIN à 6 chiffres affiché par votre enseignant.',
        ),
        findsOneWidget,
      );
      expect(find.byType(TextField), findsOneWidget);
      expect(find.text('Rejoindre'), findsOneWidget);
      expect(find.text('Le code change à chaque session.'), findsOneWidget);
    });

    testWidgets('affiche une erreur injectée dès l’ouverture', (tester) async {
      await tester.pumpWidget(createScreen(
        initialError: 'Code PIN invalide ou session terminée.',
      ));
      await tester.pumpAndSettle();

      expect(
        find.text('Code PIN invalide ou session terminée.'),
        findsOneWidget,
      );
    });

    testWidgets('montre le chargement pendant le callback injecté', (
      tester,
    ) async {
      final completer = Completer<bool>();
      await tester.pumpWidget(createScreen(onJoin: (_) => completer.future));
      await tester.pumpAndSettle();

      await joinWith(tester, '482917');
      await tester.pump();

      expect(find.text('Connexion…'), findsOneWidget);
      expect(find.byType(CircularProgressIndicator), findsWidgets);

      completer.complete(true);
      await tester.pumpAndSettle();
      expect(find.text('Session rejointe. Bonne chance !'), findsOneWidget);
    });

    testWidgets('un PIN refusé affiche le message d’erreur', (tester) async {
      await tester.pumpWidget(
        createScreen(onJoin: (_) async => false),
      );
      await tester.pumpAndSettle();

      await joinWith(tester, '000000');
      await tester.pumpAndSettle();

      expect(
        find.text('Code PIN invalide ou session terminée.'),
        findsOneWidget,
      );
      expect(find.text('Rejoindre'), findsOneWidget);
    });

    testWidgets('une exception affiche une erreur réseau', (tester) async {
      await tester.pumpWidget(
        createScreen(
          onJoin: (_) async => throw StateError('websocket absent'),
        ),
      );
      await tester.pumpAndSettle();

      await joinWith(tester, '482917');
      await tester.pumpAndSettle();

      expect(
        find.textContaining('Impossible de rejoindre le quiz.'),
        findsOneWidget,
      );
    });

    testWidgets('une adhésion réussie notifie le callback', (tester) async {
      final joined = <String>[];
      await tester.pumpWidget(
        createScreen(onJoined: joined.add),
      );
      await tester.pumpAndSettle();

      await joinWith(tester, '482917');
      await tester.pumpAndSettle();

      expect(joined, <String>['482917']);
      expect(find.text('Continuer'), findsOneWidget);
    });

    testWidgets('le bouton retour appelle le callback injecté', (
      tester,
    ) async {
      var backs = 0;
      await tester.pumpWidget(createScreen(onBack: () => backs++));
      await tester.pumpAndSettle();

      await tester.tap(find.byType(LiveBackButton));
      await tester.pumpAndSettle();
      expect(backs, 1);
    });
  });

  group('LiveQuestionScreen (ST-18)', () {
    testWidgets('affiche minuteur, compteur et quatre options', (
      tester,
    ) async {
      await tester.pumpWidget(
        createApp(const LiveQuestionScreen(sessionId: 'live-1')),
      );
      await tester.pumpAndSettle();

      expect(find.text('Question en direct'), findsOneWidget);
      expect(find.text('EN DIRECT'), findsOneWidget);
      expect(find.text('Q3'), findsOneWidget);
      expect(find.text('00:12'), findsOneWidget);
      expect(find.text('31 / 42 réponses'), findsOneWidget);
      expect(find.text('Que signifie DI ?'), findsOneWidget);
      for (final letter in <String>['A', 'B', 'C', 'D']) {
        expect(find.text(letter), findsOneWidget);
      }
      expect(find.text('Injection de dépendances'), findsOneWidget);
      expect(find.text('Interface de données'), findsOneWidget);
      expect(find.text('Entrée directe'), findsOneWidget);
      expect(find.text('Index de domaine'), findsOneWidget);
      expect(find.text('Envoyer ma réponse'), findsOneWidget);
    });

    testWidgets('l’envoi est désactivé tant qu’aucune option n’est choisie', (
      tester,
    ) async {
      await tester.pumpWidget(
        createApp(const LiveQuestionScreen(sessionId: 'live-1')),
      );
      await tester.pumpAndSettle();

      final button = tester.widget<ButtonStyleButton>(
        find.ancestor(
          of: find.text('Envoyer ma réponse'),
          matching: find.byWidgetPredicate(
            (w) => w is FilledButton || w is ElevatedButton,
          ),
        ),
      );
      expect(button.onPressed, isNull);
    });

    testWidgets('sélectionner puis envoyer appelle onSubmit', (tester) async {
      final answers = <int>[];
      await tester.pumpWidget(
        createApp(
          LiveQuestionScreen(sessionId: 'live-1', onSubmit: answers.add),
        ),
      );
      await tester.pumpAndSettle();

      await tester.tap(find.text('Injection de dépendances'));
      await tester.pumpAndSettle();

      final button = find.text('Envoyer ma réponse');
      await tester.ensureVisible(button);
      await tester.tap(button);
      await tester.pumpAndSettle();

      expect(answers, <int>[0]);
      expect(find.text('Réponse envoyée'), findsOneWidget);
      expect(
        find.text('En attente de la clôture de la question…'),
        findsOneWidget,
      );
    });

    testWidgets('un flux de décompte externe met à jour le minuteur', (
      tester,
    ) async {
      final controller = StreamController<int>();
      addTearDown(controller.close);
      await tester.pumpWidget(
        createApp(
          LiveQuestionScreen(sessionId: 'live-1', countdown: controller.stream),
        ),
      );
      await tester.pumpAndSettle();

      controller.add(5);
      await tester.pumpAndSettle();
      expect(find.text('00:05'), findsOneWidget);
    });

    testWidgets('les données injectées remplacent la démo', (tester) async {
      const question = LiveQuestion(
        id: 'Q7',
        statement: 'Quel langage cible la JVM ?',
        options: <String>['Kotlin', 'Swift', 'Go', 'Rust'],
        secondsRemaining: 30,
        answeredCount: 8,
        totalPlayers: 20,
      );
      await tester.pumpWidget(
        createApp(
          const LiveQuestionScreen(sessionId: 'live-2', question: question),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Q7'), findsOneWidget);
      expect(find.text('00:30'), findsOneWidget);
      expect(find.text('8 / 20 réponses'), findsOneWidget);
      expect(find.text('Quel langage cible la JVM ?'), findsOneWidget);
      expect(find.text('Kotlin'), findsOneWidget);
      expect(find.text('Que signifie DI ?'), findsNothing);
    });

    test('formatLiveDuration formatte en mm:ss', () {
      expect(formatLiveDuration(12), '00:12');
      expect(formatLiveDuration(75), '01:15');
      expect(formatLiveDuration(-3), '00:00');
    });
  });

  group('LiveReviewScreen (ST-19)', () {
    testWidgets('affiche bonne réponse, distribution et rang', (
      tester,
    ) async {
      await tester.pumpWidget(
        createApp(const LiveReviewScreen(sessionId: 'live-1')),
      );
      await tester.pumpAndSettle();

      expect(find.text('Question terminée'), findsOneWidget);
      expect(find.text('CLÔTURÉE'), findsOneWidget);
      expect(find.text('Bonne réponse ! +820 points'), findsOneWidget);
      expect(
        find.text('La bonne réponse était A — Injection de dépendances'),
        findsOneWidget,
      );
      expect(find.text('Distribution des réponses'), findsOneWidget);
      expect(find.text('78 %'), findsOneWidget);
      expect(find.text('12 %'), findsOneWidget);
      expect(find.text('6 %'), findsOneWidget);
      expect(find.text('4 %'), findsOneWidget);
      expect(find.text('5e sur 42'), findsOneWidget);
      expect(find.text('2 340 pts'), findsOneWidget);
      expect(find.text('Voir le classement'), findsOneWidget);
    });

    testWidgets('une mauvaise réponse est signalée', (tester) async {
      final review = LiveReviewData(
        question: LiveQuestion.demo(),
        correctIndex: 0,
        distribution: const <double>[40, 30, 20, 10],
        pointsEarned: 0,
        selectedIndex: 2,
        rank: 12,
        totalPlayers: 42,
        totalScore: 1500,
      );
      await tester.pumpWidget(
        createApp(LiveReviewScreen(sessionId: 'live-1', review: review)),
      );
      await tester.pumpAndSettle();

      expect(find.text('Mauvaise réponse'), findsOneWidget);
      expect(find.text('12e sur 42'), findsOneWidget);
      expect(find.text('1 500 pts'), findsOneWidget);
    });

    testWidgets('le bouton ouvre le classement via le callback', (
      tester,
    ) async {
      var continuations = 0;
      await tester.pumpWidget(
        createApp(
          LiveReviewScreen(
            sessionId: 'live-1',
            onContinue: () => continuations++,
          ),
        ),
      );
      await tester.pumpAndSettle();

      final button = find.text('Voir le classement');
      await tester.ensureVisible(button);
      await tester.tap(button);
      await tester.pumpAndSettle();
      expect(continuations, 1);
    });
  });

  group('LiveLeaderboardScreen (ST-20)', () {
    testWidgets('affiche le classement final de démonstration', (
      tester,
    ) async {
      await tester.pumpWidget(
        createApp(const LiveLeaderboardScreen(sessionId: 'live-1')),
      );
      await tester.pumpAndSettle();

      expect(find.text('Classement final'), findsOneWidget);
      expect(find.text('TERMINÉ'), findsOneWidget);
      expect(find.text('Fatoumata B.'), findsOneWidget);
      expect(find.text('3 180 pts'), findsOneWidget);
      expect(find.text('Ibrahim K.'), findsOneWidget);
      expect(find.text('Esther O.'), findsOneWidget);
      expect(find.text('Vous'), findsOneWidget);
      expect(find.text('2 340 pts'), findsOneWidget);
      expect(find.text('Noms et scores uniquement.'), findsOneWidget);
      expect(find.text('Retour au cours'), findsOneWidget);
    });

    testWidgets('le classement injecté remplace la démo', (tester) async {
      const leaderboard = LiveLeaderboardData(
        yourRank: 2,
        yourScore: 900,
        entries: <LiveLeaderboardEntry>[
          LiveLeaderboardEntry(rank: 1, name: 'Ada O.', score: 1200),
          LiveLeaderboardEntry(rank: 2, name: 'Vous', score: 900, isYou: true),
        ],
      );
      await tester.pumpWidget(
        createApp(
          const LiveLeaderboardScreen(
            sessionId: 'live-2',
            leaderboard: leaderboard,
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Ada O.'), findsOneWidget);
      expect(find.text('1 200 pts'), findsOneWidget);
      expect(find.text('Fatoumata B.'), findsNothing);
    });

    testWidgets('retour au cours via le callback ou le routeur', (
      tester,
    ) async {
      var backs = 0;
      await tester.pumpWidget(
        createApp(
          LiveLeaderboardScreen(
            sessionId: 'live-1',
            onBackToCourse: () => backs++,
          ),
        ),
      );
      await tester.pumpAndSettle();

      final button = find.text('Retour au cours');
      await tester.ensureVisible(button);
      await tester.tap(button);
      await tester.pumpAndSettle();
      expect(backs, 1);

      await tester.pumpWidget(
        createApp(const LiveLeaderboardScreen(sessionId: 'live-1')),
      );
      await tester.pumpAndSettle();
      await tester.tap(button);
      await tester.pumpAndSettle();
      expect(find.text('Page cours'), findsOneWidget);
    });
  });

  group('GradeSheetScreen (ST-21)', () {
    testWidgets('affiche le relevé publié sous forme de tableau', (
      tester,
    ) async {
      await tester.pumpWidget(
        createApp(const GradeSheetScreen(sheetId: 'sheet-1')),
      );
      await tester.pumpAndSettle();

      expect(find.text('Relevé de notes'), findsOneWidget);
      expect(find.text('Développement mobile v2'), findsOneWidget);
      expect(find.text('NOM'), findsOneWidget);
      expect(find.text('MOY.'), findsOneWidget);
      expect(find.text('MENTION'), findsOneWidget);
      expect(find.text('Bance F.'), findsOneWidget);
      expect(find.text('16,40'), findsOneWidget);
      expect(find.text('A-'), findsOneWidget);
      expect(find.text('Sawadogo A.'), findsOneWidget);
      expect(find.text('15,00'), findsOneWidget);
      expect(find.text('Vous'), findsOneWidget);
      expect(find.text('Koné I.'), findsOneWidget);
      expect(find.text('13,20'), findsOneWidget);
      expect(find.text('Ouédraogo E.'), findsOneWidget);
      expect(find.text('9,50'), findsOneWidget);
      expect(find.text('Assiduité'), findsOneWidget);
      expect(find.text('Participation'), findsOneWidget);
      expect(find.text('Test 1'), findsOneWidget);
      expect(find.text('Test 2'), findsOneWidget);
      expect(
        find.text('Seuls les membres de la classe voient cette liste.'),
        findsOneWidget,
      );
    });

    testWidgets('un relevé injecté remplace la démo', (tester) async {
      const sheet = GradeSheet(
        id: 'sheet-2',
        title: 'Algorithmique',
        entries: <GradeSheetEntry>[
          GradeSheetEntry(rank: 1, name: 'Test A.', average: 18, mention: 'A+'),
        ],
        attendance: 20,
        participation: 18,
        test1: 16,
        test2: 17,
      );
      await tester.pumpWidget(
        createApp(
          const GradeSheetScreen(sheetId: 'sheet-2', sheet: sheet),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Algorithmique'), findsOneWidget);
      expect(find.text('Test A.'), findsOneWidget);
      expect(find.text('18,00'), findsOneWidget);
      expect(find.text('Développement mobile v2'), findsNothing);
    });

    testWidgets('affiche le chargement tant que le loader est pending', (
      tester,
    ) async {
      await tester.pumpWidget(
        createApp(
          GradeSheetScreen(
            sheetId: 'sheet-1',
            loader: () => Completer<GradeSheet?>().future,
          ),
        ),
      );
      await tester.pump();

      expect(find.byType(LoadingView), findsOneWidget);
      expect(find.text('Chargement du relevé'), findsOneWidget);
    });

    testWidgets('un loader à null affiche un état vide', (tester) async {
      await tester.pumpWidget(
        createApp(
          GradeSheetScreen(sheetId: 'sheet-1', loader: () async => null),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.byType(EmptyView), findsOneWidget);
      expect(find.text('Relevé indisponible'), findsOneWidget);
    });

    testWidgets('une erreur recharge via Réessayer', (tester) async {
      var calls = 0;
      Future<GradeSheet?> failingLoader() async {
        calls++;
        throw StateError('réseau indisponible');
      }

      await tester.pumpWidget(
        createApp(
          GradeSheetScreen(sheetId: 'sheet-1', loader: failingLoader),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.byType(ErrorView), findsOneWidget);
      expect(find.text('Impossible de charger le relevé.'), findsOneWidget);
      expect(calls, 1);

      await tester.tap(find.text('Réessayer'));
      await tester.pumpAndSettle();
      expect(calls, 2);
    });

    testWidgets('le bouton retour appelle le callback injecté', (
      tester,
    ) async {
      var backs = 0;
      await tester.pumpWidget(
        createApp(
          GradeSheetScreen(sheetId: 'sheet-1', onBack: () => backs++),
        ),
      );
      await tester.pumpAndSettle();

      await tester.tap(find.byType(LiveBackButton));
      await tester.pumpAndSettle();
      expect(backs, 1);
    });
  });
}

/// Raccourci de création pour [JoinLiveScreen].
Widget createScreen({
  String? initialError,
  Future<bool> Function(String pin)? onJoin,
  ValueChanged<String>? onJoined,
  VoidCallback? onBack,
}) =>
    MaterialApp.router(
      routerConfig: GoRouter(
        initialLocation: '/',
        routes: [
          GoRoute(
            path: '/',
            builder: (_, __) => JoinLiveScreen(
              sessionId: 'live-1',
              initialError: initialError,
              onJoin: onJoin,
              onJoined: onJoined,
              onBack: onBack,
            ),
          ),
          GoRoute(
            path: '/courses',
            builder: (_, __) => const Scaffold(body: Text('Page cours')),
          ),
        ],
      ),
    );
