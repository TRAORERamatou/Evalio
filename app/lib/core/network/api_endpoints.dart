/// Chemins des endpoints d'authentification selon le contrat API.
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

  // Grading & deliberation (T26 / T27)
  static String quizAttempts(String quizId) => '/quizzes/$quizId/attempts';
  static String gradeAnswer(String attemptId, String questionId) =>
      '/attempts/$attemptId/grades/$questionId';
  static String attemptRevisions(String attemptId) =>
      '/attempts/$attemptId/revisions';
  static String deliberateQuiz(String quizId) => '/quizzes/$quizId/deliberate';
  static String releaseQuiz(String quizId) => '/quizzes/$quizId/release';
}
