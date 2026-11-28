import 'package:equatable/equatable.dart';
import '../../domain/entities/user.dart';

/// États de l'[AuthBloc].
abstract class AuthState extends Equatable {
  const AuthState();

  @override
  List<Object?> get props => [];
}

/// État initial avant toute vérification.
class AuthInitial extends AuthState {
  const AuthInitial();
}

/// Vérification de session en cours.
class AuthLoading extends AuthState {
  const AuthLoading();
}

/// Utilisateur authentifié.
class Authenticated extends AuthState {
  final User user;
  const Authenticated(this.user);

  @override
  List<Object?> get props => [user];
}

/// Aucune session valide.
class Unauthenticated extends AuthState {
  const Unauthenticated();
}
