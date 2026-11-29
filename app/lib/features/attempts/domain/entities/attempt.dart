import 'package:equatable/equatable.dart';

/// Option d'une question fournie par l'API au démarrage de la tentative.
class AttemptQuestionOption extends Equatable {
  const AttemptQuestionOption({required this.id, required this.text});

  final String id;
  final String text;

  @override
  List<Object?> get props => [id, text];
}

/// Question sans correction, fournie au étudiant par `POST /attempts`.
class AttemptQuestion extends Equatable {
  const AttemptQuestion({
    required this.id,
    required this.type,
    required this.text,
    this.points = 0,
    this.options = const <AttemptQuestionOption>[],
  });

  final String id;
  final String type;
  final String text;
  final int points;
  final List<AttemptQuestionOption> options;

  @override
  List<Object?> get props => [id, type, text, points, options];
}

/// Entité Attempt (domain).
class Attempt extends Equatable {
  final String id;
  final String status;
  final int exitCount;

  /// Questions de la tentative, sans réponses correctes.
  final List<AttemptQuestion> questions;

  const Attempt({
    required this.id,
    required this.status,
    this.exitCount = 0,
    this.questions = const <AttemptQuestion>[],
  });

  AttemptQuestion? questionAt(int index) {
    if (index < 1 || index > questions.length) return null;
    return questions[index - 1];
  }

  @override
  List<Object?> get props => [id, status, exitCount, questions];
}
