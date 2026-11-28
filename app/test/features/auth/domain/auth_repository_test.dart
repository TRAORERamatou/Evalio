import 'package:evalio/core/error/failure.dart';
import 'package:evalio/core/error/result.dart';
import 'package:evalio/core/network/dio_client.dart';
import 'package:evalio/features/auth/data/datasources/auth_local_data_source.dart';
import 'package:evalio/features/auth/data/datasources/auth_remote_data_source.dart';
import 'package:evalio/features/auth/data/models/auth_tokens_dto.dart';
import 'package:evalio/features/auth/data/models/user_dto.dart';
import 'package:evalio/features/auth/data/repositories/auth_repository_impl.dart';
import 'package:evalio/features/auth/domain/entities/user.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';

class MockRemote extends Mock implements AuthRemoteDataSource {}

class MockLocal extends Mock implements AuthLocalDataSource {}

void main() {
  late MockRemote remote;
  late MockLocal local;

  setUpAll(() {
    registerFallbackValue(const UserDto(
      id: '',
      email: '',
      firstName: '',
      lastName: '',
      role: 'student',
    ));
  });

  setUp(() {
    remote = MockRemote();
    local = MockLocal();
  });

  const userDto = UserDto(
    id: 'u1',
    email: 'a@b.com',
    firstName: 'Jean',
    lastName: 'Dupont',
    role: 'student',
  );

  group('AuthRepositoryImpl.login', () {
    test('succès persiste tokens + user', () async {
      when(() => remote.login(
            email: any(named: 'email'),
            password: any(named: 'password'),
          )).thenAnswer(
        (_) async =>
            const AuthTokensDto(accessToken: 'acc', refreshToken: 'ref'),
      );
      when(() => remote.me()).thenAnswer((_) async => userDto);
      when(() => local.saveTokens(any(), any())).thenAnswer((_) async {});
      when(() => local.saveUser(any())).thenAnswer((_) async {});

      final repo = AuthRepositoryImpl(remote: remote, local: local);
      final result = await repo.login(email: 'a@b.com', password: 'pwd');

      expect(result, isA<Success<User>>());
      expect((result as Success<User>).value.id, 'u1');
      verify(() => local.saveTokens('acc', 'ref')).called(1);
      verify(() => local.saveUser(any())).called(1);
    });

    test('échec propage la Failure', () async {
      when(() => remote.login(
            email: any(named: 'email'),
            password: any(named: 'password'),
          )).thenThrow(
        ApiException(const UnauthorizedFailure(message: 'bad creds')),
      );

      final repo = AuthRepositoryImpl(remote: remote, local: local);
      final result = await repo.login(email: 'a@b.com', password: 'pwd');

      expect(result, isA<FailureResult<User>>());
      final f = (result as FailureResult<User>).failure as Failure;
      expect(f, isA<UnauthorizedFailure>());
    });
  });

  group('AuthRepositoryImpl.register', () {
    test('succès', () async {
      when(() => remote.register(
            email: any(named: 'email'),
            password: any(named: 'password'),
            firstName: any(named: 'firstName'),
            lastName: any(named: 'lastName'),
            studentId: any(named: 'studentId'),
          )).thenAnswer(
        (_) async =>
            const AuthTokensDto(accessToken: 'acc2', refreshToken: 'ref2'),
      );
      when(() => remote.me()).thenAnswer((_) async => userDto);
      when(() => local.saveTokens(any(), any())).thenAnswer((_) async {});
      when(() => local.saveUser(any())).thenAnswer((_) async {});

      final repo = AuthRepositoryImpl(remote: remote, local: local);
      final result = await repo.register(
        email: 'a@b.com',
        password: 'pwd',
        firstName: 'Jean',
        lastName: 'Dupont',
      );

      expect(result, isA<Success<User>>());
      verify(() => local.saveTokens('acc2', 'ref2')).called(1);
    });
  });

  group('AuthRepositoryImpl.logout', () {
    test('efface le stockage local', () async {
      when(() => remote.logout()).thenAnswer((_) async {});
      when(() => local.clearAll()).thenAnswer((_) async {});

      final repo = AuthRepositoryImpl(remote: remote, local: local);
      final result = await repo.logout();

      expect(result, isA<Success<void>>());
      verify(() => local.clearAll()).called(1);
    });
  });

  group('AuthRepositoryImpl.currentUser', () {
    test('succès', () async {
      when(() => remote.me()).thenAnswer((_) async => userDto);
      when(() => local.saveUser(any())).thenAnswer((_) async {});

      final repo = AuthRepositoryImpl(remote: remote, local: local);
      final result = await repo.currentUser();

      expect(result, isA<Success<User>>());
      expect((result as Success<User>).value.email, 'a@b.com');
    });
  });
}
