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
}
