import 'package:equatable/equatable.dart';

/// Rôle d'un utilisateur selon le contrat API (docs/06-api-contract §1).
enum UserRole {
  student,
  teacher,
  admin,
  superAdmin,
}

/// Utilisateur authentifié de l'application.
class User extends Equatable {
  final String id;
  final String email;
  final String firstName;
  final String lastName;
  final UserRole role;
  final String? studentId;
  final DateTime? createdAt;

  const User({
    required this.id,
    required this.email,
    required this.firstName,
    required this.lastName,
    required this.role,
    this.studentId,
    this.createdAt,
  });

  String get fullName => '$firstName $lastName'.trim();

  @override
  List<Object?> get props =>
      [id, email, firstName, lastName, role, studentId, createdAt];
}
