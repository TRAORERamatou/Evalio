import 'dart:convert';

import 'package:flutter/foundation.dart' show ValueNotifier;
import 'package:flutter/material.dart' show ThemeMode;
import 'package:shared_preferences/shared_preferences.dart';

import '../../domain/entities/app_preferences.dart';

/// Stockage local des préférences affichées dans l'écran Paramètres.
///
/// [preferences] est injectable pour les tests. Le notifier [themeMode] permet
/// à la racine de l'application de réagir au choix Clair/Sombre/Système sans
/// que cet écran ait à connaître le widget racine.
class AppPreferencesDataSource {
  AppPreferencesDataSource({SharedPreferences? preferences})
      : _injected = preferences;

  final SharedPreferences? _injected;

  static const String storageKey = 'evalio_app_preferences_v1';

  /// Notifié à chaque changement de thème ; la racine peut s'y abonner.
  static final ValueNotifier<ThemeMode> themeMode =
      ValueNotifier<ThemeMode>(ThemeMode.system);

  /// Incrémenté après chaque sauvegarde pour rafraîchir les écrans ouverts.
  static final ValueNotifier<int> revision = ValueNotifier<int>(0);

  Future<SharedPreferences> get _preferences async =>
      _injected ?? await SharedPreferences.getInstance();

  Future<AppPreferences> read() async {
    final raw = (await _preferences).getString(storageKey);
    if (raw == null || raw.isEmpty) return const AppPreferences();
    try {
      return AppPreferences.fromJson(
        Map<String, dynamic>.from(jsonDecode(raw) as Map),
      );
    } catch (_) {
      // Préférences corrompues : on repart des valeurs par défaut.
      return const AppPreferences();
    }
  }

  Future<void> save(AppPreferences preferences) async {
    await (await _preferences)
        .setString(storageKey, jsonEncode(preferences.toJson()));
    _publish(preferences);
  }

  void _publish(AppPreferences preferences) {
    themeMode.value = preferences.theme.themeMode;
    revision.value++;
  }
}
