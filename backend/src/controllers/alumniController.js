import AlumniPost from '../models/AlumniPost.js';
import ApiError from '../utils/ApiError.js';
import { announcePost } from '../services/notifyService.js';
import { audit } from '../services/auditService.js';
import { PROFILE_FIELDS, avatarOf, courseLine } from '../utils/sanitize.js';

const same = (a, b) => String(a) === String(b);
const KIND_LABEL = { referral: 'Referral offer', internship: 'Internship lead', job: 'Job lead' };

const shape = (d, uid) => ({
  id: String(d._id),
  authorId: d.owner?._id ? String(d.owner._id) : '',
  name: d.owner?.name || 'Former user',
  avatar: avatarOf(d.owner),
  batch: d.batch,
  branch: d.branch,
  company: d.company,
  role: d.role,
  kind: d.kind,
  text: d.text,
  skills: d.skills || [],
  linkedin: d.linkedin || '',
  at: d.createdAt,
  mine: d.owner?._id ? same(d.owner._id, uid) : false,
});

export async function list(req, res) {
  const limit = Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 200));
  const docs = await AlumniPost.find().sort({ createdAt: -1 }).limit(limit).populate('owner', PROFILE_FIELDS).lean();
  res.json({ items: docs.map((d) => shape(d, req.user._id)) });
}

export async function create(req, res) {
  const doc = await AlumniPost.create({
    ...req.body,
    batch: req.body.batch || 'GBU',
    role: req.body.role || 'Alumnus',
    skills: req.body.skills ?? [],
    linkedin: req.body.linkedin ?? '',
    owner: req.user._id,
  });

  announcePost(AlumniPost, req.user, {
    subject: `${KIND_LABEL[doc.kind]}: ${doc.role} at ${doc.company}`,
    lines: [
      `${req.user.name} (${doc.role} at ${doc.company}) posted a ${KIND_LABEL[doc.kind].toLowerCase()}.`,
      'Open Jobs & Alumni to read it and message them.',
    ],
    cta: { label: 'See the post', path: '/jobs-alumni' },
  });

  res.status(201).json({ item: shape({ ...doc.toObject(), owner: req.user }, req.user._id) });
}

export async function remove(req, res) {
  const isAdmin = req.user.role === 'admin';
  const doc = await AlumniPost.findOneAndDelete(isAdmin ? { _id: req.params.id } : { _id: req.params.id, owner: req.user._id });
  if (!doc) throw new ApiError(404, 'Post not found');
  if (isAdmin && !same(doc.owner, req.user._id)) {
    audit('admin.alumni_deleted', { actor: req.user._id, target: String(doc._id), ip: req.ip });
  }
  res.json({ message: 'Deleted' });
}