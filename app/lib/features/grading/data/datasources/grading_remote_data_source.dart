import 'package:dio/dio.dart';

import '../../../../core/error/failure.dart';
import '../../../../core/network/api_endpoints.dart';
import '../../../../core/network/dio_client.dart';
import '../models/grading_item_dto.dart';

class GradingRemoteDataSource {
  Future<Dio> get _dio => DioClient.instance;

  ApiException _toApiException(Object error) {
    if (error is DioException) {
      final err = error.error;
      if (err is ApiException) return err;
      return ApiException(DioClient.mapError(error));
    }
    return ApiException(ServerFailure(message: error.toString()));
  }

  Future<List<GradingAnswerItemDto>> getGradingItems(String quizId) async {
    try {
      final response = await (await _dio).get(ApiEndpoints.quizAttempts(quizId));
      final body = response.data is Map
          ? Map<String, dynamic>.from(response.data as Map)
          : <String, dynamic>{};
      final rawList = body['data'] is List ? body['data'] as List : const [];
      final items = <GradingAnswerItemDto>[];
      for (final rawAttempt in rawList) {
        if (rawAttempt is! Map) continue;
        final attemptMap = Map<String, dynamic>.from(rawAttempt);
        final answers = attemptMap['answers'] is List
            ? attemptMap['answers'] as List
            : const [];
        for (final rawAnswer in answers) {
          if (rawAnswer is! Map) continue;
          final answerMap = Map<String, dynamic>.from(rawAnswer);
          if (answerMap['text'] != null) {
            items.add(GradingAnswerItemDto.fromJson(attemptMap, answerMap));
          }
        }
      }
      return items;
    } catch (e) {
      throw _toApiException(e);
    }
  }

  Future<void> saveGrade({
    required String attemptId,
    required String questionId,
    required int awardedHundredths,
    String? comment,
    String? reason,
  }) async {
    try {
      await (await _dio).patch(
        ApiEndpoints.gradeAnswer(attemptId, questionId),
        data: {
          'awarded': awardedHundredths,
          if (comment != null && comment.isNotEmpty) 'comment': comment,
          if (reason != null && reason.isNotEmpty) 'reason': reason,
        },
      );
    } catch (e) {
      throw _toApiException(e);
    }
  }

  Future<List<GradeRevisionDto>> getRevisions(String attemptId) async {
    try {
      final response =
          await (await _dio).get(ApiEndpoints.attemptRevisions(attemptId));
      final body = response.data is Map
          ? Map<String, dynamic>.from(response.data as Map)
          : <String, dynamic>{};
      final rawList = body['data'] is List ? body['data'] as List : const [];
      return rawList
          .whereType<Map>()
          .map((e) => GradeRevisionDto.fromJson(Map<String, dynamic>.from(e)))
          .toList();
    } catch (e) {
      throw _toApiException(e);
    }
  }

  Future<void> deliberateQuiz(String quizId) async {
    try {
      await (await _dio).post(ApiEndpoints.deliberateQuiz(quizId));
    } catch (e) {
      throw _toApiException(e);
    }
  }

  Future<void> releaseQuiz(
    String quizId, {
    DateTime? appealDeadline,
    DateTime? appealAnswersAt,
  }) async {
    try {
      await (await _dio).post(
        ApiEndpoints.releaseQuiz(quizId),
        data: {
          if (appealDeadline != null)
            'appealDeadline': appealDeadline.toUtc().toIso8601String(),
          if (appealAnswersAt != null)
            'appealAnswersAt': appealAnswersAt.toUtc().toIso8601String(),
        },
      );
    } catch (e) {
      throw _toApiException(e);
    }
  }
}
