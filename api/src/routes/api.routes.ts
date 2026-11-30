/* eslint-disable @typescript-eslint/no-explicit-any */
import express, { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import { authenticate, authorize, type AuthRequest } from '../modules/auth/auth.middleware.js';
import { validateCreateCourse } from '../modules/api-validation.js';
import {
  validateStartAttempt,
  validateSubmitAnswer,
} from '../modules/api-validation.js';
import { Course } from '../modules/courses/courses.model.js';
import { Attempt } from '../modules/attempts/attempt.model.js';
import { Quiz, IQuiz } from '../modules/quizzes/quiz.model.js';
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

    // 1. Extraction des settings avec typage explicite (FR-ATT-01)
    const quiz = await Quiz.findById(req.body.quizId) as IQuiz;
    const maxAttempts = quiz.settings?.maxAttempts ?? 1;
    const focusMode = quiz.settings?.focus?.mode ?? 'warning';
    const maxExits = quiz.settings?.focus?.maxExits ?? 3;
    const maxAbsenceSec = quiz.settings?.focus?.maxAbsenceSec ?? 10;

    if (existing >= maxAttempts) {
      return res.status(409).json({
        error: {
          code: 'NO_ATTEMPT_LEFT',
          message: `Vous avez déjà ${maxAttempts} tentative(s) pour ce quiz.`,
        },
      });
    }

    // 2. Calcul du deadline (FR-ATT-02)
    // deadline = min(startedAt + duration + extraTime, closesAt)
    const now = new Date();
    const durationSec = quiz.durationSec ?? 60 * 60; // 1h par défaut
    const startedAt = now;
    const deadline = new Date(
      Math.min(
        startedAt.getTime() + durationSec * 1000,
        quiz.closesAt?.getTime() ?? Infinity,
      ),
    );

    // 3. Enrichir req.body pour les étapes suivantes
    req.body = {
      ...req.body,
      startedAt: new Date(now.getTime()),
      deadline,
      durationSec,
      maxAttempts,
    };

    const attempt = new Attempt({
      quizId: req.body.quizId,
      courseId: req.body.courseId,
      studentId: req.user?._id,
      number: existing + 1,
      status: 'in_progress',
      startedAt,
      deadline,
      durationSec,
      maxAttempts,
    });

    await attempt.save();

    // 4. Questions dans l'ordre du quiz, sans les champs de correction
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
        startedAt,
        deadline,
        durationSec,
        focus: { mode: focusMode, maxExits, maxAbsenceSec },
        exitCount: 0,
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

/// --- Invitations --- ///
router.post('/invitations/accept', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { token, quizId } = req.body;

    if (!token || !quizId) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Token and quizId are required.',
        },
      });
    }

    // Vérifier et décoder le token
    let decoded: { _id: string; email: string; role: string };
    try {
      decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET as string) as {
        _id: string;
        email: string;
        role: string;
      };
    } catch (err /* eslint-disable-line */) {
      return res.status(400).json({
        error: {
          code: 'INVALID_TOKEN',
          message: 'Token invalide ou expiré.',
        },
      });
    }

    // Créer ou mettre à jour la tentative pour l'élève
    const studentId = new Types.ObjectId(decoded._id);
    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: 'Quiz non trouvé.',
        },
      });
    }

    // Vérifier que l'élève est inscrit dans le cours
    const course = await Course.findById(quiz.courseId);
    if (!course) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: 'Course non trouvée.',
        },
      });
    }

    // Vérifier l'accès (élève uniquement ou enseignant qui accepte)
    const isStudent = decoded.role === 'student';
    const isTeacher = decoded.role === 'teacher' || decoded.role === 'admin' || decoded.role === 'super_admin';

    if (!isStudent && !isTeacher) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'Seuls les élèves ou les enseignants peuvent accepter une invitation.',
        },
      });
    }

    // Vérifier si une tentative existe déjà pour cet élève
    let attempt = await Attempt.findOne({ quizId, studentId });

    if (attempt) {
      // Déjà de tentative existante, vérifier le statut
      if (attempt.status === 'submitted' || attempt.status === 'graded') {
        return res.status(409).json({
          error: {
            code: 'ATTEMPT_ENDED',
            message: 'Cette tentative est déjà soumise ou corrigée.',
          },
        });
      }
      // Mise à jour de la tentative existante
      attempt.status = 'in_progress';
      attempt.startedAt = new Date();
      attempt.deadline = new Date(Date.now() + (quiz.durationSec ?? 60 * 60) * 1000);
      await attempt.save();
    } else {
      // Nouvelle tentative
      const existing = await Attempt.countDocuments({ quizId, studentId });
      attempt = new Attempt({
        quizId,
        courseId: quiz.courseId,
        studentId,
        number: existing + 1,
        status: 'in_progress',
        startedAt: new Date(),
        deadline: new Date(Date.now() + (quiz.durationSec ?? 60 * 60) * 1000),
      });
      await attempt.save();
    }

    res.status(201).json({
      data: {
        id: attempt._id,
        status: attempt.status,
        startedAt: attempt.startedAt,
        deadline: attempt.deadline,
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

/// --- Résultat d'une tentative --- ///
router.get('/attempts/:attemptId/result', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const attempt = await Attempt.findById(req.params.attemptId).populate('quizId courseId studentId');

    if (!attempt) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: 'Attempt not found.',
        },
      });
    }

    // Contrôle d'accès : propriétaire ou enseignant
    const isOwn = String(attempt.studentId._id) === req.user?._id;
    const isTeacher = req.user?.role === 'teacher' || req.user?.role === 'admin' || req.user?.role === 'super_admin';
    if (!isOwn && !isTeacher) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'You are not allowed to access this attempt result.',
        },
      });
    }

    let scoreDetails: any = {};
    if (attempt.score > 0 && attempt.answers && attempt.answers.length > 0) {
      // Calculer les détails du score
      const quiz = await Quiz.findById(attempt.quizId);
      if (quiz) {
        const questionIds = attempt.answers.map((a) => a.questionId);
        const questions = await Question.find({ _id: { $in: questionIds } }).select('points type correctOptionIds');
        scoreDetails = {
          totalScore: attempt.score,
          maxScore: attempt.maxScore,
          questions: questions.map((q) => ({
            id: q._id,
            type: q.type,
            points: q.points,
          })),
        };
      }
    }

    res.status(200).json({
      data: {
        id: attempt._id,
        status: attempt.status,
        endReason: attempt.endReason,
        endedAt: attempt.endedAt,
        score: attempt.score,
        maxScore: attempt.maxScore,
        scoreDetails,
        answers: attempt.answers?.map((a) => ({
          questionId: a.questionId,
          awarded: a.awarded,
          text: a.text,
        })) ?? [],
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

/// --- Sortie d'une tentative (focus guard) --- ///
router.post('/attempts/:attemptId/exits', authenticate, async (req: AuthRequest, res: Response) => {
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

    // Récupérer le quiz pour vérifier les limites de sortie
    const quiz = await Quiz.findById(attempt.quizId);

    // Journaliser l'événement de sortie
    attempt.exitCount = (attempt.exitCount ?? 0) + 1;
    attempt.exits = attempt.exits ?? [];
    attempt.exits.push({
      clientEventId: new Types.ObjectId(),
      leftAt: new Date(),
      durationMs: req.body.durationMs ?? 0,
      receivedAt: new Date(),
    });

    // Capper à 100 entrées
    if (attempt.exits.length > 100) {
      attempt.exits = attempt.exits.slice(-100);
    }

    // Vérifier si trop de sorties → éjection (FR-FOC-01)
    const maxExits = quiz?.settings?.focus?.maxExits ?? 3;
    if (attempt.exitCount >= maxExits && attempt.status === 'in_progress') {
      attempt.endReason = 'ejected';
    }

    await attempt.save();

    res.status(200).json({
      data: {
        id: attempt._id,
        status: attempt.status,
        exitCount: attempt.exitCount,
        ejected: attempt.endReason === 'ejected',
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

/// --- Heartbeat d'une tentative --- ///
router.post('/attempts/:attemptId/heartbeat', authenticate, async (req: AuthRequest, res: Response) => {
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

    // Mettre à jour le timestamp du heartbeat
    attempt.lastHeartbeatAt = new Date();

    // Vérifier si le deadline est dépassé (timeout)
    if (attempt.deadline && new Date().getTime() > attempt.deadline.getTime()) {
      // Deadline dépassé
      attempt.endReason = 'timeout';
      if (attempt.status === 'in_progress') {
        attempt.status = 'submitted' as const;
        attempt.endedAt = new Date();
      }
    }

    await attempt.save();

    res.status(200).json({
      data: {
        id: attempt._id,
        status: attempt.status,
        lastHeartbeatAt: attempt.lastHeartbeatAt,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      code: 'INTERNAL_SERVER_ERROR',
      message: error.message,
      details: ['Heartbeat error occurred'],
    });
  }
});

/// --- Gateway live --- ///
router.get('/live', (req: AuthRequest, res: Response) => {
  res.json({ data: { status: 'ok', timestamp: new Date() } });
});

/// --- Routes admin --- ///
router.use('/admin', authenticate, authorize('admin', 'super_admin'), (req: AuthRequest, res: Response, next: NextFunction) => {
  next();
});

// Routes admin placeholder - à compléter selon les besoins
router.get('/admin/status', (req: AuthRequest, res: Response) => {
  res.json({ data: { status: 'ok', uptime: process.uptime(), memoryUsage: process.memoryUsage() } });
});

/// --- Routes super admin --- ///
router.use('/super', authenticate, authorize('super_admin'), (req: AuthRequest, res: Response, next: NextFunction) => {
  next();
});

// Route super admin placeholder
router.get('/super/config', (req: AuthRequest, res: Response) => {
  res.json({ data: { version: '1.0.0', features: [] } });
});

/// --- Global error handler for router ---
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