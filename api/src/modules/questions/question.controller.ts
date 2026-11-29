import type { NextFunction, Response } from 'express';
import type { z } from 'zod';
import { AppError, type FieldError } from '../../core/errors.js';
import type { AuthRequest } from '../auth/auth.middleware.js';
import {
  createQuestionSchema,
  questionParamsSchema,
  quizQuestionParamsSchema,
  updateQuestionSchema,
} from './question.schemas.js';
import * as questionService from './question.service.js';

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

export async function listQuizQuestionsController(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    const params = parseWithZod(quizQuestionParamsSchema, req.params);
    const data = await questionService.listQuizQuestions(params.quizId, req.user!._id);
    res.status(200).json({ data });
  } catch (error) {
    next(error);
  }
}

export async function createQuizQuestionController(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    const params = parseWithZod(quizQuestionParamsSchema, req.params);
    const body = parseWithZod(createQuestionSchema, req.body);
    const data = await questionService.createQuizQuestion(
      params.quizId,
      req.user!._id,
      body,
    );
    res.status(201).json({ data });
  } catch (error) {
    next(error);
  }
}

export async function updateQuestionController(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    const params = parseWithZod(questionParamsSchema, req.params);
    const body = parseWithZod(updateQuestionSchema, req.body);
    const data = await questionService.updateQuestion(
      params.questionId,
      req.user!._id,
      body,
    );
    res.status(200).json({ data });
  } catch (error) {
    next(error);
  }
}

export async function deleteQuestionController(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    const params = parseWithZod(questionParamsSchema, req.params);
    await questionService.deleteQuestion(params.questionId, req.user!._id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}
