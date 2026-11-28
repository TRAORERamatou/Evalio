import type { NextFunction, Response } from 'express';
import type { z } from 'zod';
import { AppError, type FieldError } from '../../core/errors.js';
import type { AuthRequest } from '../auth/auth.middleware.js';
import {
  attemptParamsSchema,
  gradeParamsSchema,
  patchGradeBodySchema,
  quizParamsSchema,
  releaseBodySchema,
} from './grading.schema.js';
import * as gradingService from './grading.service.js';

function parseWithZod<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const details: FieldError[] = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || 'body',
      message: issue.message,
    }));
    throw new AppError(422, 'VALIDATION_ERROR', 'Invalid input', details);
  }
  return result.data;
}

export async function patchGradeController(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const params = parseWithZod(gradeParamsSchema, req.params);
    const body = parseWithZod(patchGradeBodySchema, req.body);
    const data = await gradingService.gradeAnswer({
      attemptId: params.attemptId,
      questionId: params.questionId,
      userId: req.user!._id,
      awarded: body.awarded,
      comment: body.comment,
      reason: body.reason,
    });
    res.status(200).json({ data });
  } catch (err) {
    next(err);
  }
}

export async function getRevisionsController(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const params = parseWithZod(attemptParamsSchema, req.params);
    const data = await gradingService.listRevisions(params.attemptId, req.user!._id);
    res.status(200).json({ data });
  } catch (err) {
    next(err);
  }
}

export async function deliberateQuizController(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    const params = parseWithZod(quizParamsSchema, req.params);
    const data = await gradingService.deliberateQuiz(params.quizId, req.user!._id);
    res.status(200).json({ data });
  } catch (err) {
    next(err);
  }
}

export async function releaseQuizController(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const params = parseWithZod(quizParamsSchema, req.params);
    const body = parseWithZod(releaseBodySchema, req.body);
    const data = await gradingService.releaseQuiz(params.quizId, req.user!._id, body);
    res.status(200).json({ data });
  } catch (err) {
    next(err);
  }
}
