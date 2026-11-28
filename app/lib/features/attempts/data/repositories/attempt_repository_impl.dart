import '../../../../core/error/failure.dart';
import '../../../../core/network/dio_client.dart';
import '../../domain/entities/attempt.dart';
import '../../domain/repositories/attempt_repository.dart';
import '../datasources/attempt_remote_data_source.dart';

/// Implémentation du dépôt des tentatives.
class AttemptRepositoryImpl implements AttemptRepository {
  final AttemptRemoteDataSource _remote;

  AttemptRepositoryImpl({required AttemptRemoteDataSource remote})
      : _remote = remote;

  @override
  Future<Attempt> startAttempt({
    required String quizId,
    required String courseId,
  }) async {
    try {
      return await _remote.startAttempt(quizId: quizId, courseId: courseId);
    } on ApiException {
      rethrow;
    } catch (e) {
      throw ApiException(ServerFailure(message: e.toString()));
    }
  }

  @override
  Future<Attempt> submit(String attemptId) async {
    try {
      return await _remote.submit(attemptId);
    } on ApiException {
      rethrow;
    } catch (e) {
      throw ApiException(ServerFailure(message: e.toString()));
    }
  }

  @override
  Future<Attempt> saveAnswer({
    required String attemptId,
    String? questionId,
    List<String>? selectedOptionIds,
    String? text,
    int? clientSeq,
  }) async {
    try {
      return await _remote.saveAnswer(
        attemptId: attemptId,
        questionId: questionId,
        selectedOptionIds: selectedOptionIds,
        text: text,
        clientSeq: clientSeq,
      );
    } on ApiException {
      rethrow;
    } catch (e) {
      throw ApiException(ServerFailure(message: e.toString()));
    }
  }
}
