import { z } from 'zod';

const text = z.string().trim().min(1, 'Write a message').max(1000, 'Keep it under 1000 characters');

export const startSchema = z.object({
  refType: z.enum(['lostfound', 'market', 'help', 'alumni']),
  refId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid item'),
  // Only used when a finder contacts a claimant. The recipient is looked up from this claim on the server.
  claimId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid claim').optional(),
  text,
});

export const sendSchema = z.object({ text });