import 'package:flutter_bloc/flutter_bloc.dart';

import 'question_nav_state.dart';

/// Navigation locale entre les questions d'une tentative.
///
/// L'API ne fournit pas encore la liste des questions : ce cubit garde
/// l'index courant et les réponses en mémoire. La persistance reste la
/// responsabilité de [AttemptCubit] (saveAnswer), appelé par les écrans.
class QuestionNavCubit extends Cubit<QuestionNavState> {
  QuestionNavCubit({
    int total = 20,
    int initialIndex = 1,
    Map<int, QuestionAnswer>? answers,
  })  : assert(total > 0, 'Le nombre de questions doit être positif'),
        super(
          QuestionNavState(
            total: total,
            currentIndex: initialIndex.clamp(1, total),
            answers: answers ?? const <int, QuestionAnswer>{},
          ),
        );

  /// Va à une question, en bornant l'index entre 1 et [total].
  void goTo(int index) {
    final target = index.clamp(1, state.total);
    if (target == state.currentIndex) return;
    emit(state.copyWith(currentIndex: target));
  }

  void next() => goTo(state.currentIndex + 1);

  void previous() => goTo(state.currentIndex - 1);

  /// Sélectionne une option pour une question (QCM).
  void selectOption(int index, String optionId) {
    _write(index, QuestionAnswer(selectedOptionId: optionId));
  }

  /// Met à jour la réponse écrite d'une question.
  void writeText(int index, String text) {
    final previous = state.answers[index];
    _write(
      index,
      QuestionAnswer(
        selectedOptionId: previous?.selectedOptionId,
        text: text,
        pending: true,
      ),
    );
  }

  /// Marque la réponse d'une question comme confirmée par l'API.
  void markSaved(int index) {
    final answer = state.answers[index];
    if (answer == null || !answer.pending) return;
    _write(index, answer.copyWith(pending: false));
  }

  /// Remet une réponse en attente après un échec de sauvegarde.
  void markPending(int index) {
    final answer = state.answers[index];
    if (answer == null || !answer.isAnswered) return;
    _write(index, answer.copyWith(pending: true));
  }

  void _write(int index, QuestionAnswer answer) {
    final updated = Map<int, QuestionAnswer>.from(state.answers)
      ..[index] = answer;
    emit(state.copyWith(answers: updated));
  }
}
