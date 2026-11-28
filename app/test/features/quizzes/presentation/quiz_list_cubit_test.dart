import 'package:evalio/core/error/failure.dart';
import 'package:evalio/core/network/dio_client.dart';
import 'package:evalio/features/quizzes/domain/entities/quiz.dart';
import 'package:evalio/features/quizzes/domain/repositories/quiz_repository.dart';
import 'package:evalio/features/quizzes/presentation/cubit/quiz_list_cubit.dart';
import 'package:evalio/features/quizzes/presentation/cubit/quiz_list_state.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';

class MockQuizRepository extends Mock implements QuizRepository {}

void main() {
  late MockQuizRepository repo;
  late QuizListCubit cubit;

  setUp(() {
    repo = MockQuizRepository();
    cubit = QuizListCubit(repository: repo);
  });

  tearDown(() => cubit.close());

  const quiz = Quiz(
    id: 'q1',
    courseId: 'c1',
    title: 'Test 1',
    status: 'published',
  );

  test('load succès → Loading puis Loaded', () async {
    when(() => repo.getQuizzesByCourse('c1')).thenAnswer((_) async => [quiz]);
    final states = <QuizListState>[];
    cubit.stream.listen(states.add);
    await cubit.load('c1');
    await Future<void>.delayed(Duration.zero);
    expect(states, [
      const QuizListLoading(),
      const QuizListLoaded([quiz]),
    ]);
  });

  test('load erreur → Loading puis Failure', () async {
    when(() => repo.getQuizzesByCourse('c1')).thenThrow(
      ApiException(const ServerFailure(message: 'boom')),
    );
    final states = <QuizListState>[];
    cubit.stream.listen(states.add);
    await cubit.load('c1');
    await Future<void>.delayed(Duration.zero);
    expect(states, [
      const QuizListLoading(),
      isA<QuizListFailure>(),
    ]);
  });
}
