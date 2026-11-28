import { AppError } from '../../core/errors.js';
import { Attempt } from '../attempts/attempt.model.js';
import { Course } from '../courses/courses.model.js';
import { Enrollment } from '../enrollments/enrollment.model.js';
import { assertCourseOwner } from '../grading/grading.policy.js';
import { Quiz } from './quiz.model.js';

export async function assertQuizOwner(quizId: string, userId: string) {
  const quiz = await Quiz.findById(quizId);
  if (!quiz) {
    throw new AppError(404, 'NOT_FOUND', 'Resource not found');
  }

  await assertCourseOwner(quiz.courseId.toString(), userId);
  return quiz;
}

export async function assertCourseQuizAccess(
  courseId: string,
  userId: string,
  role: string,
): Promise<void> {
  if (role === 'teacher') {
    await assertCourseOwner(courseId, userId);
    return;
  }

  if (role === 'student') {
    const course = await Course.findById(courseId);
    if (!course) {
      throw new AppError(404, 'NOT_FOUND', 'Resource not found');
    }
    const enrollment = await Enrollment.findOne({
      courseId,
      studentId: userId,
      status: 'active',
    });
    if (!enrollment) {
      throw new AppError(404, 'NOT_FOUND', 'Resource not found');
    }
    return;
  }

  throw new AppError(403, 'FORBIDDEN', 'Role not allowed');
}

export async function assertQuizNotFrozen(
  quiz: { _id: { toString(): string }; firstAttemptAt?: Date },
): Promise<void> {
  const hasAttempt =
    quiz.firstAttemptAt !== undefined ||
    (await Attempt.exists({ quizId: quiz._id.toString() })) !== null;
  if (hasAttempt) {
    throw new AppError(409, 'CONFLICT', 'Quiz content is frozen after the first attempt');
  }
}
