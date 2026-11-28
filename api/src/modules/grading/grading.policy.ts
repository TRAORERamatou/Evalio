import { AppError } from '../../core/errors.js';
import { Course } from '../courses/courses.model.js';

/**
 * Verifies that the authenticated user owns the course.
 * Returns 404 when missing or not owned to avoid leaking resource existence (API1).
 */
export async function assertCourseOwner(courseId: string, userId: string): Promise<void> {
  const course = await Course.findById(courseId);
  if (!course || course.teacherId.toString() !== userId) {
    throw new AppError(404, 'NOT_FOUND', 'Resource not found');
  }
}
