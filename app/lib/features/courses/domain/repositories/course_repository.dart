import '../../../../core/error/result.dart';
import '../entities/course.dart';
import '../entities/paginated_courses.dart';

/// Contrat du dépôt de cours.
abstract class CourseRepository {
  /// Lit les cours depuis le cache local.
  Future<Result<List<Course>>> getCachedCourses();

  /// Récupère une page de cours depuis l'API (et met à jour le cache).
  Future<Result<PaginatedCourses>> getRemoteCourses({
    int page = 1,
    int limit = 20,
    String? search,
  });

  /// Récupère un cours par son identifiant.
  Future<Result<Course>> getCourse(String id);

  /// Inscrit l'étudiant courant à un cours via son code d'invitation.
  Future<Result<void>> joinCourse(String joinCode);
}
