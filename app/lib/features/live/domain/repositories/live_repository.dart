import '../entities/live_session.dart';

/// Contrat du dépôt pour les sessions live REST.
abstract class LiveRepository {
  /// Rejoint une session live à partir de son code PIN (`POST /live-sessions/join`).
  Future<LiveSessionInfo> joinSession(String pin);

  /// Récupère l'état courant d'une session live (`GET /live-sessions/:sessionId`).
  Future<LiveSessionInfo> getSession(String sessionId);
}
