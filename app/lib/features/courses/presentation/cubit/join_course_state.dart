import 'package:equatable/equatable.dart';

import '../../../../core/error/failure.dart';

/// États du [JoinCourseCubit].
abstract class JoinCourseState extends Equatable {
  const JoinCourseState();

  @override
  List<Object?> get props => [];
}

/// État initial.
class JoinCourseInitial extends JoinCourseState {
  const JoinCourseInitial();
}

/// Soumission en cours.
class JoinCourseSubmitting extends JoinCourseState {
  const JoinCourseSubmitting();
}

/// Inscription réussie.
class Joined extends JoinCourseState {
  const Joined();
}

/// Échec de l'inscription.
class JoinCourseFailure extends JoinCourseState {
  final Failure failure;

  const JoinCourseFailure(this.failure);

  @override
  List<Object?> get props => [failure];
}

// Alias pour compatibilité avec d'éventuels tests.
class JoinCourseLoading extends JoinCourseSubmitting {
  const JoinCourseLoading();
}

class JoinCourseSuccess extends Joined {
  const JoinCourseSuccess();
}

class JoinCourseError extends JoinCourseFailure {
  const JoinCourseError(super.failure);
}
