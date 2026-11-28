import { describe, expect, it } from 'vitest';
import { Course } from '../src/modules/courses/courses.model.js';

describe('Course model', () => {
  it('creates a course instance with required fields', () => {
    const course = new Course({
      title: 'Introduction to MongoDB',
      description: 'Learn MongoDB basics',
      joinCode: 'ABCD1234',
    });

    expect(course.title).toBe('Introduction to MongoDB');
    expect(course.description).toBe('Learn MongoDB basics');
    expect(course.joinCode).toBe('ABCD1234');
    expect(course.isArchived).toBe(false);
    expect(course.createdAt).toBeDefined();
    expect(course.updatedAt).toBeDefined();
  });

  it('has default isArchived as false', () => {
    const course = new Course({
      title: 'Test Course',
      joinCode: 'TEST0001',
    });

    expect(course.isArchived).toBe(false);
  });
});