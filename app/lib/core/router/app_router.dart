import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';

import '../../features/focus/presentation/focus_test_screen.dart';
import '../../features/grading/presentation/bloc/grading_bloc.dart';
import '../../features/grading/presentation/bloc/grading_event.dart';
import '../../features/grading/presentation/pages/deliberation_page.dart';
import '../../features/grading/presentation/pages/grading_page.dart';
import '../di/get_it.dart';

/// Configuration du router avec garde d'authentification.
///
/// [isAuthenticated] doit retourner true si un token d'accès valide est présent.
class AppRouter {
  static GoRouter createRouter({
    required bool Function() isAuthenticated,
    Listenable? refreshListenable,
  }) {
    return GoRouter(
      initialLocation: '/login',
      refreshListenable: refreshListenable,
      redirect: (context, state) {
        final loggingIn = state.matchedLocation == '/login' ||
            state.matchedLocation == '/register';
        if (!isAuthenticated() && !loggingIn) return '/login';
        if (isAuthenticated() && loggingIn) return '/courses';
        return null;
      },
      routes: [
        GoRoute(
          path: '/login',
          builder: (context, state) => const _PlaceholderScreen('Login'),
        ),
        GoRoute(
          path: '/register',
          builder: (context, state) => const _PlaceholderScreen('Register'),
        ),
        GoRoute(
          path: '/courses',
          builder: (context, state) => const _PlaceholderScreen('Courses'),
        ),
        GoRoute(
          path: '/focus-test',
          builder: (context, state) => const FocusTestScreen(),
        ),
        GoRoute(
          path: '/quizzes/:quizId/grading',
          builder: (context, state) {
            final quizId = state.pathParameters['quizId']!;
            return BlocProvider(
              create: (_) =>
                  getIt<GradingBloc>()..add(GradingLoadRequested(quizId)),
              child: GradingPage(quizId: quizId),
            );
          },
        ),
        GoRoute(
          path: '/quizzes/:quizId/deliberate',
          builder: (context, state) {
            final quizId = state.pathParameters['quizId']!;
            return BlocProvider(
              create: (_) =>
                  getIt<GradingBloc>()..add(GradingLoadRequested(quizId)),
              child: DeliberationPage(quizId: quizId),
            );
          },
        ),
      ],
    );
  }
}

/// Écran de placeholder temporaire, à remplacer par les vrais écrans.
class _PlaceholderScreen extends StatelessWidget {
  final String title;
  const _PlaceholderScreen(this.title);

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(title)),
      body: Center(child: Text('$title — à implémenter')),
    );
  }
}
