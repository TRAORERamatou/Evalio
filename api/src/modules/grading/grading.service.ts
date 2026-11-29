import { Types } from 'mongoose';
import { AppError } from '../../core/errors.js';
import { Attempt, type IAttemptAnswer } from '../attempts/attempt.model.js';
import { Question, type IQuestion } from '../questions/question.model.js';
import { Quiz } from '../quizzes/quiz.model.js';
import { GradeRevision } from './grade-revision.model.js';
import { assertCourseOwner } from './grading.policy.js';

/** Maps questionId to correct option IDs for a quiz. */
type CorrectOptionsMap = Record<string, Types.ObjectId[]>;

/** Sums points across all answers in an attempt, accounting for auto-graded QCM. */
export function computeAttemptScore(
  answers: Pick<IAttemptAnswer, 'awarded' | 'selectedOptionIds' | 'questionId'>[],
  correctOptions: CorrectOptionsMap,
  questionPoints: Record<string, number>,
): number {
  return answers.reduce((sum, ans) => {
    const qId = ans.questionId.toString();
    const correct = correctOptions[qId] ?? [];
    const selected = ans.selectedOptionIds ?? [];
    // QCM: si des options sélectionnées, vérifier la correspondance
    if (selected.length > 0 && correct.length > 0) {
      const selectedSet = new Set(selected.map(id => id.toString()));
      const correctSet = new Set(correct.map(id => id.toString()));
      const isCorrect = selectedSet.size === correctSet.size && [...selectedSet].every(s => correctSet.has(s));
      if (isCorrect) {
        return sum + (questionPoints[qId] ?? 0);
      }
      return sum;
    }
    // Written or manually graded: use awarded value
    return sum + (ans.awarded ?? 0);
  }, 0);
}

/** Returns true when every written question in the quiz has a numeric awarded grade. */
export function areWrittenQuestionsGraded(
  writtenQuestionIds: string[],
  answers: Pick<IAttemptAnswer, 'questionId' | 'awarded'>[],
): boolean {
  if (writtenQuestionIds.length === 0) return true;
  const gradedSet = new Set(
    answers.filter((a) => typeof a.awarded === 'number').map((a) => a.questionId.toString()),
  );
  return writtenQuestionIds.every((id) => gradedSet.has(id));
}

export interface GradeAnswerInput {
  attemptId: string;
  questionId: string;
  userId: string;
  awarded: number;
  comment?: string;
  reason?: string;
}

export async function gradeAnswer(input: GradeAnswerInput) {
  const attempt = await Attempt.findById(input.attemptId);
  if (!attempt) {
    throw new AppError(404, 'NOT_FOUND', 'Attempt not found');
  }

  await assertCourseOwner(attempt.courseId.toString(), input.userId);

  if (attempt.status === 'in_progress') {
    throw new AppError(409, 'IN_PROGRESS', 'Cannot grade an in-progress attempt');
  }

  const quiz = await Quiz.findById(attempt.quizId);
  if (!quiz) {
    throw new AppError(404, 'NOT_FOUND', 'Quiz not found');
  }

  const question = await Question.findById(input.questionId);
  if (!question || question.quizId.toString() !== attempt.quizId.toString()) {
    throw new AppError(404, 'NOT_FOUND', 'Question not found');
  }

  if (input.awarded > question.points) {
    throw new AppError(422, 'VALIDATION_ERROR', 'Awarded points cannot exceed question points', [
      { field: 'awarded', message: `Must be between 0 and ${question.points}` },
    ]);
  }

  const isPostDeliberation = quiz.status === 'deliberated' || quiz.status === 'released';
  if (isPostDeliberation && !input.reason) {
    throw new AppError(422, 'VALIDATION_ERROR', 'Reason is required after deliberation', [
      { field: 'reason', message: 'Reason is required after deliberation' },
    ]);
  }

  const existing = attempt.answers.find((a) => a.questionId.toString() === input.questionId);
  const oldValue = typeof existing?.awarded === 'number' ? existing.awarded : 0;

  if (existing) {
    existing.awarded = input.awarded;
    if (input.comment !== undefined) {
      existing.comment = input.comment;
    }
  } else {
    attempt.answers.push({
      questionId: new Types.ObjectId(input.questionId),
      savedAt: new Date(),
      awarded: input.awarded,
      ...(input.comment !== undefined ? { comment: input.comment } : {}),
    });
  }

const writtenQuestions = await Question.find({ quizId: quiz._id, type: 'written' }).select('_id');
  const writtenIds = writtenQuestions.map((q: Pick<IQuestion, '_id'>) => q._id.toString());

  // Build maps for auto-grading QCM
  const allQuestions = (await Question.find({ quizId: quiz._id }).select('correctOptionIds points _id')) || [];
  const correctOptions: CorrectOptionsMap = {};
  const questionPoints: Record<string, number> = {};
  allQuestions.forEach((q) => {
    correctOptions[q._id.toString()] = q.correctOptionIds?.map(id => id) ?? [];
    questionPoints[q._id.toString()] = q.points ?? 0;
  });

  attempt.score = computeAttemptScore(attempt.answers, correctOptions, questionPoints);
  attempt.status = areWrittenQuestionsGraded(writtenIds, attempt.answers)
    ? 'graded'
    : 'pending_grading';

  await attempt.save();

  const revision = await GradeRevision.create({
    attemptId: attempt._id,
    questionId: question._id,
    oldValue,
    newValue: input.awarded,
    authorId: new Types.ObjectId(input.userId),
    reason: input.reason ?? 'Initial grading',
  });

  return {
    attempt: {
      id: attempt._id,
      status: attempt.status,
      score: attempt.score,
      maxScore: attempt.maxScore,
    },
    revision: {
      id: revision._id,
      attemptId: revision.attemptId,
      questionId: revision.questionId,
      oldValue: revision.oldValue,
      newValue: revision.newValue,
      authorId: revision.authorId,
      reason: revision.reason,
      createdAt: revision.createdAt,
    },
  };
}

export async function listRevisions(attemptId: string, userId: string) {
  const attempt = await Attempt.findById(attemptId);
  if (!attempt) {
    throw new AppError(404, 'NOT_FOUND', 'Attempt not found');
  }

  await assertCourseOwner(attempt.courseId.toString(), userId);

  return GradeRevision.find({ attemptId: attempt._id }).sort({ createdAt: 1 });
}

export async function deliberateQuiz(quizId: string, userId: string) {
  const quiz = await Quiz.findById(quizId);
  if (!quiz) {
    throw new AppError(404, 'NOT_FOUND', 'Quiz not found');
  }

  await assertCourseOwner(quiz.courseId.toString(), userId);

  if (quiz.status === 'draft') {
    throw new AppError(409, 'CONFLICT', 'Draft quiz cannot be deliberated');
  }
  if (quiz.status === 'deliberated' || quiz.status === 'released') {
    throw new AppError(409, 'CONFLICT', 'Quiz is already deliberated');
  }

  const attempts = await Attempt.find({ quizId: quiz._id });
  if (attempts.some((a) => a.status === 'in_progress')) {
    throw new AppError(409, 'IN_PROGRESS', 'Cannot deliberate while attempts are in progress');
  }

  const writtenQuestions = await Question.find({ quizId: quiz._id, type: 'written' }).select('_id');
  const writtenIds = writtenQuestions.map((q: Pick<IQuestion, '_id'>) => q._id.toString());

  const hasUngraded = attempts.some(
    (a) => a.status === 'pending_grading' || !areWrittenQuestionsGraded(writtenIds, a.answers),
  );
  if (hasUngraded) {
    throw new AppError(409, 'UNGRADED', 'Cannot deliberate while written answers are ungraded');
  }

  quiz.status = 'deliberated';
  await quiz.save();

  return quiz;
}

export async function releaseQuiz(
  quizId: string,
  userId: string,
  options: { appealDeadline?: Date; appealAnswersAt?: Date } = {},
) {
  const quiz = await Quiz.findById(quizId);
  if (!quiz) {
    throw new AppError(404, 'NOT_FOUND', 'Quiz not found');
  }

  await assertCourseOwner(quiz.courseId.toString(), userId);

  if (quiz.status === 'released') {
    throw new AppError(409, 'CONFLICT', 'Quiz is already released');
  }

  if (quiz.status !== 'deliberated') {
    const writtenCount = await Question.countDocuments({ quizId: quiz._id, type: 'written' });
    const inProgressCount = await Attempt.countDocuments({
      quizId: quiz._id,
      status: 'in_progress',
    });

    const canImmediateRelease =
      quiz.settings.release === 'immediate' &&
      quiz.status !== 'draft' &&
      writtenCount === 0 &&
      inProgressCount === 0;

    if (!canImmediateRelease) {
      throw new AppError(409, 'CONFLICT', 'Quiz must be deliberated before release');
    }
  }

  quiz.status = 'released';
  if (options.appealDeadline !== undefined) {
    quiz.appealDeadline = options.appealDeadline;
  }
  if (options.appealAnswersAt !== undefined) {
    quiz.appealAnswersAt = options.appealAnswersAt;
  }

  await quiz.save();

  return quiz;
}
