/* eslint-disable @typescript-eslint/no-explicit-any */
import express, { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { authenticate, authorize, type AuthRequest } from '../modules/auth/auth.middleware.js';
import { validateRegister, validateLogin } from '../modules/api-validation.js';
import { validateCreateCourse } from '../modules/api-validation.js';
import { validateCreateQuiz, validateSubmitAnswer } from '../modules/api-validation.js';
import { User } from '../modules/users/users.model.js';
import { Course } from '../modules/courses/courses.model.js';
import { Quiz } from '../modules/quizzes/quiz.model.js';
import { Attempt } from '../modules/attempts/attempt.model.js';

const router = express.Router();

// --- Health ---
router.get('/health', (req: AuthRequest, res: Response) => {
  res.json({ data: { status: 'ok' } });
});

// --- Auth Routes ---
router.post('/auth/register', validateRegister, async (req: AuthRequest, res: Response) => {
  try {
    const { firstName, lastName, email, password } = req.body;
    
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        error: {
          code: 'DUPLICATE_ERROR',
          message: 'User with this email already exists.',
        },
      });
    }
    
    // MVP: stockage en clair (TODO: Argon2id en production).
    const hashedPassword = password;

    const user = new User({
      firstName,
      lastName,
      email,
      passwordHash: hashedPassword,
      role: 'student',
      isActive: true,
    });

    await user.save();

    const accessToken = jwt.sign(
      { _id: user._id, email: user.email, role: user.role },
      process.env.JWT_ACCESS_SECRET as string,
      { expiresIn: '24h' }
    );
    const refreshToken = jwt.sign(
      { _id: user._id, type: 'refresh' },
      process.env.JWT_ACCESS_SECRET as string,
      { expiresIn: '30d' }
    );

    res.status(201).json({
      data: {
        user: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          role: user.role,
        },
        accessToken,
        refreshToken,
        token: accessToken,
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

router.post('/auth/login', validateLogin, async (req: AuthRequest, res: Response) => {
  try {
    const { email, password } = req.body;
    
    const user = await User.findOne({ email }).select('+passwordHash');
    
    if (!user) {
      return res.status(401).json({
        error: {
          code: 'AUTH_ERROR',
          message: 'Invalid credentials.',
        },
      });
    }
    
    const isValid = password === user.passwordHash;

    if (!isValid) {
      return res.status(401).json({
        error: {
          code: 'AUTH_ERROR',
          message: 'Invalid credentials.',
        },
      });
    }

    const accessToken = jwt.sign(
      { _id: user._id, email: user.email, role: user.role },
      process.env.JWT_ACCESS_SECRET as string,
      { expiresIn: '24h' }
    );
    const refreshToken = jwt.sign(
      { _id: user._id, type: 'refresh' },
      process.env.JWT_ACCESS_SECRET as string,
      { expiresIn: '30d' }
    );

    res.json({
      data: {
        user: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          role: user.role,
        },
        accessToken,
        refreshToken,
        token: accessToken,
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

// --- Session Routes ---
router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.user?._id);
    if (!user) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'User not found.' },
      });
    }
    res.json({
      data: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        studentId: user.studentId,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: error.message },
    });
  }
});

router.post('/auth/refresh', async (req: AuthRequest, res: Response) => {
  try {
    const refreshToken = (req.body?.refreshToken ?? req.body?.token) as string | undefined;
    if (!refreshToken) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'refreshToken required.' },
      });
    }
    const decoded = jwt.verify(refreshToken, process.env.JWT_ACCESS_SECRET as string) as { _id: string };
    const user = await User.findById(decoded._id);
    if (!user) {
      return res.status(401).json({ error: { code: 'AUTH_ERROR', message: 'Invalid token.' } });
    }
    const accessToken = jwt.sign(
      { _id: user._id, email: user.email, role: user.role },
      process.env.JWT_ACCESS_SECRET as string,
      { expiresIn: '24h' }
    );
    res.json({ data: { accessToken, refreshToken, token: accessToken } });
  } catch {
    res.status(401).json({ error: { code: 'AUTH_ERROR', message: 'Invalid or expired token.' } });
  }
});

router.post('/auth/logout', authenticate, async (req: AuthRequest, res: Response) => {
  res.status(204).send();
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

// --- Enrollments (join by code) ---
router.post('/enrollments', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const joinCode = (req.body?.joinCode ?? req.body?.code) as string | undefined;
    if (!joinCode) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'joinCode required.' },
      });
    }
    const course = await Course.findOne({ joinCode: joinCode.toUpperCase(), isArchived: false });
    if (!course) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'Invalid join code.' },
      });
    }
    res.status(201).json({ data: { id: course._id, course } });
  } catch (error: any) {
    res.status(500).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: error.message },
    });
  }
});

// --- Quizzes by course ---
router.get('/courses/:courseId/quizzes', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const quizzes = await Quiz.find({ courseId: req.params.courseId });
    res.json({ data: quizzes });
  } catch (error: any) {
    res.status(500).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: error.message },
    });
  }
});

// --- Quiz Routes (protected) ---
router.use('/api/v1/quizzes', authenticate);

router.post('/quizzes', authenticate, authorize('teacher', 'admin', 'super_admin'), validateCreateQuiz, async (req: AuthRequest, res: Response) => {
  try {
    const quiz = new Quiz({
      ...req.body,
      authorId: req.user?._id,
    });
    
    await quiz.save();
    
    res.status(201).json({
      data: {
        id: quiz._id,
        title: quiz.title,
        status: quiz.status,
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

router.get('/quizzes', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const quizzes = await Quiz.find({ status: 'published' });
    res.json({ data: quizzes });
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

router.post('/attempts', authenticate, async (req: AuthRequest, res: Response) => {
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
    
    res.status(201).json({
      data: {
        id: attempt._id,
        status: attempt.status,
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
    
    // Save answer
    attempt.answers.push({
      questionId: req.body.questionId,
      selectedOptionIds: req.body.selectedOptionIds,
      text: req.body.text,
      clientSeq: req.body.clientSeq,
      savedAt: new Date(),
    });
    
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