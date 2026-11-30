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
import { Question } from '../modules/questions/question.model.js';
import { assertCourseOwner } from '../modules/grading/grading.policy.js';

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

// --- Quiz by ID (protected) ---
router.get('/quizzes/:quizId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: 'Quiz not found.',
        },
      });
    }
    // Students see quiz without questions; teachers/owners see full details
    const isStudent = req.user?.role === 'student';
    const isOwner = quiz.authorId.toString() === req.user?._id;
    if (isStudent && !isOwner) {
      // Students see basic info without questions
      return res.json({
        data: {
          id: quiz._id,
          title: quiz.title,
          status: quiz.status,
          durationSec: quiz.durationSec,
          opensAt: quiz.opensAt,
          closesAt: quiz.closesAt,
        },
      });
    }
    res.json({ data: quiz });
  } catch (error: any) {
    res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: error.message,
      },
    });
  }
});;

// PATCH /quizzes/{quizId} - Owner only, non gelé
router.patch('/quizzes/:quizId', authenticate, authorize('teacher', 'admin', 'super_admin'), async (req: AuthRequest, res: Response) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: 'Quiz not found.',
        },
      });
    }
    await assertCourseOwner(quiz.courseId.toString(), req.user!._id.toString());
    const allowedStatuses = ['draft', 'published', 'closed'];
    if (req.body.status && !allowedStatuses.includes(req.body.status as string)) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid status value.',
        },
      });
    }
    if (req.body.status) quiz.status = req.body.status as 'draft' | 'published' | 'closed' | 'deliberated' | 'released';
    if (req.body.title) quiz.title = req.body.title;
    if (req.body.instructions) quiz.instructions = req.body.instructions;
    if (req.body.durationSec) quiz.durationSec = req.body.durationSec;
    if (req.body.opensAt) quiz.opensAt = req.body.opensAt;
    if (req.body.closesAt) quiz.closesAt = req.body.closesAt;
    await quiz.save();
    res.json({ data: { id: quiz._id, status: quiz.status } });
  } catch (error: any) {
    res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: error.message,
      },
    });
  }
});;

// DELETE /quizzes/{quizId} - Owner only, draft only
router.delete('/quizzes/:quizId', authenticate, authorize('teacher', 'admin', 'super_admin'), async (req: AuthRequest, res: Response) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: 'Quiz not found.',
        },
      });
    }
    await assertCourseOwner(quiz.courseId.toString(), req.user!._id.toString());
    if (quiz.status !== 'draft') {
      return res.status(409).json({
        error: {
          code: 'CONFLICT',
          message: 'Only draft quizzes can be deleted.',
        },
      });
    }
    await quiz.deleteOne();
    res.status(204).send();
  } catch (error: any) {
    res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: error.message,
      },
    });
  }
});;

// POST /quizzes/{quizId}/publish - Owner only
router.post('/quizzes/:quizId/publish', authenticate, authorize('teacher', 'admin', 'super_admin'), async (req: AuthRequest, res: Response) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: 'Quiz not found.',
        },
      });
    }
    await assertCourseOwner(quiz.courseId.toString(), req.user!._id.toString());
    if (quiz.status !== 'draft') {
      return res.status(409).json({
        error: {
          code: 'CONFLICT',
          message: 'Only draft quizzes can be published.',
        },
      });
    }
    // Vérifier qu'il y a des questions
    const questionCount = await Question.countDocuments({ quizId: quiz._id });
    if (questionCount === 0) {
      return res.status(409).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Cannot publish a quiz with no questions.',
        },
      });
    }
    quiz.status = 'published';
    await quiz.save();
    res.json({ data: { id: quiz._id, status: quiz.status } });
  } catch (error: any) {
    res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: error.message,
      },
    });
  }
});;

// POST /quizzes/{quizId}/unpublish - Owner, aucune tentative en cours
router.post('/quizzes/:quizId/unpublish', authenticate, authorize('teacher', 'admin', 'super_admin'), async (req: AuthRequest, res: Response) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: 'Quiz not found.',
        },
      });
    }
    await assertCourseOwner(quiz.courseId.toString(), req.user!._id.toString());
    const inProgressCount = await Attempt.countDocuments({
      quizId: quiz._id,
      status: 'in_progress',
    });
    if (inProgressCount > 0) {
      return res.status(409).json({
        error: {
          code: 'CONFLICT',
          message: 'Cannot unpublish: there are in-progress attempts.',
        },
      });
    }
    quiz.status = 'draft';
    await quiz.save();
    res.json({ data: { id: quiz._id, status: quiz.status } });
  } catch (error: any) {
    res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: error.message,
      },
    });
  }
});;

// POST /quizzes/{quizId}/close - Owner only
router.post('/quizzes/:quizId/close', authenticate, authorize('teacher', 'admin', 'super_admin'), async (req: AuthRequest, res: Response) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: 'Quiz not found.',
        },
      });
    }
    await assertCourseOwner(quiz.courseId.toString(), req.user!._id.toString());
    quiz.status = 'closed';
    await quiz.save();
    res.json({ data: { id: quiz._id, status: quiz.status } });
  } catch (error: any) {
    res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: error.message,
      },
    });
  }
});;

// --- Questions under a quiz (protected) ---
router.get('/quizzes/:quizId/questions', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: 'Quiz not found.',
        },
      });
    }
    // Only owner can see questions
    const isOwner = quiz.authorId.toString() === req.user?._id;
    if (!isOwner) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'Only the quiz owner can see questions.',
        },
      });
    }
    const questions = await Question.find({ quizId: quiz._id }).select('-gradingNotes');
    res.json({ data: questions });
  } catch (error: any) {
    res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: error.message,
      },
    });
  }
});;

router.post('/quizzes/:quizId/questions', authenticate, authorize('teacher', 'admin', 'super_admin'), async (req: AuthRequest, res: Response) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: 'Quiz not found.',
        },
      });
    }
    await assertCourseOwner(quiz.courseId.toString(), req.user!._id.toString());
    const { text, type, points, options, correctOptionIds, timeLimitSec } = req.body;
    const position = (await Question.countDocuments({ quizId: quiz._id })) + 1 || 1;
    const question = new Question({
      quizId: quiz._id,
      position,
      type,
      text,
      points,
      options: options || [],
      correctOptionIds: correctOptionIds || [],
      timeLimitSec,
    });
    await question.save();
    res.status(201).json({ data: { id: question._id, position: question.position } });
  } catch (error: any) {
    res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: error.message,
      },
    });
  }
});;

// PATCH /questions/{questionId} - Owner only, non gelé
router.patch('/questions/:questionId', authenticate, authorize('teacher', 'admin', 'super_admin'), async (req: AuthRequest, res: Response) => {
  try {
    const question = await Question.findById(req.params.questionId);
    if (!question) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: 'Question not found.',
        },
      });
    }
    const quiz = await Quiz.findById(question.quizId);
    if (!quiz) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: 'Quiz not found.',
        },
      });
    }
    await assertCourseOwner(quiz.courseId.toString(), req.user!._id.toString());
    const allowed = ['text', 'points', 'options', 'timeLimitSec', 'correctOptionIds'];
    for (const key of Object.keys(req.body)) {
      if (allowed.includes(key)) {
        switch (key) {
          case 'text':
            question.text = req.body.text;
            break;
          case 'points':
            question.points = req.body.points;
            break;
          case 'options':
            question.options = req.body.options;
            break;
          case 'timeLimitSec':
            question.timeLimitSec = req.body.timeLimitSec;
            break;
          case 'correctOptionIds':
            question.correctOptionIds = req.body.correctOptionIds;
            break;
        }
      }
    }
    await question.save();
    res.json({ data: { id: question._id } });
  } catch (error: any) {
    res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: error.message,
      },
    });
  }
});;

// DELETE /questions/{questionId} - Owner only, non gelé
router.delete('/questions/:questionId', authenticate, authorize('teacher', 'admin', 'super_admin'), async (req: AuthRequest, res: Response) => {
  try {
    const question = await Question.findById(req.params.questionId);
    if (!question) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: 'Question not found.',
        },
      });
    }
    const quiz = await Quiz.findById(question.quizId);
    if (!quiz) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: 'Quiz not found.',
        },
      });
    }
    await assertCourseOwner(quiz.courseId.toString(), req.user!._id.toString());
    await question.deleteOne();
    res.status(204).send();
  } catch (error: any) {
    res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: error.message,
      },
    });
  }
});

// --- Administration établissement (C1) ---
router.get('/admin/programmes', authenticate, authorize('admin', 'super_admin'), async (req: AuthRequest, res: Response) => {
  res.json({ data: [] });
});

router.post('/admin/programmes', authenticate, authorize('admin', 'super_admin'), async (req: AuthRequest, res: Response) => {
  try {
    const { name, level } = req.body;
    res.status(201).json({ data: { id: 'temp-id', name, level } });
  } catch (error: any) {
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: error.message } });
  }
});

router.get('/admin/cohorts', authenticate, authorize('admin', 'super_admin'), async (req: AuthRequest, res: Response) => {
  res.json({ data: [] });
});

router.post('/admin/cohorts', authenticate, authorize('admin', 'super_admin'), async (req: AuthRequest, res: Response) => {
  try {
    const { name, level, startDate } = req.body;
    res.status(201).json({ data: { id: 'temp-id', name, level, startDate } });
  } catch (error: any) {
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: error.message } });
  }
});

router.get('/admin/classes', authenticate, authorize('admin', 'super_admin'), async (req: AuthRequest, res: Response) => {
  res.json({ data: [] });
});

router.post('/admin/classes', authenticate, authorize('admin', 'super_admin'), async (req: AuthRequest, res: Response) => {
  try {
    const { name, level, coordinator } = req.body;
    res.status(201).json({ data: { id: 'temp-id', name, level, coordinator } });
  } catch (error: any) {
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: error.message } });
  }
});

router.patch('/admin/:resource/:id', authenticate, authorize('admin', 'super_admin'), async (req: AuthRequest, res: Response) => {
  try {
    const { resource, id } = req.params;
    const updates = req.body;
    res.json({ data: { id, resource, updated: Object.keys(updates) } });
  } catch (error: any) {
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: error.message } });
  }
});

router.delete('/admin/:resource/:id', authenticate, authorize('admin', 'super_admin'), async (req: AuthRequest, res: Response) => {
  try {
    const { resource, id } = req.params;
    res.json({ data: { id, resource, deleted: true } });
  } catch (error: any) {
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: error.message } });
  }
});

router.put('/admin/grading-scale', authenticate, authorize('admin', 'super_admin'), async (req: AuthRequest, res: Response) => {
  try {
    const { scale } = req.body;
    res.json({ data: { scale } });
  } catch (error: any) {
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: error.message } });
  }
});

router.get('/admin/invitations', authenticate, authorize('admin', 'super_admin'), async (req: AuthRequest, res: Response) => {
  res.json({ data: [] });
});

router.post('/admin/invitations', authenticate, authorize('admin', 'super_admin'), async (req: AuthRequest, res: Response) => {
  try {
    const { email, role } = req.body;
    res.status(201).json({ data: { token: 'temp-token', email, role } });
  } catch (error: any) {
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: error.message } });
  }
});

router.put('/admin/teachers/:teacherId/assignments', authenticate, authorize('admin', 'super_admin'), async (req: AuthRequest, res: Response) => {
  try {
    const { teacherId } = req.params;
    const { courseId, role } = req.body;
    res.json({ data: { teacherId, courseId, role } });
  } catch (error: any) {
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: error.message } });
  }
});

// --- Super administration (C2) ---
router.get('/super/schools', authenticate, authorize('super_admin'), async (req: AuthRequest, res: Response) => {
  res.json({ data: [] });
});

router.post('/super/schools', authenticate, authorize('super_admin'), async (req: AuthRequest, res: Response) => {
  try {
    const { name, location } = req.body;
    res.status(201).json({ data: { id: 'temp-id', name, location } });
  } catch (error: any) {
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: error.message } });
  }
});

router.patch('/super/schools/:schoolId', authenticate, authorize('super_admin'), async (req: AuthRequest, res: Response) => {
  try {
    const { schoolId } = req.params;
    const updates = req.body;
    res.json({ data: { id: schoolId, updated: Object.keys(updates) } });
  } catch (error: any) {
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: error.message } });
  }
});

router.post('/super/schools/:schoolId/admins', authenticate, authorize('super_admin'), async (req: AuthRequest, res: Response) => {
  try {
    const { schoolId } = req.params;
    const { userId } = req.body;
    res.json({ data: { schoolId, userId, role: 'admin' } });
  } catch (error: any) {
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: error.message } });
  }
});

router.patch('/super/users/:userId', authenticate, authorize('super_admin'), async (req: AuthRequest, res: Response) => {
  try {
    const { userId } = req.params;
    const updates = req.body;
    res.json({ data: { userId, updated: Object.keys(updates) } });
  } catch (error: any) {
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: error.message } });
  }
});

// Super administration (C2)
router.get('/super/users', authenticate, authorize('super_admin'), async (req: AuthRequest, res: Response) => {
  try {
    const { search, role, schoolId } = req.query;
    res.json({ data: [], params: { search, role, schoolId } });
  } catch (error: any) {
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: error.message } });
  }
});

router.get('/super/stats', authenticate, authorize('super_admin'), async (req: AuthRequest, res: Response) => {
  res.json({ data: { totalUsers: 0, totalCourses: 0, totalQuizzes: 0 } });
});

router.get('/super/audit-logs', authenticate, authorize('super_admin'), async (req: AuthRequest, res: Response) => {
  try {
    const { actorId, action, from, to } = req.query;
    res.json({ data: [], params: { actorId, action, from, to } });
  } catch (error: any) {
    res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: error.message } });
  }
});

// --- Attempt Routes (protected) ---
router.use('/api/v1/attempts', authenticate);

router.post('/attempts', authenticate, async (req: AuthRequest, res: Response) => {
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