import '../../../../core/error/failure.dart';
import '../../../../core/error/result.dart';
import '../../domain/entities/user.dart';
import '../../domain/repositories/auth_repository.dart';
import '../../../../core/network/dio_client.dart';
import '../datasources/auth_local_data_source.dart';
import '../datasources/auth_remote_data_source.dart';

/// Implémentation concrète du dépôt d'authentification.
class AuthRepositoryImpl implements AuthRepository {
  final AuthRemoteDataSource _remote;
  final AuthLocalDataSource _local;

  AuthRepositoryImpl({
    required AuthRemoteDataSource remote,
    required AuthLocalDataSource local,
  })  : _remote = remote,
        _local = local;

  @override
  Future<Result<User>> register({
    required String email,
    required String password,
    required String firstName,
    required String lastName,
    String? studentId,
  }) async {
    try {
      final tokens = await _remote.register(
        email: email,
        password: password,
        firstName: firstName,
        lastName: lastName,
        studentId: studentId,
      );
      await _local.saveTokens(tokens.accessToken, tokens.refreshToken);
      final userDto = await _remote.me();
      await _local.saveUser(userDto);
      return Success<User>(userDto.toEntity());
    } on ApiException catch (e) {
      return FailureResult<User>(e.failure);
    } catch (e) {
      return FailureResult<User>(
        ServerFailure(message: e.toString()),
      );
    }
  }

  @override
  Future<Result<User>> login({
    required String email,
    required String password,
  }) async {
    try {
      final tokens = await _remote.login(email: email, password: password);
      await _local.saveTokens(tokens.accessToken, tokens.refreshToken);
      final userDto = await _remote.me();
      await _local.saveUser(userDto);
      return Success<User>(userDto.toEntity());
    } on ApiException catch (e) {
      return FailureResult<User>(e.failure);
    } catch (e) {
      return FailureResult<User>(
        ServerFailure(message: e.toString()),
      );
    }
  }

  @override
  Future<Result<void>> logout() async {
    try {
      await _remote.logout();
    } on ApiException catch (_) {
      // On ignore : on efface quand même la session locale.
    } catch (_) {
      // Idem.
    }
    await _local.clearAll();
    return const Success<void>(null);
  }

  @override
  Future<Result<User>> currentUser() async {
    try {
      final userDto = await _remote.me();
      await _local.saveUser(userDto);
      return Success<User>(userDto.toEntity());
    } on ApiException catch (e) {
      return FailureResult<User>(e.failure);
    } catch (e) {
      return FailureResult<User>(
        ServerFailure(message: e.toString()),
      );
    }
  }

  @override
  Future<Result<void>> refreshToken() async {
    try {
      final refresh = await _local.readRefreshToken();
      if (refresh == null || refresh.isEmpty) {
        return const FailureResult<void>(
          UnauthorizedFailure(message: 'Aucun refresh token'),
        );
      }
      final tokens = await _remote.refresh(refresh);
      await _local.saveTokens(tokens.accessToken, tokens.refreshToken);
      return const Success<void>(null);
    } on ApiException catch (e) {
      return FailureResult<void>(e.failure);
    } catch (e) {
      return FailureResult<void>(
        ServerFailure(message: e.toString()),
      );
    }
  }
}
