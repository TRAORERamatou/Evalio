import express from 'express';
import { Types } from 'mongoose';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Attempt } from '../src/modules/attempts/attempt.model.js';
import { Quiz } from '../src/modules/quizzes/quiz.model.js';
import apiRoutes from '../src/routes/api.routes.js';
import { assertCourseOwner } from '../src/modules/grading/grading.policy.js';

const JWT_SECRET = 'test-access-secret';

vi.mock('../src/modules/grading/grading.policy.js', () => ({
  assertCourseOwner: vi.fn(),
}));

function createTestApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/v1', apiRoutes);
  return app;
}

function authToken(userId: string, role = 'student'): string {
  return jwt.sign({ _id: userId, email: 'u@example.test', role }, JWT_SECRET, { expiresIn: '1h' });
}

describe('Routes tentative — result, exits, heartbeat (récupération PR #34)', () => {
  const app = createTestApp();
  const ownerId = new Types.ObjectId();
  const attemptId = new Types.ObjectId();
  const quizId = new Types.ObjectId();
  const save = vi.fn().mockResolvedValue(undefined);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const fakeAttempt: any = {
    _id: attemptId,
    quizId,
    courseId: new Types.ObjectId(),
    studentId: ownerId,
    status: 'in_progress',
    exitCount: 0,
    exits: [],
    answers: [],
    score: 0,
    maxScore: 100,
    endReason: undefined,
    endedAt: undefined,
    deadline: new Date(Date.now() + 60_000),
    lastHeartbeatAt: undefined,
    save,
  };

  beforeEach(() => {
    process.env.JWT_ACCESS_SECRET = JWT_SECRET;
    fakeAttempt.status = 'in_progress';
    fakeAttempt.exitCount = 0;
    fakeAttempt.exits = [];
    fakeAttempt.endReason = undefined;
    fakeAttempt.endedAt = undefined;
    fakeAttempt.lastHeartbeatAt = undefined;
    fakeAttempt.deadline = new Date(Date.now() + 60_000);
    save.mockClear();
    vi.spyOn(Attempt, 'findById').mockResolvedValue(fakeAttempt as never);
    vi.mocked(assertCourseOwner).mockResolvedValue(undefined as never);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('GET /result renvoie 403 NOT_RELEASED pour l étudiant si quiz non released', async () => {
    vi.spyOn(Quiz, 'findById').mockReturnValue({ select: () => ({ lean: async () => ({ status: 'closed' }) }) } as never);
    const res = await request(app)
      .get(`/api/v1/attempts/${attemptId}/result`)
      .set('Authorization', `Bearer ${authToken(ownerId.toString())}`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('NOT_RELEASED');
  });

  it('GET /result renvoie 200 pour l étudiant quand quiz released', async () => {
    vi.spyOn(Quiz, 'findById').mockReturnValue({ select: () => ({ lean: async () => ({ status: 'released' }) }) } as never);
    const res = await request(app)
      .get(`/api/v1/attempts/${attemptId}/result`)
      .set('Authorization', `Bearer ${authToken(ownerId.toString())}`);
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(attemptId.toString());
  });

  it('POST /exits est idempotent par clientEventId', async () => {
    const eventId = new Types.ObjectId().toString();
    vi.spyOn(Quiz, 'findById').mockReturnValue({ select: () => ({ lean: async () => ({ settings: { focus: { maxExits: 3 } } }) }) } as never);
    const r1 = await request(app)
      .post(`/api/v1/attempts/${attemptId}/exits`)
      .set('Authorization', `Bearer ${authToken(ownerId.toString())}`)
      .send({ clientEventId: eventId, durationMs: 1000 });
    expect(r1.status).toBe(200);
    expect(r1.body.data.exitCount).toBe(1);

    // rejouer le même event -> pas d'incrément
    vi.spyOn(Attempt, 'findById').mockResolvedValue(fakeAttempt as never);
    const r2 = await request(app)
      .post(`/api/v1/attempts/${attemptId}/exits`)
      .set('Authorization', `Bearer ${authToken(ownerId.toString())}`)
      .send({ clientEventId: eventId, durationMs: 1000 });
    expect(r2.status).toBe(200);
    expect(r2.body.data.exitCount).toBe(1);
  });

  it('POST /heartbeat renvoie 409 si tentative terminée', async () => {
    fakeAttempt.status = 'submitted';
    const res = await request(app)
      .post(`/api/v1/attempts/${attemptId}/heartbeat`)
      .set('Authorization', `Bearer ${authToken(ownerId.toString())}`)
      .send({});
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ATTEMPT_ENDED');
  });
});
