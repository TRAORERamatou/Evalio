import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/top_bar_actions.dart';
import '../../../auth/presentation/bloc/auth_bloc.dart';
import '../../../auth/presentation/bloc/auth_event.dart';
import '../../data/datasources/app_preferences_data_source.dart';
import '../../domain/entities/app_preferences.dart';
import '../widgets/settings_section.dart';
import 'about_screen.dart';
import 'delete_account_screen.dart';
import 'history_screen.dart';
import 'legal_screen.dart';
import 'preferences_screen.dart';
import 'settings_routes.dart';

/// Écran Paramètres (étudiants) : préférences, historique, informations légales,
/// suppression de compte et déconnexion.
///
/// La navigation passe par GoRouter quand il est disponible. En dehors d'un
/// router (tests, aperçu isolé), un Navigator local prend le relais ; le
/// paramètre [onNavigate] permet aussi d'intercepter les destinations.
class SettingsScreen extends StatefulWidget {
  const SettingsScreen({
    super.key,
    this.preferencesDataSource,
    this.onNavigate,
  });

  /// Source injectable pour les tests.
  final AppPreferencesDataSource? preferencesDataSource;

  /// Callback facultatif recevant le chemin de la section ouverte.
  final ValueChanged<String>? onNavigate;

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  late final AppPreferencesDataSource _source;
  AppPreferences _preferences = const AppPreferences();

  @override
  void initState() {
    super.initState();
    _source = widget.preferencesDataSource ?? AppPreferencesDataSource();
    AppPreferencesDataSource.revision.addListener(_refresh);
    _load();
  }

  @override
  void dispose() {
    AppPreferencesDataSource.revision.removeListener(_refresh);
    super.dispose();
  }

  void _refresh() => _load();

  Future<void> _load() async {
    try {
      final value = await _source.read();
      if (mounted) setState(() => _preferences = value);
    } catch (_) {
      // Stockage indisponible : les valeurs par défaut restent affichées.
    }
  }

  void _open(String path) {
    final handler = widget.onNavigate;
    if (handler != null) {
      handler(path);
      return;
    }
    final router = GoRouter.maybeOf(context);
    if (router != null) {
      router.push(path);
      return;
    }
    final screen = _screenFor(path);
    if (screen == null) return;
    Navigator.of(context).push(
      MaterialPageRoute<void>(builder: (_) => screen),
    );
  }

  /// Correspondance utilisée uniquement sans GoRouter (tests/aperçu).
  Widget? _screenFor(String path) => switch (path) {
        SettingsRoutes.preferences => PreferencesScreen(
            preferencesDataSource: _source,
          ),
        SettingsRoutes.history => const HistoryScreen(),
        SettingsRoutes.about => const AboutScreen(),
        SettingsRoutes.terms => const TermsScreen(),
        SettingsRoutes.privacy => const PrivacyPolicyScreen(),
        SettingsRoutes.deleteAccount => const DeleteAccountScreen(),
        _ => null,
      };

  void _logout() {
    try {
      context.read<AuthBloc>().add(const AuthLoggedOut());
    } catch (_) {
      // Aperçu sans BLoC : aucun événement à émettre.
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final notificationLabel = _preferences.notificationsEnabled
        ? 'Notifications activées'
        : 'Notifications désactivées';

    return Scaffold(
      backgroundColor: theme.scaffoldBackgroundColor,
      appBar: AppBar(
        title: const Text('Paramètres'),
        actions: const [TopBarActions()],
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                'Personnalisez votre expérience Evalio',
                style: AppTheme.titleStyle.copyWith(fontSize: 18),
              ),
              const SizedBox(height: 16),
              SettingsSection(
                title: 'Préférences',
                icon: Icons.tune,
                children: [
                  SettingsTile(
                    icon: Icons.translate,
                    title: 'Langue',
                    subtitle: '${_preferences.language} · $notificationLabel',
                    onTap: () => _open(SettingsRoutes.preferences),
                  ),
                  SettingsTile(
                    icon: Icons.palette_outlined,
                    title: 'Apparence',
                    subtitle: 'Thème ${_preferences.theme.label.toLowerCase()}',
                    onTap: () => _open(SettingsRoutes.preferences),
                  ),
                  SettingsTile(
                    icon: Icons.history,
                    title: 'Historique',
                    subtitle: 'Accès et révisions',
                    onTap: () => _open(SettingsRoutes.history),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              SettingsSection(
                title: 'Informations',
                icon: Icons.info_outline,
                children: [
                  SettingsTile(
                    icon: Icons.info_outline,
                    title: 'À propos',
                    subtitle: 'Version 0.1.0 · Evalio Académique',
                    onTap: () => _open(SettingsRoutes.about),
                  ),
                  SettingsTile(
                    icon: Icons.description_outlined,
                    title: 'Conditions générales d\'utilisation',
                    onTap: () => _open(SettingsRoutes.terms),
                  ),
                  SettingsTile(
                    icon: Icons.privacy_tip_outlined,
                    title: 'Politique de confidentialité',
                    onTap: () => _open(SettingsRoutes.privacy),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              SettingsSection(
                title: 'Compte',
                icon: Icons.manage_accounts_outlined,
                children: [
                  SettingsTile(
                    icon: Icons.delete_outline,
                    title: 'Supprimer mon compte',
                    subtitle: 'Action irréversible',
                    danger: true,
                    onTap: () => _open(SettingsRoutes.deleteAccount),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              OutlinedButton.icon(
                onPressed: _logout,
                icon: const Icon(Icons.logout),
                label: const Text('Se déconnecter'),
              ),
              const SizedBox(height: 24),
            ],
          ),
        ),
      ),
    );
  }
}
