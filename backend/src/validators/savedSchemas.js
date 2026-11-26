import { z } from 'zod';

export const savedSchema = z.object({ key: z.string().trim().min(1).max(300) });