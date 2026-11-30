import express from 'express';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { authRouter } from '../src/modules/auth/auth.routes.js';
import { hashPassword } from '../src/modules/auth/password.service.js';
import { Session } from '../src/modules/auth/session.model.js';
import { User } from '../src/modules/users/users.model.js';

const JWT_SECRET = 'a'.repeat(32);

function createTestApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/v1', authRouter);
  return app;
}

function signAccessToken(userId: string, sessionId: string, role = 'student'): string {
  return jwt.sign(
    { _id: userId, email: `${role}@evalio.test`, role, sid: sessionId },
    JWT_SECRET,
    { expiresIn: '15m' },
  );
}

function decode(token: string): { sid?: string; exp?: number; iat?: number } {
  return jwt.verify(token, JWT_SECRET) as { sid?: string; exp?: number; iat?: number };
}

describe('Auth routes (/auth/*, /me)', () => {
  const app = createTestApp();
  const userId = new Types.ObjectId();
  const sessionId = new Types.ObjectId();

  beforeEach(() => {
    process.env.JWT_ACCESS_SECRET = JWT_SECRET;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('POST /api/v1/auth/register', () => {
    it('hashes the password, forces student role and ignores role/studentId', async () => {
      vi.spyOn(User, 'findOne').mockResolvedValue(null as never);
      const saveSpy = vi.spyOn(User.prototype, 'save').mockResolvedValue(undefined as never);
      vi.spyOn(Session, 'create').mockResolvedValue({ _id: sessionId } as never);

      const res = await request(app).post('/api/v1/auth/register').send({
        firstName: 'Amina',
        lastName: 'Ouedraogo',
        email: 'Amina@Evalio.test',
        password: 'Password123!',
        role: 'teacher',
        studentId: 'STU-001',
      });

      expect(res.status).toBe(201);
      expect(res.body.data.user).toEqual({
        id: expect.any(String),
        firstName: 'Amina',
        lastName: 'Ouedraogo',
        email: 'amina@evalio.test',
        role: 'student',
      });
      expect(res.body.data.user.passwordHash).toBeUndefined();
      expect(res.body.data.accessToken).toBeTypeOf('string');
      expect(res.body.data.refreshToken).toBeTypeOf('string');

      const saved = saveSpy.mock.instances[0] as unknown as {
        passwordHash: string;
        role: string;
        studentId?: string;
      };
      expect(saved.passwordHash).not.toBe('Password123!');
      expect(saved.passwordHash).toMatch(/^\$argon2id\$/);
      expect(saved.role).toBe('student');
      expect(saved.studentId).toBeUndefined();
    });

    it('returns 409 when the email already exists', async () => {
      vi.spyOn(User, 'findOne').mockResolvedValue({ _id: userId } as never);

      const res = await request(app).post('/api/v1/auth/register').send({
        firstName: 'Amina',
        lastName: 'Ouedraogo',
        email: 'amina@evalio.test',
        password: 'Password123!',
      });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('DUPLICATE_ERROR');
      expect(res.body.error.requestId).toBeTypeOf('string');
    });

    it('returns 422 with field details for an invalid email or short password', async () => {
      const invalidEmail = await request(app).post('/api/v1/auth/register').send({
        firstName: 'Amina',
        lastName: 'Ouedraogo',
        email: 'not-an-email',
        password: 'Password123!',
      });
      expect(invalidEmail.status).toBe(422);
      expect(invalidEmail.body.error.code).toBe('VALIDATION_ERROR');
      expect(invalidEmail.body.error.details).toContainEqual(
        expect.objectContaining({ field: 'email' }),
      );

      const shortPassword = await request(app).post('/api/v1/auth/register').send({
        firstName: 'Amina',
        lastName: 'Ouedraogo',
        email: 'amina@evalio.test',
        password: '123456789',
      });
      expect(shortPassword.status).toBe(422);
      expect(shortPassword.body.error.details).toContainEqual(
        expect.objectContaining({ field: 'password' }),
      );
    });
  });

  describe('POST /api/v1/auth/login', () => {
    it('returns the user and tokens, with a 15-minute access token carrying sid', async () => {
      const passwordHash = await hashPassword('Password123!');
      vi.spyOn(User, 'findOne').mockReturnValue({
        select: vi.fn().mockResolvedValue({
          _id: userId,
          firstName: 'Amina',
          lastName: 'Ouedraogo',
          email: 'amina@evalio.test',
          passwordHash,
          role: 'student',
          isActive: true,
        }),
      } as never);
      vi.spyOn(Session, 'create').mockResolvedValue({ _id: sessionId } as never);

      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'Amina@Evalio.test', password: 'Password123!' });

      expect(res.status).toBe(200);
      expect(res.body.data.user.id).toBe(userId.toString());
      expect(res.body.data.user.passwordHash).toBeUndefined();

      const access = decode(res.body.data.accessToken);
      expect(access.sid).toBe(sessionId.toString());
      expect((access.exp ?? 0) - (access.iat ?? 0)).toBe(15 * 60);
      expect(res.body.data.refreshToken).toBeTypeOf('string');
    });

    it('returns 401 for an unknown email or a wrong password', async () => {
      vi.spyOn(User, 'findOne').mockReturnValue({
        select: vi.fn().mockResolvedValue(null),
      } as never);

      const unknown = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'unknown@evalio.test', password: 'Password123!' });
      expect(unknown.status).toBe(401);
      expect(unknown.body.error.code).toBe('AUTH_ERROR');

      const passwordHash = await hashPassword('CorrectPass!');
      vi.spyOn(User, 'findOne').mockReturnValue({
        select: vi.fn().mockResolvedValue({
          _id: userId,
          email: 'amina@evalio.test',
          passwordHash,
          role: 'student',
          isActive: true,
        }),
      } as never);

      const wrong = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'amina@evalio.test', password: 'WrongPassword!' });
      expect(wrong.status).toBe(401);
      expect(wrong.body.error.code).toBe('AUTH_ERROR');
    });

    it('returns 401 for a deactivated account', async () => {
      const passwordHash = await hashPassword('Password123!');
      vi.spyOn(User, 'findOne').mockReturnValue({
        select: vi.fn().mockResolvedValue({
          _id: userId,
          email: 'amina@evalio.test',
          passwordHash,
          role: 'student',
          isActive: false,
        }),
      } as never);

      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'amina@evalio.test', password: 'Password123!' });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('AUTH_ERROR');
    });
  });

  describe('POST /api/v1/auth/refresh', () => {
    it('rotates the token inside the same family and revokes the old session', async () => {
      const oldSessionId = new Types.ObjectId();
      const newSessionId = new Types.ObjectId();
      const session = {
        _id: oldSessionId,
        userId,
        familyId: 'family-1',
        refreshTokenHash: 'old-hash',
        expiresAt: new Date(Date.now() + 60_000),
        revokedAt: null,
        replacedBy: null,
        save: vi.fn().mockResolvedValue(undefined),
      };
      vi.spyOn(Session, 'findOne').mockResolvedValue(session as never);
      vi.spyOn(User, 'findById').mockResolvedValue({
        _id: userId,
        firstName: 'Amina',
        lastName: 'Ouedraogo',
        email: 'amina@evalio.test',
        role: 'student',
        isActive: true,
      } as never);
      const createSpy = vi.spyOn(Session, 'create').mockResolvedValue({ _id: newSessionId } as never);

      const res = await request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: 'old-refresh-token' });

      expect(res.status).toBe(200);
      expect(res.body.data.refreshToken).not.toBe('old-refresh-token');
      expect(res.body.data.accessToken).toBeTypeOf('string');
      expect(session.revokedAt).toBeInstanceOf(Date);
      expect(session.replacedBy).toBe(newSessionId.toString());
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({ familyId: 'family-1', userId }),
      );
    });

    it('revokes the whole family when a revoked token is replayed', async () => {
      const updateSpy = vi.spyOn(Session, 'updateMany').mockResolvedValue({} as never);
      const createSpy = vi.spyOn(Session, 'create').mockResolvedValue({} as never);
      vi.spyOn(Session, 'findOne').mockResolvedValue({
        _id: new Types.ObjectId(),
        userId,
        familyId: 'family-1',
        expiresAt: new Date(Date.now() + 60_000),
        revokedAt: new Date(),
      } as never);

      const res = await request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: 'replayed-token' });

      expect(res.status).toBe(401);
      expect(updateSpy).toHaveBeenCalledWith(
        { familyId: 'family-1' },
        { $set: { revokedAt: expect.any(Date) } },
      );
      expect(createSpy).not.toHaveBeenCalled();
    });

    it('returns 401 for an expired session and for an unknown token', async () => {
      const session = {
        _id: new Types.ObjectId(),
        userId,
        familyId: 'family-1',
        expiresAt: new Date(Date.now() - 1_000),
        revokedAt: null,
        save: vi.fn().mockResolvedValue(undefined),
      };
      vi.spyOn(Session, 'findOne').mockResolvedValue(session as never);

      const expired = await request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: 'expired-token' });
      expect(expired.status).toBe(401);
      expect(session.save).toHaveBeenCalled();

      vi.spyOn(Session, 'findOne').mockResolvedValue(null as never);
      const unknown = await request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: 'unknown-token' });
      expect(unknown.status).toBe(401);
    });

    it('returns 401 and revokes the session when the user is deactivated', async () => {
      const session = {
        _id: new Types.ObjectId(),
        userId,
        familyId: 'family-1',
        expiresAt: new Date(Date.now() + 60_000),
        revokedAt: null,
        save: vi.fn().mockResolvedValue(undefined),
      };
      vi.spyOn(Session, 'findOne').mockResolvedValue(session as never);
      vi.spyOn(User, 'findById').mockResolvedValue({ _id: userId, isActive: false } as never);

      const res = await request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: 'token' });

      expect(res.status).toBe(401);
      expect(session.save).toHaveBeenCalled();
    });

    it('returns 422 when refreshToken is missing', async () => {
      const res = await request(app).post('/api/v1/auth/refresh').send({});
      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('POST /api/v1/auth/logout', () => {
    it('requires an access token', async () => {
      const res = await request(app).post('/api/v1/auth/logout');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('AUTH_ERROR');
    });

    it('revokes the session carried by the token and returns 204', async () => {
      const updateSpy = vi.spyOn(Session, 'findByIdAndUpdate').mockResolvedValue(null as never);

      const res = await request(app)
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${signAccessToken(userId.toString(), sessionId.toString())}`);

      expect(res.status).toBe(204);
      expect(updateSpy).toHaveBeenCalledWith(
        sessionId.toString(),
        { $set: { revokedAt: expect.any(Date) } },
      );
    });
  });

  describe('GET /api/v1/me', () => {
    it('returns 401 without a token and with a malformed token', async () => {
      const noToken = await request(app).get('/api/v1/me');
      expect(noToken.status).toBe(401);
      expect(noToken.body.error.code).toBe('AUTH_ERROR');

      const badToken = await request(app)
        .get('/api/v1/me')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(badToken.status).toBe(401);
      expect(badToken.body.error.code).toBe('AUTH_ERROR');
    });

    it('returns 404 when the authenticated user no longer exists', async () => {
      vi.spyOn(User, 'findById').mockResolvedValue(null as never);

      const res = await request(app)
        .get('/api/v1/me')
        .set('Authorization', `Bearer ${signAccessToken(userId.toString(), sessionId.toString())}`);

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('NOT_FOUND');
    });

    it('returns the current profile without the password hash', async () => {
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
        .set('Authorization', `Bearer ${signAccessToken(userId.toString(), sessionId.toString())}`);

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
});
