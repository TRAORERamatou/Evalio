import express from 'express';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Attempt } from '../../src/modules/attempts/attempt.model.js';
import { Course } from '../../src/modules/courses/courses.model.js';
import { Enrollment } from '../../src/modules/enrollments/enrollment.model.js';
import { Question } from '../../src/modules/questions/question.model.js';
import { Quiz } from '../../src/modules/quizzes/quiz.model.js';
import { quizRouter } from '../../src/modules/quizzes/quiz.routes.js';

const JWT_SECRET = 'test-access-secret';
const teacherId = new Types.ObjectId();
const otherTeacherId = new Types.ObjectId();
const studentId = new Types.ObjectId();
const courseId = new Types.ObjectId();
const quizId = new Types.ObjectId();

function authToken(userId: Types.ObjectId, role: string) {
  return jwt.sign({ _id: userId.toString(), email: `${role}@evalio.test`, role }, JWT_SECRET);
}

const course = { _id: courseId, teacherId };
const app = express();
app.use(express.json());
app.use('/api/v1', quizRouter);

describe('T20 quiz routes', () => {
  beforeEach(() => {
    process.env.JWT_ACCESS_SECRET = JWT_SECRET;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('requires authentication', async () => {
    const response = await request(app).get(`/api/v1/courses/${courseId}/quizzes`);
    expect(response.status).toBe(401);
  });

  it('lists visible quizzes with the specified shape and pagination metadata', async () => {
    const quiz = {
      _id: quizId,
      courseId,
      title: 'Quiz A',
      status: 'published',
    };
    const query = {
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue([quiz]),
    };
    vi.spyOn(Course, 'findById').mockResolvedValue(course as never);
    vi.spyOn(Enrollment, 'findOne').mockResolvedValue({ status: 'active' } as never);
    const findQuizzes = vi.spyOn(Quiz, 'find').mockReturnValue(query as never);
    vi.spyOn(Quiz, 'countDocuments').mockResolvedValue(1 as never);

    const response = await request(app)
      .get(`/api/v1/courses/${courseId}/quizzes?page=2&limit=1`)
      .set('Authorization', `Bearer ${authToken(studentId, 'student')}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: [
        {
          _id: quizId.toString(),
          courseId: courseId.toString(),
          title: 'Quiz A',
          instructions: null,
          status: 'published',
          durationSec: null,
        },
      ],
      meta: { page: 2, limit: 1, total: 1 },
    });
    expect(findQuizzes.mock.calls[0]?.[0]).toEqual({
      courseId,
      status: { $ne: 'draft' },
    });
    expect(query.skip).toHaveBeenCalledWith(1);
    expect(query.limit).toHaveBeenCalledWith(1);
  });

  it('lets the course owner see drafts', async () => {
    const quiz = {
      _id: quizId,
      courseId,
      title: 'Draft quiz',
      status: 'draft',
    };
    const query = {
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue([quiz]),
    };
    vi.spyOn(Course, 'findById').mockResolvedValue(course as never);
    const findQuizzes = vi.spyOn(Quiz, 'find').mockReturnValue(query as never);
    vi.spyOn(Quiz, 'countDocuments').mockResolvedValue(1 as never);

    const response = await request(app)
      .get(`/api/v1/courses/${courseId}/quizzes`)
      .set('Authorization', `Bearer ${authToken(teacherId, 'teacher')}`);

    expect(response.status).toBe(200);
    expect(findQuizzes.mock.calls[0]?.[0]).toEqual({ courseId });
    expect(response.body.data[0].status).toBe('draft');
  });

  it('rejects invalid pagination and non-owner access', async () => {
    const findCourse = vi.spyOn(Course, 'findById').mockResolvedValue(course as never);

    const invalidPagination = await request(app)
      .get(`/api/v1/courses/${courseId}/quizzes?limit=51`)
      .set('Authorization', `Bearer ${authToken(teacherId, 'teacher')}`);
    expect(invalidPagination.status).toBe(422);

    const nonOwner = await request(app)
      .get(`/api/v1/courses/${courseId}/quizzes`)
      .set('Authorization', `Bearer ${authToken(otherTeacherId, 'teacher')}`);
    expect(nonOwner.status).toBe(404);
    expect(nonOwner.body.error.code).toBe('NOT_FOUND');
    expect(findCourse).toHaveBeenCalled();
  });

  it('returns 404 when a student is not actively enrolled', async () => {
    vi.spyOn(Course, 'findById').mockResolvedValue(course as never);
    const findEnrollment = vi.spyOn(Enrollment, 'findOne').mockResolvedValue(null);
    const findQuizzes = vi.spyOn(Quiz, 'find');

    const response = await request(app)
      .get(`/api/v1/courses/${courseId}/quizzes`)
      .set('Authorization', `Bearer ${authToken(studentId, 'student')}`);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
    expect(findEnrollment).toHaveBeenCalledWith({
      courseId: courseId.toString(),
      studentId: studentId.toString(),
      status: 'active',
    });
    expect(findQuizzes).not.toHaveBeenCalled();
  });

  it('creates a draft regardless of a client-supplied status', async () => {
    vi.spyOn(Course, 'findById').mockResolvedValue(course as never);
    const createdQuiz = { _id: quizId, status: 'draft' };
    const createQuiz = vi.spyOn(Quiz, 'create').mockResolvedValue(createdQuiz as never);
    const opensAt = '2026-12-01T10:00:00.000Z';
    const closesAt = '2026-12-01T11:00:00.000Z';

    const response = await request(app)
      .post(`/api/v1/courses/${courseId}/quizzes`)
      .set('Authorization', `Bearer ${authToken(teacherId, 'teacher')}`)
      .send({ title: 'New quiz', status: 'published', opensAt, closesAt, durationSec: 600 });

    expect(response.status).toBe(201);
    expect(createQuiz).toHaveBeenCalledWith(
      expect.objectContaining({
        courseId: courseId.toString(),
        authorId: teacherId.toString(),
        status: 'draft',
        opensAt: new Date(opensAt),
        closesAt: new Date(closesAt),
      }),
    );
  });

  it('rejects non-ISO quiz dates', async () => {
    vi.spyOn(Course, 'findById').mockResolvedValue(course as never);
    const createQuiz = vi.spyOn(Quiz, 'create');

    const response = await request(app)
      .post(`/api/v1/courses/${courseId}/quizzes`)
      .set('Authorization', `Bearer ${authToken(teacherId, 'teacher')}`)
      .send({ title: 'New quiz', opensAt: 'tomorrow' });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(createQuiz).not.toHaveBeenCalled();
  });

  it('hides drafts from students on the quiz detail route', async () => {
    vi.spyOn(Quiz, 'findById').mockResolvedValue({
      _id: quizId,
      courseId,
      status: 'draft',
    } as never);
    vi.spyOn(Course, 'findById').mockResolvedValue(course as never);
    vi.spyOn(Enrollment, 'findOne').mockResolvedValue({ status: 'active' } as never);

    const response = await request(app)
      .get(`/api/v1/quizzes/${quizId}`)
      .set('Authorization', `Bearer ${authToken(studentId, 'student')}`);

    expect(response.status).toBe(404);
  });

  it('never includes questions in the quiz detail response', async () => {
    vi.spyOn(Quiz, 'findById').mockResolvedValue({
      _id: quizId,
      courseId,
      authorId: teacherId,
      status: 'published',
      title: 'Published quiz',
      questions: [{ text: 'Must not be returned' }],
    } as never);
    vi.spyOn(Course, 'findById').mockResolvedValue(course as never);
    vi.spyOn(Enrollment, 'findOne').mockResolvedValue({ status: 'active' } as never);

    const response = await request(app)
      .get(`/api/v1/quizzes/${quizId}`)
      .set('Authorization', `Bearer ${authToken(studentId, 'student')}`);

    expect(response.status).toBe(200);
    expect(response.body.data.questions).toBeUndefined();
  });

  it('treats a quiz as frozen when an attempt exists even if firstAttemptAt is unset', async () => {
    const save = vi.fn();
    vi.spyOn(Quiz, 'findById').mockResolvedValue({
      _id: quizId,
      courseId,
      status: 'draft',
      firstAttemptAt: undefined,
      title: 'Existing title',
      settings: { focus: {} },
      save,
    } as never);
    vi.spyOn(Course, 'findById').mockResolvedValue(course as never);
    vi.spyOn(Attempt, 'exists').mockResolvedValue({ _id: new Types.ObjectId() } as never);

    const response = await request(app)
      .patch(`/api/v1/quizzes/${quizId}`)
      .set('Authorization', `Bearer ${authToken(teacherId, 'teacher')}`)
      .send({ title: 'Changed title' });

    expect(response.status).toBe(409);
    expect(save).not.toHaveBeenCalled();
  });

  it('requires questions, duration and a valid time window before publishing', async () => {
    const save = vi.fn();
    vi.spyOn(Quiz, 'findById').mockResolvedValue({
      _id: quizId,
      courseId,
      status: 'draft',
      save,
    } as never);
    vi.spyOn(Course, 'findById').mockResolvedValue(course as never);
    vi.spyOn(Question, 'countDocuments').mockResolvedValue(0 as never);

    const response = await request(app)
      .post(`/api/v1/quizzes/${quizId}/publish`)
      .set('Authorization', `Bearer ${authToken(teacherId, 'teacher')}`);

    expect(response.status).toBe(422);
    expect(response.body.error.details).toHaveLength(4);
    expect(save).not.toHaveBeenCalled();
  });

  it('rejects publishing when the opening time is not before the closing time', async () => {
    const save = vi.fn();
    vi.spyOn(Quiz, 'findById').mockResolvedValue({
      _id: quizId,
      courseId,
      status: 'draft',
      durationSec: 600,
      opensAt: new Date('2026-12-01T11:00:00.000Z'),
      closesAt: new Date('2026-12-01T10:00:00.000Z'),
      save,
    } as never);
    vi.spyOn(Course, 'findById').mockResolvedValue(course as never);
    vi.spyOn(Question, 'countDocuments').mockResolvedValue(1 as never);

    const response = await request(app)
      .post(`/api/v1/quizzes/${quizId}/publish`)
      .set('Authorization', `Bearer ${authToken(teacherId, 'teacher')}`);

    expect(response.status).toBe(422);
    expect(response.body.error.details).toContainEqual(
      expect.objectContaining({ field: 'closesAt' }),
    );
    expect(save).not.toHaveBeenCalled();
  });

  it('publishes a ready draft quiz', async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    const quiz = {
      _id: quizId,
      courseId,
      status: 'draft',
      durationSec: 600,
      opensAt: new Date('2026-12-01T10:00:00.000Z'),
      closesAt: new Date('2026-12-01T11:00:00.000Z'),
      save,
    };
    vi.spyOn(Quiz, 'findById').mockResolvedValue(quiz as never);
    vi.spyOn(Course, 'findById').mockResolvedValue(course as never);
    vi.spyOn(Question, 'countDocuments').mockResolvedValue(1 as never);

    const response = await request(app)
      .post(`/api/v1/quizzes/${quizId}/publish`)
      .set('Authorization', `Bearer ${authToken(teacherId, 'teacher')}`);

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe('published');
    expect(save).toHaveBeenCalledOnce();
  });

  it('only deletes draft quizzes', async () => {
    const quiz = { _id: quizId, courseId, status: 'published' };
    vi.spyOn(Quiz, 'findById').mockResolvedValue(quiz as never);
    vi.spyOn(Course, 'findById').mockResolvedValue(course as never);
    const deleteQuestions = vi.spyOn(Question, 'deleteMany');

    const response = await request(app)
      .delete(`/api/v1/quizzes/${quizId}`)
      .set('Authorization', `Bearer ${authToken(teacherId, 'teacher')}`);

    expect(response.status).toBe(409);
    expect(deleteQuestions).not.toHaveBeenCalled();
  });

  it('does not unpublish a quiz that has an attempt', async () => {
    const save = vi.fn();
    vi.spyOn(Quiz, 'findById').mockResolvedValue({
      _id: quizId,
      courseId,
      status: 'published',
      save,
    } as never);
    vi.spyOn(Course, 'findById').mockResolvedValue(course as never);
    vi.spyOn(Attempt, 'exists').mockResolvedValue({ _id: new Types.ObjectId() } as never);

    const response = await request(app)
      .post(`/api/v1/quizzes/${quizId}/unpublish`)
      .set('Authorization', `Bearer ${authToken(teacherId, 'teacher')}`);

    expect(response.status).toBe(409);
    expect(save).not.toHaveBeenCalled();
  });
});
