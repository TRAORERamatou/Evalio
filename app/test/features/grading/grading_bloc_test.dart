import 'package:bloc_test/bloc_test.dart';
import 'package:evalio/core/error/failure.dart';
import 'package:evalio/core/error/result.dart';
import 'package:evalio/features/grading/domain/entities/grading_item.dart';
import 'package:evalio/features/grading/domain/repositories/grading_repository.dart';
import 'package:evalio/features/grading/presentation/bloc/grading_bloc.dart';
import 'package:evalio/features/grading/presentation/bloc/grading_event.dart';
import 'package:evalio/features/grading/presentation/bloc/grading_state.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';

class MockGradingRepository extends Mock implements GradingRepository {}

void main() {
  late MockGradingRepository repository;

  const item1 = GradingAnswerItem(
    attemptId: 'att-1',
    studentName: 'Amina Traore',
    questionId: 'q-1',
    questionLabel: 'Expliquer BLoC',
    answerText: 'Sépare la logique métier de la vue.',
    maxPointsHundredths: 500,
  );

  final revision1 = GradeRevision(
    id: 'rev-1',
    attemptId: 'att-1',
    questionId: 'q-1',
    oldValueHundredths: 0,
    newValueHundredths: 400,
    reason: 'Initial grading',
    createdAt: DateTime.utc(2026, 11, 28),
  );

  setUp(() {
    repository = MockGradingRepository();
  });

  group('GradingBloc', () {
    blocTest<GradingBloc, GradingState>(
      'emits [Loading, Loaded] when items exist',
      build: () {
        when(() => repository.getGradingItems('quiz-1')).thenAnswer(
          (_) async => const Success<List<GradingAnswerItem>>([item1]),
        );
        return GradingBloc(repository: repository);
      },
      act: (bloc) => bloc.add(const GradingLoadRequested('quiz-1')),
      expect: () => [
        const GradingLoading(),
        const GradingLoaded(quizId: 'quiz-1', items: [item1]),
      ],
    );

    blocTest<GradingBloc, GradingState>(
      'emits [Loading, Empty] when no items to grade',
      build: () {
        when(() => repository.getGradingItems('quiz-1')).thenAnswer(
          (_) async => const Success<List<GradingAnswerItem>>([]),
        );
        return GradingBloc(repository: repository);
      },
      act: (bloc) => bloc.add(const GradingLoadRequested('quiz-1')),
      expect: () => [
        const GradingLoading(),
        const GradingEmpty(),
      ],
    );

    blocTest<GradingBloc, GradingState>(
      'emits [Loading, Error] when loading fails',
      build: () {
        when(() => repository.getGradingItems('quiz-1')).thenAnswer(
          (_) async => const FailureResult<List<GradingAnswerItem>>(
            ServerFailure(message: 'Erreur serveur'),
          ),
        );
        return GradingBloc(repository: repository);
      },
      act: (bloc) => bloc.add(const GradingLoadRequested('quiz-1')),
      expect: () => [
        const GradingLoading(),
        const GradingError('Erreur serveur'),
      ],
    );

    blocTest<GradingBloc, GradingState>(
      'updates item grade on save success',
      build: () {
        when(
          () => repository.saveGrade(
            attemptId: 'att-1',
            questionId: 'q-1',
            awardedHundredths: 400,
            comment: 'Bien',
            reason: null,
          ),
        ).thenAnswer((_) async => const Success<void>(null));
        return GradingBloc(repository: repository);
      },
      seed: () => const GradingLoaded(quizId: 'quiz-1', items: [item1]),
      act: (bloc) => bloc.add(
        const GradingGradeSaved(
          attemptId: 'att-1',
          questionId: 'q-1',
          awardedHundredths: 400,
          comment: 'Bien',
        ),
      ),
      expect: () => [
        const GradingLoaded(quizId: 'quiz-1', items: [item1], isSaving: true),
        GradingLoaded(
          quizId: 'quiz-1',
          items: [item1.copyWith(awardedHundredths: 400, comment: 'Bien')],
          isSaving: false,
          actionMessage: 'Note enregistrée',
        ),
      ],
    );

    blocTest<GradingBloc, GradingState>(
      'keeps items and sets actionError when save fails',
      build: () {
        when(
          () => repository.saveGrade(
            attemptId: 'att-1',
            questionId: 'q-1',
            awardedHundredths: 400,
            comment: null,
            reason: null,
          ),
        ).thenAnswer(
          (_) async => const FailureResult<void>(
            NetworkFailure(message: 'Hors ligne'),
          ),
        );
        return GradingBloc(repository: repository);
      },
      seed: () => const GradingLoaded(quizId: 'quiz-1', items: [item1]),
      act: (bloc) => bloc.add(
        const GradingGradeSaved(
          attemptId: 'att-1',
          questionId: 'q-1',
          awardedHundredths: 400,
        ),
      ),
      expect: () => [
        const GradingLoaded(quizId: 'quiz-1', items: [item1], isSaving: true),
        const GradingLoaded(
          quizId: 'quiz-1',
          items: [item1],
          isSaving: false,
          actionError: 'Hors ligne',
        ),
      ],
    );

    blocTest<GradingBloc, GradingState>(
      'deliberates and releases quiz on success and surfaces failure',
      build: () {
        when(() => repository.deliberateQuiz('quiz-1'))
            .thenAnswer((_) async => const Success<void>(null));
        when(() => repository.releaseQuiz('quiz-1'))
            .thenAnswer((_) async => const Success<void>(null));
        when(() => repository.getRevisions('att-1')).thenAnswer(
          (_) async => Success<List<GradeRevision>>([revision1]),
        );
        return GradingBloc(repository: repository);
      },
      seed: () => GradingLoaded(
        quizId: 'quiz-1',
        items: [item1.copyWith(awardedHundredths: 400)],
      ),
      act: (bloc) async {
        bloc.add(const GradingRevisionsRequested('att-1'));
        bloc.add(const GradingDeliberateRequested('quiz-1'));
        bloc.add(const GradingReleaseRequested('quiz-1'));
      },
      expect: () => [
        GradingLoaded(
          quizId: 'quiz-1',
          items: [item1.copyWith(awardedHundredths: 400)],
          revisions: [revision1],
        ),
        GradingLoaded(
          quizId: 'quiz-1',
          items: [item1.copyWith(awardedHundredths: 400)],
          revisions: [revision1],
          isSaving: true,
        ),
        GradingLoaded(
          quizId: 'quiz-1',
          items: [item1.copyWith(awardedHundredths: 400)],
          revisions: [revision1],
          isSaving: false,
          isDeliberated: true,
          actionMessage: 'Délibération enregistrée',
        ),
        GradingLoaded(
          quizId: 'quiz-1',
          items: [item1.copyWith(awardedHundredths: 400)],
          revisions: [revision1],
          isSaving: true,
          isDeliberated: true,
        ),
        GradingLoaded(
          quizId: 'quiz-1',
          items: [item1.copyWith(awardedHundredths: 400)],
          revisions: [revision1],
          isSaving: false,
          isDeliberated: true,
          isReleased: true,
          actionMessage: 'Résultats publiés',
        ),
      ],
    );
  });
}
