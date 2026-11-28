import 'package:evalio/features/auth/data/models/user_dto.dart';
import 'package:evalio/features/auth/domain/entities/user.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('UserDto.fromJson', () {
    test('parse firstName/lastName classiques', () {
      final dto = UserDto.fromJson({
        '_id': 'u1',
        'email': 'a@b.com',
        'firstName': 'Jean',
        'lastName': 'Dupont',
        'role': 'student',
        'studentId': 'S123',
        'createdAt': '2026-01-01T00:00:00.000Z',
      });
      expect(dto.id, 'u1');
      expect(dto.firstName, 'Jean');
      expect(dto.lastName, 'Dupont');
      expect(dto.role, 'student');
      expect(dto.studentId, 'S123');
      final user = dto.toEntity();
      expect(user.role, UserRole.student);
      expect(user.fullName, 'Jean Dupont');
    });

    test('fallback name split', () {
      final dto = UserDto.fromJson({
        'id': 'u2',
        'email': 't@b.com',
        'name': 'Marie Curie',
        'role': 'teacher',
      });
      expect(dto.firstName, 'Marie');
      expect(dto.lastName, 'Curie');
      expect(dto.toEntity().role, UserRole.teacher);
    });

    test('name à un seul mot', () {
      final dto = UserDto.fromJson({
        'id': 'u3',
        'email': 'x@b.com',
        'name': 'Admin',
      });
      expect(dto.firstName, 'Admin');
      expect(dto.lastName, '');
    });

    test('valeurs nulles / champs manquants', () {
      final dto = UserDto.fromJson({});
      expect(dto.id, '');
      expect(dto.email, '');
      expect(dto.firstName, '');
      expect(dto.lastName, '');
      expect(dto.role, 'student');
      expect(dto.studentId, isNull);
      expect(dto.createdAt, isNull);
    });

    test('firstNames fallback', () {
      final dto = UserDto.fromJson({
        'id': 'u4',
        'email': 'y@b.com',
        'firstNames': 'Ali',
        'lastName': 'Traore',
      });
      expect(dto.firstName, 'Ali');
      expect(dto.lastName, 'Traore');
    });
  });
}
