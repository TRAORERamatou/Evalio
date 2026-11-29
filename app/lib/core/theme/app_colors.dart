// Design tokens extraits des exports Figma (designer/frames/*@2x.png).
// SEUL fichier autorisé à contenir des valeurs hex dans l'app.
// Référence : designer/DESIGN-TOKENS.md (palette lime, pas le teal des docs).
import 'package:flutter/material.dart';

/// Palette Evalio issue du design Figma livré.
abstract final class AppColors {
  // --- Fond / surfaces ---
  static const Color background = Color(0xFFF9FAF5);
  static const Color backgroundAlt = Color(0xFFF6F7F2);
  static const Color backgroundLight = Color(0xFFFEFDFB);
  static const Color surface = Color(0xFFFFFFFF);
  static const Color field = Color(0xFFF3F4EF);
  static const Color outline = Color(0xFFE4E7DE);

  // --- Primaire lime ---
  static const Color primary = Color(0xFF93FB11);
  static const Color onPrimary = Color(0xFF090909);
  static const Color primaryContainer = Color(0xFFEBFED2);
  static const Color onPrimaryContainer = Color(0xFF0F2410);

  // --- Texte ---
  static const Color text = Color(0xFF090909);
  static const Color textStrong = Color(0xFF000000);
  static const Color textSecondary = Color(0xFF1A1C19);
  static const Color textMuted = Color(0xFF5F5E5E);
  static const Color link = Color(0xFF3B6A00);

  // --- Sémantiques ---
  static const Color success = Color(0xFF4D644B);
  static const Color successContainer = Color(0xFFEBFED2);
  static const Color onSuccess = Color(0xFFFFFFFF);

  static const Color warning = Color(0xFF9A6700);
  static const Color warningContainer = Color(0xFFFFF4D6);
  static const Color onWarning = Color(0xFF090909);

  static const Color error = Color(0xFFBA1A1A);
  static const Color errorContainer = Color(0xFFFFF0EF);
  static const Color onError = Color(0xFFFFFFFF);

  static const Color info = Color(0xFF1D4ED8);
  static const Color infoContainer = Color(0xFFBFDBFE);
  static const Color onInfo = Color(0xFFFFFFFF);

  // --- Dark (déduit : pas de frame dark livrée) ---
  static const Color darkBackground = Color(0xFF090909);
  static const Color darkSurface = Color(0xFF1A1C19);
  static const Color darkSurfaceVariant = Color(0xFF2A2D28);
  static const Color darkOnSurface = Color(0xFFF9FAF5);
  static const Color darkOnSurfaceVariant = Color(0xFFC7C9C2);
  static const Color darkOutline = Color(0xFF3A3E37);

  static ColorScheme lightScheme() => const ColorScheme(
        brightness: Brightness.light,
        primary: primary,
        onPrimary: onPrimary,
        primaryContainer: primaryContainer,
        onPrimaryContainer: onPrimaryContainer,
        secondary: success,
        onSecondary: onSuccess,
        secondaryContainer: successContainer,
        onSecondaryContainer: onPrimaryContainer,
        tertiary: link,
        onTertiary: onSuccess,
        tertiaryContainer: successContainer,
        onTertiaryContainer: onPrimaryContainer,
        error: error,
        onError: onError,
        errorContainer: errorContainer,
        onErrorContainer: error,
        surface: surface,
        onSurface: text,
        surfaceContainerHighest: field,
        onSurfaceVariant: textMuted,
        outline: outline,
        outlineVariant: outline,
        shadow: Color(0x1A000000),
        scrim: Color(0x99000000),
        inverseSurface: darkSurface,
        onInverseSurface: darkOnSurface,
        inversePrimary: primary,
      );

  static ColorScheme darkScheme() => const ColorScheme(
        brightness: Brightness.dark,
        // Lime conservé en primaire avec texte noir : contraste maximal.
        primary: primary,
        onPrimary: onPrimary,
        primaryContainer: Color(0xFF3B6A00),
        onPrimaryContainer: Color(0xFFEBFED2),
        secondary: Color(0xFFC7E8A0),
        onSecondary: Color(0xFF10240A),
        secondaryContainer: Color(0xFF24401C),
        onSecondaryContainer: Color(0xFFD7F2B5),
        tertiary: Color(0xFFB7E87A),
        onTertiary: Color(0xFF0F2410),
        tertiaryContainer: Color(0xFF2A3A1E),
        onTertiaryContainer: Color(0xFFD7F2B5),
        error: Color(0xFFFFB4AB),
        onError: Color(0xFF690005),
        errorContainer: Color(0xFF7A1E1E),
        onErrorContainer: Color(0xFFFFDAD6),
        surface: Color(0xFF1A1C19),
        onSurface: Color(0xFFF9FAF5),
        surfaceContainerHighest: Color(0xFF2A2D28),
        onSurfaceVariant: Color(0xFFC7C9C2),
        outline: Color(0xFF4A4E46),
        outlineVariant: Color(0xFF33362F),
        shadow: Color(0xCC000000),
        scrim: Color(0xCC000000),
        inverseSurface: Color(0xFFF9FAF5),
        onInverseSurface: Color(0xFF1A1C19),
        inversePrimary: primary,
      );
}
