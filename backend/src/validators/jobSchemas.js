import { z } from 'zod';
import { JOB_KINDS, JOB_SOURCES } from '../models/Job.js';
import { ALUMNI_KINDS } from '../models/AlumniPost.js';

const parse = (u) => { try { return new URL(u); } catch { return null; } };
const onDomain = (host, domain) => host === domain || host.endsWith(`.${domain}`);

const httpsUrl = z.string().trim().max(300).refine((u) => parse(u)?.protocol === 'https:', 'Use a full link starting with https://');

const linkedinUrl = z.string().trim().max(300).refine((u) => {
  const x = parse(u);
  return x?.protocol === 'https:' && onDomain(x.hostname.toLowerCase(), 'linkedin.com');
}, 'Use a LinkedIn link starting with https://');

const linkedinProfile = z.string().trim().max(300).refine((u) => {
  const x = parse(u);
  return x?.protocol === 'https:' && onDomain(x.hostname.toLowerCase(), 'linkedin.com') && /^\/(in|pub)\/[^/]+/i.test(x.pathname);
}, 'Use a LinkedIn profile link like https://www.linkedin.com/in/name');

const optional = (schema) => z.preprocess((v) => (v === '' || v == null ? undefined : v), schema.optional());

const skills = z.preprocess(
  (v) => {
    const a = typeof v === 'string' ? v.split(',') : v;
    return Array.isArray(a) ? a.map((s) => (typeof s === 'string' ? s.trim().toLowerCase() : s)).filter((s) => s !== '') : a;
  },
  z.array(z.string().max(30)).max(12)
);

const jobBase = z.object({
  title: z.string().trim().min(1, 'Add a title').max(120),
  company: z.string().trim().min(1, 'Add a company').max(80),
  loc: z.string().trim().min(1, 'Add a location').max(80),
  kind: z.enum(JOB_KINDS),
  src: z.enum(JOB_SOURCES),
  pay: z.string().trim().max(60).optional(),
  skills: skills.optional(),
  applyUrl: optional(httpsUrl),
});

const DOMAINS = { LinkedIn: 'linkedin.com', Internshala: 'internshala.com' };
const sourceMatch = (d, ctx) => {
  const domain = DOMAINS[d.src];
  const host = d.applyUrl ? parse(d.applyUrl)?.hostname.toLowerCase() : '';
  if (domain && host && !onDomain(host, domain)) {
    ctx.addIssue({ code: 'custom', path: ['applyUrl'], message: `For a ${d.src} job, use a link on ${domain}` });
  }
};

export const createJobSchema = jobBase.extend({ notify: z.boolean().optional() }).superRefine(sourceMatch);

export const updateJobSchema = jobBase
  .partial()
  .superRefine(sourceMatch)
  .refine((d) => Object.keys(d).length > 0, 'Nothing to update');

export const createAlumniSchema = z.object({
  batch: z.string().trim().max(20).optional(),
  company: z.string().trim().min(1, 'Add the company').max(80),
  role: z.string().trim().max(80).optional(),
  kind: z.enum(ALUMNI_KINDS),
  text: z.string().trim().min(1, 'Write a short message').max(220),
  skills: skills.optional(),
  linkedin: optional(linkedinUrl),
});

export const createAlumnusSchema = z.object({
  name: z.string().trim().min(2, 'Enter the full name').max(80),
  company: z.string().trim().min(1, 'Add the company').max(80),
  role: z.string().trim().max(80).optional(),
  batch: z.string().trim().max(20).optional(),
  branch: z.string().trim().max(60).optional(),
  linkedin: linkedinProfile,
});