import 'package:evalio/features/auth/data/datasources/auth_local_data_source.dart';
import 'package:evalio/features/auth/data/datasources/profile_local_data_source.dart';
import 'package:evalio/features/auth/domain/entities/profile_details.dart';
import 'package:evalio/features/auth/domain/entities/user.dart';
import 'package:evalio/features/auth/domain/repositories/auth_repository.dart';
import 'package:evalio/features/auth/presentation/bloc/auth_bloc.dart';
import 'package:evalio/features/auth/presentation/bloc/auth_event.dart';
import 'package:evalio/features/auth/presentation/screens/edit_profile_screen.dart';
import 'package:evalio/features/auth/presentation/screens/profile_screen.dart';
import 'package:evalio/features/auth/presentation/widgets/profile_avatar.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';
import 'package:shared_preferences/shared_preferences.dart';

class MockAuthRepository extends Mock implements AuthRepository {}

class MockLocal extends Mock implements AuthLocalDataSource {}

void main() {
  late ProfileLocalDataSource source;
  late MockAuthRepository repo;
  late MockLocal local;
  late AuthBloc authBloc;

  const user = User(
    id: 'u1',
    email: 'amina@example.org',
    firstName: 'Aminata',
    lastName: 'Sawadogo',
    role: UserRole.student,
  );

  setUp(() async {
    SharedPreferences.setMockInitialValues(<String, Object>{});
    final prefs = await SharedPreferences.getInstance();
    source = ProfileLocalDataSource(preferences: prefs);
    repo = MockAuthRepository();
    local = MockLocal();
    when(() => local.readAccessToken()).thenAnswer((_) async => null);
    authBloc = AuthBloc(repository: repo, local: local);
  });

  tearDown(() async {
    await authBloc.close();
  });

  testWidgets('SH-05bis pré-remplit depuis le user et le stockage local',
      (tester) async {
    await source.save(const ProfileDetails(
      firstName: 'Aminata',
      lastName: 'Sawadogo',
      email: 'amina@example.org',
      studentId: 'ETU-2024-98A',
      school: 'BIT Koudougou',
      promotion: 'CS27',
      studyYear: 'Licence 2',
      phone: '+226 70 12 34 56',
    ));

    await tester.pumpWidget(
      MaterialApp(home: EditProfileScreen(user: user, dataSource: source)),
    );
    await tester.pumpAndSettle();

    final fields = find.byType(TextFormField);
    expect(fields, findsNWidgets(8));
    expect(
        tester.widget<TextFormField>(fields.at(0)).controller!.text, 'Aminata');
    expect(tester.widget<TextFormField>(fields.at(3)).controller!.text,
        'ETU-2024-98A');
    expect(tester.widget<TextFormField>(fields.at(4)).controller!.text,
        'BIT Koudougou');
    expect(tester.widget<TextFormField>(fields.at(7)).controller!.text,
        '+226 70 12 34 56');
    expect(
        find.text('Toutes les informations sont renseignées'), findsOneWidget);
    expect(find.text('À compléter'), findsNothing);
  });

  testWidgets('SH-05bis signale les champs manquants et lit AuthBloc',
      (tester) async {
    authBloc.add(const AuthLoggedIn(user));
    await tester.pumpWidget(
      BlocProvider<AuthBloc>.value(
        value: authBloc,
        child: const MaterialApp(home: EditProfileScreen()),
      ),
    );
    await tester.pumpAndSettle();

    final fields = find.byType(TextFormField);
    expect(
        tester.widget<TextFormField>(fields.at(0)).controller!.text, 'Aminata');
    expect(tester.widget<TextFormField>(fields.at(2)).controller!.text,
        'amina@example.org');
    // Matricule, établissement, promotion, année et téléphone sont vides.
    expect(find.text('5 informations manquantes'), findsOneWidget);
    expect(find.text('À compléter'), findsNWidgets(5));
  });

  testWidgets('SH-05bis refuse un e-mail invalide', (tester) async {
    tester.view.physicalSize = const Size(800, 1600);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(
      MaterialApp(home: EditProfileScreen(user: user, dataSource: source)),
    );
    await tester.pumpAndSettle();

    await tester.enterText(find.byType(TextFormField).at(2), 'pas-un-email');
    await tester.tap(find.text('Enregistrer'));
    await tester.pumpAndSettle();

    expect(find.text('E-mail invalide'), findsOneWidget);
    expect(find.text('Profil enregistré localement'), findsNothing);
    expect(await source.read(), isNull);
  });

  testWidgets('SH-05bis enregistre localement et confirme', (tester) async {
    tester.view.physicalSize = const Size(800, 1600);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(
      MaterialApp(home: EditProfileScreen(user: user, dataSource: source)),
    );
    await tester.pumpAndSettle();

    final fields = find.byType(TextFormField);
    await tester.enterText(fields.at(3), 'ETU-2026-01');
    await tester.enterText(fields.at(4), 'BIT Koudougou');
    await tester.enterText(fields.at(5), 'CS27');
    await tester.enterText(fields.at(6), 'Licence 2');
    await tester.enterText(fields.at(7), '+226 70 12 34 56');
    await tester.tap(find.text('Enregistrer'));
    await tester.pumpAndSettle();

    final saved = await source.read();
    expect(saved, isNotNull);
    expect(saved!.studentId, 'ETU-2026-01');
    expect(saved.school, 'BIT Koudougou');
    expect(saved.missingFields, isEmpty);
    expect(find.text('Profil enregistré localement'), findsOneWidget);
  });

  testWidgets('SH-05 le profil se rafraîchit après une sauvegarde',
      (tester) async {
    authBloc.add(const AuthLoggedIn(user));
    await tester.pumpWidget(
      BlocProvider<AuthBloc>.value(
        value: authBloc,
        child: MaterialApp(home: ProfileScreen(dataSource: source)),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('5 informations manquantes'), findsOneWidget);

    await source.save(const ProfileDetails(
      firstName: 'Aminata',
      lastName: 'Sawadogo',
      email: 'amina@example.org',
      studentId: 'ETU-2026-01',
      school: 'BIT Koudougou',
      promotion: 'CS27',
      studyYear: 'Licence 2',
      phone: '+226 70 12 34 56',
    ));
    await tester.pumpAndSettle();

    expect(find.text('BIT Koudougou'), findsOneWidget);
    expect(find.text('Informations à compléter'), findsNothing);
  });

  testWidgets('SH-05bis la photo de profil est saisie puis enregistrée',
      (tester) async {
    tester.view.physicalSize = const Size(800, 1600);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(
      MaterialApp(home: EditProfileScreen(user: user, dataSource: source)),
    );
    await tester.pumpAndSettle();

    final avatar = find.ancestor(
      of: find.byType(ProfileAvatar),
      matching: find.byType(InkWell),
    );
    expect(avatar, findsOneWidget);
    await tester.tap(avatar);
    await tester.pumpAndSettle();
    expect(find.text('Prendre une photo'), findsOneWidget);
    expect(find.text('Choisir dans la galerie'), findsOneWidget);
    expect(find.text('Saisir une URL ou un chemin'), findsOneWidget);
    expect(find.text('Supprimer la photo'), findsOneWidget);

    await tester.tap(find.text('Prendre une photo'));
    await tester.pumpAndSettle();
    expect(find.textContaining('seront disponibles'), findsOneWidget);
    await tester.tap(find.text('Compris'));
    await tester.pumpAndSettle();

    await tester.tap(avatar);
    await tester.pumpAndSettle();
    await tester.tap(find.text('Saisir une URL ou un chemin'));
    await tester.pumpAndSettle();
    await tester.enterText(
      find.descendant(
        of: find.byType(AlertDialog),
        matching: find.byType(TextField),
      ),
      'https://example.org/avatar.png',
    );
    await tester.tap(
      find.descendant(
        of: find.byType(AlertDialog),
        matching: find.text('Enregistrer'),
      ),
    );
    await tester.pumpAndSettle();

    await tester.tap(
      find.ancestor(
        of: find.text('Enregistrer'),
        matching: find.byWidgetPredicate(
          (w) => w is FilledButton || w is ElevatedButton,
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect((await source.read())!.photoUrl, 'https://example.org/avatar.png');
  });

  testWidgets('SH-05 affiche la photo enregistrée dans le profil',
      (tester) async {
    authBloc.add(const AuthLoggedIn(user));
    await source.save(
      const ProfileDetails(
        firstName: 'Aminata',
        lastName: 'Sawadogo',
        email: 'amina@example.org',
        photoUrl: 'https://example.org/avatar.png',
      ),
    );

    await tester.pumpWidget(
      BlocProvider<AuthBloc>.value(
        value: authBloc,
        child: MaterialApp(home: ProfileScreen(dataSource: source)),
      ),
    );
    await tester.pumpAndSettle();

    expect(
      tester.widget<ProfileAvatar>(find.byType(ProfileAvatar)).photoUrl,
      'https://example.org/avatar.png',
    );
  });
}
