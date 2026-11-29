import 'package:evalio/core/error/failure.dart';
import 'package:evalio/core/network/dio_client.dart';
import 'package:evalio/features/attempts/domain/entities/attempt.dart';
import 'package:evalio/features/attempts/domain/repositories/attempt_repository.dart';
import 'package:evalio/features/attempts/presentation/cubit/attempt_cubit.dart';
import 'package:evalio/features/attempts/presentation/cubit/attempt_state.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';

class MockAttemptRepository extends Mock implements AttemptRepository {}

void main() {
  late MockAttemptRepository repo;
  late AttemptCubit cubit;

  setUp(() {
    repo = MockAttemptRepository();
    cubit = AttemptCubit(repository: repo);
  });

  tearDown(() => cubit.close());

  const attempt = Attempt(id: 'a1', status: 'in_progress');

  test('start succès → Starting puis Ready', () async {
    when(
      () => repo.startAttempt(quizId: 'q1', courseId: 'c1'),
    ).thenAnswer((_) async => attempt);
    final states = <AttemptState>[];
    cubit.stream.listen(states.add);
    await cubit.start(quizId: 'q1', courseId: 'c1');
    await Future<void>.delayed(Duration.zero);
    expect(states, [
      const AttemptStarting(),
      const AttemptReady(attempt),
    ]);
  });

  test('saveAnswer succès → Saving puis Saved', () async {
    when(() => repo.startAttempt(quizId: 'q1', courseId: 'c1'))
        .thenAnswer((_) async => attempt);
    when(
      () => repo.saveAnswer(
        attemptId: 'a1',
        questionId: 'q1',
        selectedOptionIds: ['A'],
        text: null,
        clientSeq: 1,
      ),
    ).thenAnswer((_) async => attempt);
    await cubit.start(quizId: 'q1', courseId: 'c1');
    final states = <AttemptState>[];
    cubit.stream.listen(states.add);
    await cubit.saveAnswer(
      attemptId: 'a1',
      questionId: 'q1',
      selectedOptionIds: const ['A'],
    );
    await Future<void>.delayed(Duration.zero);
    expect(states, [
      const AttemptSaving(attempt),
      const AttemptSaved(attempt),
    ]);
  });

  test('submit → Submitted via API', () async {
    const submitted = Attempt(id: 'a1', status: 'submitted');
    when(() => repo.startAttempt(quizId: 'q1', courseId: 'c1'))
        .thenAnswer((_) async => attempt);
    when(() => repo.submit('a1')).thenAnswer((_) async => submitted);
    await cubit.start(quizId: 'q1', courseId: 'c1');
    await cubit.submit();
    await Future<void>.delayed(Duration.zero);
    expect(cubit.state, const AttemptSubmitted(submitted));
  });

  test('start erreur → Failure', () async {
    when(() => repo.startAttempt(quizId: 'q1', courseId: 'c1')).thenThrow(
      ApiException(const ServerFailure(message: 'boom')),
    );
    final states = <AttemptState>[];
    cubit.stream.listen(states.add);
    await cubit.start(quizId: 'q1', courseId: 'c1');
    await Future<void>.delayed(Duration.zero);
    expect(states, [
      const AttemptStarting(),
      isA<AttemptFailure>(),
    ]);
  });
}
