import { z } from 'zod';

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid ObjectId');

export const gradeParamsSchema = z.object({
  attemptId: objectIdSchema,
  questionId: objectIdSchema,
});

export const attemptParamsSchema = z.object({
  attemptId: objectIdSchema,
});

export const quizParamsSchema = z.object({
  quizId: objectIdSchema,
});

export const patchGradeBodySchema = z.object({
  awarded: z.number().int().min(0),
  comment: z.string().trim().max(2000).optional(),
  reason: z.string().trim().min(1).max(500).optional(),
});

export const releaseBodySchema = z
  .object({
    appealDeadline: z.coerce.date().optional(),
    appealAnswersAt: z.coerce.date().optional(),
  })
  .optional()
  .default({});
