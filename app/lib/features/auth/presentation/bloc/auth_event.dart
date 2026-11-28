import 'package:equatable/equatable.dart';
import '../../domain/entities/user.dart';

/// Événements de l'[AuthBloc].
abstract class AuthEvent extends Equatable {
  const AuthEvent();

  @override
  List<Object?> get props => [];
}

/// Démarrage de l'application : lecture des tokens et vérification de session.
class AuthStarted extends AuthEvent {
  const AuthStarted();
}

/// L'utilisateur vient de se connecter avec succès.
class AuthLoggedIn extends AuthEvent {
  final User user;
  const AuthLoggedIn(this.user);

  @override
  List<Object?> get props => [user];
}

/// L'utilisateur demande la déconnexion.
class AuthLoggedOut extends AuthEvent {
  const AuthLoggedOut();
}
