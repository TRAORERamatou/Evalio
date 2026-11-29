import '../../../../core/error/result.dart';
import '../entities/grading_item.dart';

/// Contrat du dépôt de notation, délibération et publication (T27).
abstract class GradingRepository {
  Future<Result<List<GradingAnswerItem>>> getGradingItems(String quizId);

  Future<Result<void>> saveGrade({
    required String attemptId,
    required String questionId,
    required int awardedHundredths,
    String? comment,
    String? reason,
  });

  Future<Result<List<GradeRevision>>> getRevisions(String attemptId);

  Future<Result<void>> deliberateQuiz(String quizId);

  Future<Result<void>> releaseQuiz(
    String quizId, {
    DateTime? appealDeadline,
    DateTime? appealAnswersAt,
  });
}
