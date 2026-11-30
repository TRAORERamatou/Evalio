import 'package:dio/dio.dart';

import '../../../../core/error/failure.dart';
import '../../../../core/network/api_endpoints.dart';
import '../../../../core/network/dio_client.dart';
import '../../domain/entities/live_session.dart';
import '../models/live_session_dto.dart';

/// Source de données REST pour rejoindre et consulter une session live.
class LiveRemoteDataSource {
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

  /// Rejoint une session live via `POST /live-sessions/join`.
  Future<LiveSessionInfo> joinSession(String pin) async {
    try {
      final response = await (await _dio).post(
        ApiEndpoints.joinLiveSession,
        data: <String, dynamic>{'pin': pin},
      );
      return LiveSessionDto.sessionFromJson(_unwrap(response.data));
    } catch (e) {
      throw _toApiException(e);
    }
  }

  /// Récupère l'état d'une session live via `GET /live-sessions/:sessionId`.
  Future<LiveSessionInfo> getSession(String sessionId) async {
    try {
      final response = await (await _dio).get(
        ApiEndpoints.liveSession(sessionId),
      );
      return LiveSessionDto.sessionFromJson(_unwrap(response.data));
    } catch (e) {
      throw _toApiException(e);
    }
  }
}
