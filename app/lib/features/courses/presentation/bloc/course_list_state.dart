import 'package:equatable/equatable.dart';

import '../../../../core/error/failure.dart';
import '../../domain/entities/course.dart';

/// États du [CourseListBloc].
abstract class CourseListState extends Equatable {
  const CourseListState();

  @override
  List<Object?> get props => [];
}

/// État initial avant tout chargement.
class CourseListInitial extends CourseListState {
  const CourseListInitial();
}

/// Chargement en cours.
class CourseListLoading extends CourseListState {
  const CourseListLoading();
}

/// Liste chargée (depuis le cache ou le réseau).
class CourseListLoaded extends CourseListState {
  final List<Course> courses;
  final bool hasMore;
  final String? search;
  final bool fromCache;

  const CourseListLoaded({
    required this.courses,
    required this.hasMore,
    this.search,
    this.fromCache = false,
  });

  @override
  List<Object?> get props => [courses, hasMore, search, fromCache];
}

/// Erreur de chargement, avec conservation éventuelle du cache.
class CourseListError extends CourseListState {
  final Failure failure;
  final List<Course>? cachedCourses;

  const CourseListError({required this.failure, this.cachedCourses});

  @override
  List<Object?> get props => [failure, cachedCourses];
}

// Alias courts pour compatibilité.
class Initial extends CourseListInitial {
  const Initial();
}

class Loading extends CourseListLoading {
  const Loading();
}

class Loaded extends CourseListLoaded {
  const Loaded({
    required super.courses,
    required super.hasMore,
    super.search,
    super.fromCache,
  });
}

class Error extends CourseListError {
  const Error({required super.failure, super.cachedCourses});
}
