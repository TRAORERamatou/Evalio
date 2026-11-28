import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/error/failure.dart';
import '../../../../core/error/result.dart';
import '../../domain/repositories/course_repository.dart';
import 'join_course_state.dart';

/// Cubit gérant l'inscription à un cours via un code.
class JoinCourseCubit extends Cubit<JoinCourseState> {
  final CourseRepository _repository;
  final void Function()? _onJoined;

  JoinCourseCubit({
    required CourseRepository repository,
    void Function()? onJoined,
  }) : _repository = repository,
       _onJoined = onJoined,
       super(const JoinCourseInitial());

  Future<void> join(String code) async {
    emit(const JoinCourseSubmitting());
    final result = await _repository.joinCourse(code);
    if (result is Success<void>) {
      emit(const Joined());
      _onJoined?.call();
    } else {
      final raw = (result as FailureResult<dynamic>).failure;
      final failure = raw is Failure
          ? raw
          : ServerFailure(message: raw.toString());
      emit(JoinCourseFailure(failure));
    }
  }

  /// Alias pour compatibilité.
  Future<void> joinCourse(String code) => join(code);
}
