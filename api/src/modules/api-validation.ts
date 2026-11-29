/* eslint-disable @typescript-eslint/no-explicit-any */
import { z } from 'zod';
import { Request, Response, NextFunction } from 'express';

// ---------------------------------------------------------------------------
// Auth validation schemas (from T06)
// ---------------------------------------------------------------------------

export const validateRegister = (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = z
      .object({
        firstName: z.string().min(1).max(100),
        lastName: z.string().min(1).max(100),
        email: z.string().email().toLowerCase(),
        password: z.string().min(8).max(128),
      })
      .parse({
        firstName: req.body.firstName,
        lastName: req.body.lastName,
        email: req.body.email,
        password: req.body.password,
      });
    req.body = result;
    next();
  } catch (err: any) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: err.issues[0]?.message || 'Invalid input',
        details: err.issues.map((e: unknown) => ({ field: (e as { path?: unknown }).path, message: (e as { message?: string }).message ?? '' })),
      },
    });
  }
};

export const validateLogin = (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = z
      .object({
        email: z.string().email().toLowerCase(),
        password: z.string().min(1),
      })
      .parse({
        email: req.body.email,
        password: req.body.password,
      });
    req.body = result;
    next();
  } catch (err: any) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: err.issues[0]?.message || 'Invalid input',
        details: err.issues.map((e: unknown) => ({ field: (e as { path?: unknown }).path, message: (e as { message?: string }).message ?? '' })),
      },
    });
  }
};

// ---------------------------------------------------------------------------
// Course validation schemas (from T06)
// ---------------------------------------------------------------------------

export const validateCreateCourse = (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = z
      .object({
        title: z.string().min(1).max(200),
        description: z.string().optional(),
        code: z.string().optional(),
      })
      .parse({
        title: req.body.title,
        description: req.body.description,
        code: req.body.code,
      });
    req.body = result;
    next();
  } catch (err: any) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: err.issues[0]?.message || 'Invalid input',
        details: err.issues.map((e: unknown) => ({ field: (e as { path?: unknown }).path, message: (e as { message?: string }).message ?? '' })),
      },
    });
  }
};

export const validateUpdateCourse = (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = z
      .object({
        title: z.string().min(1).max(200).optional(),
        description: z.string().optional(),
        code: z.string().optional(),
      })
      .parse({
        title: req.body.title,
        description: req.body.description,
        code: req.body.code,
      });
    req.body = result;
    next();
  } catch (err: any) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: err.issues[0]?.message || 'Invalid input',
        details: err.issues.map((e: unknown) => ({ field: (e as { path?: unknown }).path, message: (e as { message?: string }).message ?? '' })),
      },
    });
  }
};

// ---------------------------------------------------------------------------
// Quiz validation schemas (from T06)
// ---------------------------------------------------------------------------

export const validateCreateQuiz = (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = z
      .object({
        title: z.string().min(1).max(200),
        instructions: z.string().optional(),
        status: z.enum(['draft', 'published', 'closed', 'deliberated', 'released']),
        opensAt: z.date().optional(),
        closesAt: z.date().optional(),
        durationSec: z.number().int().positive().optional(),
        settings: z.object({
          maxAttempts: z.number().int().min(1),
          focus: z.object({
            mode: z.enum(['warning', 'strict', 'observe']),
            maxExits: z.number().int().min(1).default(3),
            maxAbsenceSec: z.number().int().min(1).default(10),
          }),
          release: z.enum(['immediate', 'after_deliberation']),
          showAnswers: z.enum(['after_close', 'never']),
          leaderboard: z.boolean().default(false),
          shuffleQuestions: z.boolean().default(false),
          shuffleOptions: z.boolean().default(false),
        }),
      })
      .parse({
        title: req.body.title,
        instructions: req.body.instructions,
        status: req.body.status,
        opensAt: req.body.opensAt,
        closesAt: req.body.closesAt,
        durationSec: req.body.durationSec,
        settings: req.body.settings,
      });
    req.body = result;
    next();
  } catch (err: any) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: err.issues[0]?.message || 'Invalid input',
        details: err.issues.map((e: unknown) => ({ field: (e as { path?: unknown }).path, message: (e as { message?: string }).message ?? '' })),
      },
    });
  }
};

// ---------------------------------------------------------------------------
// Attempt validation schemas (from T06)
// ---------------------------------------------------------------------------

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ObjectId');

export const validateStartAttempt = (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = z
      .object({
        quizId: objectId,
        courseId: objectId,
      })
      .parse({ quizId: req.body.quizId, courseId: req.body.courseId });
    req.body = result;
    next();
  } catch (err: any) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: err.issues[0]?.message || 'Invalid input',
        details: err.issues.map((e: unknown) => ({ field: (e as { path?: unknown }).path, message: (e as { message?: string }).message ?? '' })),
      },
    });
  }
};

export const validateSubmitAnswer = (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = z
      .object({
        questionId: objectId,
        selectedOptionIds: z.array(objectId).optional(),
        text: z.string().optional(),
        clientSeq: z.number().int().optional(),
      })
      .parse({
        questionId: req.body.questionId,
        selectedOptionIds: req.body.selectedOptionIds,
        text: req.body.text,
        clientSeq: req.body.clientSeq,
      });
    req.body = result;
    next();
  } catch (err: any) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: err.issues[0]?.message || 'Invalid input',
        details: err.issues.map((e: unknown) => ({ field: (e as { path?: unknown }).path, message: (e as { message?: string }).message ?? '' })),
      },
    });
  }
};

export const validateSaveAnswer = (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = z
      .object({
        selectedOptionIds: z.array(z.string()).optional(),
        text: z.string(),
        clientSeq: z.number().int(),
      })
      .parse({
        selectedOptionIds: req.body.selectedOptionIds,
        text: req.body.text,
        clientSeq: req.body.clientSeq,
      });
    req.body = result;
    next();
  } catch (err: any) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: err.issues[0]?.message || 'Invalid input',
        details: err.issues.map((e: unknown) => ({ field: (e as { path?: unknown }).path, message: (e as { message?: string }).message ?? '' })),
      },
    });
  }
};

// ---------------------------------------------------------------------------
// Global error handler for validation (optional - Express default error handler)
// ---------------------------------------------------------------------------

export const errorHandler = (err: any, req: Request, res: Response, _next: NextFunction) => {
  console.error('ERROR HANDLER:', err.message);
  if (err.name === 'ZodError') {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: err.issues[0]?.message || 'Validation failed',
        details: err.issues.map((e: unknown) => ({ field: (e as { path?: unknown }).path, message: (e as { message?: string }).message ?? '' })),
      },
    });
  } else {
    res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: err.message || 'Unexpected error',
      },
    });
  }
};