import 'package:equatable/equatable.dart';

/// Réponse conservée en mémoire pour une question pendant la tentative.
///
/// [pending] indique que la réponse n'a pas encore été confirmée par l'API :
/// c'est cet état qui alimente le badge « 1 en attente » de ST-07.
class QuestionAnswer extends Equatable {
  const QuestionAnswer({
    this.selectedOptionId,
    this.text = '',
    this.pending = true,
  });

  final String? selectedOptionId;
  final String text;
  final bool pending;

  /// Une question est considérée comme répondue dès qu'une option est
  /// choisie ou que du texte a été saisi.
  bool get isAnswered =>
      (selectedOptionId != null && selectedOptionId!.isNotEmpty) ||
      text.trim().isNotEmpty;

  QuestionAnswer copyWith({
    String? selectedOptionId,
    String? text,
    bool? pending,
  }) {
    return QuestionAnswer(
      selectedOptionId: selectedOptionId ?? this.selectedOptionId,
      text: text ?? this.text,
      pending: pending ?? this.pending,
    );
  }

  @override
  List<Object?> get props => [selectedOptionId, text, pending];
}

/// État du parcours de questions (index courant + réponses en mémoire).
class QuestionNavState extends Equatable {
  const QuestionNavState({
    required this.total,
    required this.currentIndex,
    this.answers = const <int, QuestionAnswer>{},
  });

  final int total;
  final int currentIndex;
  final Map<int, QuestionAnswer> answers;

  QuestionNavState copyWith({
    int? total,
    int? currentIndex,
    Map<int, QuestionAnswer>? answers,
  }) {
    return QuestionNavState(
      total: total ?? this.total,
      currentIndex: currentIndex ?? this.currentIndex,
      answers: answers ?? this.answers,
    );
  }

  QuestionAnswer? answerOf(int index) => answers[index];

  bool isAnswered(int index) => answers[index]?.isAnswered ?? false;

  bool isPending(int index) =>
      answers[index]?.isAnswered == true && answers[index]!.pending;

  /// Nombre de questions auxquelles une réponse a été donnée.
  int get answeredCount =>
      answers.values.where((answer) => answer.isAnswered).length;

  /// Nombre de réponses non encore confirmées par l'API.
  int get pendingCount => answers.values
      .where((answer) => answer.isAnswered && answer.pending)
      .length;

  @override
  List<Object?> get props => [total, currentIndex, answers];
}
