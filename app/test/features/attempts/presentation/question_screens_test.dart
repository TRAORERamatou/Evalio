import 'package:evalio/core/error/failure.dart';
import 'package:evalio/core/network/dio_client.dart';
import 'package:evalio/core/theme/app_theme.dart';
import 'package:evalio/features/attempts/domain/entities/attempt.dart';
import 'package:evalio/features/attempts/domain/repositories/attempt_repository.dart';
import 'package:evalio/features/attempts/presentation/cubit/attempt_cubit.dart';
import 'package:evalio/features/attempts/presentation/cubit/question_nav_cubit.dart';
import 'package:evalio/features/attempts/presentation/cubit/question_nav_state.dart';
import 'package:evalio/features/attempts/presentation/screens/question_grid_screen.dart';
import 'package:evalio/features/attempts/presentation/screens/question_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

/// Faux dépôt : remplace l'API pour les tests d'écrans.
class FakeAttemptRepository implements AttemptRepository {
  FakeAttemptRepository(
      {this.failing = false, this.questions = const <AttemptQuestion>[]});

  final bool failing;
  final List<AttemptQuestion> questions;
  int saveCalls = 0;
  int submitCalls = 0;
  String? lastQuestionId;
  List<String>? lastOptions;
  String? lastText;

  @override
  Future<Attempt> startAttempt({
    required String quizId,
    required String courseId,
  }) async {
    if (failing) {
      throw ApiException(const ServerFailure(message: 'Réseau indisponible'));
    }
    return Attempt(
      id: 'a1',
      status: 'in_progress',
      questions: questions,
    );
  }

  @override
  Future<Attempt> saveAnswer({
    required String attemptId,
    String? questionId,
    List<String>? selectedOptionIds,
    String? text,
    int? clientSeq,
  }) async {
    saveCalls++;
    lastQuestionId = questionId;
    lastOptions = selectedOptionIds;
    lastText = text;
    return Attempt(id: attemptId, status: 'in_progress');
  }

  @override
  Future<Attempt> submit(String attemptId) async {
    submitCalls++;
    return Attempt(id: attemptId, status: 'submitted');
  }
}

Widget _app(Widget child) => MaterialApp(theme: AppTheme.light(), home: child);

Future<AttemptCubit> _startedCubit(FakeAttemptRepository repo) async {
  final cubit = AttemptCubit(repository: repo);
  await cubit.start(quizId: 'q1', courseId: 'c1');
  return cubit;
}

void main() {
  group('QuestionNavCubit', () {
    test('navigation bornée entre 1 et total', () {
      final cubit = QuestionNavCubit(total: 20, initialIndex: 1)
        ..next()
        ..next()
        ..previous()
        ..goTo(99);
      expect(cubit.state.currentIndex, 20);
      cubit.goTo(0);
      expect(cubit.state.currentIndex, 1);
      cubit.close();
    });

    test('réponses, attente et confirmation', () {
      final cubit = QuestionNavCubit(total: 20)
        ..selectOption(4, 'Domaine')
        ..writeText(9, 'Un Bloc reçoit des événements.');
      expect(cubit.state.answeredCount, 2);
      expect(cubit.state.pendingCount, 2);
      expect(cubit.state.isAnswered(4), isTrue);
      cubit.markSaved(4);
      expect(cubit.state.pendingCount, 1);
      expect(cubit.state.isPending(4), isFalse);
      cubit.markPending(4);
      expect(cubit.state.pendingCount, 2);
      cubit.close();
    });
  });

  group('ST-06 — question à choix multiple', () {
    testWidgets('rendu fidèle à la frame', (tester) async {
      final repo = FakeAttemptRepository();
      final attempt = await _startedCubit(repo);
      final nav = QuestionNavCubit(total: 20, initialIndex: 4);
      addTearDown(() {
        attempt.close();
        nav.close();
      });

      await tester.pumpWidget(
        _app(
          QuestionScreen(
            courseId: 'c1',
            quizId: 'q1',
            index: 4,
            timerLabel: '12:41',
            attemptCubit: attempt,
            navCubit: nav,
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('4 / 20'), findsOneWidget);
      expect(find.text('Enregistré'), findsOneWidget);
      expect(find.text('12:41'), findsOneWidget);
      expect(
        find.text('Quelle couche contient les règles métier ?'),
        findsOneWidget,
      );
      for (final option in <String>['Présentation', 'Domaine', 'Données']) {
        expect(find.text(option), findsOneWidget);
      }
      expect(find.text('Précédent'), findsOneWidget);
      expect(find.text('Suivant'), findsOneWidget);
      expect(find.byIcon(Icons.grid_view), findsOneWidget);
    });

    testWidgets('une sélection sauvegarde via AttemptCubit', (tester) async {
      final repo = FakeAttemptRepository();
      final attempt = await _startedCubit(repo);
      final nav = QuestionNavCubit(total: 20, initialIndex: 4);
      addTearDown(() {
        attempt.close();
        nav.close();
      });

      await tester.pumpWidget(
        _app(
          QuestionScreen(
            courseId: 'c1',
            quizId: 'q1',
            index: 4,
            attemptCubit: attempt,
            navCubit: nav,
          ),
        ),
      );
      await tester.pumpAndSettle();
      await tester.tap(find.text('Domaine'));
      await tester.pumpAndSettle();

      expect(nav.state.answerOf(4)?.selectedOptionId, 'Domaine');
      expect(nav.state.isPending(4), isFalse);
      expect(repo.saveCalls, 1);
      expect(repo.lastOptions, <String>['Domaine']);
    });

    testWidgets('sauvegarde le questionId et les optionId fournis par l API',
        (tester) async {
      final repo = FakeAttemptRepository(
        questions: const <AttemptQuestion>[
          AttemptQuestion(
            id: '8d3b932938c7d3b57b586122',
            type: 'single',
            text: 'Quelle couche contient les règles métier ?',
            options: <AttemptQuestionOption>[
              AttemptQuestionOption(
                id: '6b0c6addf9aaf24b8a418c54',
                text: 'Présentation',
              ),
              AttemptQuestionOption(
                id: '6b0c6addf9aaf24b8a418c55',
                text: 'Domaine',
              ),
            ],
          ),
        ],
      );
      final attempt = await _startedCubit(repo);
      final nav = QuestionNavCubit(total: 20, initialIndex: 1);
      addTearDown(() {
        attempt.close();
        nav.close();
      });

      await tester.pumpWidget(
        _app(
          QuestionScreen(
            courseId: 'c1',
            quizId: 'q1',
            index: 1,
            attemptCubit: attempt,
            navCubit: nav,
            onNavigate: (_) {},
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Quelle couche contient les règles métier ?'),
          findsOneWidget);
      await tester.tap(find.text('Domaine'));
      await tester.pumpAndSettle();

      expect(repo.lastQuestionId, '8d3b932938c7d3b57b586122');
      expect(repo.lastOptions, <String>['6b0c6addf9aaf24b8a418c55']);

      // Le parcours vers la question suivante ne doit pas perdre la sauvegarde.
      await tester.tap(find.text('Suivant'));
      await tester.pumpAndSettle();
      expect(nav.state.currentIndex, 2);
      expect(repo.saveCalls, 1);
    });

    testWidgets('Précédent / Suivant / grille appellent les callbacks',
        (tester) async {
      final repo = FakeAttemptRepository();
      final attempt = await _startedCubit(repo);
      final nav = QuestionNavCubit(total: 20, initialIndex: 4);
      final navigated = <int>[];
      final grids = <int>[];
      addTearDown(() {
        attempt.close();
        nav.close();
      });

      await tester.pumpWidget(
        _app(
          QuestionScreen(
            courseId: 'c1',
            quizId: 'q1',
            index: 4,
            attemptCubit: attempt,
            navCubit: nav,
            onNavigate: navigated.add,
            onOpenGrid: grids.add,
          ),
        ),
      );
      await tester.pumpAndSettle();

      await tester.tap(find.text('Suivant'));
      await tester.pumpAndSettle();
      expect(navigated, <int>[5]);
      expect(find.text('5 / 20'), findsOneWidget);

      await tester.tap(find.byIcon(Icons.grid_view));
      await tester.pumpAndSettle();
      expect(grids, <int>[5]);

      await tester.tap(find.text('Précédent'));
      await tester.pumpAndSettle();
      expect(navigated, <int>[5, 4]);
    });

    testWidgets('échec réseau affiche ErrorView', (tester) async {
      final repo = FakeAttemptRepository(failing: true);
      final attempt = AttemptCubit(repository: repo);
      await attempt.start(quizId: 'q1', courseId: 'c1');
      final nav = QuestionNavCubit(total: 20, initialIndex: 4);
      addTearDown(() {
        attempt.close();
        nav.close();
      });

      await tester.pumpWidget(
        _app(
          QuestionScreen(
            courseId: 'c1',
            quizId: 'q1',
            index: 4,
            attemptCubit: attempt,
            navCubit: nav,
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Réseau indisponible'), findsOneWidget);
      expect(find.byIcon(Icons.error_outline), findsOneWidget);
    });
  });

  group('ST-07 — question écrite', () {
    const intro = "Un Bloc reçoit des événements de l'interface utilisateur, "
        'traite la logique métier locale et émet de nouveaux états pour '
        'mettre à jour la vue de manière réactive…';

    testWidgets('rendu fidèle avec badge en attente', (tester) async {
      final repo = FakeAttemptRepository();
      final attempt = await _startedCubit(repo);
      final text = intro.padRight(412, ' ');
      final nav = QuestionNavCubit(
        total: 20,
        initialIndex: 9,
        answers: <int, QuestionAnswer>{
          9: QuestionAnswer(text: text, pending: true),
        },
      );
      addTearDown(() {
        attempt.close();
        nav.close();
      });

      await tester.pumpWidget(
        _app(
          QuestionScreen(
            courseId: 'c1',
            quizId: 'q1',
            index: 9,
            kind: QuestionKind.written,
            timerLabel: '08:05',
            attemptCubit: attempt,
            navCubit: nav,
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('9 / 20'), findsOneWidget);
      expect(find.text('1 en attente'), findsOneWidget);
      expect(find.text('08:05'), findsOneWidget);
      expect(
        find.text("Expliquez le rôle d'un Bloc dans la couche présentation."),
        findsOneWidget,
      );
      expect(find.text('412 / 10 000'), findsOneWidget);
      expect(
        find.text('1 réponse non envoyée. Nouvelle tentative.'),
        findsOneWidget,
      );
      expect(find.text('Réessayer'), findsOneWidget);
      expect(find.text('Suivant'), findsOneWidget);
      final field = tester.widget<TextField>(find.byType(TextField));
      expect(field.controller?.text, text);
    });

    testWidgets('Réessayer envoie la réponse et retire l\'avertissement',
        (tester) async {
      final repo = FakeAttemptRepository();
      final attempt = await _startedCubit(repo);
      final nav = QuestionNavCubit(
        total: 20,
        initialIndex: 9,
        answers: <int, QuestionAnswer>{
          9: const QuestionAnswer(text: 'Réponse en attente', pending: true),
        },
      );
      addTearDown(() {
        attempt.close();
        nav.close();
      });

      await tester.pumpWidget(
        _app(
          QuestionScreen(
            courseId: 'c1',
            quizId: 'q1',
            index: 9,
            kind: QuestionKind.written,
            attemptCubit: attempt,
            navCubit: nav,
          ),
        ),
      );
      await tester.pumpAndSettle();
      await tester.tap(find.text('Réessayer'));
      await tester.pumpAndSettle();

      expect(repo.saveCalls, 1);
      expect(repo.lastText, 'Réponse en attente');
      expect(nav.state.isPending(9), isFalse);
      expect(find.text('Enregistré'), findsOneWidget);
      expect(
        find.text('1 réponse non envoyée. Nouvelle tentative.'),
        findsNothing,
      );
    });
  });

  group('ST-08 — grille des questions', () {
    testWidgets('rendu des 20 cases et de la légende', (tester) async {
      final repo = FakeAttemptRepository();
      final attempt = await _startedCubit(repo);
      final nav = QuestionNavCubit(
        total: 20,
        initialIndex: 12,
        answers: <int, QuestionAnswer>{
          for (var i = 1; i <= 11; i++)
            i: const QuestionAnswer(text: 'réponse', pending: false),
        },
      );
      final opened = <int>[];
      addTearDown(() {
        attempt.close();
        nav.close();
      });

      await tester.pumpWidget(
        _app(
          QuestionGridScreen(
            courseId: 'c1',
            quizId: 'q1',
            index: 12,
            timerLabel: '06:30',
            attemptCubit: attempt,
            navCubit: nav,
            onOpenQuestion: opened.add,
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('12 / 20'), findsOneWidget);
      expect(find.text('06:30'), findsOneWidget);
      for (final label in <String>['Répondue', 'Actuelle', 'Non répondue']) {
        expect(find.text(label), findsOneWidget);
      }
      for (var i = 1; i <= 20; i++) {
        expect(find.text('$i'), findsOneWidget);
      }
      expect(find.text('Remettre le devoir'), findsOneWidget);
      expect(find.text('Retour à la question 12'), findsOneWidget);

      final cell13 = find.text('13');
      await tester.scrollUntilVisible(
        cell13,
        100,
        scrollable: find.byType(Scrollable).first,
      );
      await tester.pumpAndSettle();
      await tester.tap(cell13);
      await tester.pumpAndSettle();
      expect(opened, <int>[13]);
      expect(nav.state.currentIndex, 13);
    });

    testWidgets('Remettre le devoir soumet la tentative', (tester) async {
      final repo = FakeAttemptRepository();
      final attempt = await _startedCubit(repo);
      final nav = QuestionNavCubit(total: 20, initialIndex: 12);
      var submitted = false;
      addTearDown(() {
        attempt.close();
        nav.close();
      });

      await tester.pumpWidget(
        _app(
          QuestionGridScreen(
            courseId: 'c1',
            quizId: 'q1',
            index: 12,
            attemptCubit: attempt,
            navCubit: nav,
            onSubmitted: () => submitted = true,
          ),
        ),
      );
      await tester.pumpAndSettle();
      await tester.tap(find.text('Remettre le devoir'));
      await tester.pumpAndSettle();

      expect(repo.submitCalls, 1);
      expect(submitted, isTrue);
    });
  });
}
