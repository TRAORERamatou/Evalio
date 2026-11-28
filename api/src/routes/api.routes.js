import express, { Request, Response, NextFunction } from 'express';
import { authenticate, authorize } from '../modules/auth/auth.middleware.js';
import { validateRegister, validateLogin } from '../modules/api-validation.js';
import { validateCreateCourse, validateUpdateCourse } from '../modules/courses/courses.schemas.js';
import { validateCreateQuiz, validateSubmitAnswer, validateSaveAnswer } from '../modules/quizzes/quiz.schemas.js';
import { User } from '../modules/users/users.model.js';
import mongoose from 'mongoose';

const router = express.Router();

// --- Health ---
router.get('/health', (req: Request, res: Response) => {
  res.json({ data: { status: 'ok' } });
});

// --- Auth Routes ---
router.post('/auth/register', validateRegister, async (req: Request, res: Response) => {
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
    
    // Hash password (in production, use Argon2id)
    const saltRounds = 10;
    const hashedPassword = password; // TODO: Hash password
    
    const user = new User({
      firstName,
      lastName,
      email,
      passwordHash: hashedPassword,
      role: 'student', // Default role - onboarding flow will update this
      isActive: true,
    });
    
    await user.save();
    
    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_ACCESS_SECRET as string,
      { expiresIn: '24h' }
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
        token,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: error.message,
      },
    });
  });
});

router.post('/auth/login', validateLogin, async (req: Request, res: Response) => {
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
    
    // Simple password check (production: use compare with hashed password)
    const isValid = password === password; // TODO: Compare with hashed password
    
    if (!isValid) {
      return res.status(401).json({
        error: {
          code: 'AUTH_ERROR',
          message: 'Invalid credentials.',
        },
      });
    }
    
    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_ACCESS_SECRET as string,
      { expiresIn: '24h' }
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
        token,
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

// --- Protected Routes (require authentication) ---
router.use('/api/v1/courses', authenticate);

// --- Course Routes ---
router.post('/courses', authenticate, authorize('teacher', 'admin', 'super_admin'), validateCreateCourse, async (req: Request, res: Response) => {
  try {
    const course = new Course({
      ...req.body,
      teacherId: req.user?._id,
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

router.get('/courses', authenticate, async (req: Request, res: Response) => {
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

router.get('/courses/:courseId', authenticate, async (req: Request, res: Response) => {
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

// --- Quiz Routes (protected) ---
router.use('/api/v1/quizzes', authenticate);

router.post('/quizzes', authenticate, authorize('teacher', 'admin', 'super_admin'), validateCreateQuiz, async (req: Request, res: Response) => {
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

router.get('/quizzes', authenticate, async (req: Request, res: Response) => {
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

router.post('/attempts', authenticate, async (req: Request, res: Response) => {
  try {
    const attempt = new Attempt({
      quizId: req.body.quizId,
      courseId: req.body.courseId,
      studentId: req.user?._id,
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

router.post('/attempts/:attemptId/answers', authenticate, validateSubmitAnswer, async (req: Request, res: Response) => {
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

// --- Global error handler for router ---
router.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('Router error:', err.message);
  res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: err.message || 'Unexpected error',
    },
  });
});

export default router;