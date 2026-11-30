import express from 'express';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Attempt } from '../src/modules/attempts/attempt.model.js';
import { Course } from '../src/modules/courses/courses.model.js';
import { Enrollment } from '../src/modules/enrollments/enrollment.model.js';
import { Quiz } from '../src/modules/quizzes/quiz.model.js';
import { Question } from '../src/modules/questions/question.model.js';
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
  });

  // Les cas enrollments/quizzes sont désormais couverts par
  // test/enrollments/enrollment.routes.test.ts et test/quizzes/quiz.routes.test.ts
  // (routes déplacées vers les modules dans cette PR).
  describe('Attempts', () => {
    const questionId = new Types.ObjectId();
    const optionId = new Types.ObjectId();

    const publishedQuiz = {
      _id: quizId,
      courseId,
      status: 'published',
      opensAt: new Date(Date.now() - 60_000),
      closesAt: new Date(Date.now() + 3_600_000),
      durationSec: 600,
      settings: {
        maxAttempts: 2,
        focus: { mode: 'warning', maxExits: 3, maxAbsenceSec: 10 },
        release: 'immediate',
        showAnswers: 'after_close',
        leaderboard: false,
        shuffleQuestions: false,
        shuffleOptions: false,
      },
    };

    beforeEach(() => {
      // Le démarrage renvoie les questions de la tentative, sans isCorrect.
      vi.spyOn(Question, 'find').mockReturnValue({
        sort: () => ({
          lean: async () => [
            {
              _id: questionId,
              type: 'single',
              text: 'Quelle couche contient les règles métier ?',
              points: 100,
              options: [
                { id: optionId, text: 'Domaine', isCorrect: true },
              ],
            },
          ],
        }),
      } as never);
    });

    it('POST /attempts expose les questions et POST /attempts/:id/answers conserve questionId', async () => {
      const unauth = await request(app).post('/api/v1/attempts').send({ quizId, courseId });
      expect(unauth.status).toBe(401);

      vi.spyOn(Quiz, 'findById').mockResolvedValue(publishedQuiz as never);
      vi.spyOn(Enrollment, 'findOne').mockResolvedValue({ status: 'active' } as never);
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
      expect(started.body.data.answers).toEqual([]);
      expect(started.body.data.questions).toEqual([
        {
          id: questionId.toString(),
          type: 'single',
          text: 'Quelle couche contient les règles métier ?',
          points: 100,
          options: [{ id: optionId.toString(), text: 'Domaine' }],
        },
      ]);
      expect(typeof started.body.data.deadline).toBe('string');
      expect(typeof started.body.data.serverTime).toBe('number');
      expect(started.body.data.focus).toEqual({
        mode: 'warning',
        maxExits: 3,
        maxAbsenceSec: 10,
      });
      expect(attemptSaveSpy).toHaveBeenCalledTimes(1);

      vi.spyOn(Attempt, 'findById').mockResolvedValue(null as never);
      const missingAttempt = await request(app)
        .post(`/api/v1/attempts/${attemptId}/answers`)
        .set('Authorization', `Bearer ${signToken(studentId, 'student')}`)
        .send({ questionId: questionId.toString(), text: 'Ma réponse', clientSeq: 1 });
      expect(missingAttempt.status).toBe(404);

      const answers: Array<Record<string, unknown>> = [];
      const fakeSave = vi.fn().mockResolvedValue(undefined);
      vi.spyOn(Attempt, 'findById').mockResolvedValue({
        _id: attemptId,
        studentId,
        status: 'in_progress',
        exitCount: 0,
        answers,
        save: fakeSave,
      } as never);

      const invalid = await request(app)
        .post(`/api/v1/attempts/${attemptId}/answers`)
        .set('Authorization', `Bearer ${signToken(studentId, 'student')}`)
        .send({ questionId: 'q1', selectedOptionIds: [optionId.toString()], clientSeq: 1 });
      expect(invalid.status).toBe(400);
      expect(invalid.body.error.code).toBe('VALIDATION_ERROR');

      const forbidden = await request(app)
        .post(`/api/v1/attempts/${attemptId}/answers`)
        .set('Authorization', `Bearer ${signToken(new Types.ObjectId(), 'student')}`)
        .send({ questionId: questionId.toString(), clientSeq: 1 });
      expect(forbidden.status).toBe(403);
      expect(forbidden.body.error.code).toBe('FORBIDDEN');

      const saved = await request(app)
        .post(`/api/v1/attempts/${attemptId}/answers`)
        .set('Authorization', `Bearer ${signToken(studentId, 'student')}`)
        .send({
          questionId: questionId.toString(),
          selectedOptionIds: [optionId.toString()],
          clientSeq: 1,
        });
      expect(saved.status).toBe(200);
      expect(saved.body.data.status).toBe('in_progress');
      expect(fakeSave).toHaveBeenCalledTimes(1);
      expect(answers).toHaveLength(1);
      expect(String(answers[0]!.questionId)).toBe(questionId.toString());
      expect(answers[0]!.selectedOptionIds).toEqual([optionId]);

      // Revenir sur la question et réenregistrer remplace la réponse.
      const savedAgain = await request(app)
        .post(`/api/v1/attempts/${attemptId}/answers`)
        .set('Authorization', `Bearer ${signToken(studentId, 'student')}`)
        .send({ questionId: questionId.toString(), text: 'Réponse révisée', clientSeq: 2 });
      expect(savedAgain.status).toBe(200);
      expect(answers).toHaveLength(1);
      expect(answers[0]!.text).toBe('Réponse révisée');
    });

    it('POST /attempts refuse le démarrage hors fenêtre, sans tentatives restantes ou non inscrit', async () => {
      const authHeader = { Authorization: `Bearer ${signToken(studentId, 'student')}` };

      vi.spyOn(Quiz, 'findById').mockResolvedValue({ ...publishedQuiz, status: 'closed' } as never);
      vi.spyOn(Enrollment, 'findOne').mockResolvedValue({ status: 'active' } as never);
      vi.spyOn(Attempt, 'countDocuments').mockResolvedValue(0);
      const closed = await request(app)
        .post('/api/v1/attempts')
        .set(authHeader)
        .send({ quizId: quizId.toString(), courseId: courseId.toString() });
      expect(closed.status).toBe(409);
      expect(closed.body.error.code).toBe('WINDOW_CLOSED');

      vi.spyOn(Quiz, 'findById').mockResolvedValue({
        ...publishedQuiz,
        opensAt: new Date(Date.now() + 60_000),
      } as never);
      const notOpen = await request(app)
        .post('/api/v1/attempts')
        .set(authHeader)
        .send({ quizId: quizId.toString(), courseId: courseId.toString() });
      expect(notOpen.status).toBe(409);
      expect(notOpen.body.error.code).toBe('WINDOW_NOT_OPEN');

      vi.spyOn(Quiz, 'findById').mockResolvedValue(publishedQuiz as never);
      vi.spyOn(Attempt, 'countDocuments').mockResolvedValue(2);
      const noAttemptsLeft = await request(app)
        .post('/api/v1/attempts')
        .set(authHeader)
        .send({ quizId: quizId.toString(), courseId: courseId.toString() });
      expect(noAttemptsLeft.status).toBe(409);
      expect(noAttemptsLeft.body.error.code).toBe('NO_ATTEMPT_LEFT');

      vi.spyOn(Attempt, 'countDocuments').mockResolvedValue(0);
      vi.spyOn(Enrollment, 'findOne').mockResolvedValue(null);
      const notEnrolled = await request(app)
        .post('/api/v1/attempts')
        .set(authHeader)
        .send({ quizId: quizId.toString(), courseId: courseId.toString() });
      expect(notEnrolled.status).toBe(403);
      expect(notEnrolled.body.error.code).toBe('FORBIDDEN');
    });

    it('POST /attempts/:id/answers rejette et journalise une sauvegarde apres le deadline', async () => {
      const fakeSave = vi.fn().mockResolvedValue(undefined);
      const rejectedSaves: unknown[] = [];
      vi.spyOn(Attempt, 'findById').mockResolvedValue({
        _id: attemptId,
        studentId,
        status: 'in_progress',
        exitCount: 0,
        deadline: new Date(Date.now() - 60_000),
        answers: [],
        rejectedSaves,
        save: fakeSave,
      } as never);

      const res = await request(app)
        .post(`/api/v1/attempts/${attemptId}/answers`)
        .set('Authorization', `Bearer ${signToken(studentId, 'student')}`)
        .send({ questionId: questionId.toString(), text: 'Trop tard', clientSeq: 7 });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('ATTEMPT_EXPIRED');
      expect(fakeSave).toHaveBeenCalledTimes(1);
      expect(rejectedSaves).toHaveLength(1);
      expect(rejectedSaves[0]).toEqual({ clientSeq: 7, rejectedAt: expect.any(Date) });
    });

    it('GET /attempts/:id autorise l access de l enseignant proprietaire du cours', async () => {
      vi.spyOn(Attempt, 'findById').mockResolvedValue({
        _id: attemptId,
        studentId,
        status: 'submitted',
        exitCount: 1,
        answers: [],
        save: vi.fn(),
      } as never);
      vi.spyOn(Quiz, 'findById').mockResolvedValue({ ...publishedQuiz } as never);
      vi.spyOn(Course, 'findById').mockResolvedValue({ _id: courseId, teacherId } as never);

      const teacherRes = await request(app)
        .get(`/api/v1/attempts/${attemptId}`)
        .set('Authorization', `Bearer ${signToken(teacherId, 'teacher')}`);
      expect(teacherRes.status).toBe(200);

      vi.spyOn(Course, 'findById').mockResolvedValue({ _id: courseId, teacherId: new Types.ObjectId() } as never);
      const otherTeacherRes = await request(app)
        .get(`/api/v1/attempts/${attemptId}`)
        .set('Authorization', `Bearer ${signToken(teacherId, 'teacher')}`);
      expect(otherTeacherRes.status).toBe(404);
      expect(otherTeacherRes.body.error.code).toBe('NOT_FOUND');
    });

    it('POST /attempts/:id/answers refuse une tentative terminée', async () => {
      vi.spyOn(Attempt, 'findById').mockResolvedValue({
        _id: attemptId,
        studentId,
        status: 'submitted',
        answers: [],
        save: vi.fn(),
      } as never);
      const res = await request(app)
        .post(`/api/v1/attempts/${attemptId}/answers`)
        .set('Authorization', `Bearer ${signToken(studentId, 'student')}`)
        .send({ questionId: questionId.toString(), text: 'Trop tard', clientSeq: 1 });
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('ATTEMPT_ENDED');
    });
  });
});
