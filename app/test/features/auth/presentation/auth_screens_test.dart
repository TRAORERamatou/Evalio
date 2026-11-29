import 'package:evalio/core/error/result.dart';
import 'package:evalio/features/auth/data/datasources/auth_local_data_source.dart';
import 'package:evalio/features/auth/domain/entities/user.dart';
import 'package:evalio/features/auth/domain/repositories/auth_repository.dart';
import 'package:evalio/features/auth/presentation/bloc/auth_bloc.dart';
import 'package:evalio/features/auth/presentation/bloc/auth_event.dart';
import 'package:evalio/features/auth/presentation/cubit/login_cubit.dart';
import 'package:evalio/features/auth/presentation/cubit/register_cubit.dart';
import 'package:evalio/features/auth/presentation/screens/login_screen.dart';
import 'package:evalio/features/auth/presentation/screens/profile_screen.dart';
import 'package:evalio/features/auth/presentation/screens/register_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';
import 'package:shared_preferences/shared_preferences.dart';

class MockAuthRepository extends Mock implements AuthRepository {}

class MockLocal extends Mock implements AuthLocalDataSource {}

void main() {
  late MockAuthRepository repo;
  late MockLocal local;
  late AuthBloc authBloc;
  late LoginCubit loginCubit;
  late RegisterCubit registerCubit;

  const user = User(
    id: 'u1',
    email: 'amina@example.org',
    firstName: 'Aminata',
    lastName: 'Sawadogo',
    role: UserRole.student,
  );

  setUp(() {
    SharedPreferences.setMockInitialValues(<String, Object>{});
    repo = MockAuthRepository();
    local = MockLocal();
    when(() => local.readAccessToken()).thenAnswer((_) async => null);
    authBloc = AuthBloc(repository: repo, local: local);
    loginCubit = LoginCubit(repository: repo, authBloc: authBloc);
    registerCubit = RegisterCubit(repository: repo, authBloc: authBloc);
  });

  tearDown(() async {
    await loginCubit.close();
    await registerCubit.close();
    await authBloc.close();
  });

  testWidgets('SH-02 login renders email/password and CTA', (tester) async {
    await tester.pumpWidget(MaterialApp(home: LoginScreen(cubit: loginCubit)));
    expect(find.text('Content de vous revoir'), findsOneWidget);
    expect(find.text('Se connecter'), findsOneWidget);
    expect(find.byType(TextField), findsNWidgets(2));
  });

  testWidgets('SH-03 register renders fields and CTA', (tester) async {
    await tester.pumpWidget(
      MaterialApp(home: RegisterScreen(cubit: registerCubit)),
    );
    expect(find.text('Créer mon compte'), findsOneWidget);
    expect(find.byType(TextField), findsNWidgets(5));
  });

  testWidgets('SH-05 profile shows authenticated user', (tester) async {
    authBloc.add(const AuthLoggedIn(user));
    await tester.pumpAndSettle();
    await tester.pumpWidget(
      BlocProvider<AuthBloc>.value(
        value: authBloc,
        child: const MaterialApp(home: ProfileScreen()),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Aminata Sawadogo'), findsOneWidget);
    expect(find.text('amina@example.org'), findsOneWidget);
    expect(find.text('Informations à compléter'), findsOneWidget);
    expect(find.text('5 informations manquantes'), findsOneWidget);
    expect(find.text('Compléter mon profil'), findsOneWidget);
    expect(find.byTooltip('Modifier le profil'), findsOneWidget);
    expect(find.text('Se déconnecter'), findsOneWidget);
  });

  testWidgets('login submit success calls repository', (tester) async {
    when(
      () => repo.login(
        email: any(named: 'email'),
        password: any(named: 'password'),
      ),
    ).thenAnswer((_) async => const Success<User>(user));
    await tester.pumpWidget(MaterialApp(home: LoginScreen(cubit: loginCubit)));
    await tester.enterText(find.byType(TextField).at(0), 'amina@example.org');
    await tester.enterText(find.byType(TextField).at(1), 'password123');
    await tester.tap(find.text('Se connecter'));
    await tester.pumpAndSettle();
    verify(
      () => repo.login(
        email: 'amina@example.org',
        password: 'password123',
      ),
    ).called(1);
  });
}
