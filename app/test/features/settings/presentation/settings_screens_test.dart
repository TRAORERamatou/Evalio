import 'package:evalio/core/error/result.dart';
import 'package:evalio/features/auth/data/datasources/auth_local_data_source.dart';
import 'package:evalio/features/auth/domain/repositories/auth_repository.dart';
import 'package:evalio/features/auth/presentation/bloc/auth_bloc.dart';
import 'package:evalio/features/auth/presentation/bloc/auth_state.dart';
import 'package:evalio/features/settings/data/datasources/app_preferences_data_source.dart';
import 'package:evalio/features/settings/domain/entities/app_preferences.dart';
import 'package:evalio/features/settings/domain/entities/history_event.dart';
import 'package:evalio/features/settings/presentation/screens/about_screen.dart';
import 'package:evalio/features/settings/presentation/screens/delete_account_screen.dart';
import 'package:evalio/features/settings/presentation/screens/history_screen.dart';
import 'package:evalio/features/settings/presentation/screens/legal_screen.dart';
import 'package:evalio/features/settings/presentation/screens/preferences_screen.dart';
import 'package:evalio/features/settings/presentation/screens/settings_routes.dart';
import 'package:evalio/features/settings/presentation/screens/settings_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';
import 'package:shared_preferences/shared_preferences.dart';

class MockAuthRepository extends Mock implements AuthRepository {}

class MockLocal extends Mock implements AuthLocalDataSource {}

void main() {
  late AppPreferencesDataSource source;
  late SharedPreferences prefs;

  setUp(() async {
    SharedPreferences.setMockInitialValues(<String, Object>{});
    prefs = await SharedPreferences.getInstance();
    source = AppPreferencesDataSource(preferences: prefs);
  });

  testWidgets('Paramètres affiche les sections et transmet les destinations',
      (tester) async {
    tester.view.physicalSize = const Size(800, 1600);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final paths = <String>[];
    await tester.pumpWidget(
      MaterialApp(
        home: SettingsScreen(
          preferencesDataSource: source,
          onNavigate: paths.add,
        ),
      ),
    );
    await tester.pumpAndSettle();

    for (final label in [
      'PRÉFÉRENCES',
      'Historique',
      'À propos',
      'Conditions générales d\'utilisation',
      'Politique de confidentialité',
      'Supprimer mon compte',
      'Se déconnecter',
    ]) {
      expect(find.text(label), findsWidgets, reason: 'Section $label absente');
    }

    await tester.tap(find.text('Historique'));
    await tester.tap(find.text('À propos'));
    await tester.tap(find.text('Conditions générales d\'utilisation'));
    await tester.tap(find.text('Politique de confidentialité'));
    await tester.tap(find.text('Supprimer mon compte').last);
    await tester.pumpAndSettle();

    expect(paths, [
      SettingsRoutes.history,
      SettingsRoutes.about,
      SettingsRoutes.terms,
      SettingsRoutes.privacy,
      SettingsRoutes.deleteAccount,
    ]);
  });

  testWidgets('Préférences persiste le thème et les notifications',
      (tester) async {
    await tester.pumpWidget(
      MaterialApp(home: PreferencesScreen(preferencesDataSource: source)),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.text('Sombre'));
    await tester.pumpAndSettle();
    var stored = await source.read();
    expect(stored.theme, AppThemeChoice.dark);
    expect(AppPreferencesDataSource.themeMode.value, ThemeMode.dark);

    await tester.tap(find.byType(SwitchListTile));
    await tester.pumpAndSettle();
    stored = await source.read();
    expect(stored.notificationsEnabled, isFalse);
    expect(find.text('Notifications désactivées'), findsNothing);

    await tester.pumpWidget(
      MaterialApp(home: SettingsScreen(preferencesDataSource: source)),
    );
    await tester.pumpAndSettle();
    expect(find.textContaining('Notifications désactivées'), findsOneWidget);
    expect(find.textContaining('Thème sombre'), findsOneWidget);
  });

  testWidgets('Préférences conserve Français et explique la langue',
      (tester) async {
    await tester.pumpWidget(
      MaterialApp(home: PreferencesScreen(preferencesDataSource: source)),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.text('Langue affichée'));
    await tester.pumpAndSettle();
    expect(find.text('Langue de l\'application'), findsOneWidget);
    expect(find.text('Français'), findsWidgets);
    expect(
      find.textContaining('autres langues'),
      findsOneWidget,
    );
    expect((await source.read()).language, 'Français');
  });

  testWidgets('Historique affiche les événements, filtre et état vide',
      (tester) async {
    await tester.pumpWidget(const MaterialApp(home: HistoryScreen()));
    await tester.pumpAndSettle();

    expect(find.text('Connexion réussie'), findsOneWidget);
    expect(find.text('Devoir remis'), findsWidgets);
    expect(find.text('Note publiée'), findsOneWidget);
    expect(find.text('Réclamation déposée'), findsOneWidget);

    await tester.tap(find.text('Notes'));
    await tester.pumpAndSettle();
    expect(find.text('Note publiée'), findsOneWidget);
    expect(find.text('Connexion réussie'), findsNothing);

    await tester.pumpWidget(
      const MaterialApp(home: HistoryScreen(events: <HistoryEvent>[])),
    );
    await tester.pumpAndSettle();
    expect(find.text('Aucun événement'), findsOneWidget);
  });

  testWidgets('À propos affiche la version et l\'établissement',
      (tester) async {
    await tester.pumpWidget(const MaterialApp(home: AboutScreen()));
    await tester.pumpAndSettle();

    expect(find.text('Version'), findsOneWidget);
    expect(find.text('0.1.0'), findsOneWidget);
    expect(find.text('Evalio Académique'), findsWidgets);
    expect(find.text('BIT Koudougou'), findsOneWidget);
  });

  testWidgets('CGU et confidentialité affichent un texte académique',
      (tester) async {
    await tester.pumpWidget(const MaterialApp(home: TermsScreen()));
    await tester.pumpAndSettle();
    expect(find.text(TermsScreen.title), findsOneWidget);
    expect(find.text('1. Public concerné'), findsOneWidget);
    expect(find.textContaining('stockage local'), findsNothing);

    await tester.pumpWidget(const MaterialApp(home: PrivacyPolicyScreen()));
    await tester.pumpAndSettle();
    expect(find.text(PrivacyPolicyScreen.title), findsOneWidget);
    expect(find.text('1. Données collectées'), findsOneWidget);
    expect(find.textContaining('aucune donnée réelle'), findsOneWidget);
    expect(find.textContaining('conservées localement'), findsOneWidget);
  });

  testWidgets('Suppression du compte demande deux validations', (tester) async {
    await tester.pumpWidget(const MaterialApp(home: DeleteAccountScreen()));
    await tester.pumpAndSettle();

    await tester.tap(
      find
          .ancestor(
            of: find.text('Supprimer mon compte'),
            matching: find.byWidgetPredicate(
              (w) => w is FilledButton || w is ElevatedButton || w is ListTile,
            ),
          )
          .last,
    );
    await tester.pumpAndSettle();
    expect(find.text('Supprimer mon compte ?'), findsOneWidget);
    expect(find.textContaining('Action irréversible'), findsWidgets);

    await tester.tap(find.text('Continuer'));
    await tester.pumpAndSettle();
    expect(find.text('Confirmation finale'), findsOneWidget);
    expect(find.textContaining('SUPPRIMER'), findsWidgets);

    ButtonStyleButton confirm = tester.widget<ButtonStyleButton>(
      find.ancestor(
        of: find.text('Confirmer la suppression'),
        matching: find.byWidgetPredicate(
          (w) => w is FilledButton || w is ElevatedButton,
        ),
      ),
    );
    expect(confirm.onPressed, isNull);

    await tester.enterText(find.byType(TextField), 'SUPPRIMER');
    await tester.pumpAndSettle();
    confirm = tester.widget<ButtonStyleButton>(
      find.ancestor(
        of: find.text('Confirmer la suppression'),
        matching: find.byWidgetPredicate(
          (w) => w is FilledButton || w is ElevatedButton,
        ),
      ),
    );
    expect(confirm.onPressed, isNotNull);

    await tester.tap(find.text('Confirmer la suppression'));
    await tester.pumpAndSettle();
    expect(
      find.textContaining('à venir'),
      findsWidgets,
    );
  });

  testWidgets('Paramètres émet la déconnexion via AuthBloc', (tester) async {
    tester.view.physicalSize = const Size(800, 1600);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final repository = MockAuthRepository();
    final local = MockLocal();
    when(() => repository.logout())
        .thenAnswer((_) async => const Success<void>(null));
    when(() => local.clearAll()).thenAnswer((_) async {});
    when(() => local.readAccessToken()).thenAnswer((_) async => null);
    final bloc = AuthBloc(repository: repository, local: local);
    addTearDown(bloc.close);

    await tester.pumpWidget(
      BlocProvider<AuthBloc>.value(
        value: bloc,
        child: MaterialApp(
          home: SettingsScreen(preferencesDataSource: source),
        ),
      ),
    );
    await tester.pumpAndSettle();
    // Le bouton reste actif même sans session affichée dans cet aperçu.
    await tester.tap(find.text('Se déconnecter'));
    await tester.pumpAndSettle();

    expect(bloc.state, isA<Unauthenticated>());
    verify(() => repository.logout()).called(1);
  });
}
