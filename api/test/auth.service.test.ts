import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { refresh } from '../src/modules/auth/auth.service.js';
import { hashPassword, verifyPassword } from '../src/modules/auth/password.service.js';
import { Session } from '../src/modules/auth/session.model.js';
import {
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_TOKEN_TTL_SECONDS,
  generateRefreshToken,
  hashRefreshToken,
  signAccessToken,
} from '../src/modules/auth/token.service.js';
import { User } from '../src/modules/users/users.model.js';

const JWT_SECRET = 'b'.repeat(32);

describe('auth services', () => {
  beforeEach(() => {
    process.env.JWT_ACCESS_SECRET = JWT_SECRET;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('password.service', () => {
    it('hashes with Argon2id and verifies the right password only', async () => {
      const hash = await hashPassword('Password123!');

      expect(hash).toMatch(/^\$argon2id\$/);
      expect(hash).not.toContain('Password123!');
      await expect(verifyPassword(hash, 'Password123!')).resolves.toBe(true);
      await expect(verifyPassword(hash, 'WrongPassword!')).resolves.toBe(false);
    });

    it('treats a legacy plaintext hash as a wrong password instead of throwing', async () => {
      await expect(verifyPassword('Password123!', 'Password123!')).resolves.toBe(false);
    });
  });

  describe('token.service', () => {
    it('generates opaque refresh tokens and stores only their SHA-256 hash', () => {
      const first = generateRefreshToken();
      const second = generateRefreshToken();

      expect(first).not.toBe(second);
      expect(hashRefreshToken(first)).toMatch(/^[0-9a-f]{64}$/);
      expect(hashRefreshToken(first)).toBe(hashRefreshToken(first));
      expect(hashRefreshToken(first)).not.toBe(hashRefreshToken(second));
    });

    it('signs a 15-minute access token carrying the session id', () => {
      const userId = new Types.ObjectId();
      const sessionId = new Types.ObjectId().toString();
      const token = signAccessToken(
        { _id: userId, email: 'amina@evalio.test', role: 'student' },
        sessionId,
      );
      const decoded = jwt.verify(token, JWT_SECRET) as {
        sid: string;
        exp: number;
        iat: number;
      };

      expect(decoded.sid).toBe(sessionId);
      expect(decoded.exp - decoded.iat).toBe(ACCESS_TOKEN_TTL_SECONDS);
    });
  });

  describe('refresh rotation', () => {
    const userId = new Types.ObjectId();

    it('keeps the family, revokes the old session and links it to the new one', async () => {
      const now = new Date('2026-12-01T10:00:00.000Z');
      const oldSessionId = new Types.ObjectId();
      const newSessionId = new Types.ObjectId();
      const session = {
        _id: oldSessionId,
        userId,
        familyId: 'family-42',
        expiresAt: new Date(now.getTime() + 60_000),
        revokedAt: null,
        replacedBy: null,
        save: vi.fn().mockResolvedValue(undefined),
      };
      vi.spyOn(Session, 'findOne').mockResolvedValue(session as never);
      vi.spyOn(User, 'findById').mockResolvedValue({
        _id: userId,
        email: 'amina@evalio.test',
        role: 'student',
        isActive: true,
      } as never);
      const createSpy = vi.spyOn(Session, 'create').mockResolvedValue({ _id: newSessionId } as never);

      const tokens = await refresh('presented-token', now);

      expect(createSpy).toHaveBeenCalledWith({
        userId,
        familyId: 'family-42',
        refreshTokenHash: expect.stringMatching(/^[0-9a-f]{64}$/),
        expiresAt: new Date(now.getTime() + REFRESH_TOKEN_TTL_SECONDS * 1000),
      });
      expect(tokens.refreshToken).not.toBe('presented-token');
      expect(session.revokedAt).toBe(now);
      expect(session.replacedBy).toBe(newSessionId.toString());
      expect(session.save).toHaveBeenCalledTimes(1);
    });

    it('revokes every session of the family when a revoked token is replayed', async () => {
      const now = new Date('2026-12-01T10:00:00.000Z');
      vi.spyOn(Session, 'findOne').mockResolvedValue({
        _id: new Types.ObjectId(),
        userId,
        familyId: 'family-42',
        expiresAt: new Date(now.getTime() + 60_000),
        revokedAt: new Date(now.getTime() - 1_000),
      } as never);
      const revokeSpy = vi.spyOn(Session, 'updateMany').mockResolvedValue({} as never);
      const createSpy = vi.spyOn(Session, 'create');

      await expect(refresh('replayed-token', now)).rejects.toMatchObject({
        status: 401,
        code: 'AUTH_ERROR',
      });
      expect(revokeSpy).toHaveBeenCalledWith(
        { familyId: 'family-42' },
        { $set: { revokedAt: now } },
      );
      expect(createSpy).not.toHaveBeenCalled();
    });

    it('rejects and revokes an expired session', async () => {
      const now = new Date('2026-12-01T10:00:00.000Z');
      const session = {
        _id: new Types.ObjectId(),
        userId,
        familyId: 'family-42',
        expiresAt: new Date(now.getTime() - 1_000),
        revokedAt: null,
        save: vi.fn().mockResolvedValue(undefined),
      };
      vi.spyOn(Session, 'findOne').mockResolvedValue(session as never);

      await expect(refresh('expired-token', now)).rejects.toMatchObject({
        status: 401,
        code: 'AUTH_ERROR',
      });
      expect(session.revokedAt).toBe(now);
      expect(session.save).toHaveBeenCalledTimes(1);
    });
  });
});
