import 'package:equatable/equatable.dart';
import 'package:flutter/material.dart' show ThemeMode;

/// Préférences de l'application, conservées sur l'appareil.
///
/// Aucune synchronisation serveur n'est prévue : les réglages restent locaux,
/// ce qui permet de les modifier même avec une connectivité limitée.
enum AppThemeChoice {
  system('Système', ThemeMode.system),
  light('Clair', ThemeMode.light),
  dark('Sombre', ThemeMode.dark);

  const AppThemeChoice(this.label, this.themeMode);

  final String label;
  final ThemeMode themeMode;

  static AppThemeChoice fromStorage(String raw) {
    for (final choice in AppThemeChoice.values) {
      if (choice.name == raw) return choice;
    }
    return AppThemeChoice.system;
  }
}

class AppPreferences extends Equatable {
  const AppPreferences({
    this.language = 'Français',
    this.theme = AppThemeChoice.system,
    this.notificationsEnabled = true,
  });

  /// Seul Français est disponible pour l'instant ; la valeur est persistée
  /// pour préparer l'ajout d'autres langues sans migrer le stockage.
  final String language;
  final AppThemeChoice theme;
  final bool notificationsEnabled;

  AppPreferences copyWith({
    String? language,
    AppThemeChoice? theme,
    bool? notificationsEnabled,
  }) =>
      AppPreferences(
        language: language ?? this.language,
        theme: theme ?? this.theme,
        notificationsEnabled: notificationsEnabled ?? this.notificationsEnabled,
      );

  Map<String, dynamic> toJson() => {
        'language': language,
        'theme': theme.name,
        'notificationsEnabled': notificationsEnabled,
      };

  factory AppPreferences.fromJson(Map<String, dynamic> json) => AppPreferences(
        language: json['language'] as String? ?? 'Français',
        theme: AppThemeChoice.fromStorage(json['theme'] as String? ?? ''),
        notificationsEnabled: json['notificationsEnabled'] as bool? ?? true,
      );

  @override
  List<Object?> get props => [language, theme, notificationsEnabled];
}
