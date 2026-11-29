import 'package:equatable/equatable.dart';

/// Cours d'un enseignant, éventuellement archivé.
///
/// [code] et [description] sont optionnels selon le contrat API.
class Course extends Equatable {
  final String id;
  final String title;
  final String? code;
  final String? description;
  final String teacherId;
  final String joinCode;
  final bool isArchived;
  final DateTime createdAt;

  const Course({
    required this.id,
    required this.title,
    this.code,
    this.description,
    required this.teacherId,
    required this.joinCode,
    this.isArchived = false,
    required this.createdAt,
  });

  @override
  List<Object?> get props => [
        id,
        title,
        code,
        description,
        teacherId,
        joinCode,
        isArchived,
        createdAt,
      ];
}
