/* eslint-disable @typescript-eslint/no-explicit-any */
import express, { Response, NextFunction } from 'express';
import { authenticate, authorize, type AuthRequest } from '../modules/auth/auth.middleware.js';
import { validateCreateCourse } from '../modules/api-validation.js';
import {
  validateStartAttempt,
  validateSubmitAnswer,
} from '../modules/api-validation.js';
import { Course } from '../modules/courses/courses.model.js';
import { Attempt } from '../modules/attempts/attempt.model.js';
import { Question } from '../modules/questions/question.model.js';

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

router.post('/attempts', authenticate, validateStartAttempt, async (req: AuthRequest, res: Response) => {
  try {
    const existing = await Attempt.countDocuments({
      quizId: req.body.quizId,
      studentId: req.user?._id,
    });
    const attempt = new Attempt({
      quizId: req.body.quizId,
      courseId: req.body.courseId,
      studentId: req.user?._id,
      number: existing + 1,
      status: 'in_progress',
    });
    
    await attempt.save();

    // Le serveur fournit les questions (sans les réponses correctes) : l'app
    // peut alors sauvegarder une réponse avec un vrai questionId / optionId.
    const questions = await Question.find(
      { quizId: req.body.quizId },
      { correctOptionIds: 0, gradingNotes: 0, 'options.isCorrect': 0 },
    )
      .sort({ position: 1 })
      .lean();
    
    res.status(201).json({
      data: {
        id: attempt._id,
        status: attempt.status,
        questions: questions.map((q) => ({
          id: q._id,
          type: q.type,
          text: q.text,
          points: q.points,
          options: (q.options ?? []).map((o) => ({ id: o.id, text: o.text })),
        })),
        answers: [],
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

router.post('/attempts/:attemptId/answers', authenticate, validateSubmitAnswer, async (req: AuthRequest, res: Response) => {
  try {
    const attempt = await Attempt.findById(req.params.attemptId);
    
    if (!attempt) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: 'Attempt not found.',
        },
      });
    }
    
    if (String(attempt.studentId) !== req.user?._id) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'You are not allowed to save an answer on this attempt.',
        },
      });
    }

    if (attempt.status !== 'in_progress') {
      return res.status(409).json({
        error: {
          code: 'ATTEMPT_ENDED',
          message: 'This attempt is no longer in progress.',
        },
      });
    }

    // Une même question peut être révisée : on remplace sa réponse au lieu
    // d'en empiler plusieurs (ex. retour arrière puis nouveau "Enregistrer").
    const answers = attempt.answers ?? [];
    const previous = answers.find(
      (a) => String(a.questionId) === req.body.questionId,
    );
    const answer = {
      questionId: req.body.questionId,
      selectedOptionIds: req.body.selectedOptionIds,
      text: req.body.text,
      clientSeq: req.body.clientSeq,
      savedAt: new Date(),
    };
    if (previous) {
      Object.assign(previous, answer);
    } else {
      answers.push(answer);
    }
    
    await attempt.save();
    
    res.json({
      data: {
        id: attempt._id,
        status: attempt.status,
        exitCount: attempt.exitCount,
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

// --- Soumission d'une tentative (le statut passe à 'submitted') ---
router.post('/attempts/:attemptId/submit', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const attempt = await Attempt.findById(req.params.attemptId);

    if (!attempt) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: 'Attempt not found.',
        },
      });
    }

    // Le JWT porte un _id en chaîne, le modèle un ObjectId : comparaison en chaîne.
    if (String(attempt.studentId) !== req.user?._id) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'You are not allowed to submit this attempt.',
        },
      });
    }

    attempt.status = 'submitted';
    await attempt.save();

    res.json({
      data: {
        id: attempt._id,
        status: attempt.status,
        exitCount: attempt.exitCount,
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

// --- Détail d'une tentative (propriétaire uniquement) ---
router.get('/attempts/:attemptId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const attempt = await Attempt.findById(req.params.attemptId);

    if (!attempt) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: 'Attempt not found.',
        },
      });
    }

    if (String(attempt.studentId) !== req.user?._id) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'You are not allowed to access this attempt.',
        },
      });
    }

    res.json({ data: attempt });
  } catch (error: any) {
    res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: error.message,
      },
    });
  }
});

// --- Global error handler for router ---
router.use((err: any, req: AuthRequest, res: Response, _next: NextFunction) => {
  console.error('Router error:', err.message);
  res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: err.message || 'Unexpected error',
    },
  });
});

export default router;