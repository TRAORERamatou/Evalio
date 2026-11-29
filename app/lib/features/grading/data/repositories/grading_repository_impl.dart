import '../../../../core/error/failure.dart';
import '../../../../core/error/result.dart';
import '../../../../core/network/dio_client.dart';
import '../../domain/entities/grading_item.dart';
import '../../domain/repositories/grading_repository.dart';
import '../datasources/grading_remote_data_source.dart';

class GradingRepositoryImpl implements GradingRepository {
  final GradingRemoteDataSource _remote;

  GradingRepositoryImpl({required GradingRemoteDataSource remote})
      : _remote = remote;

  @override
  Future<Result<List<GradingAnswerItem>>> getGradingItems(String quizId) async {
    try {
      final dtos = await _remote.getGradingItems(quizId);
      return Success<List<GradingAnswerItem>>(
        dtos.map((e) => e.toEntity()).toList(),
      );
    } on ApiException catch (e) {
      return FailureResult<List<GradingAnswerItem>>(e.failure);
    } catch (e) {
      return FailureResult<List<GradingAnswerItem>>(
        ServerFailure(message: e.toString()),
      );
    }
  }

  @override
  Future<Result<void>> saveGrade({
    required String attemptId,
    required String questionId,
    required int awardedHundredths,
    String? comment,
    String? reason,
  }) async {
    try {
      await _remote.saveGrade(
        attemptId: attemptId,
        questionId: questionId,
        awardedHundredths: awardedHundredths,
        comment: comment,
        reason: reason,
      );
      return const Success<void>(null);
    } on ApiException catch (e) {
      return FailureResult<void>(e.failure);
    } catch (e) {
      return FailureResult<void>(ServerFailure(message: e.toString()));
    }
  }

  @override
  Future<Result<List<GradeRevision>>> getRevisions(String attemptId) async {
    try {
      final dtos = await _remote.getRevisions(attemptId);
      return Success<List<GradeRevision>>(
        dtos.map((e) => e.toEntity()).toList(),
      );
    } on ApiException catch (e) {
      return FailureResult<List<GradeRevision>>(e.failure);
    } catch (e) {
      return FailureResult<List<GradeRevision>>(
        ServerFailure(message: e.toString()),
      );
    }
  }

  @override
  Future<Result<void>> deliberateQuiz(String quizId) async {
    try {
      await _remote.deliberateQuiz(quizId);
      return const Success<void>(null);
    } on ApiException catch (e) {
      return FailureResult<void>(e.failure);
    } catch (e) {
      return FailureResult<void>(ServerFailure(message: e.toString()));
    }
  }

  @override
  Future<Result<void>> releaseQuiz(
    String quizId, {
    DateTime? appealDeadline,
    DateTime? appealAnswersAt,
  }) async {
    try {
      await _remote.releaseQuiz(
        quizId,
        appealDeadline: appealDeadline,
        appealAnswersAt: appealAnswersAt,
      );
      return const Success<void>(null);
    } on ApiException catch (e) {
      return FailureResult<void>(e.failure);
    } catch (e) {
      return FailureResult<void>(ServerFailure(message: e.toString()));
    }
  }
}
