import 'package:equatable/equatable.dart';

import '../../../../core/error/failure.dart';
import '../../domain/entities/quiz.dart';

/// États du [QuizListCubit].
abstract class QuizListState extends Equatable {
  const QuizListState();

  @override
  List<Object?> get props => [];
}

class QuizListInitial extends QuizListState {
  const QuizListInitial();
}

class QuizListLoading extends QuizListState {
  const QuizListLoading();
}

class QuizListLoaded extends QuizListState {
  final List<Quiz> quizzes;
  const QuizListLoaded(this.quizzes);

  @override
  List<Object?> get props => [quizzes];
}

class QuizListFailure extends QuizListState {
  final Failure failure;
  const QuizListFailure(this.failure);

  @override
  List<Object?> get props => [failure];
}
