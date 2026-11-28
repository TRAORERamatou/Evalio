import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/error/failure.dart';
import '../../../../core/network/dio_client.dart';
import '../../domain/repositories/quiz_repository.dart';
import 'quiz_list_state.dart';

/// Cubit de la liste des quizzes d'un cours.
class QuizListCubit extends Cubit<QuizListState> {
  final QuizRepository _repository;

  QuizListCubit({required QuizRepository repository})
      : _repository = repository,
        super(const QuizListInitial());

  Future<void> load(String courseId) async {
    emit(const QuizListLoading());
    try {
      final quizzes = await _repository.getQuizzesByCourse(courseId);
      emit(QuizListLoaded(quizzes));
    } on ApiException catch (e) {
      emit(QuizListFailure(e.failure));
    } catch (e) {
      emit(QuizListFailure(ServerFailure(message: e.toString())));
    }
  }
}
