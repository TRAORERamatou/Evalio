import { describe, expect, it } from 'vitest';
import { Quiz } from '../src/modules/quizzes/quiz.model.js';

describe('Quiz model', () => {
  it('creates a quiz instance with required fields', () => {
    const quiz = new Quiz({
      title: 'MongoDB Basics Quiz',
      instructions: 'Answer all questions',
      status: 'draft' as const,
    });

    expect(quiz.title).toBe('MongoDB Basics Quiz');
    expect(quiz.instructions).toBe('Answer all questions');
    expect(quiz.status).toBe('draft');
    expect(quiz.opensAt).toBeUndefined();
    expect(quiz.createdAt).toBeDefined();
    expect(quiz.updatedAt).toBeDefined();
  });

  it('has default status as draft', () => {
    const quiz = new Quiz({
      title: 'Test Quiz',
    });

    expect(quiz.status).toBe('draft');
  });

  it('validates enum values for status', () => {
    const validStatuses = ['draft', 'published', 'closed', 'deliberated', 'released'];
    validStatuses.forEach((status) => {
      const quiz = new Quiz({
        title: 'Test Quiz',
        status,
      });
      expect(quiz.status).toBe(status);
    });
  });
});