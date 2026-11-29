import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import 'core/di/get_it.dart';
import 'core/router/app_router.dart';
import 'core/theme/app_theme.dart';
import 'features/auth/presentation/bloc/auth_bloc.dart';
import 'features/auth/presentation/bloc/auth_event.dart';
import 'features/auth/presentation/bloc/auth_state.dart';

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

  @override
  void initState() {
    super.initState();
    _authBloc = getIt<AuthBloc>();
    _authNotifier = ValueNotifier<bool>(_authBloc.state is Authenticated);
    _authBloc.stream.listen((state) {
      _authNotifier.value = state is Authenticated;
    });
    _authBloc.add(const AuthStarted());
  }

  @override
  void dispose() {
    _authNotifier.dispose();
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
        themeMode: ThemeMode.system,
        routerConfig: AppRouter.createRouter(
          isAuthenticated: () => _authNotifier.value,
          refreshListenable: _authNotifier,
        ),
        debugShowCheckedModeBanner: false,
      ),
    );
  }
}
