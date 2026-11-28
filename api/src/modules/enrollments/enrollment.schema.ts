import { z } from 'zod';

export const enrollBodySchema = z.object({
  joinCode: z.string().trim().min(1).max(8).transform((value) => value.toUpperCase()),
});
