import 'package:dio/dio.dart';

import '../../../../core/error/failure.dart';
import '../../../../core/network/api_endpoints.dart';
import '../../../../core/network/dio_client.dart';
import '../models/auth_tokens_dto.dart';
import '../models/user_dto.dart';

/// Source de données distante pour l'authentification (wrapper autour de Dio).
class AuthRemoteDataSource {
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

  Future<AuthTokensDto> register({
    required String email,
    required String password,
    required String firstName,
    required String lastName,
    String? studentId,
  }) async {
    try {
      final response = await (await _dio).post(
        ApiEndpoints.register,
        data: {
          'email': email,
          'password': password,
          'firstName': firstName,
          'lastName': lastName,
          if (studentId != null && studentId.isNotEmpty) 'studentId': studentId,
        },
      );
      return AuthTokensDto.fromJson(_unwrap(response.data));
    } catch (e) {
      throw _toApiException(e);
    }
  }

  Future<AuthTokensDto> login({
    required String email,
    required String password,
  }) async {
    try {
      final response = await (await _dio).post(
        ApiEndpoints.login,
        data: {'email': email, 'password': password},
      );
      return AuthTokensDto.fromJson(_unwrap(response.data));
    } catch (e) {
      throw _toApiException(e);
    }
  }

  Future<AuthTokensDto> refresh(String refreshToken) async {
    try {
      final response = await (await _dio).post(
        ApiEndpoints.refresh,
        data: {'refreshToken': refreshToken},
      );
      return AuthTokensDto.fromJson(_unwrap(response.data));
    } catch (e) {
      throw _toApiException(e);
    }
  }

  Future<void> logout() async {
    try {
      await (await _dio).post(ApiEndpoints.logout);
    } catch (e) {
      if (e is DioException) {
        final err = e.error;
        if (err is ApiException && err.failure is UnauthorizedFailure) {
          return;
        }
      }
      // Ne pas bloquer la déconnexion locale sur une erreur réseau.
    }
  }

  Future<UserDto> me() async {
    try {
      final response = await (await _dio).get(ApiEndpoints.me);
      final data = _unwrap(response.data);
      final userMap = data['user'] is Map
          ? Map<String, dynamic>.from(data['user'] as Map)
          : data;
      return UserDto.fromJson(userMap);
    } catch (e) {
      throw _toApiException(e);
    }
  }
}
