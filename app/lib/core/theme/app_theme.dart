import 'package:flutter/material.dart';

import 'app_colors.dart';

/// Thème Evalio fidèle au design Figma (designer/DESIGN-TOKENS.md).
///
/// Police : Liberation Sans (embarquée dans assets/fonts, OFL).
/// Aucun hex en dehors de [AppColors].
abstract final class AppTheme {
  static const String fontFamily = 'LiberationSans';

  // --- Typographie Figma ---
  static const TextStyle titleStyle = TextStyle(
    fontFamily: fontFamily,
    fontSize: 25,
    fontWeight: FontWeight.w700,
    height: 1.25, // 31.25 / 25
    letterSpacing: -0.63,
  );

  static const TextStyle subtitleStyle = TextStyle(
    fontFamily: fontFamily,
    fontSize: 13,
    fontWeight: FontWeight.w400,
    height: 1.5, // 19.5 / 13
  );

  static const TextStyle fieldLabelStyle = TextStyle(
    fontFamily: fontFamily,
    fontSize: 12,
    fontWeight: FontWeight.w600,
    letterSpacing: 0.8,
  );

  static const TextStyle buttonStyle = TextStyle(
    fontFamily: fontFamily,
    fontSize: 16,
    fontWeight: FontWeight.w700,
  );

  static TextTheme _textTheme(Color onSurface, Color onSurfaceVariant) =>
      TextTheme(
        displayLarge: titleStyle,
        displayMedium: titleStyle,
        displaySmall: titleStyle,
        headlineLarge: titleStyle,
        headlineMedium: titleStyle,
        headlineSmall: titleStyle,
        titleLarge: titleStyle,
        titleMedium: buttonStyle,
        titleSmall: fieldLabelStyle,
        bodyLarge: subtitleStyle.copyWith(color: onSurface),
        bodyMedium: subtitleStyle.copyWith(color: onSurface),
        bodySmall: subtitleStyle.copyWith(
          fontSize: 11,
          color: onSurfaceVariant,
        ),
        labelLarge: buttonStyle,
        labelMedium: fieldLabelStyle,
        labelSmall: fieldLabelStyle.copyWith(fontSize: 11),
      );

  // --- Formes Figma ---
  static const double radiusCard = 20;
  static const double radiusField = 14;
  static const double radiusButton = 999; // pill

  static const RoundedRectangleBorder cardShape = RoundedRectangleBorder(
    borderRadius: BorderRadius.all(Radius.circular(radiusCard)),
  );
  static const RoundedRectangleBorder fieldShape = RoundedRectangleBorder(
    borderRadius: BorderRadius.all(Radius.circular(radiusField)),
  );
  static const RoundedRectangleBorder buttonShape = RoundedRectangleBorder(
    borderRadius: BorderRadius.all(Radius.circular(radiusButton)),
  );

  static ThemeData light() => _build(AppColors.lightScheme(), Brightness.light);
  static ThemeData dark() => _build(AppColors.darkScheme(), Brightness.dark);

  static ThemeData _build(ColorScheme scheme, Brightness brightness) {
    final textTheme = _textTheme(scheme.onSurface, scheme.onSurfaceVariant);
    return ThemeData(
      useMaterial3: true,
      brightness: brightness,
      colorScheme: scheme,
      fontFamily: fontFamily,
      textTheme: textTheme,
      scaffoldBackgroundColor: brightness == Brightness.dark
          ? AppColors.darkBackground
          : AppColors.background,
      appBarTheme: AppBarTheme(
        backgroundColor: scheme.surface,
        foregroundColor: scheme.onSurface,
        elevation: 0,
        centerTitle: false,
        titleTextStyle:
            titleStyle.copyWith(fontSize: 18, color: scheme.onSurface),
      ),
      cardTheme: CardThemeData(
        color: scheme.surface,
        elevation: 0,
        shape: cardShape,
        margin: EdgeInsets.zero,
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: scheme.primary,
          foregroundColor: scheme.onPrimary,
          shape: buttonShape,
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 14),
          textStyle: buttonStyle,
          minimumSize: const Size(double.infinity, 48),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: scheme.primary,
          foregroundColor: scheme.onPrimary,
          shape: buttonShape,
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 14),
          textStyle: buttonStyle,
          minimumSize: const Size(double.infinity, 48),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: scheme.primary,
          side: BorderSide(color: scheme.outline),
          shape: buttonShape,
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 14),
          textStyle: buttonStyle,
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: scheme.tertiary,
          textStyle: buttonStyle.copyWith(fontSize: 13),
          shape: buttonShape,
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: scheme.surfaceContainerHighest,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(radiusField),
          borderSide: BorderSide.none,
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(radiusField),
          borderSide: BorderSide.none,
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(radiusField),
          borderSide: const BorderSide(color: AppColors.link, width: 1.5),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(radiusField),
          borderSide: BorderSide(color: scheme.error),
        ),
        labelStyle: fieldLabelStyle.copyWith(color: scheme.onSurface),
        hintStyle: subtitleStyle.copyWith(color: scheme.onSurfaceVariant),
        contentPadding:
            const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      ),
      chipTheme: ChipThemeData(
        shape: buttonShape,
        side: BorderSide(color: scheme.outline),
      ),
      dividerTheme: DividerThemeData(
        color: scheme.outline,
        thickness: 1,
        space: 1,
      ),
      snackBarTheme: SnackBarThemeData(
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(radiusField),
        ),
      ),
      bottomNavigationBarTheme: BottomNavigationBarThemeData(
        backgroundColor: scheme.surface,
        selectedItemColor: scheme.primary,
        unselectedItemColor: scheme.onSurfaceVariant,
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: scheme.surface,
        indicatorColor: scheme.primary,
        iconTheme: WidgetStateProperty.resolveWith((states) => IconThemeData(
              color: states.contains(WidgetState.selected)
                  ? scheme.onPrimary
                  : scheme.onSurfaceVariant,
            )),
        labelTextStyle: WidgetStateProperty.resolveWith((states) => TextStyle(
              fontFamily: fontFamily,
              fontSize: 12,
              fontWeight: states.contains(WidgetState.selected)
                  ? FontWeight.w700
                  : FontWeight.w400,
              color: scheme.onSurface,
            )),
      ),
    );
  }
}
