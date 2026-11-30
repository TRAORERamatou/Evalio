import 'package:get_it/get_it.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../../features/auth/data/datasources/auth_local_data_source.dart';
import '../../features/auth/data/datasources/auth_remote_data_source.dart';
import '../../features/auth/data/repositories/auth_repository_impl.dart';
import '../../features/auth/domain/repositories/auth_repository.dart';
import '../../features/auth/presentation/bloc/auth_bloc.dart';
import '../../features/courses/data/datasources/course_local_data_source.dart';
import '../../features/courses/data/datasources/course_remote_data_source.dart';
import '../../features/courses/data/repositories/course_repository_impl.dart';
import '../../features/courses/domain/repositories/course_repository.dart';
import '../../features/attempts/data/datasources/attempt_remote_data_source.dart';
import '../../features/attempts/data/repositories/attempt_repository_impl.dart';
import '../../features/attempts/domain/repositories/attempt_repository.dart';
import '../../features/quizzes/data/datasources/quiz_remote_data_source.dart';
import '../../features/quizzes/data/repositories/quiz_repository_impl.dart';
import '../../features/quizzes/domain/repositories/quiz_repository.dart';
import '../../features/live/data/datasources/live_remote_data_source.dart';
import '../../features/live/data/datasources/live_socket_data_source.dart';
import '../../features/live/data/repositories/live_repository_impl.dart';
import '../../features/live/domain/repositories/live_repository.dart';
import '../../features/live/presentation/bloc/live_bloc.dart';
import '../../features/focus/data/android_focus_monitor.dart';
import '../../features/focus/domain/focus_monitor.dart';
import '../network/dio_client.dart';
import '../storage/secure_storage.dart';

final GetIt getIt = GetIt.instance;

/// Enregistre toutes les dépendances de l'application.
/// Appelé une fois au démarrage (main).
void setupLocator() {
  // Feature : focus (spike T04)
  getIt.registerLazySingleton<FocusMonitor>(() => AndroidFocusMonitor());

  // Core : stockage sécurisé
  getIt.registerLazySingleton<SecureStorage>(
    () => SecureStorage(const FlutterSecureStorage()),
  );

  // Core : client HTTP (initialise avec le stockage)
  DioClient.init(getIt<SecureStorage>());

  // Feature : auth — sources de données
  getIt.registerLazySingleton<AuthRemoteDataSource>(
    () => AuthRemoteDataSource(),
  );
  getIt.registerLazySingleton<AuthLocalDataSource>(
    () => AuthLocalDataSource(getIt<SecureStorage>()),
  );

  // Feature : auth — dépôt
  getIt.registerLazySingleton<AuthRepository>(
    () => AuthRepositoryImpl(
      remote: getIt<AuthRemoteDataSource>(),
      local: getIt<AuthLocalDataSource>(),
    ),
  );

  // Feature : auth — BLoC global de session
  getIt.registerLazySingleton<AuthBloc>(
    () => AuthBloc(
      repository: getIt<AuthRepository>(),
      local: getIt<AuthLocalDataSource>(),
    ),
  );

  // Feature : courses — sources de données
  getIt.registerLazySingleton<CourseRemoteDataSource>(
    () => CourseRemoteDataSource(),
  );
  getIt.registerLazySingleton<CourseLocalDataSource>(
    () => CourseLocalDataSource(),
  );

  // Feature : courses — dépôt
  getIt.registerLazySingleton<CourseRepository>(
    () => CourseRepositoryImpl(
      remote: getIt<CourseRemoteDataSource>(),
      local: getIt<CourseLocalDataSource>(),
    ),
  );

  // Feature : quizzes
  getIt.registerLazySingleton<QuizRemoteDataSource>(
    () => QuizRemoteDataSource(),
  );
  getIt.registerLazySingleton<QuizRepository>(
    () => QuizRepositoryImpl(remote: getIt<QuizRemoteDataSource>()),
  );

  // Feature : attempts
  getIt.registerLazySingleton<AttemptRemoteDataSource>(
    () => AttemptRemoteDataSource(),
  );
  getIt.registerLazySingleton<AttemptRepository>(
    () => AttemptRepositoryImpl(remote: getIt<AttemptRemoteDataSource>()),
  );

  // Feature : live (T42)
  getIt.registerLazySingleton<LiveRemoteDataSource>(
    () => LiveRemoteDataSource(),
  );
  getIt.registerFactory<LiveSocketDataSource>(() => LiveSocketDataSource());
  getIt.registerLazySingleton<LiveRepository>(
    () => LiveRepositoryImpl(remote: getIt<LiveRemoteDataSource>()),
  );
  getIt.registerFactory<LiveBloc>(
    () => LiveBloc(
      repository: getIt<LiveRepository>(),
      socket: getIt<LiveSocketDataSource>(),
      storage: getIt<SecureStorage>(),
    ),
  );
}
