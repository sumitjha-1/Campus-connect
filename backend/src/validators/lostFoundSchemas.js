import { z } from 'zod';
import { PLACE_IDS } from '../constants/places.js';
import { LF_CATS } from '../models/LostFound.js';

const num = (min, max) =>
  z.preprocess((v) => (v === '' || v == null ? undefined : Number(v)), z.number().min(min).max(max)).optional();

const parseJson = (v) => {
  if (typeof v !== 'string') return v;
  try { return JSON.parse(v); } catch { return v; }
};

const fields = {
  title: z.string().trim().min(1, 'Give the item a name').max(60),
  cat: z.enum(LF_CATS),
  place: z.enum(PLACE_IDS),
  desc: z.string().trim().max(240),
  tags: z.preprocess(parseJson, z.array(z.string().trim().min(1).max(30)).max(5)),
  reward: z.string().trim().max(50),
  contact: z.string().trim().min(1, 'Add a way to reach you').max(80),
};

export const createLostFoundSchema = z
  .object({
    type: z.enum(['lost', 'found']),
    title: fields.title,
    cat: fields.cat,
    place: fields.place,
    contact: fields.contact,
    desc: fields.desc.optional(),
    tags: fields.tags.optional(),
    reward: fields.reward.optional(),
    // Private verification details (used for found reports only)
    vSpot: z.string().trim().max(120).optional(),
    vMarks: z.string().trim().max(300).optional(),
    vContents: z.string().trim().max(300).optional(),
    vLabels: z.string().trim().max(200).optional(),
    lat: num(28.3, 28.55),
    lng: num(77.4, 77.65),
    at: z
      .preprocess((v) => (typeof v === 'string' ? new Date(v) : v), z.date())
      .refine((d) => d.getTime() <= Date.now() + 5 * 60_000, 'The time cannot be in the future'),
  })
  .refine((d) => (d.lat === undefined) === (d.lng === undefined), { message: 'Send both latitude and longitude', path: ['lat'] })
  // A found report needs at least one identifying detail, or there is nothing to verify a claim against.
  .superRefine((d, ctx) => {
    if (d.type === 'found' && ![d.desc, d.vMarks, d.vContents, d.vLabels].some(Boolean)) {
      ctx.addIssue({ code: 'custom', path: ['vMarks'], message: 'Add at least one private detail the real owner would know' });
    }
  });

export const updateLostFoundSchema = z
  .object(fields)
  .partial()
  .refine((d) => Object.keys(d).length > 0, 'Nothing to update');

export const createClaimSchema = z.object({
  whatLost: z.string().trim().min(1, 'Say what you lost').max(100),
  whereLost: z.string().trim().min(1, 'Say where you lost it').max(150),
  lostAt: z
    .preprocess((v) => (typeof v === 'string' ? new Date(v) : v), z.date())
    .refine((d) => d.getTime() <= Date.now() + 5 * 60_000, 'The time cannot be in the future'),
  details: z.string().trim().min(1, 'Add at least one identifying detail').max(500),
  extra: z.string().trim().max(500).optional(),
});

export const sharePhotoSchema = z.object({ share: z.boolean() });