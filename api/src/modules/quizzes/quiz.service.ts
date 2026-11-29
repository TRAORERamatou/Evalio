import { AppError } from '../../core/errors.js';
import { Types } from 'mongoose';
import { Attempt } from '../attempts/attempt.model.js';
import { Question } from '../questions/question.model.js';
import { Quiz, type IQuiz } from './quiz.model.js';
import { assertCourseQuizAccess, assertQuizNotFrozen, assertQuizOwner } from './quiz.policy.js';
import type { CreateQuizInput, UpdateQuizInput } from './quiz.schemas.js';

function quizSummary(quiz: IQuiz) {
  return {
    _id: quiz._id.toString(),
    courseId: quiz.courseId.toString(),
    title: quiz.title,
    instructions: quiz.instructions ?? null,
    status: quiz.status,
    durationSec: quiz.durationSec ?? null,
  };
}

function quizDetail(quiz: IQuiz) {
  return {
    _id: quiz._id.toString(),
    courseId: quiz.courseId.toString(),
    authorId: quiz.authorId.toString(),
    title: quiz.title,
    instructions: quiz.instructions ?? null,
    status: quiz.status,
    opensAt: quiz.opensAt ?? null,
    closesAt: quiz.closesAt ?? null,
    durationSec: quiz.durationSec ?? null,
    settings: quiz.settings,
    appealDeadline: quiz.appealDeadline ?? null,
    appealAnswersAt: quiz.appealAnswersAt ?? null,
    firstAttemptAt: quiz.firstAttemptAt ?? null,
    createdAt: quiz.createdAt,
    updatedAt: quiz.updatedAt,
  };
}

export async function listCourseQuizzes(
  courseId: string,
  userId: string,
  role: string,
  page: number,
  limit: number,
) {
  await assertCourseQuizAccess(courseId, userId, role);

  const courseObjectId = new Types.ObjectId(courseId);
  const filter =
    role === 'student'
      ? { courseId: courseObjectId, status: { $ne: 'draft' as const } }
      : { courseId: courseObjectId };
  const [quizzes, total] = await Promise.all([
    Quiz.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Quiz.countDocuments(filter),
  ]);

  return {
    data: quizzes.map(quizSummary),
    meta: { page, limit, total },
  };
}

export async function getQuiz(quizId: string, userId: string, role: string) {
  const quiz = await Quiz.findById(quizId);
  if (!quiz) {
    throw new AppError(404, 'NOT_FOUND', 'Resource not found');
  }

  await assertCourseQuizAccess(quiz.courseId.toString(), userId, role);
  if (role === 'student' && quiz.status === 'draft') {
    throw new AppError(404, 'NOT_FOUND', 'Resource not found');
  }

  return quizDetail(quiz);
}

export async function createQuiz(
  courseId: string,
  userId: string,
  input: CreateQuizInput,
) {
  await assertCourseQuizAccess(courseId, userId, 'teacher');
  return Quiz.create({
    ...input,
    courseId,
    authorId: userId,
    status: 'draft',
  });
}

export async function updateQuiz(quizId: string, userId: string, input: UpdateQuizInput) {
  const quiz = await assertQuizOwner(quizId, userId);
  await assertQuizNotFrozen(quiz);

  const { settings, ...fields } = input;
  Object.assign(quiz, fields);
  if (settings) {
    quiz.set('settings', {
      ...quiz.settings,
      ...settings,
      focus: { ...quiz.settings.focus, ...settings.focus },
    });
  }

  await quiz.save();
  return quiz;
}

export async function deleteQuiz(quizId: string, userId: string): Promise<void> {
  const quiz = await assertQuizOwner(quizId, userId);
  if (quiz.status !== 'draft') {
    throw new AppError(409, 'CONFLICT', 'Only draft quizzes can be deleted');
  }
  await assertQuizNotFrozen(quiz);

  await Question.deleteMany({ quizId: quiz._id });
  await quiz.deleteOne();
}

export async function publishQuiz(quizId: string, userId: string) {
  const quiz = await assertQuizOwner(quizId, userId);
  if (quiz.status !== 'draft') {
    throw new AppError(409, 'CONFLICT', 'Only draft quizzes can be published');
  }

  const details: { field: string; message: string }[] = [];
  if ((await Question.countDocuments({ quizId: quiz._id })) === 0) {
    details.push({ field: 'questions', message: 'At least one question is required' });
  }
  if (!quiz.durationSec) {
    details.push({ field: 'durationSec', message: 'Duration is required' });
  }
  if (!quiz.opensAt) {
    details.push({ field: 'opensAt', message: 'Opening time is required' });
  }
  if (!quiz.closesAt) {
    details.push({ field: 'closesAt', message: 'Closing time is required' });
  }
  if (quiz.opensAt && quiz.closesAt && quiz.opensAt >= quiz.closesAt) {
    details.push({ field: 'closesAt', message: 'Must be later than opensAt' });
  }
  if (details.length > 0) {
    throw new AppError(422, 'VALIDATION_ERROR', 'Quiz is not ready to publish', details);
  }

  quiz.status = 'published';
  await quiz.save();
  return quiz;
}

export async function unpublishQuiz(quizId: string, userId: string) {
  const quiz = await assertQuizOwner(quizId, userId);
  if (quiz.status !== 'published') {
    throw new AppError(409, 'CONFLICT', 'Only published quizzes can be unpublished');
  }
  if (await Attempt.exists({ quizId: quiz._id })) {
    throw new AppError(409, 'CONFLICT', 'A quiz with attempts cannot be unpublished');
  }

  quiz.status = 'draft';
  await quiz.save();
  return quiz;
}

export async function closeQuiz(quizId: string, userId: string) {
  const quiz = await assertQuizOwner(quizId, userId);
  if (quiz.status !== 'published') {
    throw new AppError(409, 'CONFLICT', 'Only published quizzes can be closed');
  }

  quiz.status = 'closed';
  await quiz.save();
  return quiz;
}
