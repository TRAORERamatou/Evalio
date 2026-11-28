import { describe, expect, it } from 'vitest';
import { Question } from '../src/modules/questions/question.model.js';

describe('Question model', () => {
  it('creates a question instance with position and type', () => {
    const question = new Question({
      position: 1,
      type: 'single' as const,
      text: 'Test question',
      points: 10,
    });

    expect(question.position).toBe(1);
    expect(question.type).toBe('single');
    expect(question.text).toBe('Test question');
    expect(question.points).toBe(10);
    expect(question.correctOptionIds).toEqual([]);
    expect(question.createdAt).toBeDefined();
    expect(question.updatedAt).toBeDefined();
  });

  it('has default empty correctOptionIds', () => {
    const question = new Question({
      position: 1,
      type: 'written' as const,
      text: 'Essay question',
      points: 50,
    });

    expect(question.correctOptionIds).toEqual([]);
  });

  it('validates enum values for type', () => {
    const validTypes = ['single', 'multiple', 'written'];
    validTypes.forEach((type) => {
      const question = new Question({
        position: 1,
        type,
        text: 'Test question',
        points: 10,
      });
      expect(question.type).toBe(type);
    });
  });
});