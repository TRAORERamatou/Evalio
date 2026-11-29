import 'dart:convert';

import '../../domain/entities/course.dart';

/// DTO d'un cours mappé depuis/vers le JSON de l'API.
class CourseDto {
  final String id;
  final String title;
  final String? code;
  final String? description;
  final String teacherId;
  final String joinCode;
  final bool isArchived;
  final DateTime createdAt;

  const CourseDto({
    required this.id,
    required this.title,
    this.code,
    this.description,
    required this.teacherId,
    required this.joinCode,
    this.isArchived = false,
    required this.createdAt,
  });

  /// Parse défensif : gère `_id`/`id`, champs optionnels et valeurs nulles.
  factory CourseDto.fromJson(Map<String, dynamic> json) {
    final id = (json['_id'] ?? json['id'])?.toString() ?? '';

    final title = (json['title'] ?? json['name'] ?? '').toString();

    final code = json['code']?.toString();
    final description = json['description']?.toString();

    final teacherId = (json['teacherId'] ??
                json['teacher'] ??
                json['ownerId'] ??
                json['createdBy'])
            ?.toString() ??
        '';

    final joinCode = (json['joinCode'] ?? json['join_code'] ?? '').toString();

    bool isArchived = false;
    final rawArchived = json['isArchived'] ?? json['archived'];
    if (rawArchived is bool) {
      isArchived = rawArchived;
    } else if (rawArchived != null) {
      isArchived = rawArchived.toString().toLowerCase() == 'true';
    }

    DateTime createdAt;
    final rawCreated = json['createdAt'] ?? json['created_at'];
    if (rawCreated != null) {
      createdAt = DateTime.tryParse(rawCreated.toString()) ??
          DateTime.fromMillisecondsSinceEpoch(0);
    } else {
      createdAt = DateTime.fromMillisecondsSinceEpoch(0);
    }

    return CourseDto(
      id: id,
      title: title,
      code: code,
      description: description,
      teacherId: teacherId,
      joinCode: joinCode,
      isArchived: isArchived,
      createdAt: createdAt,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        '_id': id,
        'title': title,
        if (code != null) 'code': code,
        if (description != null) 'description': description,
        'teacherId': teacherId,
        'joinCode': joinCode,
        'isArchived': isArchived,
        'createdAt': createdAt.toIso8601String(),
      };

  Course toEntity() {
    return Course(
      id: id,
      title: title,
      code: code,
      description: description,
      teacherId: teacherId,
      joinCode: joinCode,
      isArchived: isArchived,
      createdAt: createdAt,
    );
  }

  /// Sérialisation JSON de la liste complète (utile pour le cache).
  static String encodeList(List<CourseDto> items) =>
      jsonEncode(items.map((e) => e.toJson()).toList());
}
