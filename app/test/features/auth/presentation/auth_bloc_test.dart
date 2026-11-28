import 'package:evalio/core/error/result.dart';
import 'package:evalio/core/error/failure.dart';
import 'package:evalio/features/auth/data/datasources/auth_local_data_source.dart';
import 'package:evalio/features/auth/domain/entities/user.dart';
import 'package:evalio/features/auth/domain/repositories/auth_repository.dart';
import 'package:evalio/features/auth/presentation/bloc/auth_bloc.dart';
import 'package:evalio/features/auth/presentation/bloc/auth_event.dart';
import 'package:evalio/features/auth/presentation/bloc/auth_state.dart';
import 'package:bloc_test/bloc_test.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';

class MockRepo extends Mock implements AuthRepository {}

class MockLocal extends Mock implements AuthLocalDataSource {}

void main() {
  late MockRepo repo;
  late MockLocal local;

  setUp(() {
    repo = MockRepo();
    local = MockLocal();
  });

  const user = User(
    id: 'u1',
    email: 'a@b.com',
    firstName: 'Jean',
    lastName: 'Dupont',
    role: UserRole.student,
  );

  blocTest<AuthBloc, AuthState>(
    'AuthStarted sans token → Unauthenticated',
    build: () {
      when(() => local.readAccessToken()).thenAnswer((_) async => null);
      return AuthBloc(repository: repo, local: local);
    },
    act: (bloc) => bloc.add(const AuthStarted()),
    expect: () => const [AuthLoading(), Unauthenticated()],
  );

  blocTest<AuthBloc, AuthState>(
    'AuthStarted avec token valide → Authenticated',
    build: () {
      when(() => local.readAccessToken()).thenAnswer((_) async => 'tok');
      when(() => repo.currentUser()).thenAnswer(
        (_) async => const Success<User>(user),
      );
      return AuthBloc(repository: repo, local: local);
    },
    act: (bloc) => bloc.add(const AuthStarted()),
    expect: () => [const AuthLoading(), const Authenticated(user)],
  );

  blocTest<AuthBloc, AuthState>(
    'AuthStarted avec token invalide → Unauthenticated et clear',
    build: () {
      when(() => local.readAccessToken()).thenAnswer((_) async => 'tok');
      when(() => repo.currentUser()).thenAnswer(
        (_) async => const FailureResult<User>(
          UnauthorizedFailure(message: 'expired'),
        ),
      );
      when(() => local.clearAll()).thenAnswer((_) async {});
      return AuthBloc(repository: repo, local: local);
    },
    act: (bloc) => bloc.add(const AuthStarted()),
    expect: () => const [AuthLoading(), Unauthenticated()],
    verify: (_) {
      verify(() => local.clearAll()).called(1);
    },
  );

  blocTest<AuthBloc, AuthState>(
    'AuthLoggedIn → Authenticated',
    build: () => AuthBloc(repository: repo, local: local),
    act: (bloc) => bloc.add(const AuthLoggedIn(user)),
    expect: () => [const Authenticated(user)],
  );

  blocTest<AuthBloc, AuthState>(
    'AuthLoggedOut → Unauthenticated',
    build: () {
      when(() => repo.logout())
          .thenAnswer((_) async => const Success<void>(null));
      when(() => local.clearAll()).thenAnswer((_) async {});
      return AuthBloc(repository: repo, local: local);
    },
    act: (bloc) => bloc.add(const AuthLoggedOut()),
    expect: () => const [Unauthenticated()],
  );
}
