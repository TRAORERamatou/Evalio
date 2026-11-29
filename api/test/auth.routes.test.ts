import express from 'express';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { User } from '../src/modules/users/users.model.js';
import apiRoutes from '../src/routes/api.routes.js';

const JWT_SECRET = 'a'.repeat(32);

function createTestApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/v1', apiRoutes);
  return app;
}

function signAccessToken(userId: string, role = 'student'): string {
  return jwt.sign({ _id: userId, email: `${role}@evalio.test`, role }, JWT_SECRET, {
    expiresIn: '1h',
  });
}

describe('Auth routes & middleware (/auth/*, /me)', () => {
  const app = createTestApp();
  const userId = new Types.ObjectId();

  beforeEach(() => {
    process.env.JWT_ACCESS_SECRET = JWT_SECRET;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('POST /api/v1/auth/register', () => {
    it('returns 201 and forces student role even if teacher role is sent', async () => {
      vi.spyOn(User, 'findOne').mockResolvedValue(null as never);
      const saveSpy = vi.spyOn(User.prototype, 'save').mockResolvedValue(undefined as never);

      const res = await request(app).post('/api/v1/auth/register').send({
        firstName: 'Amina',
        lastName: 'Ouedraogo',
        email: 'amina@evalio.test',
        password: 'Password123!',
        role: 'teacher',
      });

      expect(res.status).toBe(201);
      expect(res.body.data.user.role).toBe('student');
      expect(res.body.data.user.email).toBe('amina@evalio.test');
      expect(res.body.data.accessToken).toBeTypeOf('string');
      expect(res.body.data.refreshToken).toBeTypeOf('string');
      expect(saveSpy).toHaveBeenCalledTimes(1);
    });

    it('returns 409 when email already exists', async () => {
      vi.spyOn(User, 'findOne').mockResolvedValue({ _id: userId } as never);

      const res = await request(app).post('/api/v1/auth/register').send({
        firstName: 'Amina',
        lastName: 'Ouedraogo',
        email: 'amina@evalio.test',
        password: 'Password123!',
      });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('DUPLICATE_ERROR');
    });

    it('returns VALIDATION_ERROR on invalid email or short password', async () => {
      const res = await request(app).post('/api/v1/auth/register').send({
        firstName: 'Amina',
        lastName: 'Ouedraogo',
        email: 'not-an-email',
        password: '123',
      });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('POST /api/v1/auth/login', () => {
    it('returns 200 with tokens when credentials are valid', async () => {
      vi.spyOn(User, 'findOne').mockReturnValue({
        select: vi.fn().mockResolvedValue({
          _id: userId,
          firstName: 'Amina',
          lastName: 'Ouedraogo',
          email: 'amina@evalio.test',
          passwordHash: 'Password123!',
          role: 'student',
        }),
      } as never);

      const res = await request(app).post('/api/v1/auth/login').send({
        email: 'amina@evalio.test',
        password: 'Password123!',
      });

      expect(res.status).toBe(200);
      expect(res.body.data.user.id).toBe(userId.toString());
      expect(res.body.data.accessToken).toBeTypeOf('string');
      expect(res.body.data.refreshToken).toBeTypeOf('string');
    });

    it('returns 401 when user does not exist or password mismatches', async () => {
      vi.spyOn(User, 'findOne').mockReturnValue({
        select: vi.fn().mockResolvedValue(null),
      } as never);

      const resMissing = await request(app).post('/api/v1/auth/login').send({
        email: 'unknown@evalio.test',
        password: 'Password123!',
      });
      expect(resMissing.status).toBe(401);
      expect(resMissing.body.error.code).toBe('AUTH_ERROR');

      vi.spyOn(User, 'findOne').mockReturnValue({
        select: vi.fn().mockResolvedValue({
          _id: userId,
          email: 'amina@evalio.test',
          passwordHash: 'CorrectPass!',
          role: 'student',
        }),
      } as never);

      const resWrong = await request(app).post('/api/v1/auth/login').send({
        email: 'amina@evalio.test',
        password: 'WrongPassword!',
      });
      expect(resWrong.status).toBe(401);
      expect(resWrong.body.error.code).toBe('AUTH_ERROR');
    });
  });

  describe('GET /api/v1/me', () => {
    it('returns 401 without token and 401 with malformed/invalid token', async () => {
      const noToken = await request(app).get('/api/v1/me');
      expect(noToken.status).toBe(401);
      expect(noToken.body.error.code).toBe('AUTH_ERROR');

      const badToken = await request(app)
        .get('/api/v1/me')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(badToken.status).toBe(401);
      expect(badToken.body.error.code).toBe('AUTH_ERROR');
    });

    it('returns 404 if authenticated user no longer exists in DB', async () => {
      vi.spyOn(User, 'findById').mockResolvedValue(null as never);

      const res = await request(app)
        .get('/api/v1/me')
        .set('Authorization', `Bearer ${signAccessToken(userId.toString())}`);

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('NOT_FOUND');
    });

    it('returns 200 with current user profile', async () => {
      vi.spyOn(User, 'findById').mockResolvedValue({
        _id: userId,
        firstName: 'Amina',
        lastName: 'Ouedraogo',
        email: 'amina@evalio.test',
        role: 'student',
        studentId: 'STU-001',
      } as never);

      const res = await request(app)
        .get('/api/v1/me')
        .set('Authorization', `Bearer ${signAccessToken(userId.toString())}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toEqual({
        id: userId.toString(),
        firstName: 'Amina',
        lastName: 'Ouedraogo',
        email: 'amina@evalio.test',
        role: 'student',
        studentId: 'STU-001',
      });
    });
  });

  describe('POST /api/v1/auth/refresh & /auth/logout', () => {
    it('refreshes access token when refreshToken is valid and rejects missing/invalid tokens', async () => {
      const missing = await request(app).post('/api/v1/auth/refresh').send({});
      expect(missing.status).toBe(400);
      expect(missing.body.error.code).toBe('VALIDATION_ERROR');

      const invalid = await request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: 'bad-token' });
      expect(invalid.status).toBe(401);
      expect(invalid.body.error.code).toBe('AUTH_ERROR');

      vi.spyOn(User, 'findById').mockResolvedValue({
        _id: userId,
        email: 'amina@evalio.test',
        role: 'student',
      } as never);

      const refreshToken = jwt.sign({ _id: userId.toString(), type: 'refresh' }, JWT_SECRET, {
        expiresIn: '30d',
      });
      const ok = await request(app).post('/api/v1/auth/refresh').send({ refreshToken });
      expect(ok.status).toBe(200);
      expect(ok.body.data.accessToken).toBeTypeOf('string');
      expect(ok.body.data.refreshToken).toBe(refreshToken);
    });

    it('requires authentication on POST /auth/logout and returns 204 when authenticated', async () => {
      const unauth = await request(app).post('/api/v1/auth/logout');
      expect(unauth.status).toBe(401);

      const ok = await request(app)
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${signAccessToken(userId.toString())}`);
      expect(ok.status).toBe(204);
    });
  });
});
