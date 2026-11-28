import { Router } from 'express';
import { errorHandler } from '../../core/errors.js';
import { authenticate, authorize } from '../auth/auth.middleware.js';
import {
  closeQuizController,
  createQuizController,
  deleteQuizController,
  getQuizController,
  listCourseQuizzesController,
  publishQuizController,
  unpublishQuizController,
  updateQuizController,
} from './quiz.controller.js';

export const quizRouter = Router();

quizRouter.get(
  '/courses/:courseId/quizzes',
  authenticate,
  authorize('teacher', 'student'),
  listCourseQuizzesController,
);
quizRouter.post(
  '/courses/:courseId/quizzes',
  authenticate,
  authorize('teacher'),
  createQuizController,
);
quizRouter.get(
  '/quizzes/:quizId',
  authenticate,
  authorize('teacher', 'student'),
  getQuizController,
);
quizRouter.patch(
  '/quizzes/:quizId',
  authenticate,
  authorize('teacher'),
  updateQuizController,
);
quizRouter.delete(
  '/quizzes/:quizId',
  authenticate,
  authorize('teacher'),
  deleteQuizController,
);
quizRouter.post(
  '/quizzes/:quizId/publish',
  authenticate,
  authorize('teacher'),
  publishQuizController,
);
quizRouter.post(
  '/quizzes/:quizId/unpublish',
  authenticate,
  authorize('teacher'),
  unpublishQuizController,
);
quizRouter.post(
  '/quizzes/:quizId/close',
  authenticate,
  authorize('teacher'),
  closeQuizController,
);

quizRouter.use(errorHandler);
