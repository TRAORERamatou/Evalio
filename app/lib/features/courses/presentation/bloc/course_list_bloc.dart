import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/error/failure.dart';
import '../../../../core/error/result.dart';
import '../../domain/entities/course.dart';
import '../../domain/entities/paginated_courses.dart';
import '../../domain/repositories/course_repository.dart';
import 'course_list_event.dart';
import 'course_list_state.dart';

/// BLoC de la liste des cours : cache puis réseau, recherche et pagination.
class CourseListBloc extends Bloc<CourseListEvent, CourseListState> {
  final CourseRepository _repository;

  static const int _limit = 20;

  String? _search;
  int _page = 1;
  List<Course> _current = <Course>[];

  CourseListBloc({required CourseRepository repository})
      : _repository = repository,
        super(const CourseListInitial()) {
    on<CourseListRequested>(_onRequested);
    on<CourseListNextPage>(_onNextPage);
    on<CourseListRefresh>(_onRefresh);
  }

  Future<void> _onRequested(
    CourseListRequested event,
    Emitter<CourseListState> emit,
  ) async {
    _search = event.search;
    _page = 1;
    await _load(emit, append: false);
  }

  Future<void> _onRefresh(
    CourseListRefresh event,
    Emitter<CourseListState> emit,
  ) async {
    _page = 1;
    await _load(emit, append: false);
  }

  Future<void> _onNextPage(
    CourseListNextPage event,
    Emitter<CourseListState> emit,
  ) async {
    final current = state;
    if (current is! CourseListLoaded || !current.hasMore) return;
    _page += 1;
    await _load(emit, append: true);
  }

  Future<void> _load(
    Emitter<CourseListState> emit, {
    required bool append,
  }) async {
    if (!append) {
      emit(const CourseListLoading());
    }

    // 1. Cache (uniquement au premier chargement, pas en pagination).
    List<Course>? cached;
    if (!append && _page == 1) {
      final cachedResult = await _repository.getCachedCourses();
      if (cachedResult is Success<List<Course>>) {
        cached = cachedResult.value;
        emit(
          CourseListLoaded(
            courses: cached,
            hasMore: false,
            search: _search,
            fromCache: true,
          ),
        );
      }
    }

    // 2. Réseau.
    final remoteResult = await _repository.getRemoteCourses(
      page: _page,
      limit: _limit,
      search: _search,
    );

    if (remoteResult is Success<PaginatedCourses>) {
      final page = remoteResult.value;
      if (append) {
        _current = <Course>[..._current, ...page.items];
      } else {
        _current = List<Course>.from(page.items);
      }
      emit(
        CourseListLoaded(
          courses: _current,
          hasMore: page.hasMore,
          search: _search,
          fromCache: false,
        ),
      );
    } else {
      final failure = (remoteResult as FailureResult<dynamic>).failure;
      final failureObj = failure is Failure
          ? failure
          : ServerFailure(message: failure.toString());
      emit(
        CourseListError(
          failure: failureObj,
          cachedCourses: append ? _current : (cached ?? _current),
        ),
      );
    }
  }
}
