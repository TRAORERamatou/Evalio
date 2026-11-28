import 'package:equatable/equatable.dart';

import 'course.dart';

/// Page de cours renvoyée par l'API.
class PaginatedCourses extends Equatable {
  final List<Course> items;
  final int page;
  final int limit;
  final int total;
  final bool hasMore;

  const PaginatedCourses({
    required this.items,
    required this.page,
    required this.limit,
    required this.total,
    required this.hasMore,
  });

  @override
  List<Object?> get props => [items, page, limit, total, hasMore];
}
