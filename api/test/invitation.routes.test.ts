import { randomUUID } from 'node:crypto';
import express from 'express';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { errorHandler } from '../src/core/errors.js';

const TEST_SECRET = 'a'.repeat(32);
const adminId = new Types.ObjectId().toString();

const mocks = vi.hoisted(() => ({
  invitationCtor: vi.fn(),
  invitationSave: vi.fn(),
  invitationFindOne: vi.fn(),
  userCtor: vi.fn(),
  userSave: vi.fn(),
  userFindOne: vi.fn(),
}));

vi.mock('../src/modules/invitations/invitation.model.js', () => ({
  Invitation: Object.assign(
    vi.fn().mockImplementation(function (data: unknown) {
      mocks.invitationCtor(data);
      return {
        ...(data as object),
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        save: mocks.invitationSave,
      };
    }),
    { findOne: mocks.invitationFindOne },
  ),
}));

vi.mock('../src/modules/users/users.model.js', () => ({
  User: Object.assign(
    vi.fn().mockImplementation(function (data: unknown) {
      mocks.userCtor(data);
      return { ...(data as object), save: mocks.userSave };
    }),
    { findOne: mocks.userFindOne },
  ),
}));

import { invitationsRouter } from '../src/modules/invitations/invitation.routes.js';

const app = express();
app.use(express.json());
app.use('/api/v1/invitations', invitationsRouter);
app.use(errorHandler);

function authToken(role: string): string {
  return jwt.sign(
    { _id: adminId, email: `${role}@evalio.test`, role },
    TEST_SECRET,
    { expiresIn: '1h' },
  );
}

describe('Routes d invitations (C2)', () => {
  beforeAll(() => {
    process.env.JWT_ACCESS_SECRET = TEST_SECRET;
  });

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.invitationSave.mockResolvedValue(undefined);
    mocks.userSave.mockResolvedValue(undefined);
    mocks.invitationFindOne.mockResolvedValue(null);
    mocks.userFindOne.mockResolvedValue(null);
  });

  it('refuse la création sans authentification', async () => {
    const res = await request(app)
      .post('/api/v1/invitations')
      .send({ email: 'teacher@example.test', role: 'teacher' });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('AUTH_ERROR');
    expect(mocks.invitationCtor).not.toHaveBeenCalled();
  });

  it('refuse la création à un étudiant', async () => {
    const res = await request(app)
      .post('/api/v1/invitations')
      .set('Authorization', `Bearer ${authToken('student')}`)
      .send({ email: 'teacher@example.test', role: 'teacher' });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('AUTH_ERROR');
  });

  it('crée une invitation valide pour un administrateur', async () => {
    const res = await request(app)
      .post('/api/v1/invitations')
      .set('Authorization', `Bearer ${authToken('admin')}`)
      .send({ email: 'teacher@example.test', role: 'teacher', expiresIn: 3600 });

    expect(res.status).toBe(201);
    expect(res.body.data.email).toBe('teacher@example.test');
    expect(res.body.data.role).toBe('teacher');
    expect(res.body.data.token).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
    expect(res.body.data.createdAt).toBe('2026-01-01T00:00:00.000Z');
    expect(mocks.invitationCtor).toHaveBeenCalledWith(
      expect.objectContaining({ invitedBy: adminId, role: 'teacher', email: 'teacher@example.test' }),
    );
    expect(mocks.invitationSave).toHaveBeenCalledTimes(1);
  });

  it('rejette un corps invalide avec le format d erreur unifié', async () => {
    const res = await request(app)
      .post('/api/v1/invitations')
      .set('Authorization', `Bearer ${authToken('admin')}`)
      .send({ email: 'pas-un-email', role: 'student' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.message).toBe('Invalid input');
    expect(mocks.invitationCtor).not.toHaveBeenCalled();
  });

  it('rejette un jeton d acceptation qui n est pas un UUID', async () => {
    const res = await request(app)
      .post('/api/v1/invitations/accept')
      .send({ token: 'not-a-uuid' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(mocks.invitationFindOne).not.toHaveBeenCalled();
  });

  it('renvoie 404 pour un jeton inconnu ou expiré', async () => {
    const res = await request(app)
      .post('/api/v1/invitations/accept')
      .send({ token: randomUUID() });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('refuse une invitation déjà utilisée', async () => {
    mocks.invitationFindOne.mockResolvedValue({
      email: 'teacher@example.test',
      role: 'teacher',
      usedAt: new Date('2026-01-02T00:00:00.000Z'),
      save: mocks.invitationSave,
    });

    const res = await request(app)
      .post('/api/v1/invitations/accept')
      .send({ token: randomUUID() });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
    expect(mocks.invitationSave).not.toHaveBeenCalled();
  });

  it('marque l invitation comme utilisée et connexion d un utilisateur existant', async () => {
    const invitation = {
      email: 'teacher@example.test',
      role: 'teacher',
      usedAt: undefined as Date | undefined,
      save: mocks.invitationSave,
    };
    mocks.invitationFindOne.mockResolvedValue(invitation);
    mocks.userFindOne.mockResolvedValue({ email: invitation.email });

    const res = await request(app)
      .post('/api/v1/invitations/accept')
      .send({ token: randomUUID() });

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      token: 'temp-token',
      email: 'teacher@example.test',
      role: 'teacher',
    });
    expect(invitation.usedAt).toBeInstanceOf(Date);
    expect(mocks.invitationSave).toHaveBeenCalledTimes(1);
    expect(mocks.userCtor).not.toHaveBeenCalled();
  });

  it('crée un nouvel utilisateur lors de l acceptation', async () => {
    mocks.invitationFindOne.mockResolvedValue({
      email: 'new@example.test',
      role: 'admin',
      usedAt: undefined,
      save: mocks.invitationSave,
    });

    const res = await request(app)
      .post('/api/v1/invitations/accept')
      .send({ token: randomUUID() });

    expect(res.status).toBe(201);
    expect(res.body.data).toEqual({
      token: 'temp-token',
      email: 'new@example.test',
      role: 'admin',
    });
    expect(mocks.userCtor).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'new@example.test', role: 'admin' }),
    );
    expect(mocks.userSave).toHaveBeenCalledTimes(1);
  });
});
