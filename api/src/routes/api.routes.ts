/* eslint-disable @typescript-eslint/no-explicit-any */
import express, { Response, NextFunction } from 'express';
import { randomUUID } from 'node:crypto';
import { authenticate, authorize, type AuthRequest } from '../modules/auth/auth.middleware.js';
import { validateCreateCourse, validateStartAttempt, validateSubmitAnswer } from '../modules/api-validation.js';
import { AppError } from '../core/errors.js';
import { Course } from '../modules/courses/courses.model.js';
import {
  getAttempt,
  getAttemptResult,
  recordAttemptExit,
  recordAttemptHeartbeat,
  saveAnswerToAttempt,
  startAttempt,
  submitAttempt,
} from '../modules/attempts/attempt.service.js';

const router = express.Router();

// --- Health ---
router.get('/health', (req: AuthRequest, res: Response) => {
  res.json({ data: { status: 'ok' } });
});

// --- Protected Routes (require authentication) ---
router.use('/api/v1/courses', authenticate);

// --- Course Routes ---
router.post('/courses', authenticate, authorize('teacher', 'admin', 'super_admin'), validateCreateCourse, async (req: AuthRequest, res: Response) => {
  try {
    const joinCode = Math.random().toString(36).substring(2, 10).toUpperCase();
    const course = new Course({
      ...req.body,
      teacherId: req.user?._id,
      joinCode,
    });
    
    await course.save();
    
    res.status(201).json({
      data: {
        id: course._id,
        title: course.title,
        code: course.code,
        joinCode: course.joinCode,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: error.message,
      },
    });
  }
});

router.get('/courses', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const courses = await Course.find({ isArchived: false });
    res.json({ data: courses });
  } catch (error: any) {
    res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: error.message,
      },
    });
  }
});

router.get('/courses/:courseId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const course = await Course.findById(req.params.courseId);
    
    if (!course) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: 'Course not found.',
        },
      });
    }
    
    res.json({ data: course });
  } catch (error: any) {
    res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: error.message,
      },
    });
  }
});

// --- Attempt Routes (protected) ---
router.use('/api/v1/attempts', authenticate);

router.post('/attempts', authenticate, validateStartAttempt, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data = await startAttempt({
      quizId: req.body.quizId,
      courseId: req.body.courseId,
      studentId: req.user!._id,
    });

    res.status(201).json({ data });
  } catch (error) {
    next(error);
  }
});

router.post('/attempts/:attemptId/answers', authenticate, validateSubmitAnswer, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const attempt = await saveAnswerToAttempt({
      attemptId: String(req.params.attemptId),
      studentId: req.user!._id,
      questionId: req.body.questionId,
      selectedOptionIds: req.body.selectedOptionIds,
      text: req.body.text,
      clientSeq: req.body.clientSeq,
    });

    res.json({
      data: {
        id: attempt._id,
        status: attempt.status,
        exitCount: attempt.exitCount,
      },
    });
  } catch (error) {
    next(error);
  }
});

// --- Soumission d'une tentative (le statut passe à 'submitted' / auto-grading QCM) ---
router.post('/attempts/:attemptId/submit', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const attempt = await submitAttempt({
      attemptId: String(req.params.attemptId),
      studentId: req.user!._id,
    });

    res.json({
      data: {
        id: attempt._id,
        status: attempt.status,
        endReason: attempt.endReason,
        endedAt: attempt.endedAt,
        exitCount: attempt.exitCount,
        score: attempt.score,
        maxScore: attempt.maxScore,
      },
    });
  } catch (error) {
    next(error);
  }
});

// --- Résultat d'une tentative (Self si released, ou Own) ---
router.get('/attempts/:attemptId/result', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data = await getAttemptResult({
      attemptId: String(req.params.attemptId),
      userId: req.user!._id,
      role: req.user!.role,
    });
    res.json({ data });
  } catch (error) {
    next(error);
  }
});

// --- Sortie d'écran (focus guard, idempotent par clientEventId) ---
router.post('/attempts/:attemptId/exits', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const attempt = await recordAttemptExit({
      attemptId: String(req.params.attemptId),
      studentId: req.user!._id,
      clientEventId: String(req.body.clientEventId ?? ''),
      durationMs: typeof req.body.durationMs === 'number' ? req.body.durationMs : undefined,
    });
    res.json({
      data: {
        id: attempt._id,
        status: attempt.status,
        exitCount: attempt.exitCount,
        ejected: attempt.endReason === 'ejected',
      },
    });
  } catch (error) {
    next(error);
  }
});

// --- Heartbeat de tentative ---
router.post('/attempts/:attemptId/heartbeat', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const attempt = await recordAttemptHeartbeat({
      attemptId: String(req.params.attemptId),
      studentId: req.user!._id,
    });
    res.json({
      data: {
        id: attempt._id,
        status: attempt.status,
        lastHeartbeatAt: attempt.lastHeartbeatAt ?? null,
      },
    });
  } catch (error) {
    next(error);
  }
});

// --- Détail d'une tentative (Self ou Own enseignant propriétaire du cours) ---
router.get('/attempts/:attemptId', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const attempt = await getAttempt({
      attemptId: String(req.params.attemptId),
      userId: req.user!._id,
      role: req.user!.role,
    });

    res.json({ data: attempt });
  } catch (error) {
    next(error);
  }
});

// --- Global error handler for router ---
router.use((err: Error, req: AuthRequest, res: Response, _next: NextFunction) => {
  const status = err instanceof AppError ? err.status : 500;
  const code = err instanceof AppError ? err.code : 'INTERNAL_SERVER_ERROR';
  const message = err instanceof AppError ? err.message : err.message || 'Unexpected error';
  res.status(status).json({
    error: {
      code,
      message,
      details: err instanceof AppError ? err.details : [],
      requestId: randomUUID(),
    },
  });
});

export default router;
