import { Router } from 'express';
import { AppError, errorHandler } from '../../core/errors.js';
import { authenticate, authorize, type AuthRequest } from '../auth/auth.middleware.js';
import { enrollBodySchema } from './enrollment.schema.js';
import { enrollStudent } from './enrollment.service.js';

export const enrollmentRouter = Router();

enrollmentRouter.post(
  '/',
  authenticate,
  authorize('student'),
  async (req: AuthRequest, res, next) => {
    try {
      const parsed = enrollBodySchema.safeParse(req.body);
      if (!parsed.success) {
        const details = parsed.error.issues.map((issue) => ({
          field: issue.path.join('.') || 'body',
          message: issue.message,
        }));
        throw new AppError(422, 'VALIDATION_ERROR', 'Invalid input', details);
      }

      const data = await enrollStudent(parsed.data.joinCode, req.user!._id);
      return res.status(201).json({ data });
    } catch (error) {
      return next(error);
    }
  },
);

enrollmentRouter.use(errorHandler);
