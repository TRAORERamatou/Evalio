import 'package:evalio/core/error/failure.dart';
import 'package:evalio/core/network/dio_client.dart';
import 'package:evalio/features/quizzes/data/datasources/quiz_remote_data_source.dart';
import 'package:evalio/features/quizzes/data/models/quiz_dto.dart';
import 'package:evalio/features/quizzes/data/repositories/quiz_repository_impl.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';

class MockQuizRemoteDataSource extends Mock implements QuizRemoteDataSource {}

void main() {
  late MockQuizRemoteDataSource remote;
  late QuizRepositoryImpl repository;

  setUp(() {
    remote = MockQuizRemoteDataSource();
    repository = QuizRepositoryImpl(remote: remote);
  });

  test('getQuizzesByCourse maps DTOs to entities on success', () async {
    when(() => remote.getQuizzesByCourse('c1')).thenAnswer(
      (_) async => const [
        QuizDto(
          id: 'q1',
          courseId: 'c1',
          title: 'Quiz 1',
          status: 'published',
          durationSec: 1800,
        ),
      ],
    );

    final quizzes = await repository.getQuizzesByCourse('c1');

    expect(quizzes, hasLength(1));
    expect(quizzes.first.id, 'q1');
    expect(quizzes.first.title, 'Quiz 1');
  });

  test('getQuizzesByCourse rethrows ApiException and wraps unexpected errors',
      () async {
    when(() => remote.getQuizzesByCourse('c1'))
        .thenThrow(ApiException(const NetworkFailure()));

    await expectLater(
      () => repository.getQuizzesByCourse('c1'),
      throwsA(isA<ApiException>()),
    );

    when(() => remote.getQuizzesByCourse('c1'))
        .thenThrow(Exception('unexpected'));

    await expectLater(
      () => repository.getQuizzesByCourse('c1'),
      throwsA(
        isA<ApiException>().having(
          (e) => e.failure,
          'failure',
          isA<ServerFailure>(),
        ),
      ),
    );
  });
}
