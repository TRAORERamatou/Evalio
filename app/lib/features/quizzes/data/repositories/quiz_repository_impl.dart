import '../../../../core/error/failure.dart';
import '../../../../core/network/dio_client.dart';
import '../../domain/entities/quiz.dart';
import '../../domain/repositories/quiz_repository.dart';
import '../datasources/quiz_remote_data_source.dart';

/// Implémentation du dépôt des quizzes.
class QuizRepositoryImpl implements QuizRepository {
  final QuizRemoteDataSource _remote;

  QuizRepositoryImpl({required QuizRemoteDataSource remote}) : _remote = remote;

  @override
  Future<List<Quiz>> getQuizzesByCourse(String courseId) async {
    try {
      final dtos = await _remote.getQuizzesByCourse(courseId);
      return dtos.map((dto) => dto.toEntity()).toList();
    } on ApiException {
      rethrow;
    } catch (e) {
      throw ApiException(ServerFailure(message: e.toString()));
    }
  }
}
