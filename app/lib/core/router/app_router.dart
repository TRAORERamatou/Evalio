import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../features/courses/presentation/screens/course_list_screen.dart';
import '../../features/courses/presentation/screens/join_course_screen.dart';
import '../../features/attempts/presentation/screens/attempt_screen.dart';
import '../../features/quizzes/presentation/screens/quiz_list_screen.dart';
import '../../features/focus/presentation/focus_test_screen.dart';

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
          builder: (context, state) => const CourseListScreen(),
        ),
        GoRoute(
          path: '/courses/join',
          builder: (context, state) => const JoinCourseScreen(),
        ),
        GoRoute(
          path: '/courses/:courseId/quizzes',
          builder: (context, state) =>
              QuizListScreen(courseId: state.pathParameters['courseId'] ?? ''),
        ),
        GoRoute(
          path: '/courses/:courseId/quizzes/:quizId/attempt',
          builder: (context, state) => AttemptScreen(
            courseId: state.pathParameters['courseId'] ?? '',
            quizId: state.pathParameters['quizId'] ?? '',
          ),
        ),
        GoRoute(
          path: '/focus-test',
          builder: (context, state) => const FocusTestScreen(),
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
