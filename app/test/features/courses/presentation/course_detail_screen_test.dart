import 'package:evalio/core/error/failure.dart';
import 'package:evalio/core/error/result.dart';
import 'package:evalio/features/courses/domain/entities/course.dart';
import 'package:evalio/features/courses/domain/repositories/course_repository.dart';
import 'package:evalio/features/courses/presentation/screens/course_detail_screen.dart';
import 'package:evalio/features/quizzes/domain/entities/quiz.dart';
import 'package:evalio/features/quizzes/domain/repositories/quiz_repository.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:mocktail/mocktail.dart';

class MockCourseRepository extends Mock implements CourseRepository {}

class MockQuizRepository extends Mock implements QuizRepository {}

void main() {
  late MockCourseRepository courses;
  late MockQuizRepository quizzes;

  final course = Course(
    id: 'c1',
    title: 'Développement mobile',
    code: 'DEV-MOB',
    teacherId: 'M. Ouedraogo',
    joinCode: 'K7M2Q9XD',
    createdAt: DateTime(2026, 1, 1),
  );

  final quizList = <Quiz>[
    const Quiz(
      id: 'q1',
      courseId: 'c1',
      title: 'Devoir 1',
      status: 'open',
      durationSec: 1800,
    ),
    const Quiz(
      id: 'q2',
      courseId: 'c1',
      title: 'Quiz Architecture',
      status: 'result',
    ),
  ];

  setUp(() {
    courses = MockCourseRepository();
    quizzes = MockQuizRepository();
    when(() => quizzes.getQuizzesByCourse(any()))
        .thenAnswer((_) async => quizList);
  });

  Widget createApp({
    required Widget screen,
    String initialLocation = '/',
  }) {
    return MaterialApp.router(
      routerConfig: GoRouter(
        initialLocation: initialLocation,
        routes: [
          GoRoute(path: '/', builder: (context, state) => screen),
          GoRoute(
            path: '/courses/:courseId/quizzes/:quizId/rules',
            builder: (context, state) => const Scaffold(
              body: Text('Regles du quiz'),
            ),
          ),
        ],
      ),
    );
  }

  testWidgets('charge le cours via le repository et affiche le detail ST-03', (
    tester,
  ) async {
    when(() => courses.getCourse('c1'))
        .thenAnswer((_) async => Success<Course>(course));

    await tester.pumpWidget(
      createApp(
        screen: CourseDetailScreen(
          courseId: 'c1',
          repository: courses,
          quizRepository: quizzes,
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Développement mobile'), findsOneWidget);
    expect(
        find.text('Code DEV-MOB · Enseignant : M. Ouedraogo'), findsOneWidget);
    // Une occurrence dans l'onglet et une dans le titre de section.
    expect(find.text('Évaluations'), findsNWidgets(2));
    expect(find.text('Relevé de notes'), findsOneWidget);
    expect(find.text('Quiz en direct'), findsOneWidget);
    expect(find.text('Rejoindre avec un PIN'), findsOneWidget);
    expect(find.text('Devoir 1'), findsOneWidget);
    expect(find.text('Quiz Architecture'), findsOneWidget);
    verify(() => courses.getCourse('c1')).called(1);
  });

  testWidgets('un cours fourni evite un appel réseau supplementaire', (
    tester,
  ) async {
    await tester.pumpWidget(
      createApp(
        screen: CourseDetailScreen(
          courseId: 'c1',
          course: course,
          quizRepository: quizzes,
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Développement mobile'), findsOneWidget);
    verifyNever(() => courses.getCourse(any()));
  });

  testWidgets('le tap sur une évaluation ouvre ses règles', (tester) async {
    await tester.pumpWidget(
      createApp(
        screen: CourseDetailScreen(
          courseId: 'c1',
          course: course,
          quizRepository: quizzes,
        ),
      ),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.text('Devoir 1'));
    await tester.pumpAndSettle();

    expect(find.text('Regles du quiz'), findsOneWidget);
  });

  testWidgets('l onglet relevé de notes affiche un etat temporaire', (
    tester,
  ) async {
    await tester.pumpWidget(
      createApp(
        screen: CourseDetailScreen(
          courseId: 'c1',
          course: course,
          quizRepository: quizzes,
        ),
      ),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.text('Relevé de notes'));
    await tester.pumpAndSettle();

    expect(
      find.text('Les notes seront publiées après la délibération du jury.'),
      findsOneWidget,
    );
  });

  testWidgets('affiche une erreur et permet de reessayer', (tester) async {
    when(() => courses.getCourse('c1')).thenAnswer(
      (_) async => const FailureResult<Course>(
        ServerFailure(message: 'Cours introuvable'),
      ),
    );

    await tester.pumpWidget(
      createApp(
        screen: CourseDetailScreen(
          courseId: 'c1',
          repository: courses,
          quizRepository: quizzes,
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Cours introuvable'), findsOneWidget);

    await tester.tap(find.text('Réessayer'));
    await tester.pumpAndSettle();
    // Le bouton « Réessayer » relance bien la récupération du cours.
    verify(() => courses.getCourse('c1')).called(2);
  });
}
