import 'package:dio/dio.dart';

import '../../../../core/error/failure.dart';
import '../../../../core/network/api_endpoints.dart';
import '../../../../core/network/dio_client.dart';
import '../models/course_dto.dart';
import '../models/paginated_courses_dto.dart';

/// Source de données distante pour les cours (wrapper autour de Dio).
class CourseRemoteDataSource {
  Future<Dio> get _dio => DioClient.instance;

  Map<String, dynamic> _asMap(dynamic data) {
    if (data is Map<String, dynamic>) return data;
    if (data is Map) return Map<String, dynamic>.from(data);
    return <String, dynamic>{};
  }

  Map<String, dynamic> _unwrap(dynamic data) {
    final map = _asMap(data);
    if (map['data'] is Map) {
      return Map<String, dynamic>.from(map['data'] as Map);
    }
    return map;
  }

  ApiException _toApiException(Object error) {
    if (error is DioException) {
      final err = error.error;
      if (err is ApiException) return err;
      return ApiException(DioClient.mapError(error));
    }
    return ApiException(ServerFailure(message: error.toString()));
  }

  Future<PaginatedCoursesDto> getCourses({
    int page = 1,
    int limit = 20,
    String? search,
  }) async {
    try {
      final response = await (await _dio).get(
        ApiEndpoints.courses,
        queryParameters: {
          'page': page,
          'limit': limit,
          if (search != null && search.isNotEmpty) 'search': search,
        },
      );
      final data = response.data;
      final map = data is Map
          ? Map<String, dynamic>.from(data)
          : <String, dynamic>{'data': data};
      return PaginatedCoursesDto.fromJson(map);
    } catch (e) {
      throw _toApiException(e);
    }
  }

  Future<CourseDto> getCourse(String id) async {
    try {
      final response = await (await _dio).get(ApiEndpoints.course(id));
      final inner = _unwrap(response.data);
      final courseMap =
          inner.containsKey('title') ||
              inner.containsKey('_id') ||
              inner.containsKey('id')
          ? inner
          : _asMap(inner['data']);
      return CourseDto.fromJson(courseMap);
    } catch (e) {
      throw _toApiException(e);
    }
  }

  Future<void> joinCourse(String joinCode) async {
    try {
      await (await _dio).post(
        ApiEndpoints.enrollments,
        data: {'joinCode': joinCode},
      );
    } catch (e) {
      throw _toApiException(e);
    }
  }

  Future<dynamic> getCourseQuizzes(String id) async {
    try {
      final response = await (await _dio).get(ApiEndpoints.courseQuizzes(id));
      return response.data;
    } catch (e) {
      throw _toApiException(e);
    }
  }
}
