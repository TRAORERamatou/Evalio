import { z } from 'zod';

export const createInvitationSchema = z.object({
  email: z.string().email('Invalid email format'),
  role: z.enum(['teacher', 'admin']),
  expiresIn: z.number().int().positive('Expires must be positive').default(7 * 24 * 60 * 60), // 7 days
});

export type CreateInvitationInput = z.infer<typeof createInvitationSchema>;

export const acceptInvitationSchema = z.object({
  token: z.string().uuid('Invalid invitation token format'),
});

export type AcceptInvitationInput = z.infer<typeof acceptInvitationSchema>;
