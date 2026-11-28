import '../../domain/entities/attempt.dart';

/// Contrat du dépôt des tentatives.
abstract class AttemptRepository {
  /// Démarre une tentative pour un quiz d'un cours.
  Future<Attempt> startAttempt({
    required String quizId,
    required String courseId,
  });

  /// Sauvegarde une réponse (optimiste).
  /// Soumet la tentative.
  Future<Attempt> submit(String attemptId);

  Future<Attempt> saveAnswer({
    required String attemptId,
    String? questionId,
    List<String>? selectedOptionIds,
    String? text,
    int? clientSeq,
  });
}
