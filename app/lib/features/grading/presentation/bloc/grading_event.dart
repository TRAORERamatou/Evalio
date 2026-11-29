import 'package:equatable/equatable.dart';

sealed class GradingEvent extends Equatable {
  const GradingEvent();

  @override
  List<Object?> get props => [];
}

class GradingLoadRequested extends GradingEvent {
  final String quizId;
  const GradingLoadRequested(this.quizId);

  @override
  List<Object?> get props => [quizId];
}

class GradingItemSelected extends GradingEvent {
  final int index;
  const GradingItemSelected(this.index);

  @override
  List<Object?> get props => [index];
}

class GradingGradeSaved extends GradingEvent {
  final String attemptId;
  final String questionId;
  final int awardedHundredths;
  final String? comment;
  final String? reason;

  const GradingGradeSaved({
    required this.attemptId,
    required this.questionId,
    required this.awardedHundredths,
    this.comment,
    this.reason,
  });

  @override
  List<Object?> get props =>
      [attemptId, questionId, awardedHundredths, comment, reason];
}

class GradingRevisionsRequested extends GradingEvent {
  final String attemptId;
  const GradingRevisionsRequested(this.attemptId);

  @override
  List<Object?> get props => [attemptId];
}

class GradingDeliberateRequested extends GradingEvent {
  final String quizId;
  const GradingDeliberateRequested(this.quizId);

  @override
  List<Object?> get props => [quizId];
}

class GradingReleaseRequested extends GradingEvent {
  final String quizId;
  final DateTime? appealDeadline;
  final DateTime? appealAnswersAt;

  const GradingReleaseRequested(
    this.quizId, {
    this.appealDeadline,
    this.appealAnswersAt,
  });

  @override
  List<Object?> get props => [quizId, appealDeadline, appealAnswersAt];
}
