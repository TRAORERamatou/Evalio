import { describe, expect, it } from 'vitest';
import { Attempt } from '../src/modules/attempts/attempt.model.js';

describe('Attempt model', () => {
  it('creates an attempt instance with required fields', () => {
    const attempt = new Attempt({
      status: 'in_progress',
    });

    expect(attempt.status).toBe('in_progress');
    expect(attempt.exitCount).toBe(0);
    expect(attempt.score).toBe(0);
    expect(attempt.maxScore).toBe(0);
    expect(attempt.createdAt).toBeDefined();
    expect(attempt.updatedAt).toBeDefined();
  });

  it('has default values for exitCount, score, maxScore', () => {
    const attempt = new Attempt({
      status: 'in_progress',
    });

    expect(attempt.exitCount).toBe(0);
    expect(attempt.score).toBe(0);
    expect(attempt.maxScore).toBe(0);
  });

  it('validates status enum values', () => {
    const validStatuses = ['in_progress', 'pending_grading', 'graded'];
    validStatuses.forEach((status) => {
      const attempt = new Attempt({
        status,
      });
      expect(attempt.status).toBe(status);
    });
  });
});