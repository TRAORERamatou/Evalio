import 'package:evalio/core/error/failure.dart';
import 'package:evalio/core/error/result.dart';
import 'package:evalio/core/network/dio_client.dart';
import 'package:evalio/features/courses/data/datasources/course_local_data_source.dart';
import 'package:evalio/features/courses/data/datasources/course_remote_data_source.dart';
import 'package:evalio/features/courses/data/models/course_dto.dart';
import 'package:evalio/features/courses/data/models/paginated_courses_dto.dart';
import 'package:evalio/features/courses/data/repositories/course_repository_impl.dart';
import 'package:evalio/features/courses/domain/entities/course.dart';
import 'package:evalio/features/courses/domain/entities/paginated_courses.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';

class MockRemote extends Mock implements CourseRemoteDataSource {}

class MockLocal extends Mock implements CourseLocalDataSource {}

final _date = DateTime.parse('2026-01-01T00:00:00.000Z');

final _courseDto = CourseDto(
  id: 'c1',
  title: 'Mobile Dev',
  teacherId: 't1',
  joinCode: 'K7M2Q9XD',
  createdAt: _date,
);

void main() {
  late MockRemote remote;
  late MockLocal local;

  setUpAll(() {
    registerFallbackValue(_courseDto);
  });

  setUp(() {
    remote = MockRemote();
    local = MockLocal();
  });

  group('CourseRepositoryImpl.getCachedCourses', () {
    test('retourne les cours cachés', () async {
      when(() => local.readCourses()).thenAnswer((_) async => [_courseDto]);
      final repo = CourseRepositoryImpl(remote: remote, local: local);
      final result = await repo.getCachedCourses();
      expect(result, isA<Success<List<Course>>>());
      expect((result as Success<List<Course>>).value.length, 1);
    });
  });

  group('CourseRepositoryImpl.getRemoteCourses', () {
    test('met à jour le cache et retourne la page', () async {
      final pageDto = PaginatedCoursesDto(
        items: [_courseDto],
        page: 1,
        limit: 20,
        total: 1,
      );
      when(
        () => remote.getCourses(
          page: any(named: 'page'),
          limit: any(named: 'limit'),
          search: any(named: 'search'),
        ),
      ).thenAnswer((_) async => pageDto);
      when(() => local.saveCourses(any())).thenAnswer((_) async {});

      final repo = CourseRepositoryImpl(remote: remote, local: local);
      final result = await repo.getRemoteCourses(search: 'mobile');

      expect(result, isA<Success<PaginatedCourses>>());
      verify(() => local.saveCourses(any())).called(1);
    });

    test('échec propage la Failure', () async {
      when(
        () => remote.getCourses(
          page: any(named: 'page'),
          limit: any(named: 'limit'),
          search: any(named: 'search'),
        ),
      ).thenThrow(ApiException(const UnauthorizedFailure(message: 'bad')));
      final repo = CourseRepositoryImpl(remote: remote, local: local);
      final result = await repo.getRemoteCourses();
      expect(result, isA<FailureResult<PaginatedCourses>>());
    });
  });

  group('CourseRepositoryImpl.joinCourse', () {
    test('succès', () async {
      when(() => remote.joinCourse(any())).thenAnswer((_) async {});
      final repo = CourseRepositoryImpl(remote: remote, local: local);
      final result = await repo.joinCourse('K7M2Q9XD');
      expect(result, isA<Success<void>>());
    });

    test('échec propage la Failure', () async {
      when(
        () => remote.joinCourse(any()),
      ).thenThrow(ApiException(const NotFoundFailure(message: 'invalid code')));
      final repo = CourseRepositoryImpl(remote: remote, local: local);
      final result = await repo.joinCourse('BADCODE1');
      expect(result, isA<FailureResult<void>>());
    });
  });
}
