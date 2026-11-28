import '../../domain/entities/user.dart';

/// DTO utilisateur mappé depuis/vers le JSON de l'API.
class UserDto {
  final String id;
  final String email;
  final String firstName;
  final String lastName;
  final String role;
  final String? studentId;
  final DateTime? createdAt;

  const UserDto({
    required this.id,
    required this.email,
    required this.firstName,
    required this.lastName,
    required this.role,
    this.studentId,
    this.createdAt,
  });

  /// Parse défensif : gère `firstName`/`lastName` ET un fallback `name`
  /// découpé en deux. Gère aussi `_id`/`id` et les valeurs nulles.
  factory UserDto.fromJson(Map<String, dynamic> json) {
    final id = (json['_id'] ?? json['id'])?.toString() ?? '';

    String firstName =
        (json['firstName'] ?? json['firstNames'] ?? '').toString();
    String lastName = (json['lastName'] ?? '').toString();

    // Fallback : un champ `name` unique découpé en prénom/nom.
    if (firstName.isEmpty && lastName.isEmpty) {
      final name = (json['name'] ?? '').toString().trim();
      if (name.isNotEmpty) {
        final parts = name.split(RegExp(r'\s+'));
        if (parts.length == 1) {
          firstName = parts.first;
        } else {
          firstName = parts.first;
          lastName = parts.sublist(1).join(' ');
        }
      }
    }

    // Si seul firstName est présent, on le garde ; idem pour lastName.
    if (firstName.isEmpty && json['firstNames'] != null) {
      firstName = json['firstNames'].toString();
    }

    final email = (json['email'] ?? '').toString();
    final role = (json['role'] ?? 'student').toString();
    final studentId = json['studentId']?.toString();

    DateTime? createdAt;
    final rawCreated = json['createdAt'];
    if (rawCreated != null) {
      try {
        createdAt = DateTime.parse(rawCreated.toString());
      } catch (_) {
        createdAt = null;
      }
    }

    return UserDto(
      id: id,
      email: email,
      firstName: firstName,
      lastName: lastName,
      role: role,
      studentId: studentId,
      createdAt: createdAt,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        '_id': id,
        'email': email,
        'firstName': firstName,
        'lastName': lastName,
        'role': role,
        if (studentId != null) 'studentId': studentId,
        if (createdAt != null) 'createdAt': createdAt!.toIso8601String(),
      };

  User toEntity() {
    return User(
      id: id,
      email: email,
      firstName: firstName,
      lastName: lastName,
      role: _parseRole(role),
      studentId: studentId,
      createdAt: createdAt,
    );
  }

  static UserRole _parseRole(String raw) {
    switch (raw) {
      case 'teacher':
        return UserRole.teacher;
      case 'admin':
        return UserRole.admin;
      case 'super_admin':
      case 'superAdmin':
        return UserRole.superAdmin;
      default:
        return UserRole.student;
    }
  }
}
