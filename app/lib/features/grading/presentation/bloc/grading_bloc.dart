import 'package:bloc/bloc.dart';
import 'package:bloc_concurrency/bloc_concurrency.dart';

import '../../../../core/error/failure.dart';
import '../../../../core/error/result.dart';
import '../../domain/entities/grading_item.dart';
import '../../domain/repositories/grading_repository.dart';
import 'grading_event.dart';
import 'grading_state.dart';

/// BLoC de notation et délibération (transformer sequential pour éviter les conflits).
class GradingBloc extends Bloc<GradingEvent, GradingState> {
  final GradingRepository _repository;

  GradingBloc({required GradingRepository repository})
      : _repository = repository,
        super(const GradingInitial()) {
    on<GradingLoadRequested>(_onLoadRequested, transformer: sequential());
    on<GradingItemSelected>(_onItemSelected);
    on<GradingGradeSaved>(_onGradeSaved, transformer: sequential());
    on<GradingRevisionsRequested>(
      _onRevisionsRequested,
      transformer: sequential(),
    );
    on<GradingDeliberateRequested>(
      _onDeliberateRequested,
      transformer: sequential(),
    );
    on<GradingReleaseRequested>(
      _onReleaseRequested,
      transformer: sequential(),
    );
  }

  String _failureMessage(dynamic failure) {
    if (failure is Failure) return failure.message;
    return failure?.toString() ?? 'Erreur inattendue';
  }

  Future<void> _onLoadRequested(
    GradingLoadRequested event,
    Emitter<GradingState> emit,
  ) async {
    emit(const GradingLoading());
    final result = await _repository.getGradingItems(event.quizId);
    switch (result) {
      case Success<List<GradingAnswerItem>>(:final value):
        if (value.isEmpty) {
          emit(const GradingEmpty());
        } else {
          emit(GradingLoaded(quizId: event.quizId, items: value));
        }
      case FailureResult<List<GradingAnswerItem>>(:final failure):
        emit(GradingError(_failureMessage(failure)));
    }
  }

  void _onItemSelected(
    GradingItemSelected event,
    Emitter<GradingState> emit,
  ) {
    final current = state;
    if (current is! GradingLoaded) return;
    if (event.index < 0 || event.index >= current.items.length) return;
    emit(current.copyWith(currentIndex: event.index, clearFeedback: true));
  }

  Future<void> _onGradeSaved(
    GradingGradeSaved event,
    Emitter<GradingState> emit,
  ) async {
    final current = state;
    if (current is! GradingLoaded) return;

    emit(current.copyWith(isSaving: true, clearFeedback: true));

    final result = await _repository.saveGrade(
      attemptId: event.attemptId,
      questionId: event.questionId,
      awardedHundredths: event.awardedHundredths,
      comment: event.comment,
      reason: event.reason,
    );

    switch (result) {
      case Success<void>():
        final updated = current.items.map((item) {
          if (item.attemptId == event.attemptId &&
              item.questionId == event.questionId) {
            return item.copyWith(
              awardedHundredths: event.awardedHundredths,
              comment: event.comment,
            );
          }
          return item;
        }).toList();
        emit(
          current.copyWith(
            items: updated,
            isSaving: false,
            actionMessage: 'Note enregistrée',
          ),
        );
      case FailureResult<void>(:final failure):
        // Garde la saisie en cours pour permettre de réessayer (docs/07-ux.md).
        emit(
          current.copyWith(
            isSaving: false,
            actionError: _failureMessage(failure),
          ),
        );
    }
  }

  Future<void> _onRevisionsRequested(
    GradingRevisionsRequested event,
    Emitter<GradingState> emit,
  ) async {
    final current = state;
    if (current is! GradingLoaded) return;

    final result = await _repository.getRevisions(event.attemptId);
    switch (result) {
      case Success<List<GradeRevision>>(:final value):
        emit(current.copyWith(revisions: value, clearFeedback: true));
      case FailureResult<List<GradeRevision>>(:final failure):
        emit(current.copyWith(actionError: _failureMessage(failure)));
    }
  }

  Future<void> _onDeliberateRequested(
    GradingDeliberateRequested event,
    Emitter<GradingState> emit,
  ) async {
    final current = state;
    if (current is! GradingLoaded) return;

    emit(current.copyWith(isSaving: true, clearFeedback: true));
    final result = await _repository.deliberateQuiz(event.quizId);
    switch (result) {
      case Success<void>():
        emit(
          current.copyWith(
            isSaving: false,
            isDeliberated: true,
            actionMessage: 'Délibération enregistrée',
          ),
        );
      case FailureResult<void>(:final failure):
        emit(
          current.copyWith(
            isSaving: false,
            actionError: _failureMessage(failure),
          ),
        );
    }
  }

  Future<void> _onReleaseRequested(
    GradingReleaseRequested event,
    Emitter<GradingState> emit,
  ) async {
    final current = state;
    if (current is! GradingLoaded) return;

    emit(current.copyWith(isSaving: true, clearFeedback: true));
    final result = await _repository.releaseQuiz(
      event.quizId,
      appealDeadline: event.appealDeadline,
      appealAnswersAt: event.appealAnswersAt,
    );
    switch (result) {
      case Success<void>():
        emit(
          current.copyWith(
            isSaving: false,
            isReleased: true,
            actionMessage: 'Résultats publiés',
          ),
        );
      case FailureResult<void>(:final failure):
        emit(
          current.copyWith(
            isSaving: false,
            actionError: _failureMessage(failure),
          ),
        );
    }
  }
}
