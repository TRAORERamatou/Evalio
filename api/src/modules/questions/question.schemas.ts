import { z } from 'zod';

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid ObjectId');
const optionInputSchema = z.object({
  text: z.string().trim().min(1).max(2000),
  isCorrect: z.boolean().default(false),
});

const questionFieldsSchema = z.object({
  position: z.number().int().positive().optional(),
  type: z.enum(['single', 'multiple', 'written']),
  text: z.string().trim().min(1).max(5000),
  points: z.number().int().positive(),
  options: z.array(optionInputSchema).optional(),
  gradingNotes: z.string().max(5000).optional(),
  timeLimitSec: z.number().int().positive().optional(),
});

function validateQuestion(
  question: z.infer<typeof questionFieldsSchema>,
  context: z.RefinementCtx,
) {
  const options = question.options ?? [];
  if (question.type === 'written') {
    if (options.length > 0) {
      context.addIssue({
        code: 'custom',
        path: ['options'],
        message: 'Written questions cannot have options',
      });
    }
    return;
  }

  if (options.length < 2 || options.length > 8) {
    context.addIssue({
      code: 'custom',
      path: ['options'],
      message: 'Choice questions must have between 2 and 8 options',
    });
  }

  const correctCount = options.filter((option) => option.isCorrect).length;
  if (question.type === 'single' && correctCount !== 1) {
    context.addIssue({
      code: 'custom',
      path: ['options'],
      message: 'Single-choice questions must have exactly one correct option',
    });
  }
  if (question.type === 'multiple' && correctCount < 1) {
    context.addIssue({
      code: 'custom',
      path: ['options'],
      message: 'Multiple-choice questions must have at least one correct option',
    });
  }
}

export const questionParamsSchema = z.object({ questionId: objectIdSchema });
export const quizQuestionParamsSchema = z.object({ quizId: objectIdSchema });

export const createQuestionSchema = questionFieldsSchema.superRefine(validateQuestion);

export const updateQuestionSchema = questionFieldsSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'At least one field is required');

export const completeQuestionSchema = questionFieldsSchema.superRefine(validateQuestion);

export type CreateQuestionInput = z.infer<typeof createQuestionSchema>;
export type UpdateQuestionInput = z.infer<typeof updateQuestionSchema>;
