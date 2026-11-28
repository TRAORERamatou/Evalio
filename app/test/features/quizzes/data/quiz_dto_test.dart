import 'package:evalio/features/quizzes/data/models/quiz_dto.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('QuizDto.fromJson mappe _id, courseId, champs optionnels', () {
    final dto = QuizDto.fromJson({
      '_id': 'q1',
      'courseId': 'c1',
      'title': 'Test 1',
      'status': 'published',
      'durationSec': 1800,
    });
    expect(dto.id, 'q1');
    expect(dto.courseId, 'c1');
    expect(dto.title, 'Test 1');
    expect(dto.status, 'published');
    expect(dto.durationSec, 1800);
    expect(dto.instructions, isNull);
    expect(dto.toEntity().id, 'q1');
  });

  test('QuizDto.fromJson défensif (valeurs nulles)', () {
    final dto = QuizDto.fromJson({'id': 'q2'});
    expect(dto.id, 'q2');
    expect(dto.title, '');
    expect(dto.status, 'draft');
    expect(dto.durationSec, isNull);
  });
}
