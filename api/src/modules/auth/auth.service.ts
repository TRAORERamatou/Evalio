import { AppError } from '../../core/errors.js';
import { User, type IUser } from '../users/users.model.js';
import type { LoginInput, RegisterInput } from './auth.schemas.js';
import { hashPassword, verifyPassword } from './password.service.js';
import { Session } from './session.model.js';
import {
  createSession,
  generateRefreshToken,
  hashRefreshToken,
  refreshTokenExpiry,
  revokeFamily,
  revokeSession,
  signAccessToken,
  type IssuedTokens,
} from './token.service.js';

export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: IUser['role'];
  studentId?: string;
}

export type AuthResult = { user: UserProfile } & IssuedTokens;

export function toUserProfile(user: Pick<IUser, '_id' | 'firstName' | 'lastName' | 'email' | 'role' | 'studentId'>): UserProfile {
  return {
    id: String(user._id),
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    role: user.role,
    studentId: user.studentId,
  };
}

function invalidCredentials(): AppError {
  return new AppError(401, 'AUTH_ERROR', 'Invalid email or password');
}

function invalidRefreshToken(): AppError {
  return new AppError(401, 'AUTH_ERROR', 'Invalid refresh token');
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: number }).code === 11000
  );
}

/** Student self-registration. Role and studentId are never taken from the body. */
export async function register(input: RegisterInput): Promise<AuthResult> {
  const existing = await User.findOne({ email: input.email });
  if (existing) {
    throw new AppError(409, 'DUPLICATE_ERROR', 'User with this email already exists');
  }

  const passwordHash = await hashPassword(input.password);
  const user = new User({
    firstName: input.firstName,
    lastName: input.lastName,
    email: input.email,
    passwordHash,
    role: 'student',
    isActive: true,
  });

  try {
    await user.save();
  } catch (error) {
    // Concurrent registration of the same email: the unique index wins.
    if (isDuplicateKeyError(error)) {
      throw new AppError(409, 'DUPLICATE_ERROR', 'User with this email already exists');
    }
    throw error;
  }

  const tokens = await createSession(user);
  return { user: toUserProfile(user), ...tokens };
}

export async function login(input: LoginInput): Promise<AuthResult> {
  const user = await User.findOne({ email: input.email }).select('+passwordHash');
  if (!user || user.isActive === false) {
    throw invalidCredentials();
  }

  const valid = await verifyPassword(user.passwordHash, input.password);
  if (!valid) {
    throw invalidCredentials();
  }

  const tokens = await createSession(user);
  return { user: toUserProfile(user), ...tokens };
}

/**
 * Rotates the refresh token. Presenting an already revoked token is treated
 * as theft: the whole family is revoked, not just the presented session.
 */
export async function refresh(refreshToken: string, now: Date = new Date()): Promise<IssuedTokens> {
  const session = await Session.findOne({ refreshTokenHash: hashRefreshToken(refreshToken) });
  if (!session) {
    throw invalidRefreshToken();
  }

  if (session.revokedAt) {
    await revokeFamily(session.familyId, now);
    throw invalidRefreshToken();
  }

  if (session.expiresAt.getTime() <= now.getTime()) {
    session.revokedAt = now;
    await session.save();
    throw invalidRefreshToken();
  }

  const user = await User.findById(session.userId);
  if (!user || user.isActive === false) {
    session.revokedAt = now;
    await session.save();
    throw invalidRefreshToken();
  }

  const refreshTokenNext = generateRefreshToken();
  const nextSession = await Session.create({
    userId: session.userId,
    familyId: session.familyId,
    refreshTokenHash: hashRefreshToken(refreshTokenNext),
    expiresAt: refreshTokenExpiry(now),
  });

  session.revokedAt = now;
  session.replacedBy = String(nextSession._id);
  await session.save();

  return {
    accessToken: signAccessToken(user, String(nextSession._id)),
    refreshToken: refreshTokenNext,
    sessionId: String(nextSession._id),
  };
}

/** Logout revokes the session carried by the access token (`sid`). */
export async function logout(sessionId: string | undefined, now: Date = new Date()): Promise<void> {
  if (!sessionId) return;
  await revokeSession(sessionId, now);
}

export async function me(userId: string): Promise<UserProfile> {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError(404, 'NOT_FOUND', 'User not found');
  }
  return toUserProfile(user);
}
