import 'package:evalio/core/error/failure.dart';
import 'package:evalio/core/error/result.dart';
import 'package:evalio/features/courses/domain/entities/course.dart';
import 'package:evalio/features/courses/domain/entities/paginated_courses.dart';
import 'package:evalio/features/courses/domain/repositories/course_repository.dart';
import 'package:evalio/features/courses/presentation/bloc/course_list_bloc.dart';
import 'package:evalio/features/courses/presentation/bloc/course_list_event.dart';
import 'package:evalio/features/courses/presentation/bloc/course_list_state.dart';
import 'package:bloc_test/bloc_test.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';

class MockRepo extends Mock implements CourseRepository {}

void main() {
  late MockRepo repo;

  final course = Course(
    id: 'c1',
    title: 'Mobile Dev',
    teacherId: 't1',
    joinCode: 'K7M2Q9XD',
    createdAt: DateTime(2026, 1, 1),
  );

  setUp(() {
    repo = MockRepo();
  });

  blocTest<CourseListBloc, CourseListState>(
    'émet cache puis réseau',
    build: () {
      when(
        () => repo.getCachedCourses(),
      ).thenAnswer((_) async => Success<List<Course>>([course]));
      when(
        () => repo.getRemoteCourses(
          page: any(named: 'page'),
          limit: any(named: 'limit'),
          search: any(named: 'search'),
        ),
      ).thenAnswer(
        (_) async => Success<PaginatedCourses>(
          PaginatedCourses(
            items: [course],
            page: 1,
            limit: 20,
            total: 1,
            hasMore: false,
          ),
        ),
      );
      return CourseListBloc(repository: repo);
    },
    act: (bloc) => bloc.add(const CourseListRequested()),
    expect: () => [
      const CourseListLoading(),
      CourseListLoaded(courses: [course], hasMore: false, fromCache: true),
      CourseListLoaded(courses: [course], hasMore: false, fromCache: false),
    ],
  );

  blocTest<CourseListBloc, CourseListState>(
    'erreur avec cache conservé',
    build: () {
      when(
        () => repo.getCachedCourses(),
      ).thenAnswer((_) async => Success<List<Course>>([course]));
      when(
        () => repo.getRemoteCourses(
          page: any(named: 'page'),
          limit: any(named: 'limit'),
          search: any(named: 'search'),
        ),
      ).thenAnswer(
        (_) async => const FailureResult<PaginatedCourses>(
          ServerFailure(message: 'boom'),
        ),
      );
      return CourseListBloc(repository: repo);
    },
    act: (bloc) => bloc.add(const CourseListRequested()),
    expect: () => [
      const CourseListLoading(),
      CourseListLoaded(courses: [course], hasMore: false, fromCache: true),
      CourseListError(
        failure: const ServerFailure(message: 'boom'),
        cachedCourses: [course],
      ),
    ],
  );
}
