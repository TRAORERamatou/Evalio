import '../../../../core/error/failure.dart';
import '../../../../core/network/dio_client.dart';
import '../../domain/entities/live_session.dart';
import '../../domain/repositories/live_repository.dart';
import '../datasources/live_remote_data_source.dart';

/// Implémentation du dépôt des sessions live REST.
class LiveRepositoryImpl implements LiveRepository {
  LiveRepositoryImpl({required LiveRemoteDataSource remote}) : _remote = remote;

  final LiveRemoteDataSource _remote;

  @override
  Future<LiveSessionInfo> joinSession(String pin) async {
    try {
      return await _remote.joinSession(pin);
    } on ApiException {
      rethrow;
    } catch (e) {
      throw ApiException(ServerFailure(message: e.toString()));
    }
  }

  @override
  Future<LiveSessionInfo> getSession(String sessionId) async {
    try {
      return await _remote.getSession(sessionId);
    } on ApiException {
      rethrow;
    } catch (e) {
      throw ApiException(ServerFailure(message: e.toString()));
    }
  }
}
