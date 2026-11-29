import 'package:dio/dio.dart';

import '../../../../core/error/failure.dart';
import '../../../../core/network/api_endpoints.dart';
import '../../../../core/network/dio_client.dart';
import '../../domain/entities/attempt.dart';

/// Source de données distante des tentatives (wrapper Dio).
class AttemptRemoteDataSource {
  Future<Dio> get _dio => DioClient.instance;

  ApiException _toApiException(Object error) {
    if (error is DioException) {
      final err = error.error;
      if (err is ApiException) return err;
      return ApiException(DioClient.mapError(error));
    }
    return ApiException(ServerFailure(message: error.toString()));
  }

  Map<String, dynamic> _unwrap(dynamic data) {
    if (data is Map<String, dynamic>) {
      final inner = data['data'];
      if (inner is Map) return Map<String, dynamic>.from(inner);
      return data;
    }
    if (data is Map) return Map<String, dynamic>.from(data);
    return <String, dynamic>{};
  }

  List<AttemptQuestion> _parseQuestions(dynamic value) {
    if (value is! List) return const <AttemptQuestion>[];
    return value.whereType<Map>().map((question) {
      final options = question['options'];
      return AttemptQuestion(
        id: question['id']?.toString() ?? '',
        type: question['type']?.toString() ?? 'single',
        text: question['text']?.toString() ?? '',
        points:
            question['points'] is num ? (question['points'] as num).toInt() : 0,
        options: options is List
            ? options.whereType<Map>().map((option) {
                return AttemptQuestionOption(
                  id: option['id']?.toString() ?? '',
                  text: option['text']?.toString() ?? '',
                );
              }).toList()
            : const <AttemptQuestionOption>[],
      );
    }).toList();
  }

  Attempt _parse(Map<String, dynamic> json) => Attempt(
        id: (json['id'] ?? json['_id'])?.toString() ?? '',
        status: (json['status'] ?? 'in_progress').toString(),
        exitCount:
            json['exitCount'] is num ? (json['exitCount'] as num).toInt() : 0,
        questions: _parseQuestions(json['questions']),
      );

  Future<Attempt> startAttempt({
    required String quizId,
    required String courseId,
  }) async {
    try {
      final response = await (await _dio).post(
        ApiEndpoints.attempts,
        data: {'quizId': quizId, 'courseId': courseId},
      );
      return _parse(_unwrap(response.data));
    } catch (e) {
      throw _toApiException(e);
    }
  }

  Future<Attempt> saveAnswer({
    required String attemptId,
    String? questionId,
    List<String>? selectedOptionIds,
    String? text,
    int? clientSeq,
  }) async {
    try {
      final response = await (await _dio).post(
        ApiEndpoints.attemptAnswers(attemptId),
        data: {
          if (questionId != null) 'questionId': questionId,
          if (selectedOptionIds != null) 'selectedOptionIds': selectedOptionIds,
          if (text != null) 'text': text,
          if (clientSeq != null) 'clientSeq': clientSeq,
        },
      );
      return _parse(_unwrap(response.data));
    } catch (e) {
      throw _toApiException(e);
    }
  }

  /// Soumet la tentative (POST /attempts/:id/submit).
  Future<Attempt> submit(String attemptId) async {
    try {
      final response = await (await _dio).post(
        ApiEndpoints.attemptSubmit(attemptId),
      );
      return _parse(_unwrap(response.data));
    } catch (e) {
      throw _toApiException(e);
    }
  }
}
