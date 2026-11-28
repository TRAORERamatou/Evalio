import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

import '../models/course_dto.dart';

/// Source de données locale : cache des cours via SharedPreferences.
class CourseLocalDataSource {
  static const String _cacheKey = 'courses_cache_v1';

  Future<void> saveCourses(List<CourseDto> courses) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_cacheKey, CourseDto.encodeList(courses));
  }

  Future<List<CourseDto>> readCourses() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_cacheKey);
    if (raw == null || raw.isEmpty) return <CourseDto>[];
    try {
      final decoded = jsonDecode(raw);
      if (decoded is! List) return <CourseDto>[];
      return decoded
          .whereType<Map>()
          .map((e) => CourseDto.fromJson(Map<String, dynamic>.from(e)))
          .toList();
    } catch (_) {
      return <CourseDto>[];
    }
  }

  Future<void> clear() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_cacheKey);
  }
}
