import 'package:evalio/core/error/failure.dart';
import 'package:evalio/core/error/result.dart';
import 'package:evalio/features/courses/domain/repositories/course_repository.dart';
import 'package:evalio/features/courses/presentation/cubit/join_course_cubit.dart';
import 'package:evalio/features/courses/presentation/screens/join_course_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:mocktail/mocktail.dart';

class MockCourseRepository extends Mock implements CourseRepository {}

void main() {
  late MockCourseRepository repo;

  setUp(() {
    repo = MockCourseRepository();
  });

  GoRouter createRouter(JoinCourseCubit cubit, String initialLocation) =>
      GoRouter(
        initialLocation: initialLocation,
        routes: [
          GoRoute(
            path: '/',
            builder: (context, state) =>
                const Scaffold(body: SizedBox.shrink()),
          ),
          GoRoute(
            path: '/courses/join',
            builder: (context, state) => JoinCourseScreen(cubit: cubit),
          ),
        ],
      );

  Future<GoRouter> pumpScreen(
    WidgetTester tester,
    JoinCourseCubit cubit, {
    String initialLocation = '/courses/join',
  }) async {
    final router = createRouter(cubit, initialLocation);
    await tester.pumpWidget(
      BlocProvider<JoinCourseCubit>.value(
        value: cubit,
        child: MaterialApp.router(routerConfig: router),
      ),
    );
    return router;
  }

  testWidgets('rejoint un cours via un code valide', (tester) async {
    when(() => repo.joinCourse(any()))
        .thenAnswer((_) async => const Success<void>(null));

    final cubit = JoinCourseCubit(repository: repo);
    final router = await pumpScreen(tester, cubit, initialLocation: '/');
    router.push('/courses/join');
    await tester.pumpAndSettle();

    const code = 'K7M2Q9XD';
    for (var i = 0; i < 8; i++) {
      await tester.enterText(find.byType(TextField).at(i), code[i]);
    }
    await tester.tap(find.text('Rejoindre'));
    await tester.pump();
    await tester.pumpAndSettle();

    verify(() => repo.joinCourse('K7M2Q9XD')).called(1);
  });

  testWidgets('affiche l erreur si le code est invalide', (tester) async {
    when(() => repo.joinCourse(any())).thenAnswer(
      (_) async => const FailureResult<void>(
        NotFoundFailure(message: 'Code inconnu ou deja utilise'),
      ),
    );

    final cubit = JoinCourseCubit(repository: repo);
    await pumpScreen(tester, cubit);

    const code = 'BADCODE1';
    for (var i = 0; i < 8; i++) {
      await tester.enterText(find.byType(TextField).at(i), code[i]);
    }
    await tester.tap(find.text('Rejoindre'));
    await tester.pumpAndSettle();

    expect(find.text('Code invalide ou cours déjà rejoint'), findsOneWidget);

    await tester.tap(find.text('Rejoindre'));
    await tester.pump();

    verify(() => repo.joinCourse('BADCODE1')).called(2);
  });
}
