import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';

import '../../features/appeals/presentation/screens/appeal_form_screen.dart';
import '../../features/appeals/presentation/screens/appeals_screen.dart';
import '../../features/courses/presentation/screens/course_detail_screen.dart';
import '../../features/courses/presentation/screens/course_list_screen.dart';
import '../../features/courses/presentation/screens/join_course_screen.dart';
import '../../features/auth/presentation/screens/edit_profile_screen.dart';
import '../../features/auth/presentation/screens/forgot_password_screen.dart';
import '../../features/auth/presentation/screens/invitation_screen.dart';
import '../../features/auth/presentation/screens/login_screen.dart';
import '../../features/auth/presentation/screens/profile_screen.dart';
import '../../features/auth/presentation/screens/register_screen.dart';
import '../../features/auth/presentation/screens/splash_screen.dart';
import '../../core/di/get_it.dart';
import '../../features/attempts/domain/repositories/attempt_repository.dart';
import '../../features/attempts/presentation/cubit/attempt_cubit.dart';
import '../../features/attempts/presentation/cubit/question_nav_cubit.dart';
import '../../features/attempts/presentation/screens/attempt_ended_screen.dart';
import '../../features/attempts/presentation/screens/attempt_screen.dart';
import '../../features/attempts/presentation/screens/question_grid_screen.dart';
import '../../features/attempts/presentation/screens/question_screen.dart';
import '../../features/attempts/presentation/screens/rules_screen.dart';
import '../../features/attempts/presentation/screens/submitted_screen.dart';
import '../../core/navigation/back_guard.dart';
import '../../core/navigation/main_shell.dart';
import '../../core/widgets/info_screen.dart';
import '../../features/live/presentation/screens/grade_sheet_screen.dart';
import '../../features/live/presentation/screens/join_live_screen.dart';
import '../../features/live/presentation/screens/live_leaderboard_screen.dart';
import '../../features/live/presentation/screens/live_question_screen.dart';
import '../../features/live/presentation/screens/live_review_screen.dart';
import '../../features/quizzes/presentation/screens/quiz_list_screen.dart';
import '../../features/settings/presentation/screens/about_screen.dart';
import '../../features/settings/presentation/screens/delete_account_screen.dart';
import '../../features/settings/presentation/screens/history_screen.dart';
import '../../features/settings/presentation/screens/legal_screen.dart';
import '../../features/settings/presentation/screens/preferences_screen.dart';
import '../../features/settings/presentation/screens/settings_routes.dart';
import '../../features/settings/presentation/screens/settings_screen.dart';
import '../../features/results/presentation/screens/correction_screen.dart';
import '../../features/results/presentation/screens/result_not_released_screen.dart';
import '../../features/results/presentation/screens/result_screen.dart';
import '../../features/focus/presentation/focus_test_screen.dart';

/// Configuration du router avec garde d'authentification.
///
/// [isAuthenticated] doit retourner true si un token d'accès valide est présent.
class AppRouter {
  static GoRouter createRouter({
    required bool Function() isAuthenticated,
    ValueListenable<bool>? checkingListenable,
    ValueListenable<bool>? authListenable,
    Listenable? refreshListenable,
  }) {
    return GoRouter(
      initialLocation: '/splash',
      refreshListenable: refreshListenable,
      redirect: (context, state) {
        // L'écran de démarrage gère lui-même la transition après vérification.
        if (state.matchedLocation == '/splash') return null;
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
          path: '/splash',
          builder: (context, state) => SplashScreen(
            checking: checkingListenable,
            authenticated: authListenable,
          ),
        ),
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
        StatefulShellRoute.indexedStack(
          builder: (context, state, navigationShell) =>
              MainShell(navigationShell: navigationShell),
          branches: [
            StatefulShellBranch(
              routes: [
                GoRoute(
                  path: '/courses',
                  builder: (context, state) => const BackGuard(
                    branchIndex: 0,
                    child: CourseListScreen(),
                  ),
                ),
                GoRoute(
                  path: '/courses/join',
                  builder: (context, state) => const JoinCourseScreen(),
                ),
                GoRoute(
                  path: '/courses/:courseId',
                  builder: (context, state) => CourseDetailScreen(
                    courseId: state.pathParameters['courseId'] ?? '',
                  ),
                ),
                GoRoute(
                  path: '/live/join',
                  builder: (context, state) => JoinLiveScreen(
                    onJoined: (pin) => context.push('/live/$pin'),
                    onBack: () => context.pop(),
                  ),
                ),
                GoRoute(
                  path: '/live/:sessionId',
                  builder: (context, state) => LiveQuestionScreen(
                    sessionId: state.pathParameters['sessionId'] ?? '',
                    onSubmit: (_) => context.push(
                        '/live/${state.pathParameters['sessionId']}/review'),
                  ),
                ),
                GoRoute(
                  path: '/live/:sessionId/review',
                  builder: (context, state) => LiveReviewScreen(
                    sessionId: state.pathParameters['sessionId'] ?? '',
                    onContinue: () => context.push(
                      '/live/${state.pathParameters['sessionId']}/leaderboard',
                    ),
                  ),
                ),
                GoRoute(
                  path: '/live/:sessionId/leaderboard',
                  builder: (context, state) => LiveLeaderboardScreen(
                    sessionId: state.pathParameters['sessionId'] ?? '',
                    onBackToCourse: () => context.go('/courses'),
                  ),
                ),
                GoRoute(
                  path: '/grade-sheets/:sheetId',
                  builder: (context, state) => GradeSheetScreen(
                    sheetId: state.pathParameters['sheetId'] ?? '',
                  ),
                ),
                GoRoute(
                  path: '/attempts/:attemptId/result',
                  builder: (context, state) {
                    final id = state.pathParameters['attemptId'] ?? '';
                    return ResultScreen(
                      attemptId: id,
                      onOpenCorrection: (index) =>
                          context.push('/attempts/$id/review?current=$index'),
                      onAppeal: () =>
                          context.push('/appeals/new?attemptId=$id'),
                      onBackToCourse: () => context.go('/courses'),
                    );
                  },
                ),
                GoRoute(
                  path: '/attempts/:attemptId/result/not-released',
                  builder: (context, state) => ResultNotReleasedScreen(
                    attemptId: state.pathParameters['attemptId'] ?? '',
                    onBack: () => context.go('/courses'),
                  ),
                ),
                GoRoute(
                  path: '/attempts/:attemptId/review',
                  builder: (context, state) => CorrectionScreen(
                    attemptId: state.pathParameters['attemptId'] ?? '',
                    initialIndex: int.tryParse(
                          state.uri.queryParameters['current'] ?? '',
                        ) ??
                        0,
                    onBack: () => context.pop(),
                  ),
                ),
              ],
            ),
            StatefulShellBranch(
              routes: [
                GoRoute(
                  path: '/appeals',
                  builder: (context, state) => const BackGuard(
                    branchIndex: 1,
                    child: AppealsScreen(),
                  ),
                ),
                GoRoute(
                  path: '/appeals/new',
                  builder: (context, state) => const AppealFormScreen(),
                ),
              ],
            ),
            StatefulShellBranch(
              routes: [
                GoRoute(
                  path: '/profile',
                  builder: (context, state) => const BackGuard(
                    branchIndex: 2,
                    child: ProfileScreen(),
                  ),
                ),
                GoRoute(
                  path: '/profile/edit',
                  builder: (context, state) => const EditProfileScreen(),
                ),
                GoRoute(
                  path: '/notifications',
                  builder: (context, state) => const InfoScreen(
                    title: 'Notifications',
                    message: 'Vous n\'avez aucune notification pour le moment.',
                    icon: Icons.notifications_none_outlined,
                  ),
                ),
                GoRoute(
                  path: '/help',
                  builder: (context, state) => const InfoScreen(
                    title: 'Guide & assistance',
                    message:
                        'Retrouvez ici l\'aide à l\'utilisation d\'Evalio.',
                    icon: Icons.help_outline,
                  ),
                ),
                GoRoute(
                  path: SettingsRoutes.history,
                  builder: (context, state) => const HistoryScreen(),
                ),
                GoRoute(
                  path: SettingsRoutes.settings,
                  builder: (context, state) => const SettingsScreen(),
                ),
                GoRoute(
                  path: SettingsRoutes.preferences,
                  builder: (context, state) => const PreferencesScreen(),
                ),
                GoRoute(
                  path: SettingsRoutes.about,
                  builder: (context, state) => const AboutScreen(),
                ),
                GoRoute(
                  path: SettingsRoutes.terms,
                  builder: (context, state) => const TermsScreen(),
                ),
                GoRoute(
                  path: SettingsRoutes.privacy,
                  builder: (context, state) => const PrivacyPolicyScreen(),
                ),
                GoRoute(
                  path: SettingsRoutes.deleteAccount,
                  builder: (context, state) => const DeleteAccountScreen(),
                ),
              ],
            ),
          ],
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
        // La tentative, les questions et la grille partagent le même
        // AttemptCubit et le même QuestionNavCubit grâce à ce shell.
        ShellRoute(
          builder: (context, state, child) {
            final rawIndex = state.pathParameters['index'] ??
                state.uri.queryParameters['current'];
            return MultiBlocProvider(
              providers: [
                BlocProvider<AttemptCubit>(
                  create: (_) =>
                      AttemptCubit(repository: getIt<AttemptRepository>()),
                ),
                BlocProvider<QuestionNavCubit>(
                  create: (_) => QuestionNavCubit(
                    total: 20,
                    initialIndex: int.tryParse(rawIndex ?? '') ?? 1,
                  ),
                ),
              ],
              child: child,
            );
          },
          routes: [
            GoRoute(
              path: '/courses/:courseId/quizzes/:quizId/attempt',
              builder: (context, state) => AttemptScreen(
                courseId: state.pathParameters['courseId'] ?? '',
                quizId: state.pathParameters['quizId'] ?? '',
                cubit: context.read<AttemptCubit>(),
              ),
            ),
            GoRoute(
              path:
                  '/courses/:courseId/quizzes/:quizId/attempt/questions/:index',
              builder: (context, state) => QuestionScreen(
                courseId: state.pathParameters['courseId'] ?? '',
                quizId: state.pathParameters['quizId'] ?? '',
                index: int.tryParse(state.pathParameters['index'] ?? '') ?? 1,
                kind: state.uri.queryParameters['kind'] == 'written'
                    ? QuestionKind.written
                    : QuestionKind.choice,
                attemptCubit: context.read<AttemptCubit>(),
                navCubit: context.read<QuestionNavCubit>(),
              ),
            ),
            GoRoute(
              path: '/courses/:courseId/quizzes/:quizId/attempt/grid',
              builder: (context, state) => QuestionGridScreen(
                courseId: state.pathParameters['courseId'] ?? '',
                quizId: state.pathParameters['quizId'] ?? '',
                index: int.tryParse(
                      state.uri.queryParameters['current'] ?? '',
                    ) ??
                    1,
                attemptCubit: context.read<AttemptCubit>(),
                navCubit: context.read<QuestionNavCubit>(),
              ),
            ),
          ],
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
