import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../features/courses/presentation/screens/course_list_screen.dart';
import '../../features/courses/presentation/screens/join_course_screen.dart';
import '../../features/auth/presentation/screens/forgot_password_screen.dart';
import '../../features/auth/presentation/screens/invitation_screen.dart';
import '../../features/auth/presentation/screens/login_screen.dart';
import '../../features/auth/presentation/screens/profile_screen.dart';
import '../../features/auth/presentation/screens/register_screen.dart';
import '../../features/attempts/presentation/screens/attempt_ended_screen.dart';
import '../../features/attempts/presentation/screens/attempt_screen.dart';
import '../../features/attempts/presentation/screens/rules_screen.dart';
import '../../features/attempts/presentation/screens/submitted_screen.dart';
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
            state.matchedLocation == '/register' ||
            state.matchedLocation == '/forgot-password' ||
            state.matchedLocation.startsWith('/invite');
        if (!isAuthenticated() && !loggingIn) return '/login';
        if (isAuthenticated() && loggingIn) return '/courses';
        return null;
      },
      routes: [
        GoRoute(
          path: '/login',
          builder: (context, state) => const LoginScreen(),
        ),
        GoRoute(
          path: '/register',
          builder: (context, state) => const RegisterScreen(),
        ),
        GoRoute(
          path: '/forgot-password',
          builder: (context, state) => const ForgotPasswordScreen(),
        ),
        GoRoute(
          path: '/invite/:token',
          builder: (context, state) => InvitationScreen(
            token: state.pathParameters['token'],
          ),
        ),
        GoRoute(
          path: '/profile',
          builder: (context, state) => const ProfileScreen(),
        ),
        GoRoute(
          path: '/help',
          builder: (context, state) =>
              const _PlaceholderScreen('Guide & assistance'),
        ),
        GoRoute(
          path: '/history',
          builder: (context, state) => const _PlaceholderScreen('Historique'),
        ),
        GoRoute(
          path: '/notifications',
          builder: (context, state) =>
              const _PlaceholderScreen('Notifications'),
        ),
        GoRoute(
          path: '/appeals',
          builder: (context, state) => const _PlaceholderScreen('Réclamations'),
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
          path: '/courses/:courseId/quizzes/:quizId/rules',
          builder: (context, state) => RulesScreen(
            courseId: state.pathParameters['courseId'] ?? '',
            quizId: state.pathParameters['quizId'] ?? '',
          ),
        ),
        GoRoute(
          path: '/courses/:courseId/quizzes/:quizId/attempt',
          builder: (context, state) => AttemptScreen(
            courseId: state.pathParameters['courseId'] ?? '',
            quizId: state.pathParameters['quizId'] ?? '',
          ),
        ),
        GoRoute(
          path: '/attempt-ended',
          builder: (context, state) => const AttemptEndedScreen(),
        ),
        GoRoute(
          path: '/submitted',
          builder: (context, state) => const SubmittedScreen(),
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
