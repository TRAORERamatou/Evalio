import { z } from 'zod';

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid ObjectId');
const isoDateSchema = z.iso.datetime({ offset: true }).transform((value) => new Date(value));

const settingsSchema = z
  .object({
    maxAttempts: z.number().int().min(1).optional(),
    focus: z
      .object({
        mode: z.enum(['warning', 'strict', 'observe']).optional(),
        maxExits: z.number().int().min(1).optional(),
        maxAbsenceSec: z.number().int().min(1).optional(),
      })
      .optional(),
    release: z.enum(['immediate', 'after_deliberation']).optional(),
    showAnswers: z.enum(['after_close', 'never']).optional(),
    leaderboard: z.boolean().optional(),
    shuffleQuestions: z.boolean().optional(),
    shuffleOptions: z.boolean().optional(),
  })
  .optional();

export const courseQuizParamsSchema = z.object({ courseId: objectIdSchema });
export const quizParamsSchema = z.object({ quizId: objectIdSchema });

export const listQuizzesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const createQuizSchema = z.object({
  title: z.string().trim().min(1).max(200),
  instructions: z.string().trim().max(5000).optional(),
  opensAt: isoDateSchema.optional(),
  closesAt: isoDateSchema.optional(),
  durationSec: z.number().int().positive().optional(),
  settings: settingsSchema,
});

export const updateQuizSchema = createQuizSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'At least one field is required');

export type CreateQuizInput = z.infer<typeof createQuizSchema>;
export type UpdateQuizInput = z.infer<typeof updateQuizSchema>;
