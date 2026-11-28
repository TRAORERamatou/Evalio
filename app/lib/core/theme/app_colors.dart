// Design tokens extraits de docs/14-ui-design.md §3 (evalio).
// SEUL fichier autorisé à contenir des valeurs hex dans l'app.
import 'package:flutter/material.dart';

/// Palette de couleurs Evalio. Utiliser via [AppTheme], jamais directement
/// dans les widgets (passer par `Theme.of(context).colorScheme`).
abstract final class AppColors {
  // --- Couleurs sémantiques (light) ---
  static const Color primary = Color(0xFF0F766E);
  static const Color primaryContainer = Color(0xFF99F6E4);
  static const Color onPrimary = Color(0xFFFFFFFF);
  static const Color onPrimaryContainer = Color(0xFF00201D);

  static const Color success = Color(0xFF15803D);
  static const Color successContainer = Color(0xFFBBF7D0);
  static const Color onSuccess = Color(0xFFFFFFFF);

  static const Color warning = Color(0xFFB45309);
  static const Color warningContainer = Color(0xFFFED7AA);
  static const Color onWarning = Color(0xFFFFFFFF);

  static const Color error = Color(0xFFB91C1C);
  static const Color errorContainer = Color(0xFFFECACA);
  static const Color onError = Color(0xFFFFFFFF);

  static const Color info = Color(0xFF1D4ED8);
  static const Color infoContainer = Color(0xFFBFDBFE);
  static const Color onInfo = Color(0xFFFFFFFF);

  // --- Surfaces (light) ---
  static const Color background = Color(0xFFEEF1F4);
  static const Color surface = Color(0xFFFFFFFF);
  static const Color surfaceVariant = Color(0xFFE2E8F0);
  static const Color onSurface = Color(0xFF14202B);
  static const Color onSurfaceVariant = Color(0xFF5B6B7A);
  static const Color outline = Color(0xFF94A3B8);

  // --- Dark (variantes plus claires) ---
  static const Color darkPrimary = Color(0xFF5EEAD4);
  static const Color darkPrimaryContainer = Color(0xFF0F4C46);
  static const Color darkOnPrimary = Color(0xFF003731);
  static const Color darkOnPrimaryContainer = Color(0xFF99F6E4);

  static const Color darkSuccess = Color(0xFF86EFAC);
  static const Color darkWarning = Color(0xFFFDBA74);
  static const Color darkError = Color(0xFFFCA5A5);
  static const Color darkInfo = Color(0xFF93C5FD);

  static const Color darkBackground = Color(0xFF0F172A);
  static const Color darkSurface = Color(0xFF1E293B);
  static const Color darkSurfaceVariant = Color(0xFF334155);
  static const Color darkOnSurface = Color(0xFFE2E8F0);
  static const Color darkOnSurfaceVariant = Color(0xFF94A3B8);
  static const Color darkOutline = Color(0xFF475569);

  /// Construit le [ColorScheme] light.
  static ColorScheme lightScheme() => const ColorScheme(
        brightness: Brightness.light,
        primary: primary,
        onPrimary: onPrimary,
        primaryContainer: primaryContainer,
        onPrimaryContainer: onPrimaryContainer,
        secondary: info,
        onSecondary: onInfo,
        secondaryContainer: infoContainer,
        onSecondaryContainer: onSurface,
        tertiary: success,
        onTertiary: onSuccess,
        tertiaryContainer: successContainer,
        onTertiaryContainer: onSurface,
        error: error,
        onError: onError,
        errorContainer: errorContainer,
        onErrorContainer: onSurface,
        surface: surface,
        onSurface: onSurface,
        surfaceContainerHighest: surfaceVariant,
        onSurfaceVariant: onSurfaceVariant,
        outline: outline,
        outlineVariant: surfaceVariant,
        shadow: Colors.black,
        scrim: Colors.black,
        inverseSurface: darkSurface,
        onInverseSurface: darkOnSurface,
        inversePrimary: darkPrimary,
      );

  /// Construit le [ColorScheme] dark.
  static ColorScheme darkScheme() => const ColorScheme(
        brightness: Brightness.dark,
        primary: darkPrimary,
        onPrimary: darkOnPrimary,
        primaryContainer: darkPrimaryContainer,
        onPrimaryContainer: darkOnPrimaryContainer,
        secondary: darkInfo,
        onSecondary: darkBackground,
        secondaryContainer: darkSurfaceVariant,
        onSecondaryContainer: darkOnSurface,
        tertiary: darkSuccess,
        onTertiary: darkBackground,
        tertiaryContainer: darkSurfaceVariant,
        onTertiaryContainer: darkOnSurface,
        error: darkError,
        onError: darkBackground,
        errorContainer: darkSurfaceVariant,
        onErrorContainer: darkOnSurface,
        surface: darkSurface,
        onSurface: darkOnSurface,
        surfaceContainerHighest: darkSurfaceVariant,
        onSurfaceVariant: darkOnSurfaceVariant,
        outline: darkOutline,
        outlineVariant: darkSurfaceVariant,
        shadow: Colors.black,
        scrim: Colors.black,
        inverseSurface: surface,
        onInverseSurface: onSurface,
        inversePrimary: primary,
      );
}
