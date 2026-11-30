import 'package:equatable/equatable.dart';

import '../../domain/entities/live_session.dart';

/// Événements du BLoC live (ST-17 à ST-20).
sealed class LiveEvent extends Equatable {
  const LiveEvent();

  @override
  List<Object?> get props => const [];
}

/// Demande à rejoindre une session live à partir d'un code PIN.
final class LiveJoinRequested extends LiveEvent {
  const LiveJoinRequested(this.pin);

  final String pin;

  @override
  List<Object?> get props => [pin];
}

/// Soumet la réponse sélectionnée pour la question active.
final class LiveAnswerSubmitted extends LiveEvent {
  const LiveAnswerSubmitted(this.optionIndex);

  final int optionIndex;

  @override
  List<Object?> get props => [optionIndex];
}

/// État de session reçu sur le socket (`session:state`).
final class LiveSessionStateReceived extends LiveEvent {
  const LiveSessionStateReceived(this.payload);

  final Map<String, dynamic> payload;

  @override
  List<Object?> get props => [payload];
}

/// Nouvelle question ouverte par l'enseignant (`question:open`).
final class LiveQuestionOpened extends LiveEvent {
  const LiveQuestionOpened(this.question);

  final LiveQuestion question;

  @override
  List<Object?> get props => [question];
}

/// Clôture d'une question avec correction et répartition (`question:closed`).
final class LiveQuestionClosed extends LiveEvent {
  const LiveQuestionClosed(this.review);

  final LiveReviewData review;

  @override
  List<Object?> get props => [review];
}

/// Mise à jour du classement (`leaderboard:update`).
final class LiveLeaderboardUpdated extends LiveEvent {
  const LiveLeaderboardUpdated(this.leaderboard);

  final LiveLeaderboardData leaderboard;

  @override
  List<Object?> get props => [leaderboard];
}

/// Erreur émise par le serveur sur le socket (`error`).
final class LiveErrorReceived extends LiveEvent {
  const LiveErrorReceived(this.message);

  final String message;

  @override
  List<Object?> get props => [message];
}

/// Déconnexion volontaire de la session live.
final class LiveDisconnected extends LiveEvent {
  const LiveDisconnected();
}
