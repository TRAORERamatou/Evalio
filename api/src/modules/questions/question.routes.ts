import { Router } from 'express';
import type { NextFunction, Response } from 'express';
import { AppError, errorHandler } from '../../core/errors.js';
import { authenticate, type AuthRequest } from '../auth/auth.middleware.js';
import {
  createQuizQuestionController,
  deleteQuestionController,
  listQuizQuestionsController,
  updateQuestionController,
} from './question.controller.js';

export const questionRouter = Router();

function requireTeacher(req: AuthRequest, _res: Response, next: NextFunction) {
  if (req.user?.role !== 'teacher') {
    return next(new AppError(404, 'NOT_FOUND', 'Resource not found'));
  }
  return next();
}

questionRouter.get(
  '/quizzes/:quizId/questions',
  authenticate,
  requireTeacher,
  listQuizQuestionsController,
);
questionRouter.post(
  '/quizzes/:quizId/questions',
  authenticate,
  requireTeacher,
  createQuizQuestionController,
);
questionRouter.patch('/questions/:questionId', authenticate, requireTeacher, updateQuestionController);
questionRouter.delete('/questions/:questionId', authenticate, requireTeacher, deleteQuestionController);

questionRouter.use(errorHandler);
