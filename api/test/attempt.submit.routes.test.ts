import express from 'express';
import { Types } from 'mongoose';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Attempt } from '../src/modules/attempts/attempt.model.js';
import { Quiz } from '../src/modules/quizzes/quiz.model.js';
import { Question } from '../src/modules/questions/question.model.js';
import apiRoutes from '../src/routes/api.routes.js';

const JWT_SECRET = 'test-access-secret';

/// Application minimale : on monte uniquement le routeur API sous test.
function createTestApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/v1', apiRoutes);
  return app;
}

/// Jeton signé localement : aucun serveur ni base de données requise.
function authToken(userId: string): string {
  return jwt.sign(
    { _id: userId, email: 'student@example.test', role: 'student' },
    JWT_SECRET,
    { expiresIn: '1h' }
  );
}

describe('Routes de tentative (soumission et détail)', () => {
  const app = createTestApp();
  const ownerId = new Types.ObjectId();
  const otherId = new Types.ObjectId();
  const attemptId = new Types.ObjectId();
  const quizId = new Types.ObjectId();
  const questionId = new Types.ObjectId();
  const optionId = new Types.ObjectId();
  const save = vi.fn().mockResolvedValue(undefined);
  // Faux document : les handlers ne font que lire les champs et appeler save().
  const fakeAttempt = {
    _id: attemptId,
    quizId,
    courseId: new Types.ObjectId(),
    studentId: ownerId,
    status: 'in_progress',
    exitCount: 2,
    answers: [
      { questionId, selectedOptionIds: [optionId], savedAt: new Date() },
    ],
    save,
    endReason: undefined,
    endedAt: undefined,
    score: 0,
    maxScore: 0,
  };

  let findById: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    process.env.JWT_ACCESS_SECRET = JWT_SECRET;
    fakeAttempt.status = 'in_progress';
    fakeAttempt.endReason = undefined;
    fakeAttempt.endedAt = undefined;
    fakeAttempt.score = 0;
    fakeAttempt.maxScore = 0;
    fakeAttempt.answers = [{ questionId, selectedOptionIds: [optionId], savedAt: new Date() }];
    save.mockClear();
    findById = vi.spyOn(Attempt, 'findById').mockResolvedValue(fakeAttempt as never);
    vi.spyOn(Quiz, 'findById').mockResolvedValue({
      _id: quizId,
      courseId: new Types.ObjectId(),
      status: 'closed',
    } as never);
    vi.spyOn(Question, 'find').mockReturnValue({
      select: vi.fn().mockReturnValue({
        lean: async () => [
          {
            _id: questionId,
            quizId,
            type: 'single',
            points: 100,
            correctOptionIds: [optionId],
          },
        ],
      }),
    } as never);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('exige une authentification pour soumettre', async () => {
    const res = await request(app).post(`/api/v1/attempts/${attemptId}/submit`);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('AUTH_ERROR');
    expect(save).not.toHaveBeenCalled();
  });

  it('renvoie 404 quand la tentative n existe pas', async () => {
    findById.mockResolvedValue(null as never);
    const res = await request(app)
      .post(`/api/v1/attempts/${attemptId}/submit`)
      .set('Authorization', `Bearer ${authToken(ownerId.toString())}`);
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('refuse la soumission par un étudiant qui n est pas propriétaire', async () => {
    const res = await request(app)
      .post(`/api/v1/attempts/${attemptId}/submit`)
      .set('Authorization', `Bearer ${authToken(otherId.toString())}`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
    expect(fakeAttempt.status).toBe('in_progress');
    expect(save).not.toHaveBeenCalled();
  });

  it('soumet la tentative du propriétaire et renvoie le résumé', async () => {
    const res = await request(app)
      .post(`/api/v1/attempts/${attemptId}/submit`)
      .set('Authorization', `Bearer ${authToken(ownerId.toString())}`);
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('graded');
    expect(res.body.data.endReason).toBe('submitted');
    expect(res.body.data.score).toBe(100);
    expect(res.body.data.maxScore).toBe(100);
    expect(res.body.data.id).toBe(attemptId.toString());
    expect(fakeAttempt.status).toBe('graded');
    expect(fakeAttempt.endReason).toBe('submitted');
    expect(fakeAttempt.endedAt).toBeInstanceOf(Date);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('ne re-Grade pas une tentative déjà soumise (idempotence)', async () => {
    fakeAttempt.status = 'graded';
    const res = await request(app)
      .post(`/api/v1/attempts/${attemptId}/submit`)
      .set('Authorization', `Bearer ${authToken(ownerId.toString())}`);
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('graded');
    expect(save).not.toHaveBeenCalled();
  });

  it('renvoie la tentative au propriétaire', async () => {
    const res = await request(app)
      .get(`/api/v1/attempts/${attemptId}`)
      .set('Authorization', `Bearer ${authToken(ownerId.toString())}`);
    expect(res.status).toBe(200);
    expect(res.body.data._id).toBe(attemptId.toString());
    expect(res.body.data.status).toBe('in_progress');
    expect(res.body.data.exitCount).toBe(2);
  });

  it('refuse le détail de la tentative à un autre étudiant', async () => {
    const res = await request(app)
      .get(`/api/v1/attempts/${attemptId}`)
      .set('Authorization', `Bearer ${authToken(otherId.toString())}`);
    expect(res.status).toBe(403);
  });

  it('accepte le statut submitted dans le modèle', async () => {
    const attempt = new Attempt({
      quizId: new Types.ObjectId(),
      courseId: new Types.ObjectId(),
      studentId: ownerId,
      number: 1,
      status: 'submitted',
    });
    await expect(attempt.validate()).resolves.toBeUndefined();
    expect(attempt.status).toBe('submitted');
  });
});
