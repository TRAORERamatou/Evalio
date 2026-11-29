import { Router } from 'express';
import { errorHandler } from '../../core/errors.js';
import { authenticate, authorize } from '../auth/auth.middleware.js';
import {
  deliberateQuizController,
  getRevisionsController,
  patchGradeController,
  releaseQuizController,
} from './grading.controller.js';

export const gradingRouter = Router();

gradingRouter.patch(
  '/attempts/:attemptId/grades/:questionId',
  authenticate,
  authorize('teacher', 'admin', 'super_admin'),
  patchGradeController,
);

gradingRouter.get(
  '/attempts/:attemptId/revisions',
  authenticate,
  authorize('teacher', 'admin', 'super_admin'),
  getRevisionsController,
);

gradingRouter.post(
  '/quizzes/:quizId/deliberate',
  authenticate,
  authorize('teacher', 'admin', 'super_admin'),
  deliberateQuizController,
);

gradingRouter.post(
  '/quizzes/:quizId/release',
  authenticate,
  authorize('teacher', 'admin', 'super_admin'),
  releaseQuizController,
);

gradingRouter.use(errorHandler);
