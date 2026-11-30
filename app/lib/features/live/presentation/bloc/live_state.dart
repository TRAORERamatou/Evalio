import 'package:equatable/equatable.dart';

import '../../../../core/error/failure.dart';
import '../../domain/entities/live_session.dart';

/// États du BLoC live (ST-17 à ST-20).
sealed class LiveState extends Equatable {
  const LiveState();

  @override
  List<Object?> get props => const [];
}

final class LiveInitial extends LiveState {
  const LiveInitial();
}

final class LiveJoining extends LiveState {
  const LiveJoining();
}

/// Étudiant connecté à la session, en attente de la prochaine question.
final class LiveWaiting extends LiveState {
  const LiveWaiting(this.session);

  final LiveSessionInfo session;

  @override
  List<Object?> get props => [session];
}

/// Une question est active à l'écran (ST-18).
final class LiveQuestionActive extends LiveState {
  const LiveQuestionActive({
    required this.session,
    required this.question,
    this.selectedIndex,
    this.isSubmitting = false,
    this.submitted = false,
  });

  final LiveSessionInfo session;
  final LiveQuestion question;
  final int? selectedIndex;
  final bool isSubmitting;
  final bool submitted;

  LiveQuestionActive copyWith({
    LiveSessionInfo? session,
    LiveQuestion? question,
    int? selectedIndex,
    bool? isSubmitting,
    bool? submitted,
  }) {
    return LiveQuestionActive(
      session: session ?? this.session,
      question: question ?? this.question,
      selectedIndex: selectedIndex ?? this.selectedIndex,
      isSubmitting: isSubmitting ?? this.isSubmitting,
      submitted: submitted ?? this.submitted,
    );
  }

  @override
  List<Object?> get props => [
        session,
        question,
        selectedIndex,
        isSubmitting,
        submitted,
      ];
}

/// Correction et distribution affichées après clôture (ST-19).
final class LiveQuestionResult extends LiveState {
  const LiveQuestionResult({
    required this.session,
    required this.review,
  });

  final LiveSessionInfo session;
  final LiveReviewData review;

  @override
  List<Object?> get props => [session, review];
}

/// Classement affiché pendant ou en fin de session (ST-20).
final class LiveLeaderboardState extends LiveState {
  const LiveLeaderboardState({
    required this.session,
    required this.leaderboard,
    this.ended = false,
  });

  final LiveSessionInfo session;
  final LiveLeaderboardData leaderboard;
  final bool ended;

  @override
  List<Object?> get props => [session, leaderboard, ended];
}

/// Échec lors de l'adhésion ou erreur temps réel.
final class LiveError extends LiveState {
  const LiveError(this.failure);

  final Failure failure;

  @override
  List<Object?> get props => [failure];
}
