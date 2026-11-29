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
import '../../features/focus/data/android_focus_monitor.dart';
import '../../features/focus/domain/focus_monitor.dart';
import '../../features/grading/data/datasources/grading_remote_data_source.dart';
import '../../features/grading/data/repositories/grading_repository_impl.dart';
import '../../features/grading/domain/repositories/grading_repository.dart';
import '../../features/grading/presentation/bloc/grading_bloc.dart';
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

  // Feature : grading (T27)
  getIt.registerLazySingleton<GradingRemoteDataSource>(
    () => GradingRemoteDataSource(),
  );
  getIt.registerLazySingleton<GradingRepository>(
    () => GradingRepositoryImpl(remote: getIt<GradingRemoteDataSource>()),
  );
  getIt.registerFactory<GradingBloc>(
    () => GradingBloc(repository: getIt<GradingRepository>()),
  );
}
