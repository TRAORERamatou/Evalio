import 'package:evalio/core/error/failure.dart';
import 'package:evalio/core/widgets/empty_view.dart';
import 'package:evalio/core/widgets/offline_banner.dart';
import 'package:evalio/features/courses/domain/entities/course.dart';
import 'package:evalio/features/courses/presentation/bloc/course_list_bloc.dart';
import 'package:evalio/features/courses/presentation/bloc/course_list_state.dart';
import 'package:evalio/features/courses/presentation/bloc/course_list_event.dart';
import 'package:evalio/features/courses/presentation/screens/course_list_screen.dart';
import 'package:bloc_test/bloc_test.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';

class MockCourseListBloc extends Mock implements CourseListBloc {}

void main() {
  late MockCourseListBloc bloc;

  final course = Course(
    id: 'c1',
    title: 'Mobile Dev',
    teacherId: 't1',
    joinCode: 'K7M2Q9XD',
    createdAt: DateTime(2026, 1, 1),
  );

  setUp(() {
    bloc = MockCourseListBloc();
    whenListen(
      bloc,
      Stream<CourseListState>.fromIterable(<CourseListState>[
        const CourseListLoading(),
        CourseListLoaded(courses: [course], hasMore: false, fromCache: true),
      ]),
      initialState: const CourseListLoading(),
    );
  });

  CourseListScreen createScreen() => CourseListScreen(bloc: bloc);

  Widget createApp() => MaterialApp(home: createScreen());

  group('CourseListScreen', () {
    testWidgets('affiche le chargement puis la liste depuis le cache', (
      tester,
    ) async {
      await tester.pumpWidget(createApp());
      await tester.pumpAndSettle();

      expect(find.byType(CircularProgressIndicator), findsNothing);
      expect(find.text('Mobile Dev'), findsOneWidget);
      expect(find.byType(OfflineBanner), findsOneWidget);
      expect(find.byType(EmptyView), findsNothing);
    });

    testWidgets('affiche l etat vide quand la liste est vide', (tester) async {
      whenListen(
        bloc,
        Stream<CourseListState>.fromIterable(<CourseListState>[
          const CourseListLoaded(courses: [], hasMore: false, fromCache: false),
        ]),
        initialState: const CourseListLoaded(
          courses: [],
          hasMore: false,
          fromCache: false,
        ),
      );

      await tester.pumpWidget(createApp());
      await tester.pumpAndSettle();

      expect(find.byType(EmptyView), findsOneWidget);
      expect(find.text('Aucun cours'), findsOneWidget);
      expect(find.byType(OfflineBanner), findsNothing);
    });

    testWidgets('affiche l erreur avec un bouton de retour a la liste', (
      tester,
    ) async {
      whenListen(
        bloc,
        Stream<CourseListState>.fromIterable(<CourseListState>[
          const CourseListError(
            failure: ServerFailure(message: 'Erreur serveur'),
            cachedCourses: <Course>[],
          ),
        ]),
        initialState: const CourseListError(
          failure: ServerFailure(message: 'Erreur serveur'),
          cachedCourses: <Course>[],
        ),
      );

      await tester.pumpWidget(createApp());
      await tester.pumpAndSettle();

      expect(find.text('Erreur serveur'), findsOneWidget);
      expect(find.byType(EmptyView), findsNothing);

      // L'initial dispatch (initState) a deja ete verifie.
      verify(() => bloc.add(const CourseListRequested())).called(1);

      await tester.tap(find.text('Réessayer'));
      await tester.pump();

      verify(() => bloc.add(const CourseListRequested())).called(1);
    });

    testWidgets('debounce la recherche et dispatch l evenement demande', (
      tester,
    ) async {
      await tester.pumpWidget(createApp());
      await tester.pumpAndSettle();

      await tester.enterText(find.byType(TextField), 'Mobile');
      await tester.pump(const Duration(milliseconds: 300));

      verify(
        () => bloc.add(const CourseListRequested(search: 'Mobile')),
      ).called(1);
    });
  });
}
