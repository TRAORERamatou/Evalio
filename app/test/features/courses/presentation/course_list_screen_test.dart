import 'package:bloc_test/bloc_test.dart';
import 'package:evalio/core/error/failure.dart';
import 'package:evalio/core/widgets/empty_view.dart';
import 'package:evalio/core/widgets/offline_banner.dart';
import 'package:evalio/features/courses/domain/entities/course.dart';
import 'package:evalio/features/courses/presentation/bloc/course_list_bloc.dart';
import 'package:evalio/features/courses/presentation/bloc/course_list_event.dart';
import 'package:evalio/features/courses/presentation/bloc/course_list_state.dart';
import 'package:evalio/features/courses/presentation/screens/course_list_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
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

  final openCourse = Course(
    id: 'c1',
    title: 'Développement mobile',
    description: '2 évaluations ouvertes',
    teacherId: 't1',
    joinCode: 'K7M2Q9XD',
    createdAt: DateTime(2026, 1, 1),
  );
  final restingCourse = Course(
    id: 'c2',
    title: 'Bases de données',
    teacherId: 't2',
    joinCode: 'K7M2Q9Y1',
    isArchived: true,
    createdAt: DateTime(2026, 1, 2),
  );
  final resultCourse = Course(
    id: 'c3',
    title: 'Algorithmique',
    description: 'Moyenne : 16.5/20',
    teacherId: 't3',
    joinCode: 'K7M2Q9Z2',
    createdAt: DateTime(2026, 1, 3),
  );

  void emitStates(List<CourseListState> states, CourseListState initial) {
    whenListen(
      bloc,
      Stream<CourseListState>.fromIterable(states),
      initialState: initial,
    );
  }

  setUp(() {
    bloc = MockCourseListBloc();
    emitStates(
      <CourseListState>[
        const CourseListLoading(),
        CourseListLoaded(
          courses: [course],
          hasMore: false,
          fromCache: true,
        ),
      ],
      const CourseListLoading(),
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
      const loaded = CourseListLoaded(
        courses: [],
        hasMore: false,
        fromCache: false,
      );
      emitStates(<CourseListState>[loaded], loaded);

      await tester.pumpWidget(createApp());
      await tester.pumpAndSettle();

      expect(find.byType(EmptyView), findsOneWidget);
      expect(find.text('Aucun cours'), findsOneWidget);
      expect(find.byType(OfflineBanner), findsNothing);
    });

    testWidgets('affiche l erreur avec un bouton de retour a la liste', (
      tester,
    ) async {
      const errorState = CourseListError(
        failure: ServerFailure(message: 'Erreur serveur'),
        cachedCourses: <Course>[],
      );
      emitStates(<CourseListState>[errorState], errorState);

      await tester.pumpWidget(createApp());
      await tester.pumpAndSettle();

      expect(find.text('Erreur serveur'), findsOneWidget);
      expect(find.byType(EmptyView), findsNothing);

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

    testWidgets('ST-01 : logo, titre, recherche, filtres et FAB', (
      tester,
    ) async {
      await tester.pumpWidget(createApp());
      await tester.pumpAndSettle();

      expect(find.image(const AssetImage('assets/images/evalio-logo.png')),
          findsOneWidget);
      expect(find.text('Mes cours'), findsOneWidget);
      expect(find.text('Rechercher un cours...'), findsOneWidget);
      expect(find.text('Tous'), findsOneWidget);
      expect(find.text('Ouvert'), findsWidgets);
      expect(find.text('Résultat'), findsOneWidget);
      expect(find.text('Rejoindre un cours'), findsOneWidget);
    });

    testWidgets('ST-01 : cartes avec etat, sous-titre et action', (
      tester,
    ) async {
      final loaded = CourseListLoaded(
        courses: [openCourse, restingCourse, resultCourse],
        hasMore: false,
      );
      emitStates(<CourseListState>[loaded], loaded);

      await tester.pumpWidget(createApp());
      await tester.pumpAndSettle();

      expect(find.text('Développement mobile'), findsOneWidget);
      expect(find.text('2 évaluations ouvertes'), findsOneWidget);
      expect(find.text('Ouvrir'), findsOneWidget);
      expect(find.text('Bases de données'), findsOneWidget);
      expect(find.text('Au repos'), findsOneWidget);
      expect(find.text('Consulter'), findsOneWidget);

      // La troisième carte est construite paresseusement par la ListView.
      await tester.scrollUntilVisible(
        find.text('Algorithmique'),
        300,
        scrollable: find.byType(Scrollable).first,
      );
      await tester.pumpAndSettle();

      expect(find.text('Algorithmique'), findsOneWidget);
      expect(find.text('Moyenne : 16.5/20'), findsOneWidget);
      expect(find.text('Détail des notes'), findsOneWidget);
    });

    testWidgets('le filtre Résultat n affiche que les cours concernes', (
      tester,
    ) async {
      final loaded = CourseListLoaded(
        courses: [openCourse, restingCourse, resultCourse],
        hasMore: false,
      );
      emitStates(<CourseListState>[loaded], loaded);

      await tester.pumpWidget(createApp());
      await tester.pumpAndSettle();

      await tester.tap(find.text('Résultat').first);
      await tester.pumpAndSettle();

      expect(find.text('Algorithmique'), findsOneWidget);
      expect(find.text('Développement mobile'), findsNothing);
      expect(find.text('Bases de données'), findsNothing);
      expect(find.text('Tous'), findsOneWidget);
    });

    testWidgets('la carte ouvre le detail et le FAB ouvre le formulaire', (
      tester,
    ) async {
      final router = GoRouter(
        initialLocation: '/courses',
        routes: [
          GoRoute(
            path: '/courses',
            builder: (context, state) => createScreen(),
          ),
          GoRoute(
            path: '/courses/join',
            builder: (context, state) =>
                const Scaffold(body: Text('Ecran rejoindre')),
          ),
          GoRoute(
            path: '/courses/:courseId',
            builder: (context, state) => Scaffold(
                body: Text('Detail ${state.pathParameters['courseId']}')),
          ),
        ],
      );
      await tester.pumpWidget(MaterialApp.router(routerConfig: router));
      await tester.pumpAndSettle();

      await tester.tap(find.text('Mobile Dev'));
      await tester.pumpAndSettle();
      expect(find.text('Detail c1'), findsOneWidget);

      router.go('/courses');
      await tester.pumpAndSettle();

      await tester.tap(find.text('Rejoindre un cours'));
      await tester.pumpAndSettle();
      expect(find.text('Ecran rejoindre'), findsOneWidget);
    });
  });
}
