import { z } from 'zod';
import { PLACE_IDS } from '../constants/places.js';
import { HELP_KINDS, TRIP_KINDS, DESTS } from '../models/Help.js';

const title = z.string().trim().min(1, 'Say what this is about').max(60);
const contact = z.string().trim().min(1, 'Add a way to reach you').max(80);

export const createHelpSchema = z
  .object({
    mode: z.enum(['need', 'offer']),
    kind: z.enum(HELP_KINDS),
    title,
    place: z.enum(PLACE_IDS),
    contact,
    desc: z.string().trim().max(240).optional(),
    reward: z.string().trim().max(40).optional(),
    urgent: z.boolean().optional(),
    file: z.string().trim().max(120).optional(),
    cost: z.string().trim().max(30).optional(),
    dest: z.string().trim().max(40).optional(),
    go: z.string().trim().max(40).optional(),
    seats: z.coerce.number().int().min(0).max(6).optional(),
  })
  .superRefine((d, ctx) => {
    if (!TRIP_KINDS.includes(d.kind)) return;
    if (!DESTS.includes(d.dest ?? '')) ctx.addIssue({ code: 'custom', path: ['dest'], message: 'Choose where you are going' });
    const t = new Date(d.go ?? '');
    if (Number.isNaN(t.getTime()) || t.getTime() < Date.now() - 60_000) ctx.addIssue({ code: 'custom', path: ['go'], message: 'Pick a time in the future' });
    if (!d.seats || d.seats < 1) ctx.addIssue({ code: 'custom', path: ['seats'], message: 'Seats must be between 1 and 6' });
  });

export const updateHelpSchema = z
  .object({
    title,
    desc: z.string().trim().max(240),
    contact,
    reward: z.string().trim().max(40),
    urgent: z.boolean(),
    cost: z.string().trim().max(30),
  })
  .partial()
  .refine((d) => Object.keys(d).length > 0, 'Nothing to update');