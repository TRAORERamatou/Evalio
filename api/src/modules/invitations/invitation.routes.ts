import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import type { NextFunction, Response } from 'express';
import type { z } from 'zod';
import { AppError, type FieldError } from '../../core/errors.js';
import type { AuthRequest } from '../auth/auth.middleware.js';
import { authenticate, authorize } from '../auth/auth.middleware.js';
import { User } from '../users/users.model.js';
import { Invitation } from './invitation.model.js';
import { createInvitationSchema, acceptInvitationSchema } from './invitation.schemas.js';

const invitationsRouter = Router();

/// Validation locale : même format d'erreur que le reste de l'API.
function parseBody<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const details: FieldError[] = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || 'body',
      message: issue.message,
    }));
    throw new AppError(400, 'VALIDATION_ERROR', 'Invalid input', details);
  }
  return result.data;
}

// POST /api/v1/invitations - Create invitation (admin/teacher)
invitationsRouter.post(
  '/',
  authenticate,
  authorize('admin', 'super_admin'),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { email, role, expiresIn } = parseBody(createInvitationSchema, req.body);
      const token = randomUUID();
      const expiresAt = new Date(Date.now() + expiresIn * 1000);

      const invitation = new Invitation({
        email,
        role,
        token,
        expiresAt,
        invitedBy: req.user?._id ?? 'system',
      });
      await invitation.save();

      // TODO: Send email with invitation link
      // TODO: Trigger onboarding flow

      res.status(201).json({
        data: {
          token,
          email,
          role,
          expiresAt,
          createdAt: invitation.createdAt,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/invitations/accept - Accept invitation
invitationsRouter.post(
  '/accept',
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { token } = parseBody(acceptInvitationSchema, req.body);

      const invitation = await Invitation.findOne({ token, expiresAt: { $gt: new Date() } });
      if (!invitation) {
        throw new AppError(404, 'NOT_FOUND', 'Invalid or expired invitation');
      }

      if (invitation.usedAt) {
        throw new AppError(409, 'CONFLICT', 'Invitation already used');
      }

      // Mark as used
      invitation.usedAt = new Date();
      await invitation.save();

      // Create user account
      // TODO: Hash password and create user properly
      const existingUser = await User.findOne({ email: invitation.email });
      if (existingUser) {
        // Login existing user
        res.status(200).json({
          data: {
            token: 'temp-token', // Will be replaced by real auth
            email: invitation.email,
            role: invitation.role,
          },
        });
      } else {
        // Create new user - minimal
        const newUser = new User({
          email: invitation.email,
          role: invitation.role,
          passwordHash: Math.random().toString(36).substring(2, 12), // Temporary
        });
        await newUser.save();

        res.status(201).json({
          data: {
            token: 'temp-token', // Will be replaced by real auth
            email: invitation.email,
            role: invitation.role,
          },
        });
      }
    } catch (err) {
      next(err);
    }
  }
);

export { invitationsRouter };
