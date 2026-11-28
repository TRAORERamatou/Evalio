import '../../domain/entities/quiz.dart';

/// DTO d'un quiz renvoyé par l'API.
class QuizDto {
  final String id;
  final String courseId;
  final String title;
  final String? instructions;
  final String status;
  final int? durationSec;

  const QuizDto({
    required this.id,
    required this.courseId,
    required this.title,
    this.instructions,
    required this.status,
    this.durationSec,
  });

  factory QuizDto.fromJson(Map<String, dynamic> json) {
    return QuizDto(
      id: (json['_id'] ?? json['id'])?.toString() ?? '',
      courseId: (json['courseId'] ?? json['course_id'])?.toString() ?? '',
      title: (json['title'] ?? '').toString(),
      instructions: json['instructions']?.toString(),
      status: (json['status'] ?? 'draft').toString(),
      durationSec: json['durationSec'] is num
          ? (json['durationSec'] as num).toInt()
          : int.tryParse(json['durationSec']?.toString() ?? ''),
    );
  }

  Quiz toEntity() => Quiz(
        id: id,
        courseId: courseId,
        title: title,
        instructions: instructions,
        status: status,
        durationSec: durationSec,
      );
}
