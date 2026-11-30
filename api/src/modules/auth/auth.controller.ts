import type { NextFunction, Response } from 'express';
import type { z } from 'zod';
import { AppError, type FieldError } from '../../core/errors.js';
import type { AuthRequest } from './auth.middleware.js';
import { loginSchema, refreshSchema, registerSchema } from './auth.schemas.js';
import * as authService from './auth.service.js';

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

export async function registerController(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const body = parseWithZod(registerSchema, req.body);
    const data = await authService.register(body);
    res.status(201).json({ data });
  } catch (error) {
    next(error);
  }
}

export async function loginController(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const body = parseWithZod(loginSchema, req.body);
    const data = await authService.login(body);
    res.status(200).json({ data });
  } catch (error) {
    next(error);
  }
}

export async function refreshController(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const body = parseWithZod(refreshSchema, req.body);
    const data = await authService.refresh(body.refreshToken);
    res.status(200).json({
      data: { accessToken: data.accessToken, refreshToken: data.refreshToken },
    });
  } catch (error) {
    next(error);
  }
}

export async function logoutController(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    await authService.logout(req.user?.sid);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function meController(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const data = await authService.me(req.user!._id);
    res.status(200).json({ data });
  } catch (error) {
    next(error);
  }
}
