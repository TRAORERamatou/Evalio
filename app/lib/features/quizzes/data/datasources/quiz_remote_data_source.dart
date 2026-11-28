import 'package:dio/dio.dart';

import '../../../../core/error/failure.dart';
import '../../../../core/network/api_endpoints.dart';
import '../../../../core/network/dio_client.dart';
import '../models/quiz_dto.dart';

/// Source de données distante des quizzes (wrapper Dio).
class QuizRemoteDataSource {
  Future<Dio> get _dio => DioClient.instance;

  ApiException _toApiException(Object error) {
    if (error is DioException) {
      final err = error.error;
      if (err is ApiException) return err;
      return ApiException(DioClient.mapError(error));
    }
    return ApiException(ServerFailure(message: error.toString()));
  }

  /// Récupère les quizzes d'un cours (GET /courses/:id/quizzes).
  Future<List<QuizDto>> getQuizzesByCourse(String courseId) async {
    try {
      final response = await (await _dio).get(
        ApiEndpoints.courseQuizzes(courseId),
      );
      final data = response.data;
      final List<dynamic> raw = data is Map
          ? (data['data'] is List ? data['data'] as List<dynamic> : <dynamic>[])
          : (data is List ? data : <dynamic>[]);
      return raw
          .whereType<Map>()
          .map((e) => QuizDto.fromJson(Map<String, dynamic>.from(e)))
          .toList();
    } catch (e) {
      throw _toApiException(e);
    }
  }
}
