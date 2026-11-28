import express from 'express';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const TEST_SECRET = 'a'.repeat(32);

const teacherAId = new Types.ObjectId();
const teacherBId = new Types.ObjectId();
const studentId = new Types.ObjectId();
const courseId = new Types.ObjectId();
const quizId = new Types.ObjectId();
const writtenQuestionId = new Types.ObjectId();
const attemptId = new Types.ObjectId();

function signToken(userId: Types.ObjectId, role: string) {
  return jwt.sign({ _id: userId.toString(), email: `${role}@evalio.test`, role }, TEST_SECRET, {
    expiresIn: '1h',
  });
}

const mocks = vi.hoisted(() => ({
  courseFindById: vi.fn(),
  quizFindById: vi.fn(),
  questionFind: vi.fn(),
  questionFindById: vi.fn(),
  questionCountDocuments: vi.fn(),
  attemptFindById: vi.fn(),
  attemptFind: vi.fn(),
  attemptCountDocuments: vi.fn(),
  gradeRevisionCreate: vi.fn(),
  gradeRevisionFind: vi.fn(),
}));

vi.mock('../../src/modules/courses/courses.model.js', () => ({
  Course: { findById: mocks.courseFindById },
}));

vi.mock('../../src/modules/quizzes/quiz.model.js', () => ({
  Quiz: { findById: mocks.quizFindById },
}));

vi.mock('../../src/modules/questions/question.model.js', () => ({
  Question: {
    find: mocks.questionFind,
    findById: mocks.questionFindById,
    countDocuments: mocks.questionCountDocuments,
  },
}));

vi.mock('../../src/modules/attempts/attempt.model.js', () => ({
  Attempt: {
    findById: mocks.attemptFindById,
    find: mocks.attemptFind,
    countDocuments: mocks.attemptCountDocuments,
  },
}));

vi.mock('../../src/modules/grading/grade-revision.model.js', () => ({
  GradeRevision: {
    create: mocks.gradeRevisionCreate,
    find: mocks.gradeRevisionFind,
  },
}));

import { gradingRouter } from '../../src/modules/grading/grading.routes.js';

const app = express();
app.use(express.json());
app.use('/api/v1', gradingRouter);

describe('T26 — Grading, deliberation, release & grade revisions', () => {
  const teacherAToken = signToken(teacherAId, 'teacher');
  const teacherBToken = signToken(teacherBId, 'teacher');
  const studentToken = signToken(studentId, 'student');

  beforeAll(() => {
    process.env.JWT_ACCESS_SECRET = TEST_SECRET;
  });

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.courseFindById.mockResolvedValue({
      _id: courseId,
      teacherId: teacherAId,
    });
  });

  it('T08 — rejects student role with 403 and non-owner teacher B with 404', async () => {
    const resStudent = await request(app)
      .post(`/api/v1/quizzes/${quizId}/deliberate`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(resStudent.status).toBe(403);

    mocks.quizFindById.mockResolvedValue({
      _id: quizId,
      courseId,
      status: 'closed',
      settings: { release: 'after_deliberation' },
    });

    const resTeacherB = await request(app)
      .post(`/api/v1/quizzes/${quizId}/deliberate`)
      .set('Authorization', `Bearer ${teacherBToken}`);
    expect(resTeacherB.status).toBe(404);
    expect(resTeacherB.body.error.code).toBe('NOT_FOUND');
  });

  it('T08 — denies students and non-owner teachers on every grading endpoint', async () => {
    mocks.attemptFindById.mockResolvedValue({
      _id: attemptId,
      quizId,
      courseId,
      status: 'graded',
      answers: [{ questionId: writtenQuestionId, awarded: 350, savedAt: new Date() }],
      save: vi.fn().mockResolvedValue(undefined),
    });
    mocks.quizFindById.mockResolvedValue({
      _id: quizId,
      courseId,
      status: 'closed',
      settings: { release: 'after_deliberation' },
      save: vi.fn().mockResolvedValue(undefined),
    });

    const endpoints = [
      () =>
        request(app)
          .patch(`/api/v1/attempts/${attemptId}/grades/${writtenQuestionId}`)
          .send({ awarded: 200, reason: 'Adjustment' }),
      () => request(app).get(`/api/v1/attempts/${attemptId}/revisions`),
      () => request(app).post(`/api/v1/quizzes/${quizId}/deliberate`),
      () => request(app).post(`/api/v1/quizzes/${quizId}/release`),
    ];

    for (const call of endpoints) {
      const asStudent = await call().set('Authorization', `Bearer ${studentToken}`);
      expect(asStudent.status).toBe(403);
      expect(asStudent.body.error.code).toBe('AUTH_ERROR');

      const asOtherTeacher = await call().set('Authorization', `Bearer ${teacherBToken}`);
      expect(asOtherTeacher.status).toBe(404);
      expect(asOtherTeacher.body.error.code).toBe('NOT_FOUND');
    }
  });

  it('T10 — PATCH grade updates score, status and appends a grade revision', async () => {
    const saveAttempt = vi.fn().mockResolvedValue(undefined);
    mocks.attemptFindById.mockResolvedValue({
      _id: attemptId,
      quizId,
      courseId,
      studentId,
      status: 'pending_grading',
      score: 0,
      maxScore: 500,
      answers: [
        {
          questionId: writtenQuestionId,
          text: 'Answer text',
          savedAt: new Date(),
        },
      ],
      save: saveAttempt,
    });
    mocks.quizFindById.mockResolvedValue({
      _id: quizId,
      courseId,
      status: 'closed',
    });
    mocks.questionFindById.mockResolvedValue({
      _id: writtenQuestionId,
      quizId,
      type: 'written',
      points: 500,
    });
    mocks.questionFind.mockReturnValue({
      select: vi.fn().mockResolvedValue([{ _id: writtenQuestionId }]),
    });
    mocks.gradeRevisionCreate.mockResolvedValue({
      _id: new Types.ObjectId(),
      attemptId,
      questionId: writtenQuestionId,
      oldValue: 0,
      newValue: 350,
      authorId: teacherAId,
      reason: 'Good explanation',
      createdAt: new Date(),
    });

    const res = await request(app)
      .patch(`/api/v1/attempts/${attemptId}/grades/${writtenQuestionId}`)
      .set('Authorization', `Bearer ${teacherAToken}`)
      .send({ awarded: 350, comment: 'Well argued', reason: 'Good explanation' });

    expect(res.status).toBe(200);
    expect(res.body.data.attempt.score).toBe(350);
    expect(res.body.data.attempt.status).toBe('graded');
    expect(res.body.data.revision.oldValue).toBe(0);
    expect(res.body.data.revision.newValue).toBe(350);
    expect(saveAttempt).toHaveBeenCalledTimes(1);
    expect(mocks.gradeRevisionCreate).toHaveBeenCalledTimes(1);
  });

  it('rejects awarded points above question points and missing reason after deliberation', async () => {
    mocks.attemptFindById.mockResolvedValue({
      _id: attemptId,
      quizId,
      courseId,
      studentId,
      status: 'graded',
      answers: [{ questionId: writtenQuestionId, awarded: 300, savedAt: new Date() }],
    });
    mocks.quizFindById.mockResolvedValue({
      _id: quizId,
      courseId,
      status: 'deliberated',
    });
    mocks.questionFindById.mockResolvedValue({
      _id: writtenQuestionId,
      quizId,
      type: 'written',
      points: 500,
    });

    const tooHigh = await request(app)
      .patch(`/api/v1/attempts/${attemptId}/grades/${writtenQuestionId}`)
      .set('Authorization', `Bearer ${teacherAToken}`)
      .send({ awarded: 600, reason: 'Adjustment' });
    expect(tooHigh.status).toBe(422);
    expect(tooHigh.body.error.code).toBe('VALIDATION_ERROR');

    const missingReason = await request(app)
      .patch(`/api/v1/attempts/${attemptId}/grades/${writtenQuestionId}`)
      .set('Authorization', `Bearer ${teacherAToken}`)
      .send({ awarded: 400 });
    expect(missingReason.status).toBe(422);
    expect(missingReason.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('T09 — refuses deliberation if attempts are in progress or written answers ungraded', async () => {
    const saveQuiz = vi.fn().mockResolvedValue(undefined);
    mocks.quizFindById.mockResolvedValue({
      _id: quizId,
      courseId,
      status: 'closed',
      save: saveQuiz,
    });

    mocks.attemptFind.mockResolvedValue([{ _id: attemptId, status: 'in_progress', answers: [] }]);
    const resInProgress = await request(app)
      .post(`/api/v1/quizzes/${quizId}/deliberate`)
      .set('Authorization', `Bearer ${teacherAToken}`);
    expect(resInProgress.status).toBe(409);
    expect(resInProgress.body.error.code).toBe('IN_PROGRESS');

    mocks.attemptFind.mockResolvedValue([
      { _id: attemptId, status: 'pending_grading', answers: [] },
    ]);
    mocks.questionFind.mockReturnValue({
      select: vi.fn().mockResolvedValue([{ _id: writtenQuestionId }]),
    });
    const resUngraded = await request(app)
      .post(`/api/v1/quizzes/${quizId}/deliberate`)
      .set('Authorization', `Bearer ${teacherAToken}`);
    expect(resUngraded.status).toBe(409);
    expect(resUngraded.body.error.code).toBe('UNGRADED');

    mocks.attemptFind.mockResolvedValue([
      {
        _id: attemptId,
        status: 'graded',
        answers: [{ questionId: writtenQuestionId, awarded: 400 }],
      },
    ]);
    const resOk = await request(app)
      .post(`/api/v1/quizzes/${quizId}/deliberate`)
      .set('Authorization', `Bearer ${teacherAToken}`);
    expect(resOk.status).toBe(200);
    expect(resOk.body.data.status).toBe('deliberated');
    expect(saveQuiz).toHaveBeenCalledTimes(1);
  });

  it('releases quiz after deliberation and allows immediate release only for choice-only quizzes', async () => {
    const saveQuiz = vi.fn().mockResolvedValue(undefined);
    mocks.quizFindById.mockResolvedValue({
      _id: quizId,
      courseId,
      status: 'closed',
      settings: { release: 'immediate' },
      save: saveQuiz,
    });
    mocks.questionCountDocuments.mockResolvedValue(1);
    mocks.attemptCountDocuments.mockResolvedValue(0);

    const resBlocked = await request(app)
      .post(`/api/v1/quizzes/${quizId}/release`)
      .set('Authorization', `Bearer ${teacherAToken}`);
    expect(resBlocked.status).toBe(409);

    mocks.questionCountDocuments.mockResolvedValue(0);
    const resImmediate = await request(app)
      .post(`/api/v1/quizzes/${quizId}/release`)
      .set('Authorization', `Bearer ${teacherAToken}`)
      .send({ appealDeadline: '2026-12-10T23:59:59.000Z' });
    expect(resImmediate.status).toBe(200);
    expect(resImmediate.body.data.status).toBe('released');
    expect(saveQuiz).toHaveBeenCalledTimes(1);
  });

  it('lists grade revisions for an owned attempt', async () => {
    mocks.attemptFindById.mockResolvedValue({
      _id: attemptId,
      courseId,
    });
    mocks.gradeRevisionFind.mockReturnValue({
      sort: vi.fn().mockResolvedValue([
        {
          _id: new Types.ObjectId(),
          attemptId,
          questionId: writtenQuestionId,
          oldValue: 300,
          newValue: 400,
          authorId: teacherAId,
          reason: 'Re-evaluated',
        },
      ]),
    });

    const res = await request(app)
      .get(`/api/v1/attempts/${attemptId}/revisions`)
      .set('Authorization', `Bearer ${teacherAToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].reason).toBe('Re-evaluated');
  });
});
