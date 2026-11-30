import express from 'express';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const TEST_SECRET = 'a'.repeat(32);
const teacherId = new Types.ObjectId();
const courseId = new Types.ObjectId();
const quizId = new Types.ObjectId();

const mocks = vi.hoisted(() => ({
  courseFindById: vi.fn(),
  quizFindById: vi.fn(),
  questionCtor: vi.fn(),
  questionFind: vi.fn(),
  questionCountDocuments: vi.fn(),
  attemptCountDocuments: vi.fn(),
  userFindOne: vi.fn(),
}));

vi.mock('../src/modules/courses/courses.model.js', () => ({
  Course: { findById: mocks.courseFindById },
}));

vi.mock('../src/modules/quizzes/quiz.model.js', () => ({
  Quiz: { findById: mocks.quizFindById },
}));

vi.mock('../src/modules/questions/question.model.js', () => ({
  Question: Object.assign(
    vi.fn().mockImplementation(function (data: unknown) {
      mocks.questionCtor(data);
      return { ...(data as object), _id: new Types.ObjectId(), save: vi.fn() };
    }),
    {
      findById: vi.fn(),
      find: mocks.questionFind,
      countDocuments: mocks.questionCountDocuments,
    },
  ),
}));

vi.mock('../src/modules/attempts/attempt.model.js', () => ({
  Attempt: { findById: vi.fn(), countDocuments: mocks.attemptCountDocuments },
}));

vi.mock('../src/modules/users/users.model.js', () => ({
  User: { findOne: mocks.userFindOne },
}));

import apiRoutes from '../src/routes/api.routes.js';

const app = express();
app.use(express.json());
app.use('/api/v1', apiRoutes);

function token(role: string, userId: Types.ObjectId = teacherId): string {
  return jwt.sign(
    { _id: userId.toString(), email: `${role}@evalio.test`, role },
    TEST_SECRET,
    { expiresIn: '1h' },
  );
}

describe('Routes B3/C1/C2 ajoutées au routeur API', () => {
  beforeAll(() => {
    process.env.JWT_ACCESS_SECRET = TEST_SECRET;
  });

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.courseFindById.mockResolvedValue({ _id: courseId, teacherId });
    mocks.questionCountDocuments.mockResolvedValue(1);
    mocks.attemptCountDocuments.mockResolvedValue(0);
  });

  it('réserve les routes d administration aux rôles autorisés', async () => {
    const asStudent = await request(app)
      .get('/api/v1/admin/programmes')
      .set('Authorization', `Bearer ${token('student')}`);
    expect(asStudent.status).toBe(403);
    expect(asStudent.body.error.code).toBe('AUTH_ERROR');

    const asAdmin = await request(app)
      .get('/api/v1/admin/programmes')
      .set('Authorization', `Bearer ${token('admin')}`);
    expect(asAdmin.status).toBe(200);
    expect(asAdmin.body.data).toEqual([]);
  });

  it('crée les ressources C1 et met à jour l échelle de notation', async () => {
    const created = await request(app)
      .post('/api/v1/admin/programmes')
      .set('Authorization', `Bearer ${token('admin')}`)
      .send({ name: 'Licence Informatique', level: 'L3' });
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({ name: 'Licence Informatique', level: 'L3' });

    const scale = await request(app)
      .put('/api/v1/admin/grading-scale')
      .set('Authorization', `Bearer ${token('admin')}`)
      .send({ scale: [{ min: 0, max: 20 }] });
    expect(scale.status).toBe(200);
    expect(scale.body.data.scale).toHaveLength(1);
  });

  it('réserve les routes de super-administration au rôle super_admin', async () => {
    const asAdmin = await request(app)
      .post('/api/v1/super/schools')
      .set('Authorization', `Bearer ${token('admin')}`)
      .send({ name: 'WoeLab', location: 'Koudougou' });
    expect(asAdmin.status).toBe(403);

    const asSuper = await request(app)
      .post('/api/v1/super/schools')
      .set('Authorization', `Bearer ${token('super_admin')}`)
      .send({ name: 'WoeLab', location: 'Koudougou' });
    expect(asSuper.status).toBe(201);
    expect(asSuper.body.data).toMatchObject({ name: 'WoeLab', location: 'Koudougou' });

    const stats = await request(app)
      .get('/api/v1/super/stats')
      .set('Authorization', `Bearer ${token('super_admin')}`);
    expect(stats.status).toBe(200);
    expect(stats.body.data).toEqual({ totalUsers: 0, totalCourses: 0, totalQuizzes: 0 });
  });

  it('publie un quiz du propriétaire uniquement quand il contient des questions', async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    mocks.quizFindById.mockResolvedValue({
      _id: quizId,
      courseId,
      authorId: teacherId,
      status: 'draft',
      save,
    });

    const published = await request(app)
      .post(`/api/v1/quizzes/${quizId}/publish`)
      .set('Authorization', `Bearer ${token('teacher')}`);
    expect(published.status).toBe(200);
    expect(published.body.data.status).toBe('published');
    expect(save).toHaveBeenCalledTimes(1);

    mocks.quizFindById.mockResolvedValue({
      _id: quizId,
      courseId,
      authorId: teacherId,
      status: 'draft',
      save,
    });
    mocks.questionCountDocuments.mockResolvedValue(0);
    const empty = await request(app)
      .post(`/api/v1/quizzes/${quizId}/publish`)
      .set('Authorization', `Bearer ${token('teacher')}`);
    expect(empty.status).toBe(409);
    expect(empty.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('refuse la dépublication quand une tentative est en cours', async () => {
    mocks.quizFindById.mockResolvedValue({
      _id: quizId,
      courseId,
      authorId: teacherId,
      status: 'published',
      save: vi.fn(),
    });
    mocks.attemptCountDocuments.mockResolvedValue(1);

    const res = await request(app)
      .post(`/api/v1/quizzes/${quizId}/unpublish`)
      .set('Authorization', `Bearer ${token('teacher')}`);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('ajoute une question à un quiz possédé', async () => {
    mocks.quizFindById.mockResolvedValue({
      _id: quizId,
      courseId,
      authorId: teacherId,
      status: 'draft',
    });
    mocks.questionCountDocuments.mockResolvedValue(2);

    const res = await request(app)
      .post(`/api/v1/quizzes/${quizId}/questions`)
      .set('Authorization', `Bearer ${token('teacher')}`)
      .send({ text: 'Question 3', type: 'single', points: 100 });

    expect(res.status).toBe(201);
    expect(res.body.data.position).toBe(3);
    expect(mocks.questionCtor).toHaveBeenCalledWith(
      expect.objectContaining({ quizId, position: 3, text: 'Question 3' }),
    );
  });

  it('cache les questions aux étudiants et les réserve au propriétaire', async () => {
    mocks.quizFindById.mockResolvedValue({
      _id: quizId,
      courseId,
      authorId: teacherId,
      status: 'published',
    });
    mocks.questionFind.mockReturnValue({ select: vi.fn().mockResolvedValue([]) });

    const asStudent = await request(app)
      .get(`/api/v1/quizzes/${quizId}/questions`)
      .set('Authorization', `Bearer ${token('student', new Types.ObjectId())}`);
    expect(asStudent.status).toBe(403);
    expect(asStudent.body.error.code).toBe('FORBIDDEN');

    const asOtherTeacher = await request(app)
      .get(`/api/v1/quizzes/${quizId}/questions`)
      .set('Authorization', `Bearer ${token('teacher', new Types.ObjectId())}`);
    expect(asOtherTeacher.status).toBe(403);
    expect(asOtherTeacher.body.error.code).toBe('FORBIDDEN');

    const asOwner = await request(app)
      .get(`/api/v1/quizzes/${quizId}/questions`)
      .set('Authorization', `Bearer ${token('teacher')}`);
    expect(asOwner.status).toBe(200);
    expect(asOwner.body.data).toEqual([]);
  });
});
