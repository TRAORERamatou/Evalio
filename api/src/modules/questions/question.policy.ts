import { AppError } from '../../core/errors.js';
import { Question } from './question.model.js';
import { assertQuizNotFrozen, assertQuizOwner } from '../quizzes/quiz.policy.js';

export async function assertQuestionOwner(questionId: string, userId: string) {
  const question = await Question.findById(questionId).select('+correctOptionIds +gradingNotes');
  if (!question) {
    throw new AppError(404, 'NOT_FOUND', 'Resource not found');
  }

  const quiz = await assertQuizOwner(question.quizId.toString(), userId);
  return { question, quiz };
}

export async function assertQuizQuestionsMutable(quizId: string, userId: string) {
  const quiz = await assertQuizOwner(quizId, userId);
  if (['closed', 'deliberated', 'released'].includes(quiz.status)) {
    throw new AppError(409, 'CONFLICT', 'Questions cannot be changed in this quiz state');
  }
  await assertQuizNotFrozen(quiz);
  return quiz;
}

export async function assertQuestionMutable(questionId: string, userId: string) {
  const { question } = await assertQuestionOwner(questionId, userId);
  const quiz = await assertQuizQuestionsMutable(question.quizId.toString(), userId);
  return { question, quiz };
}
