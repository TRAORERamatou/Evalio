import '../../domain/entities/quiz.dart';

/// Contrat du dépôt des quizzes.
abstract class QuizRepository {
  Future<List<Quiz>> getQuizzesByCourse(String courseId);
}
