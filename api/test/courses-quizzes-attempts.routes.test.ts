import express from 'express';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Attempt } from '../src/modules/attempts/attempt.model.js';
import { Course } from '../src/modules/courses/courses.model.js';
import { Quiz } from '../src/modules/quizzes/quiz.model.js';
import apiRoutes from '../src/routes/api.routes.js';

const JWT_SECRET = 'a'.repeat(32);

function createTestApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/v1', apiRoutes);
  return app;
}

function signToken(userId: Types.ObjectId, role: 'student' | 'teacher' | 'admin'): string {
  return jwt.sign({ _id: userId.toString(), email: `${role}@evalio.test`, role }, JWT_SECRET, {
    expiresIn: '1h',
  });
}

describe('Courses, Enrollments, Quizzes & Attempts routes', () => {
  const app = createTestApp();
  const teacherId = new Types.ObjectId();
  const studentId = new Types.ObjectId();
  const courseId = new Types.ObjectId();
  const quizId = new Types.ObjectId();
  const attemptId = new Types.ObjectId();

  beforeEach(() => {
    process.env.JWT_ACCESS_SECRET = JWT_SECRET;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Courses & Enrollments', () => {
    it('POST /courses rejects unauthenticated (401) and student role (403)', async () => {
      const unauth = await request(app).post('/api/v1/courses').send({ title: 'Algo 101' });
      expect(unauth.status).toBe(401);
      expect(unauth.body.error.code).toBe('AUTH_ERROR');

      const asStudent = await request(app)
        .post('/api/v1/courses')
        .set('Authorization', `Bearer ${signToken(studentId, 'student')}`)
        .send({ title: 'Algo 101' });
      expect(asStudent.status).toBe(403);
      expect(asStudent.body.error.code).toBe('AUTH_ERROR');
    });

    it('POST /courses validates body and allows teacher to create a course', async () => {
      const invalid = await request(app)
        .post('/api/v1/courses')
        .set('Authorization', `Bearer ${signToken(teacherId, 'teacher')}`)
        .send({});
      expect(invalid.status).toBe(400);
      expect(invalid.body.error.code).toBe('VALIDATION_ERROR');

      const saveSpy = vi.spyOn(Course.prototype, 'save').mockResolvedValue(undefined as never);
      const ok = await request(app)
        .post('/api/v1/courses')
        .set('Authorization', `Bearer ${signToken(teacherId, 'teacher')}`)
        .send({ title: 'Algorithmique', code: 'INFO-101' });

      expect(ok.status).toBe(201);
      expect(ok.body.data.title).toBe('Algorithmique');
      expect(ok.body.data.joinCode).toBeTypeOf('string');
      expect(saveSpy).toHaveBeenCalledTimes(1);
    });

    it('GET /courses and GET /courses/:courseId require auth and return 404 when missing', async () => {
      const unauth = await request(app).get('/api/v1/courses');
      expect(unauth.status).toBe(401);

      vi.spyOn(Course, 'find').mockResolvedValue([{ _id: courseId, title: 'Algo' }] as never);
      const list = await request(app)
        .get('/api/v1/courses')
        .set('Authorization', `Bearer ${signToken(studentId, 'student')}`);
      expect(list.status).toBe(200);
      expect(list.body.data).toHaveLength(1);

      vi.spyOn(Course, 'findById').mockResolvedValue(null as never);
      const notFound = await request(app)
        .get(`/api/v1/courses/${courseId}`)
        .set('Authorization', `Bearer ${signToken(studentId, 'student')}`);
      expect(notFound.status).toBe(404);
      expect(notFound.body.error.code).toBe('NOT_FOUND');

      vi.spyOn(Course, 'findById').mockResolvedValue({ _id: courseId, title: 'Algo' } as never);
      const found = await request(app)
        .get(`/api/v1/courses/${courseId}`)
        .set('Authorization', `Bearer ${signToken(studentId, 'student')}`);
      expect(found.status).toBe(200);
      expect(found.body.data.title).toBe('Algo');
    });

    it('POST /enrollments validates joinCode, returns 404 on unknown code, 201 on match', async () => {
      const unauth = await request(app).post('/api/v1/enrollments').send({ joinCode: 'ABCD1234' });
      expect(unauth.status).toBe(401);

      const missing = await request(app)
        .post('/api/v1/enrollments')
        .set('Authorization', `Bearer ${signToken(studentId, 'student')}`)
        .send({});
      expect(missing.status).toBe(400);
      expect(missing.body.error.code).toBe('VALIDATION_ERROR');

      vi.spyOn(Course, 'findOne').mockResolvedValue(null as never);
      const notFound = await request(app)
        .post('/api/v1/enrollments')
        .set('Authorization', `Bearer ${signToken(studentId, 'student')}`)
        .send({ joinCode: 'UNKNOWN' });
      expect(notFound.status).toBe(404);

      vi.spyOn(Course, 'findOne').mockResolvedValue({
        _id: courseId,
        title: 'Algo',
        joinCode: 'ABCD1234',
      } as never);
      const ok = await request(app)
        .post('/api/v1/enrollments')
        .set('Authorization', `Bearer ${signToken(studentId, 'student')}`)
        .send({ joinCode: 'abcd1234' });
      expect(ok.status).toBe(201);
      expect(ok.body.data.id).toBe(courseId.toString());
    });
  });

  describe('Quizzes & Attempts', () => {
    const validQuizPayload = {
      title: 'Examen Final',
      status: 'draft',
      settings: {
        maxAttempts: 1,
        focus: { mode: 'warning', maxExits: 3, maxAbsenceSec: 10 },
        release: 'after_deliberation',
        showAnswers: 'after_close',
      },
    };

    it('POST /quizzes rejects student (403) and allows teacher (201)', async () => {
      const asStudent = await request(app)
        .post('/api/v1/quizzes')
        .set('Authorization', `Bearer ${signToken(studentId, 'student')}`)
        .send(validQuizPayload);
      expect(asStudent.status).toBe(403);
      expect(asStudent.body.error.code).toBe('AUTH_ERROR');

      const saveSpy = vi.spyOn(Quiz.prototype, 'save').mockResolvedValue(undefined as never);
      const asTeacher = await request(app)
        .post('/api/v1/quizzes')
        .set('Authorization', `Bearer ${signToken(teacherId, 'teacher')}`)
        .send(validQuizPayload);
      expect(asTeacher.status).toBe(201);
      expect(asTeacher.body.data.title).toBe('Examen Final');
      expect(saveSpy).toHaveBeenCalledTimes(1);
    });

    it('GET /courses/:courseId/quizzes and GET /quizzes require auth and return lists', async () => {
      const unauth = await request(app).get('/api/v1/quizzes');
      expect(unauth.status).toBe(401);

      vi.spyOn(Quiz, 'find').mockResolvedValue([{ _id: quizId, title: 'Quiz 1' }] as never);
      const byCourse = await request(app)
        .get(`/api/v1/courses/${courseId}/quizzes`)
        .set('Authorization', `Bearer ${signToken(studentId, 'student')}`);
      expect(byCourse.status).toBe(200);
      expect(byCourse.body.data).toHaveLength(1);

      const published = await request(app)
        .get('/api/v1/quizzes')
        .set('Authorization', `Bearer ${signToken(studentId, 'student')}`);
      expect(published.status).toBe(200);
      expect(published.body.data).toHaveLength(1);
    });

    it('POST /attempts starts an attempt and POST /attempts/:id/answers saves an answer', async () => {
      const unauth = await request(app).post('/api/v1/attempts').send({ quizId, courseId });
      expect(unauth.status).toBe(401);

      vi.spyOn(Attempt, 'countDocuments').mockResolvedValue(0);
      const attemptSaveSpy = vi
        .spyOn(Attempt.prototype, 'save')
        .mockResolvedValue(undefined as never);
      const started = await request(app)
        .post('/api/v1/attempts')
        .set('Authorization', `Bearer ${signToken(studentId, 'student')}`)
        .send({ quizId: quizId.toString(), courseId: courseId.toString() });
      expect(started.status).toBe(201);
      expect(started.body.data.status).toBe('in_progress');
      expect(attemptSaveSpy).toHaveBeenCalledTimes(1);

      vi.spyOn(Attempt, 'findById').mockResolvedValue(null as never);
      const missingAttempt = await request(app)
        .post(`/api/v1/attempts/${attemptId}/answers`)
        .set('Authorization', `Bearer ${signToken(studentId, 'student')}`)
        .send({ text: 'Ma réponse', clientSeq: 1 });
      expect(missingAttempt.status).toBe(404);

      const fakeSave = vi.fn().mockResolvedValue(undefined);
      vi.spyOn(Attempt, 'findById').mockResolvedValue({
        _id: attemptId,
        status: 'in_progress',
        exitCount: 0,
        answers: [],
        save: fakeSave,
      } as never);

      const saved = await request(app)
        .post(`/api/v1/attempts/${attemptId}/answers`)
        .set('Authorization', `Bearer ${signToken(studentId, 'student')}`)
        .send({ selectedOptionIds: ['opt1'], clientSeq: 1 });
      expect(saved.status).toBe(200);
      expect(saved.body.data.status).toBe('in_progress');
      expect(fakeSave).toHaveBeenCalledTimes(1);
    });
  });
});
