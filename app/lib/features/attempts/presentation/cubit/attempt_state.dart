import 'package:equatable/equatable.dart';

import '../../../../core/error/failure.dart';
import '../../domain/entities/attempt.dart';

/// États du [AttemptCubit].
abstract class AttemptState extends Equatable {
  const AttemptState();

  @override
  List<Object?> get props => [];
}

class AttemptInitial extends AttemptState {
  const AttemptInitial();
}

class AttemptStarting extends AttemptState {
  const AttemptStarting();
}

class AttemptReady extends AttemptState {
  final Attempt attempt;
  const AttemptReady(this.attempt);

  @override
  List<Object?> get props => [attempt];
}

class AttemptSaving extends AttemptState {
  final Attempt attempt;
  const AttemptSaving(this.attempt);

  @override
  List<Object?> get props => [attempt];
}

class AttemptSaved extends AttemptState {
  final Attempt attempt;
  const AttemptSaved(this.attempt);

  @override
  List<Object?> get props => [attempt];
}

class AttemptSubmitted extends AttemptState {
  final Attempt attempt;
  const AttemptSubmitted(this.attempt);

  @override
  List<Object?> get props => [attempt];
}

class AttemptFailure extends AttemptState {
  final Failure failure;
  const AttemptFailure(this.failure);

  @override
  List<Object?> get props => [failure];
}
