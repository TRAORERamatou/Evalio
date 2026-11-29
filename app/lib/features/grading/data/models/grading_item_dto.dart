import '../../domain/entities/grading_item.dart';

class GradingAnswerItemDto {
  final String attemptId;
  final String studentName;
  final String questionId;
  final String questionLabel;
  final String answerText;
  final int maxPointsHundredths;
  final int? awardedHundredths;
  final String? comment;

  const GradingAnswerItemDto({
    required this.attemptId,
    required this.studentName,
    required this.questionId,
    required this.questionLabel,
    required this.answerText,
    required this.maxPointsHundredths,
    this.awardedHundredths,
    this.comment,
  });

  factory GradingAnswerItemDto.fromJson(
    Map<String, dynamic> attemptJson,
    Map<String, dynamic> answerJson,
  ) {
    final student = attemptJson['student'] is Map
        ? Map<String, dynamic>.from(attemptJson['student'] as Map)
        : <String, dynamic>{};
    final fullName = '${student['firstName'] ?? ''} ${student['lastName'] ?? ''}'.trim();
    final awardedRaw = answerJson['awarded'];

    return GradingAnswerItemDto(
      attemptId: (attemptJson['id'] ?? attemptJson['_id'] ?? '').toString(),
      studentName: fullName.isEmpty
          ? (attemptJson['studentName'] ?? 'Étudiant').toString()
          : fullName,
      questionId: (answerJson['questionId'] ?? '').toString(),
      questionLabel: (answerJson['questionLabel'] ?? answerJson['questionText'] ?? 'Question').toString(),
      answerText: (answerJson['text'] ?? '').toString(),
      maxPointsHundredths: (answerJson['maxPoints'] as num?)?.toInt() ?? 500,
      awardedHundredths: awardedRaw is num ? awardedRaw.toInt() : null,
      comment: answerJson['comment']?.toString(),
    );
  }

  GradingAnswerItem toEntity() {
    return GradingAnswerItem(
      attemptId: attemptId,
      studentName: studentName,
      questionId: questionId,
      questionLabel: questionLabel,
      answerText: answerText,
      maxPointsHundredths: maxPointsHundredths,
      awardedHundredths: awardedHundredths,
      comment: comment,
    );
  }
}

class GradeRevisionDto {
  final String id;
  final String attemptId;
  final String? questionId;
  final int oldValueHundredths;
  final int newValueHundredths;
  final String reason;
  final DateTime createdAt;

  const GradeRevisionDto({
    required this.id,
    required this.attemptId,
    this.questionId,
    required this.oldValueHundredths,
    required this.newValueHundredths,
    required this.reason,
    required this.createdAt,
  });

  factory GradeRevisionDto.fromJson(Map<String, dynamic> json) {
    return GradeRevisionDto(
      id: (json['id'] ?? json['_id'] ?? '').toString(),
      attemptId: (json['attemptId'] ?? '').toString(),
      questionId: json['questionId']?.toString(),
      oldValueHundredths: (json['oldValue'] as num?)?.toInt() ?? 0,
      newValueHundredths: (json['newValue'] as num?)?.toInt() ?? 0,
      reason: (json['reason'] ?? '').toString(),
      createdAt: DateTime.tryParse((json['createdAt'] ?? '').toString()) ??
          DateTime.fromMillisecondsSinceEpoch(0, isUtc: true),
    );
  }

  GradeRevision toEntity() {
    return GradeRevision(
      id: id,
      attemptId: attemptId,
      questionId: questionId,
      oldValueHundredths: oldValueHundredths,
      newValueHundredths: newValueHundredths,
      reason: reason,
      createdAt: createdAt,
    );
  }
}
