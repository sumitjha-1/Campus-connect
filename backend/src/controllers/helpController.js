import Help from '../models/Help.js';
import SavedItem from '../models/SavedItem.js';
import ApiError from '../utils/ApiError.js';
import { TRIP_KINDS } from '../models/Help.js';
import { announcePost, notifyUser } from '../services/notifyService.js';
import { audit } from '../services/auditService.js';
import { PROFILE_FIELDS, avatarOf, courseLine } from '../utils/sanitize.js';

const same = (a, b) => String(a) === String(b);

const shape = (d, uid) => {
  const ownerId = d.owner?._id ?? null;
  const mine = ownerId !== null && same(ownerId, uid);
  const parts = d.participants || [];
  return {
    id: String(d._id),
    kind: d.kind,
    mode: d.mode,
    title: d.title,
    place: d.place,
    at: d.createdAt,
    desc: d.desc,
    tags: [],
    reward: d.reward || '',
    urgent: d.urgent,
    dest: d.dest || '',
    go: d.go || '',
    seats: d.seats || 0,
    taken: parts.length,
    joinedByMe: parts.some((p) => same(p, uid)),
    cost: d.cost || '',
    file: d.file || '',
    status: d.status,
    mine,
    who: { name: d.owner?.name || 'Former user', course: courseLine(d.owner), avatar: avatarOf(d.owner) },
    ...(mine && { contact: d.contact }),
  };
};

const when = (d) => new Date(d).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });

export async function list(req, res) {
  const limit = Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 200));
  const docs = await Help.find().sort({ createdAt: -1 }).limit(limit).populate('owner', PROFILE_FIELDS).lean();
  res.json({ items: docs.map((d) => shape(d, req.user._id)) });
}

export async function create(req, res) {
  const b = req.body;
  const trip = TRIP_KINDS.includes(b.kind);
  const need = b.mode === 'need';

  const doc = await Help.create({
    owner: req.user._id,
    kind: b.kind,
    mode: b.mode,
    title: b.title,
    place: b.place,
    desc: b.desc || 'No details added.',
    contact: b.contact,
    reward: need ? b.reward ?? '' : '',
    urgent: need && Boolean(b.urgent),
    file: b.kind === 'notes' && !need ? b.file ?? '' : '',
    dest: trip ? b.dest : '',
    go: trip ? new Date(b.go) : undefined,
    seats: trip ? b.seats : 0,
    cost: trip ? b.cost ?? '' : '',
  });

  announcePost(Help, req.user, {
    subject: `${need ? (doc.urgent ? 'Urgent help needed' : 'Help needed') : 'Help offered'}: ${doc.title}`,
    lines: [
      `A student ${need ? 'is asking for help' : 'is offering help'}: "${doc.title}".`,
      ...(trip ? [`Going to ${doc.dest}, ${when(doc.go)}.`] : []),
      ...(doc.reward ? [`Reward offered: ${doc.reward}`] : []),
      need ? 'Can you help? Open the post and message them.' : 'Interested? Open the post and message them.',
    ],
    cta: { label: 'See it on Campus Assistance', path: '/campus-assistance' },
  });

  res.status(201).json({ item: shape({ ...doc.toObject(), owner: req.user }, req.user._id) });
}

export async function update(req, res) {
  const doc = await Help.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    { $set: req.body },
    { new: true, runValidators: true }
  ).populate('owner', PROFILE_FIELDS).lean();
  if (!doc) throw new ApiError(404, 'Post not found');
  res.json({ item: shape(doc, req.user._id) });
}

async function whyNotJoin(id, uid) {
  const d = await Help.findById(id).select('owner status kind go participants').lean();
  if (!d) return new ApiError(404, 'Post not found');
  if (!TRIP_KINDS.includes(d.kind)) return new ApiError(400, 'Only trips can be joined');
  if (same(d.owner, uid)) return new ApiError(400, 'This is your own trip');
  if (d.participants.some((p) => same(p, uid))) return new ApiError(409, 'You have already joined this trip');
  if (d.status !== 'open') return new ApiError(409, 'This post is closed');
  if (new Date(d.go) <= new Date()) return new ApiError(409, 'This trip has already left');
  return new ApiError(409, 'This trip is full');
}

export async function join(req, res) {
  const doc = await Help.findOneAndUpdate(
    {
      _id: req.params.id,
      status: 'open',
      kind: { $in: TRIP_KINDS },
      owner: { $ne: req.user._id },
      participants: { $ne: req.user._id },
      go: { $gt: new Date() },
      $expr: { $lt: [{ $size: '$participants' }, '$seats'] },
    },
    { $addToSet: { participants: req.user._id } },
    { new: true }
  ).populate('owner', `${PROFILE_FIELDS} email`).lean();

  if (!doc) throw await whyNotJoin(req.params.id, req.user._id);

  const left = doc.seats - doc.participants.length;
  notifyUser(doc.owner, `${req.user.name} joined your trip`, [
    `${req.user.name} joined "${doc.title}" (${doc.dest}, ${when(doc.go)}). ${left} seat(s) left.`,
    'They may message you to confirm the meeting point. Check your inbox.',
  ], { label: 'Open your inbox', path: '/inbox' }, 'trip join');

  res.json({ item: shape(doc, req.user._id) });
}

export async function markDone(req, res) {
  const doc = await Help.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id, status: 'open' },
    { status: 'done', doneAt: new Date() },
    { new: true }
  ).populate('owner', PROFILE_FIELDS).lean();
  if (!doc) throw new ApiError(404, 'Post not found, or already done');
  res.json({ item: shape(doc, req.user._id) });
}

export async function remove(req, res) {
  const isAdmin = req.user.role === 'admin';
  const doc = await Help.findOneAndDelete(isAdmin ? { _id: req.params.id } : { _id: req.params.id, owner: req.user._id });
  if (!doc) throw new ApiError(404, 'Post not found');

  await SavedItem.deleteMany({ type: 'help', itemKey: String(doc._id) });
  if (isAdmin && !same(doc.owner, req.user._id)) {
    audit('admin.help_deleted', { actor: req.user._id, target: String(doc._id), ip: req.ip });
  }
  res.json({ message: 'Deleted' });
}