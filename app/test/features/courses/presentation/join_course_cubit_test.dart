import 'package:evalio/core/error/failure.dart';
import 'package:evalio/core/error/result.dart';
import 'package:evalio/features/courses/domain/repositories/course_repository.dart';
import 'package:evalio/features/courses/presentation/cubit/join_course_cubit.dart';
import 'package:evalio/features/courses/presentation/cubit/join_course_state.dart';
import 'package:bloc_test/bloc_test.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';

class MockRepo extends Mock implements CourseRepository {}

void main() {
  late MockRepo repo;

  setUp(() {
    repo = MockRepo();
  });

  blocTest<JoinCourseCubit, JoinCourseState>(
    'succès émet submitting puis joined',
    build: () {
      when(
        () => repo.joinCourse(any()),
      ).thenAnswer((_) async => const Success<void>(null));
      return JoinCourseCubit(repository: repo);
    },
    act: (cubit) => cubit.join('K7M2Q9XD'),
    expect: () => const [JoinCourseSubmitting(), Joined()],
  );

  blocTest<JoinCourseCubit, JoinCourseState>(
    'échec émet submitting puis failure',
    build: () {
      when(() => repo.joinCourse(any())).thenAnswer(
        (_) async =>
            const FailureResult<void>(NotFoundFailure(message: 'invalid code')),
      );
      return JoinCourseCubit(repository: repo);
    },
    act: (cubit) => cubit.join('BADCODE1'),
    expect: () => [const JoinCourseSubmitting(), isA<JoinCourseFailure>()],
  );
}
