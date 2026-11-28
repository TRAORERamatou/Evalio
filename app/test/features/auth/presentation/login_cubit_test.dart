import 'package:evalio/core/error/failure.dart';
import 'package:evalio/core/error/result.dart';
import 'package:evalio/features/auth/data/datasources/auth_local_data_source.dart';
import 'package:evalio/features/auth/domain/entities/user.dart';
import 'package:evalio/features/auth/domain/repositories/auth_repository.dart';
import 'package:evalio/features/auth/presentation/bloc/auth_bloc.dart';
import 'package:evalio/features/auth/presentation/cubit/login_cubit.dart';
import 'package:bloc_test/bloc_test.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';

class MockRepo extends Mock implements AuthRepository {}

class MockLocal extends Mock implements AuthLocalDataSource {}

void main() {
  late MockRepo repo;
  late AuthBloc authBloc;

  setUp(() {
    repo = MockRepo();
    authBloc = AuthBloc(
      repository: repo,
      local: MockLocal(),
    );
  });

  const user = User(
    id: 'u1',
    email: 'a@b.com',
    firstName: 'Jean',
    lastName: 'Dupont',
    role: UserRole.student,
  );

  blocTest<LoginCubit, LoginState>(
    'submit succès émet loading puis idle et notifie AuthBloc',
    build: () {
      when(() => repo.login(
            email: any(named: 'email'),
            password: any(named: 'password'),
          )).thenAnswer((_) async => const Success<User>(user));
      return LoginCubit(repository: repo, authBloc: authBloc);
    },
    act: (cubit) async {
      cubit.emailChanged('a@b.com');
      cubit.passwordChanged('pwd');
      await cubit.submit();
    },
    expect: () => [
      const LoginState(email: 'a@b.com'),
      const LoginState(email: 'a@b.com', password: 'pwd'),
      const LoginState(email: 'a@b.com', password: 'pwd', isSubmitting: true),
      const LoginState(email: 'a@b.com', password: 'pwd', isSubmitting: false),
    ],
  );

  blocTest<LoginCubit, LoginState>(
    'submit échec validation expose fieldErrors et message',
    build: () {
      when(() => repo.login(
            email: any(named: 'email'),
            password: any(named: 'password'),
          )).thenAnswer(
        (_) async => const FailureResult<User>(
          ValidationFailure(
            message: 'Champs invalides',
            fieldErrors: {
              'email': ['Email invalide'],
            },
          ),
        ),
      );
      return LoginCubit(repository: repo, authBloc: authBloc);
    },
    act: (cubit) async {
      cubit.emailChanged('bad');
      cubit.passwordChanged('pwd');
      await cubit.submit();
    },
    expect: () => [
      const LoginState(email: 'bad'),
      const LoginState(email: 'bad', password: 'pwd'),
      const LoginState(email: 'bad', password: 'pwd', isSubmitting: true),
      const LoginState(
        email: 'bad',
        password: 'pwd',
        isSubmitting: false,
        errorMessage: 'Champs invalides',
        fieldErrors: {
          'email': ['Email invalide'],
        },
      ),
    ],
  );
}
