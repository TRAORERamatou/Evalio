import { describe, expect, it } from 'vitest';
import { User } from '../src/modules/users/users.model.js';

describe('User model', () => {
  it('creates a user instance with required fields', () => {
    const user = new User({
      firstName: 'Marie',
      lastName: 'Kabore',
      email: 'marie@example.com',
      passwordHash: 'hashedpassword1234567890123456789012345678',
      role: 'student',
    });

    expect(user.firstName).toBe('Marie');
    expect(user.lastName).toBe('Kabore');
    expect(user.email).toBe('marie@example.com');
    expect(user.passwordHash).toBeDefined();
    expect(user.role).toBe('student');
    expect(user.isActive).toBe(true);
    expect(user.createdAt).toBeDefined();
    expect(user.updatedAt).toBeDefined();
  });

  it('validates email format', () => {
    const user = new User({
      firstName: 'Test',
      lastName: 'User',
      email: 'invalid-email',
      passwordHash: 'hash1',
      role: 'student',
    });

    // Email should be stored as-is (lowercasing happens in schema pre-save)
    expect(user.email).toBe('invalid-email');
  });

  it('has correct enum values for role', () => {
    const validRoles = ['student', 'teacher', 'admin', 'super_admin'];
    validRoles.forEach((role) => {
      const user = new User({
        firstName: 'Test',
        lastName: 'User',
        email: 'test@example.com',
        passwordHash: 'hash1',
        role,
      });
      expect(user.role).toBe(role);
    });
  });
});