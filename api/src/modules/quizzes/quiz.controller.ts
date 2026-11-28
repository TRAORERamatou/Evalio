import type { NextFunction, Response } from 'express';
import type { z } from 'zod';
import { AppError, type FieldError } from '../../core/errors.js';
import type { AuthRequest } from '../auth/auth.middleware.js';
import {
  courseQuizParamsSchema,
  createQuizSchema,
  listQuizzesQuerySchema,
  quizParamsSchema,
  updateQuizSchema,
} from './quiz.schemas.js';
import * as quizService from './quiz.service.js';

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

export async function listCourseQuizzesController(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    const params = parseWithZod(courseQuizParamsSchema, req.params);
    const query = parseWithZod(listQuizzesQuerySchema, req.query);
    const result = await quizService.listCourseQuizzes(
      params.courseId,
      req.user!._id,
      req.user!.role,
      query.page,
      query.limit,
    );
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function getQuizController(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const params = parseWithZod(quizParamsSchema, req.params);
    const data = await quizService.getQuiz(params.quizId, req.user!._id, req.user!.role);
    res.status(200).json({ data });
  } catch (error) {
    next(error);
  }
}

export async function createQuizController(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const params = parseWithZod(courseQuizParamsSchema, req.params);
    const body = parseWithZod(createQuizSchema, req.body);
    const data = await quizService.createQuiz(params.courseId, req.user!._id, body);
    res.status(201).json({ data });
  } catch (error) {
    next(error);
  }
}

export async function updateQuizController(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const params = parseWithZod(quizParamsSchema, req.params);
    const body = parseWithZod(updateQuizSchema, req.body);
    const data = await quizService.updateQuiz(params.quizId, req.user!._id, body);
    res.status(200).json({ data });
  } catch (error) {
    next(error);
  }
}

export async function deleteQuizController(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const params = parseWithZod(quizParamsSchema, req.params);
    await quizService.deleteQuiz(params.quizId, req.user!._id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function publishQuizController(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const params = parseWithZod(quizParamsSchema, req.params);
    const data = await quizService.publishQuiz(params.quizId, req.user!._id);
    res.status(200).json({ data });
  } catch (error) {
    next(error);
  }
}

export async function unpublishQuizController(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    const params = parseWithZod(quizParamsSchema, req.params);
    const data = await quizService.unpublishQuiz(params.quizId, req.user!._id);
    res.status(200).json({ data });
  } catch (error) {
    next(error);
  }
}

export async function closeQuizController(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const params = parseWithZod(quizParamsSchema, req.params);
    const data = await quizService.closeQuiz(params.quizId, req.user!._id);
    res.status(200).json({ data });
  } catch (error) {
    next(error);
  }
}
