import 'package:evalio/features/courses/data/models/course_dto.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('CourseDto.fromJson', () {
    test('parse _id, createdAt et champs', () {
      final dto = CourseDto.fromJson({
        '_id': 'c1',
        'title': 'Mobile Dev',
        'code': 'CS27',
        'description': 'desc',
        'teacherId': 't1',
        'joinCode': 'K7M2Q9XD',
        'isArchived': false,
        'createdAt': '2026-01-01T00:00:00.000Z',
      });
      expect(dto.id, 'c1');
      expect(dto.title, 'Mobile Dev');
      expect(dto.code, 'CS27');
      expect(dto.description, 'desc');
      expect(dto.teacherId, 't1');
      expect(dto.joinCode, 'K7M2Q9XD');
      expect(dto.isArchived, isFalse);
      expect(dto.createdAt, DateTime.parse('2026-01-01T00:00:00.000Z'));
      final course = dto.toEntity();
      expect(course.id, 'c1');
      expect(course.title, 'Mobile Dev');
    });

    test('fallback id et champs optionnels', () {
      final dto = CourseDto.fromJson({
        'id': 'c2',
        'title': 'Bases de données',
        'teacherId': 't2',
        'joinCode': 'ABCDEFGH',
      });
      expect(dto.id, 'c2');
      expect(dto.code, isNull);
      expect(dto.description, isNull);
      expect(dto.isArchived, isFalse);
    });

    test('isArchived true depuis string', () {
      final dto = CourseDto.fromJson({
        '_id': 'c3',
        'title': 'X',
        'teacherId': 't',
        'joinCode': 'JJJJJJJJ',
        'isArchived': 'true',
      });
      expect(dto.isArchived, isTrue);
    });

    test('valeurs nulles / champs manquants', () {
      final dto = CourseDto.fromJson({});
      expect(dto.id, '');
      expect(dto.title, '');
      expect(dto.teacherId, '');
      expect(dto.joinCode, '');
      expect(dto.code, isNull);
      expect(dto.description, isNull);
      expect(dto.isArchived, isFalse);
    });
  });
}
