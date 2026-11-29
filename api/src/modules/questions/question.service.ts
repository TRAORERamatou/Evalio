import { Types } from 'mongoose';
import { AppError, type FieldError } from '../../core/errors.js';
import { assertQuestionMutable, assertQuizQuestionsMutable } from './question.policy.js';
import { assertQuizOwner } from '../quizzes/quiz.policy.js';
import { Question } from './question.model.js';
import {
  completeQuestionSchema,
  type CreateQuestionInput,
  type UpdateQuestionInput,
} from './question.schemas.js';

function validationError(issues: { path: PropertyKey[]; message: string }[]): AppError {
  const details: FieldError[] = issues.map((issue) => ({
    field: issue.path.map(String).join('.') || 'body',
    message: issue.message,
  }));
  return new AppError(422, 'VALIDATION_ERROR', 'Invalid input', details);
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  );
}

function createOptions(input: CreateQuestionInput['options']) {
  return (input ?? []).map((option) => ({
    id: new Types.ObjectId(),
    text: option.text,
    isCorrect: option.isCorrect,
  }));
}

export async function listQuizQuestions(quizId: string, userId: string) {
  const quiz = await assertQuizOwner(quizId, userId);
  return Question.find({ quizId: quiz._id })
    .select('+correctOptionIds +gradingNotes')
    .sort({ position: 1 });
}

export async function createQuizQuestion(
  quizId: string,
  userId: string,
  input: CreateQuestionInput,
) {
  const quiz = await assertQuizQuestionsMutable(quizId, userId);
  let position = input.position;
  if (position === undefined) {
    const lastQuestion = await Question.findOne({ quizId: quiz._id })
      .sort({ position: -1 })
      .select('position');
    position = (lastQuestion?.position ?? 0) + 1;
  }

  const parsed = completeQuestionSchema.safeParse({ ...input, position });
  if (!parsed.success) {
    throw validationError(parsed.error.issues);
  }

  const options = createOptions(parsed.data.options);
  const correctOptionIds = options
    .filter((option) => option.isCorrect)
    .map((option) => option.id);

  try {
    return await Question.create({
      ...parsed.data,
      quizId: quiz._id,
      options,
      correctOptionIds,
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new AppError(409, 'CONFLICT', 'Question position is already in use');
    }
    throw error;
  }
}

export async function updateQuestion(
  questionId: string,
  userId: string,
  input: UpdateQuestionInput,
) {
  const { question } = await assertQuestionMutable(questionId, userId);
  const optionsInput =
    input.options ??
    (question.options ?? []).map((option) => ({
      text: option.text,
      isCorrect: option.isCorrect ?? false,
    }));
  const parsed = completeQuestionSchema.safeParse({
    position: input.position ?? question.position,
    type: input.type ?? question.type,
    text: input.text ?? question.text,
    points: input.points ?? question.points,
    options: optionsInput,
    gradingNotes: input.gradingNotes ?? question.gradingNotes,
    timeLimitSec: input.timeLimitSec ?? question.timeLimitSec,
  });
  if (!parsed.success) {
    throw validationError(parsed.error.issues);
  }

  const position = parsed.data.position ?? question.position;
  if (position !== question.position) {
    const positionInUse = await Question.exists({
      quizId: question.quizId,
      position,
      _id: { $ne: question._id },
    });
    if (positionInUse) {
      throw new AppError(409, 'CONFLICT', 'Question position is already in use');
    }
  }

  question.position = position;
  question.type = parsed.data.type;
  question.text = parsed.data.text;
  question.points = parsed.data.points;
  question.gradingNotes = parsed.data.gradingNotes;
  question.timeLimitSec = parsed.data.timeLimitSec;

  if (input.options !== undefined) {
    question.options = createOptions(parsed.data.options);
  }
  question.correctOptionIds = (question.options ?? [])
    .filter((option) => option.isCorrect)
    .map((option) => option.id);

  try {
    await question.save();
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new AppError(409, 'CONFLICT', 'Question position is already in use');
    }
    throw error;
  }
  return question;
}

export async function deleteQuestion(questionId: string, userId: string): Promise<void> {
  const { question, quiz } = await assertQuestionMutable(questionId, userId);
  if (
    quiz.status === 'published' &&
    (await Question.countDocuments({ quizId: quiz._id })) <= 1
  ) {
    throw new AppError(409, 'CONFLICT', 'A published quiz must keep at least one question');
  }
  await question.deleteOne();
}
