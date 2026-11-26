import { z } from 'zod';

export const rejectSchema = z.object({ reason: z.string().trim().max(300, 'Keep the reason under 300 characters').optional() });