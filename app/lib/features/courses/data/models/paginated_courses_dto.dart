import '../../domain/entities/paginated_courses.dart';
import 'course_dto.dart';

/// DTO d'une page de cours.
class PaginatedCoursesDto {
  final List<CourseDto> items;
  final int page;
  final int limit;
  final int total;

  const PaginatedCoursesDto({
    required this.items,
    required this.page,
    required this.limit,
    required this.total,
  });

  bool get hasMore => page * limit < total;

  /// Parse défensif : gère `{ data: [...], meta: {...} }` et variantes.
  factory PaginatedCoursesDto.fromJson(Map<String, dynamic> json) {
    List<dynamic> rawItems;
    Map<String, dynamic> meta;

    final data = json['data'];
    if (data is List) {
      rawItems = data;
      meta = _asMap(json['meta'] ?? json);
    } else if (data is Map) {
      final d = Map<String, dynamic>.from(data);
      rawItems =
          (d['items'] ??
                  d['courses'] ??
                  d['results'] ??
                  d['data'] ??
                  <dynamic>[])
              as List<dynamic>;
      meta = _asMap(d['meta'] ?? json['meta'] ?? d);
    } else {
      rawItems =
          (json['items'] ?? json['courses'] ?? json['results'] ?? <dynamic>[])
              as List<dynamic>;
      meta = _asMap(json['meta'] ?? json);
    }

    final items = rawItems
        .whereType<Map>()
        .map((e) => CourseDto.fromJson(Map<String, dynamic>.from(e)))
        .toList();

    final page = _toInt(meta['page'] ?? json['page'], 1);
    final limit = _toInt(meta['limit'] ?? json['limit'], 20);
    final total = _toInt(meta['total'] ?? json['total'], items.length);

    return PaginatedCoursesDto(
      items: items,
      page: page,
      limit: limit,
      total: total,
    );
  }

  PaginatedCourses toEntity() {
    return PaginatedCourses(
      items: items.map((e) => e.toEntity()).toList(),
      page: page,
      limit: limit,
      total: total,
      hasMore: hasMore,
    );
  }

  static Map<String, dynamic> _asMap(dynamic value) {
    if (value is Map<String, dynamic>) return value;
    if (value is Map) return Map<String, dynamic>.from(value);
    return <String, dynamic>{};
  }

  static int _toInt(dynamic value, int fallback) {
    if (value is int) return value;
    if (value is num) return value.toInt();
    if (value is String) return int.tryParse(value) ?? fallback;
    return fallback;
  }
}
