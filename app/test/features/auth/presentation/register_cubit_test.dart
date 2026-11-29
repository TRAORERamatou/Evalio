import 'package:bloc_test/bloc_test.dart';
import 'package:evalio/core/error/failure.dart';
import 'package:evalio/core/error/result.dart';
import 'package:evalio/features/auth/data/datasources/auth_local_data_source.dart';
import 'package:evalio/features/auth/domain/entities/user.dart';
import 'package:evalio/features/auth/domain/repositories/auth_repository.dart';
import 'package:evalio/features/auth/presentation/bloc/auth_bloc.dart';
import 'package:evalio/features/auth/presentation/cubit/register_cubit.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';

class MockAuthRepo extends Mock implements AuthRepository {}

class MockAuthLocal extends Mock implements AuthLocalDataSource {}

void main() {
  late MockAuthRepo repo;
  late AuthBloc authBloc;

  setUp(() {
    repo = MockAuthRepo();
    authBloc = AuthBloc(
      repository: repo,
      local: MockAuthLocal(),
    );
  });

  tearDown(() async {
    await authBloc.close();
  });

  const user = User(
    id: 'u1',
    email: 'amina@evalio.test',
    firstName: 'Amina',
    lastName: 'Ouedraogo',
    role: UserRole.student,
    studentId: 'STU-01',
  );

  blocTest<RegisterCubit, RegisterState>(
    'submit succès émet isSubmitting true puis false et connecte AuthBloc',
    build: () {
      when(() => repo.register(
            email: any(named: 'email'),
            password: any(named: 'password'),
            firstName: any(named: 'firstName'),
            lastName: any(named: 'lastName'),
            studentId: any(named: 'studentId'),
          )).thenAnswer((_) async => const Success<User>(user));
      return RegisterCubit(repository: repo, authBloc: authBloc);
    },
    act: (cubit) async {
      cubit.firstNameChanged('Amina');
      cubit.lastNameChanged('Ouedraogo');
      cubit.emailChanged('amina@evalio.test');
      cubit.passwordChanged('Password123!');
      cubit.studentIdChanged('STU-01');
      await cubit.submit();
    },
    expect: () => [
      const RegisterState(firstName: 'Amina'),
      const RegisterState(firstName: 'Amina', lastName: 'Ouedraogo'),
      const RegisterState(
        firstName: 'Amina',
        lastName: 'Ouedraogo',
        email: 'amina@evalio.test',
      ),
      const RegisterState(
        firstName: 'Amina',
        lastName: 'Ouedraogo',
        email: 'amina@evalio.test',
        password: 'Password123!',
      ),
      const RegisterState(
        firstName: 'Amina',
        lastName: 'Ouedraogo',
        email: 'amina@evalio.test',
        password: 'Password123!',
        studentId: 'STU-01',
      ),
      const RegisterState(
        firstName: 'Amina',
        lastName: 'Ouedraogo',
        email: 'amina@evalio.test',
        password: 'Password123!',
        studentId: 'STU-01',
        isSubmitting: true,
      ),
      const RegisterState(
        firstName: 'Amina',
        lastName: 'Ouedraogo',
        email: 'amina@evalio.test',
        password: 'Password123!',
        studentId: 'STU-01',
        isSubmitting: false,
      ),
    ],
  );

  blocTest<RegisterCubit, RegisterState>(
    'submit échec ValidationFailure expose fieldErrors et errorMessage',
    build: () {
      when(() => repo.register(
            email: any(named: 'email'),
            password: any(named: 'password'),
            firstName: any(named: 'firstName'),
            lastName: any(named: 'lastName'),
            studentId: any(named: 'studentId'),
          )).thenAnswer(
        (_) async => const FailureResult<User>(
          ValidationFailure(
            message: 'Données invalides',
            fieldErrors: {
              'password': ['10 caractères minimum'],
            },
          ),
        ),
      );
      return RegisterCubit(repository: repo, authBloc: authBloc);
    },
    act: (cubit) async {
      cubit.emailChanged('amina@evalio.test');
      await cubit.submit();
    },
    expect: () => [
      const RegisterState(email: 'amina@evalio.test'),
      const RegisterState(email: 'amina@evalio.test', isSubmitting: true),
      const RegisterState(
        email: 'amina@evalio.test',
        isSubmitting: false,
        errorMessage: 'Données invalides',
        fieldErrors: {
          'password': ['10 caractères minimum'],
        },
      ),
    ],
  );

  blocTest<RegisterCubit, RegisterState>(
    'submit échec ServerFailure expose errorMessage sans fieldErrors',
    build: () {
      when(() => repo.register(
            email: any(named: 'email'),
            password: any(named: 'password'),
            firstName: any(named: 'firstName'),
            lastName: any(named: 'lastName'),
            studentId: any(named: 'studentId'),
          )).thenAnswer(
        (_) async => const FailureResult<User>(
          ServerFailure(message: 'Conflit email'),
        ),
      );
      return RegisterCubit(repository: repo, authBloc: authBloc);
    },
    act: (cubit) => cubit.submit(),
    expect: () => [
      const RegisterState(isSubmitting: true),
      const RegisterState(
        isSubmitting: false,
        errorMessage: 'Conflit email',
      ),
    ],
  );
}
