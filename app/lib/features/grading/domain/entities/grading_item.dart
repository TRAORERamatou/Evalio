import 'package:equatable/equatable.dart';

/// Élément de copie à corriger (réponse d'un étudiant à une question écrite).
class GradingAnswerItem extends Equatable {
  final String attemptId;
  final String studentName;
  final String questionId;
  final String questionLabel;
  final String answerText;
  final int maxPointsHundredths;
  final int? awardedHundredths;
  final String? comment;

  const GradingAnswerItem({
    required this.attemptId,
    required this.studentName,
    required this.questionId,
    required this.questionLabel,
    required this.answerText,
    required this.maxPointsHundredths,
    this.awardedHundredths,
    this.comment,
  });

  bool get isGraded => awardedHundredths != null;

  GradingAnswerItem copyWith({
    int? awardedHundredths,
    String? comment,
  }) {
    return GradingAnswerItem(
      attemptId: attemptId,
      studentName: studentName,
      questionId: questionId,
      questionLabel: questionLabel,
      answerText: answerText,
      maxPointsHundredths: maxPointsHundredths,
      awardedHundredths: awardedHundredths ?? this.awardedHundredths,
      comment: comment ?? this.comment,
    );
  }

  @override
  List<Object?> get props => [
        attemptId,
        studentName,
        questionId,
        questionLabel,
        answerText,
        maxPointsHundredths,
        awardedHundredths,
        comment,
      ];
}

/// Historique immuable d'une modification de note (centièmes).
class GradeRevision extends Equatable {
  final String id;
  final String attemptId;
  final String? questionId;
  final int oldValueHundredths;
  final int newValueHundredths;
  final String reason;
  final DateTime createdAt;

  const GradeRevision({
    required this.id,
    required this.attemptId,
    this.questionId,
    required this.oldValueHundredths,
    required this.newValueHundredths,
    required this.reason,
    required this.createdAt,
  });

  @override
  List<Object?> get props => [
        id,
        attemptId,
        questionId,
        oldValueHundredths,
        newValueHundredths,
        reason,
        createdAt,
      ];
}
