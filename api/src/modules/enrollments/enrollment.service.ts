import { AppError } from '../../core/errors.js';
import { Course } from '../courses/courses.model.js';
import { Enrollment } from './enrollment.model.js';

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  );
}

export async function enrollStudent(joinCode: string, studentId: string) {
  const course = await Course.findOne({ joinCode, isArchived: false });
  if (!course) {
    throw new AppError(404, 'NOT_FOUND', 'Course not found');
  }

  const existing = await Enrollment.findOne({ courseId: course._id, studentId });
  if (existing?.status === 'active') {
    throw new AppError(409, 'CONFLICT', 'Student is already enrolled');
  }

  if (existing) {
    existing.status = 'active';
    existing.joinedAt = new Date();
    await existing.save();
  } else {
    try {
      await Enrollment.create({
        courseId: course._id,
        studentId,
        status: 'active',
        joinedAt: new Date(),
      });
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new AppError(409, 'CONFLICT', 'Student is already enrolled');
      }
      throw error;
    }
  }

  return { id: course._id, course };
}
