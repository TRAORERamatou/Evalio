import 'package:flutter/material.dart';

import 'core/router/app_router.dart';
import 'core/theme/app_theme.dart';

/// Racine de l'application Evalio.
///
/// Le thème provient de [AppTheme] (tokens de docs/14-ui-design.md §3).
/// La navigation est gérée par go_router ([AppRouter]) avec garde d'auth.
class EvalioApp extends StatelessWidget {
  const EvalioApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp.router(
      title: 'Evalio',
      theme: AppTheme.light(),
      darkTheme: AppTheme.dark(),
      themeMode: ThemeMode.system,
      routerConfig: AppRouter.createRouter(
        // Branché sur l'état d'authentification réel une fois la couche
        // données auth en place (AuthBloc). En attendant : non authentifié.
        isAuthenticated: () => false,
      ),
      debugShowCheckedModeBanner: false,
    );
  }
}
