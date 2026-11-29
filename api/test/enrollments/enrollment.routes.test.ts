import express from 'express';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Course } from '../../src/modules/courses/courses.model.js';
import { Enrollment } from '../../src/modules/enrollments/enrollment.model.js';
import { enrollmentRouter } from '../../src/modules/enrollments/enrollment.routes.js';

const JWT_SECRET = 'test-access-secret';
const studentId = new Types.ObjectId();
const teacherId = new Types.ObjectId();
const courseId = new Types.ObjectId();
const course = { _id: courseId, joinCode: 'JOIN1234', isArchived: false };

function authToken(userId: Types.ObjectId, role: string) {
  return jwt.sign({ _id: userId.toString(), email: `${role}@evalio.test`, role }, JWT_SECRET);
}

const app = express();
app.use(express.json());
app.use('/api/v1/enrollments', enrollmentRouter);

describe('POST /api/v1/enrollments', () => {
  beforeEach(() => {
    process.env.JWT_ACCESS_SECRET = JWT_SECRET;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('defines a unique index for a student-course pair', () => {
    const hasUniquePairIndex = Enrollment.schema.indexes().some(([fields, options]) => {
      return (
        fields.courseId === 1 &&
        fields.studentId === 1 &&
        options.unique === true
      );
    });

    expect(hasUniquePairIndex).toBe(true);
  });

  it('requires the student role', async () => {
    const findCourse = vi.spyOn(Course, 'findOne');
    const response = await request(app)
      .post('/api/v1/enrollments')
      .set('Authorization', `Bearer ${authToken(teacherId, 'teacher')}`)
      .send({ joinCode: course.joinCode });

    expect(response.status).toBe(403);
    expect(findCourse).not.toHaveBeenCalled();
  });

  it('validates the join code', async () => {
    const response = await request(app)
      .post('/api/v1/enrollments')
      .set('Authorization', `Bearer ${authToken(studentId, 'student')}`)
      .send({});

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 404 for an invalid join code', async () => {
    vi.spyOn(Course, 'findOne').mockResolvedValue(null);

    const response = await request(app)
      .post('/api/v1/enrollments')
      .set('Authorization', `Bearer ${authToken(studentId, 'student')}`)
      .send({ joinCode: 'INVALID1' });

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('persists a new enrollment and keeps the existing success response shape', async () => {
    vi.spyOn(Course, 'findOne').mockResolvedValue(course as never);
    vi.spyOn(Enrollment, 'findOne').mockResolvedValue(null);
    const createEnrollment = vi.spyOn(Enrollment, 'create').mockResolvedValue({} as never);

    const response = await request(app)
      .post('/api/v1/enrollments')
      .set('Authorization', `Bearer ${authToken(studentId, 'student')}`)
      .send({ joinCode: 'join1234' });

    expect(response.status).toBe(201);
    expect(response.body.data.id).toBe(courseId.toString());
    expect(response.body.data.course._id).toBe(courseId.toString());
    expect(createEnrollment).toHaveBeenCalledWith(
      expect.objectContaining({
        courseId,
        studentId: studentId.toString(),
        status: 'active',
      }),
    );
  });

  it('returns 409 when already actively enrolled', async () => {
    vi.spyOn(Course, 'findOne').mockResolvedValue(course as never);
    vi.spyOn(Enrollment, 'findOne').mockResolvedValue({ status: 'active' } as never);
    const createEnrollment = vi.spyOn(Enrollment, 'create');

    const response = await request(app)
      .post('/api/v1/enrollments')
      .set('Authorization', `Bearer ${authToken(studentId, 'student')}`)
      .send({ joinCode: course.joinCode });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('CONFLICT');
    expect(createEnrollment).not.toHaveBeenCalled();
  });

  it('reactivates a removed enrollment', async () => {
    const existing = {
      status: 'removed',
      joinedAt: new Date(0),
      save: vi.fn().mockResolvedValue(undefined),
    };
    vi.spyOn(Course, 'findOne').mockResolvedValue(course as never);
    vi.spyOn(Enrollment, 'findOne').mockResolvedValue(existing as never);
    const createEnrollment = vi.spyOn(Enrollment, 'create');

    const response = await request(app)
      .post('/api/v1/enrollments')
      .set('Authorization', `Bearer ${authToken(studentId, 'student')}`)
      .send({ joinCode: course.joinCode });

    expect(response.status).toBe(201);
    expect(existing.status).toBe('active');
    expect(existing.joinedAt.getTime()).toBeGreaterThan(0);
    expect(existing.save).toHaveBeenCalledOnce();
    expect(createEnrollment).not.toHaveBeenCalled();
  });
});
