import '../../../../core/error/result.dart';
import '../entities/user.dart';

/// Contrat du dépôt d'authentification.
abstract class AuthRepository {
  /// Inscrit un nouvel utilisateur et persiste la session.
  Future<Result<User>> register({
    required String email,
    required String password,
    required String firstName,
    required String lastName,
    String? studentId,
  });

  /// Connecte un utilisateur et persiste la session.
  Future<Result<User>> login({
    required String email,
    required String password,
  });

  /// Déconnecte l'utilisateur courant et efface la session locale.
  Future<Result<void>> logout();

  /// Récupère l'utilisateur courant depuis l'API (token requis).
  Future<Result<User>> currentUser();

  /// Rafraîchit le token d'accès à partir du refresh token.
  Future<Result<void>> refreshToken();
}
