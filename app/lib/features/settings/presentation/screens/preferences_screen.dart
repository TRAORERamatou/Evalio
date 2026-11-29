import 'package:flutter/material.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/top_bar_actions.dart';
import '../../data/datasources/app_preferences_data_source.dart';
import '../../domain/entities/app_preferences.dart';
import '../widgets/settings_section.dart';

/// Préférences locales : langue, thème et notifications.
///
/// Chaque modification est écrite immédiatement dans [AppPreferencesDataSource]
/// afin de survivre au redémarrage de l'application, même hors ligne.
class PreferencesScreen extends StatefulWidget {
  const PreferencesScreen({super.key, this.preferencesDataSource});

  /// Source injectable pour les tests.
  final AppPreferencesDataSource? preferencesDataSource;

  @override
  State<PreferencesScreen> createState() => _PreferencesScreenState();
}

class _PreferencesScreenState extends State<PreferencesScreen> {
  late final AppPreferencesDataSource _source;
  AppPreferences _preferences = const AppPreferences();
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _source = widget.preferencesDataSource ?? AppPreferencesDataSource();
    _load();
  }

  Future<void> _load() async {
    try {
      final stored = await _source.read();
      if (!mounted) return;
      setState(() {
        _preferences = stored;
        _loading = false;
      });
    } catch (_) {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _update(AppPreferences next) async {
    setState(() => _preferences = next);
    try {
      await _source.save(next);
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
            content: Text('Impossible d\'enregistrer la préférence')),
      );
    }
  }

  Future<void> _showLanguageDialog() async {
    await showDialog<void>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Langue de l\'application'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            ListTile(
              contentPadding: EdgeInsets.zero,
              leading: const Icon(Icons.check),
              title: const Text('Français'),
              onTap: () => Navigator.of(dialogContext).pop(),
            ),
            const SizedBox(height: 8),
            Text(
              'D\'autres langues seront proposées dans une prochaine version.',
              style: AppTheme.subtitleStyle.copyWith(fontSize: 12),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(),
            child: const Text('Fermer'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      backgroundColor: theme.scaffoldBackgroundColor,
      appBar: AppBar(
        title: const Text('Préférences'),
        actions: const [TopBarActions()],
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (_loading)
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 32),
                  child: Center(child: CircularProgressIndicator()),
                )
              else ...[
                SettingsSection(
                  title: 'Langue',
                  icon: Icons.translate,
                  children: [
                    ListTile(
                      contentPadding: EdgeInsets.zero,
                      title: const Text('Langue affichée'),
                      subtitle: Text(_preferences.language),
                      trailing: const Icon(Icons.chevron_right),
                      onTap: _showLanguageDialog,
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                SettingsSection(
                  title: 'Apparence',
                  icon: Icons.palette_outlined,
                  children: [
                    for (final choice in AppThemeChoice.values)
                      _ChoiceTile(
                        icon: switch (choice) {
                          AppThemeChoice.system => Icons.brightness_auto,
                          AppThemeChoice.light => Icons.light_mode_outlined,
                          AppThemeChoice.dark => Icons.dark_mode_outlined,
                        },
                        label: choice.label,
                        selected: _preferences.theme == choice,
                        onTap: () => _update(
                          _preferences.copyWith(theme: choice),
                        ),
                      ),
                  ],
                ),
                const SizedBox(height: 12),
                SettingsSection(
                  title: 'Notifications',
                  icon: Icons.notifications_none_outlined,
                  children: [
                    SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      secondary:
                          const Icon(Icons.notifications_active_outlined),
                      title: const Text('Notifications'),
                      subtitle: const Text(
                        'Rappels de devoirs et alertes de l\'établissement',
                      ),
                      value: _preferences.notificationsEnabled,
                      onChanged: (value) => _update(
                        _preferences.copyWith(notificationsEnabled: value),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                Text(
                  'Ces réglages sont enregistrés sur cet appareil et restent '
                  'disponibles sans connexion.',
                  style: AppTheme.subtitleStyle.copyWith(
                    fontSize: 12,
                    color: theme.colorScheme.onSurfaceVariant,
                  ),
                  textAlign: TextAlign.center,
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

class _ChoiceTile extends StatelessWidget {
  const _ChoiceTile({
    required this.icon,
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return ListTile(
      contentPadding: EdgeInsets.zero,
      leading: Icon(
        icon,
        color: selected
            ? theme.colorScheme.primary
            : theme.colorScheme.onSurfaceVariant,
      ),
      title: Text(
        label,
        style: AppTheme.subtitleStyle.copyWith(
          color: theme.colorScheme.onSurface,
          fontWeight: selected ? FontWeight.w700 : FontWeight.w400,
        ),
      ),
      trailing: selected
          ? Icon(Icons.check_circle, color: theme.colorScheme.primary)
          : const Icon(Icons.circle_outlined),
      onTap: onTap,
    );
  }
}
