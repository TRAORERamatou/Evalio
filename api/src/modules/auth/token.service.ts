import { createHash, randomBytes, randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import type { Types } from 'mongoose';
import { Session } from './session.model.js';

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60; // 15 minutes (FR-AUTH-02)
export const REFRESH_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60; // 30 days (FR-AUTH-02)

export interface SessionUser {
  _id: Types.ObjectId | string;
  email: string;
  role: string;
}

export interface IssuedTokens {
  accessToken: string;
  refreshToken: string;
  sessionId: string;
}

function accessSecret(): string {
  const secret = process.env.JWT_ACCESS_SECRET;
  if (!secret) throw new Error('JWT_ACCESS_SECRET is not set');
  return secret;
}

/** Access JWT, 15 minutes, carrying the session id used by logout. */
export function signAccessToken(user: SessionUser, sessionId: string): string {
  return jwt.sign(
    {
      _id: String(user._id),
      email: user.email,
      role: user.role,
      sid: sessionId,
    },
    accessSecret(),
    { expiresIn: ACCESS_TOKEN_TTL_SECONDS },
  );
}

/** Opaque refresh token: 32 random bytes, never stored in clear. */
export function generateRefreshToken(): string {
  return randomBytes(32).toString('base64url');
}

/** SHA-256 exactly matches the `refreshTokenHash` lookup index. */
export function hashRefreshToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function refreshTokenExpiry(now: Date = new Date()): Date {
  return new Date(now.getTime() + REFRESH_TOKEN_TTL_SECONDS * 1000);
}

/** Opens a new session family (login, register) and returns its first tokens. */
export async function createSession(
  user: SessionUser,
  familyId: string = randomUUID(),
  now: Date = new Date(),
): Promise<IssuedTokens> {
  const refreshToken = generateRefreshToken();
  const session = await Session.create({
    userId: user._id,
    familyId,
    refreshTokenHash: hashRefreshToken(refreshToken),
    expiresAt: refreshTokenExpiry(now),
  });

  return {
    accessToken: signAccessToken(user, String(session._id)),
    refreshToken,
    sessionId: String(session._id),
  };
}

/** Revokes a single session (logout, deactivation). */
export async function revokeSession(sessionId: string, now: Date = new Date()): Promise<void> {
  await Session.findByIdAndUpdate(sessionId, { $set: { revokedAt: now } });
}

/** Revokes every token of a family (refresh reuse detection). */
export async function revokeFamily(familyId: string, now: Date = new Date()): Promise<void> {
  await Session.updateMany({ familyId }, { $set: { revokedAt: now } });
}
