import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import 'core/di/get_it.dart';
import 'core/router/app_router.dart';
import 'core/theme/app_theme.dart';
import 'features/auth/presentation/bloc/auth_bloc.dart';
import 'features/auth/presentation/bloc/auth_event.dart';
import 'features/auth/presentation/bloc/auth_state.dart';
import 'features/settings/data/datasources/app_preferences_data_source.dart';

/// Racine de l'application Evalio.
///
/// Le thème provient de [AppTheme] (tokens de docs/14-ui-design.md §3).
/// La navigation est gérée par go_router ([AppRouter]) avec garde d'auth
/// réactive à l'état de [AuthBloc].
class EvalioApp extends StatefulWidget {
  const EvalioApp({super.key});

  @override
  State<EvalioApp> createState() => _EvalioAppState();
}

class _EvalioAppState extends State<EvalioApp> {
  late final AuthBloc _authBloc;
  late final ValueNotifier<bool> _authNotifier;
  late final ValueNotifier<bool> _checking;

  @override
  void initState() {
    super.initState();
    _authBloc = getIt<AuthBloc>();
    AppPreferencesDataSource().read().then((prefs) {
      if (mounted) {
        AppPreferencesDataSource.themeMode.value = prefs.theme.themeMode;
      }
    });
    _authNotifier = ValueNotifier<bool>(_authBloc.state is Authenticated);
    _checking = ValueNotifier<bool>(true);
    _authBloc.stream.listen((state) {
      if (state is AuthLoading) return;
      _authNotifier.value = state is Authenticated;
      _checking.value = false;
    });
    _authBloc.add(const AuthStarted());
  }

  @override
  void dispose() {
    _authNotifier.dispose();
    _checking.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return BlocProvider<AuthBloc>.value(
      value: _authBloc,
      child: MaterialApp.router(
        title: 'Evalio',
        theme: AppTheme.light(),
        darkTheme: AppTheme.dark(),
        themeMode: AppPreferencesDataSource.themeMode.value,
        routerConfig: AppRouter.createRouter(
          isAuthenticated: () => _authNotifier.value,
          checkingListenable: _checking,
          authListenable: _authNotifier,
          refreshListenable: Listenable.merge([_authNotifier, _checking]),
        ),
        debugShowCheckedModeBanner: false,
      ),
    );
  }
}
