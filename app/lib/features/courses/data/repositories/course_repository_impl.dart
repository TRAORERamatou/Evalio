import '../../../../core/error/failure.dart';
import '../../../../core/error/result.dart';
import '../../domain/entities/course.dart';
import '../../domain/entities/paginated_courses.dart';
import '../../domain/repositories/course_repository.dart';
import '../../../../core/network/dio_client.dart';
import '../datasources/course_local_data_source.dart';
import '../datasources/course_remote_data_source.dart';

/// Implémentation concrète du dépôt de cours (cache puis réseau).
class CourseRepositoryImpl implements CourseRepository {
  final CourseRemoteDataSource _remote;
  final CourseLocalDataSource _local;

  CourseRepositoryImpl({
    required CourseRemoteDataSource remote,
    required CourseLocalDataSource local,
  })  : _remote = remote,
        _local = local;

  @override
  Future<Result<List<Course>>> getCachedCourses() async {
    try {
      final dtos = await _local.readCourses();
      return Success<List<Course>>(dtos.map((dto) => dto.toEntity()).toList());
    } catch (e) {
      return FailureResult<List<Course>>(CacheFailure(message: e.toString()));
    }
  }

  @override
  Future<Result<PaginatedCourses>> getRemoteCourses({
    int page = 1,
    int limit = 20,
    String? search,
  }) async {
    try {
      final dto = await _remote.getCourses(
        page: page,
        limit: limit,
        search: search,
      );
      // Mise à jour du cache avec la page renvoyée.
      await _local.saveCourses(dto.items);
      return Success<PaginatedCourses>(dto.toEntity());
    } on ApiException catch (e) {
      return FailureResult<PaginatedCourses>(e.failure);
    } catch (e) {
      return FailureResult<PaginatedCourses>(
        ServerFailure(message: e.toString()),
      );
    }
  }

  @override
  Future<Result<Course>> getCourse(String id) async {
    try {
      final dto = await _remote.getCourse(id);
      return Success<Course>(dto.toEntity());
    } on ApiException catch (e) {
      return FailureResult<Course>(e.failure);
    } catch (e) {
      return FailureResult<Course>(ServerFailure(message: e.toString()));
    }
  }

  @override
  Future<Result<void>> joinCourse(String joinCode) async {
    try {
      await _remote.joinCourse(joinCode);
      return const Success<void>(null);
    } on ApiException catch (e) {
      return FailureResult<void>(e.failure);
    } catch (e) {
      return FailureResult<void>(ServerFailure(message: e.toString()));
    }
  }
}
