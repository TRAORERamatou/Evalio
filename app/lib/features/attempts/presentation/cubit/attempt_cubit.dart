import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/error/failure.dart';
import '../../../../core/network/dio_client.dart';
import '../../domain/entities/attempt.dart';
import '../../domain/repositories/attempt_repository.dart';
import 'attempt_state.dart';

/// Cubit d'une tentative : démarrage, sauvegarde optimiste et soumission locale.
class AttemptCubit extends Cubit<AttemptState> {
  final AttemptRepository _repository;

  AttemptCubit({required AttemptRepository repository})
      : _repository = repository,
        super(const AttemptInitial());

  Future<void> start({required String quizId, required String courseId}) async {
    emit(const AttemptStarting());
    try {
      final attempt = await _repository.startAttempt(
        quizId: quizId,
        courseId: courseId,
      );
      emit(AttemptReady(attempt));
    } on ApiException catch (e) {
      emit(AttemptFailure(e.failure));
    } catch (e) {
      emit(AttemptFailure(ServerFailure(message: e.toString())));
    }
  }

  Future<void> saveAnswer({
    required String attemptId,
    String? questionId,
    List<String>? selectedOptionIds,
    String? text,
    int clientSeq = 1,
  }) async {
    final current = state;
    Attempt? attempt;
    if (current is AttemptReady) attempt = current.attempt;
    if (current is AttemptSaved) attempt = current.attempt;
    if (attempt == null) return;

    emit(AttemptSaving(attempt));
    try {
      final updated = await _repository.saveAnswer(
        attemptId: attemptId,
        questionId: questionId,
        selectedOptionIds: selectedOptionIds,
        text: text,
        clientSeq: clientSeq,
      );
      emit(AttemptSaved(updated));
    } on ApiException catch (e) {
      emit(AttemptFailure(e.failure));
    } catch (e) {
      emit(AttemptFailure(ServerFailure(message: e.toString())));
    }
  }

  /// Soumet la tentative via l'API.
  Future<void> submit() async {
    Attempt? attempt;
    if (state is AttemptReady) attempt = (state as AttemptReady).attempt;
    if (state is AttemptSaved) attempt = (state as AttemptSaved).attempt;
    if (attempt == null) return;
    try {
      final submitted = await _repository.submit(attempt.id);
      emit(AttemptSubmitted(submitted));
    } on ApiException catch (e) {
      emit(AttemptFailure(e.failure));
    } catch (e) {
      emit(AttemptFailure(ServerFailure(message: e.toString())));
    }
  }
}
