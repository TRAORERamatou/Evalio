import 'package:equatable/equatable.dart';

/// Entité Quiz (domain) — sans dépendance Dio.
class Quiz extends Equatable {
  final String id;
  final String courseId;
  final String title;
  final String? instructions;
  final String status;
  final int? durationSec;

  const Quiz({
    required this.id,
    required this.courseId,
    required this.title,
    this.instructions,
    required this.status,
    this.durationSec,
  });

  @override
  List<Object?> get props => [
        id,
        courseId,
        title,
        instructions,
        status,
        durationSec,
      ];
}
