/// Chemins des endpoints de l'API Evalio (contrat v1).
abstract final class ApiEndpoints {
  // Auth
  static const String register = '/auth/register';
  static const String login = '/auth/login';
  static const String refresh = '/auth/refresh';
  static const String logout = '/auth/logout';
  static const String me = '/me';

  // Courses
  static const String courses = '/courses';
  static String course(String id) => '/courses/$id';
  static const String enrollments = '/enrollments';
  static String courseQuizzes(String id) => '/courses/$id/quizzes';

  // Quizzes
  static const String quizzes = '/quizzes';

  // Attempts
  static const String attempts = '/attempts';
  static String attemptAnswers(String id) => '/attempts/$id/answers';
  static String attemptSubmit(String id) => '/attempts/$id/submit';

  // Live sessions
  static const String joinLiveSession = '/live-sessions/join';
  static String liveSession(String sessionId) => '/live-sessions/$sessionId';
}
