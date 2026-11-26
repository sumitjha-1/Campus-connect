import { z } from 'zod';
import { PLACE_IDS } from '../constants/places.js';
import { MARKET_CATS, CONDITIONS } from '../models/Market.js';

const parseJson = (v) => {
  if (typeof v !== 'string') return v;
  try { return JSON.parse(v); } catch { return v; }
};

const fields = {
  title: z.string().trim().min(1, 'Give it a name').max(60),
  cat: z.enum(MARKET_CATS),
  price: z.preprocess((v) => (v === '' || v == null ? undefined : Number(v)), z.number().int().min(0).max(1_000_000)),
  negotiable: z.preprocess((v) => v === true || v === 'true', z.boolean()),
  cond: z.enum(CONDITIONS),
  place: z.enum(PLACE_IDS),
  desc: z.string().trim().max(240),
  tags: z.preprocess(parseJson, z.array(z.string().trim().min(1).max(30)).max(5)),
  contact: z.string().trim().min(1, 'Add a way to reach you').max(80),
};

export const createMarketSchema = z.object({
  type: z.enum(['sell', 'want']),
  title: fields.title,
  cat: fields.cat,
  price: fields.price,
  place: fields.place,
  contact: fields.contact,
  negotiable: fields.negotiable.optional(),
  cond: fields.cond.or(z.literal('')).optional(),
  desc: fields.desc.optional(),
  tags: fields.tags.optional(),
});

export const updateMarketSchema = z
  .object(fields)
  .partial()
  .refine((d) => Object.keys(d).length > 0, 'Nothing to update');