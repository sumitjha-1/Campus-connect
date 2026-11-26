import Alumnus from '../models/Alumnus.js';
import ApiError from '../utils/ApiError.js';
import { notifyAdmins, notifyUser } from '../services/notifyService.js';
import { audit } from '../services/auditService.js';

const same = (a, b) => String(a) === String(b);
const MAX_PENDING = 5;

const keyOf = (u) => {
  const x = new URL(u);
  return (x.hostname.replace(/^www\./i, '') + x.pathname.replace(/\/+$/, '')).toLowerCase();
};

const shape = (d, uid, full = false) => {
  const adder = d.addedBy?._id ?? d.addedBy;
  const mine = same(adder, uid);
  return {
    id: String(d._id),
    name: d.name,
    company: d.company,
    role: d.role,
    batch: d.batch,
    branch: d.branch,
    linkedin: d.linkedin,
    skills: [],
    status: d.status,
    mine,
    ...(mine && { rejectionReason: d.rejectionReason || '' }),
    ...(full && { submittedAt: d.createdAt, addedBy: d.addedBy?._id ? { name: d.addedBy.name, email: d.addedBy.email } : null }),
  };
};

export async function list(req, res) {
  const docs = await Alumnus.find({ $or: [{ status: 'approved' }, { addedBy: req.user._id }] }).sort({ createdAt: -1 }).limit(500).lean();
  res.json({ items: docs.map((d) => shape(d, req.user._id)) });
}

export async function pending(req, res) {
  const docs = await Alumnus.find({ status: 'pending' }).sort({ createdAt: 1 }).limit(100).populate('addedBy', 'name email').lean();
  res.json({ items: docs.map((d) => shape(d, req.user._id, true)) });
}

export async function create(req, res) {
  const admin = req.user.role === 'admin';
  const linkedinKey = keyOf(req.body.linkedin);

  if (await Alumnus.exists({ linkedinKey, status: { $ne: 'rejected' } })) {
    throw new ApiError(409, 'This LinkedIn profile is already in the directory or waiting for review');
  }
  if (!admin && (await Alumnus.countDocuments({ addedBy: req.user._id, status: 'pending' })) >= MAX_PENDING) {
    throw new ApiError(429, `You already have ${MAX_PENDING} alumni waiting for review. Wait for an admin to review them first.`);
  }

  const doc = await Alumnus.create({
    ...req.body,
    role: req.body.role || 'Alumnus',
    batch: req.body.batch || 'GBU',
    branch: req.body.branch || 'GBU alumnus',
    linkedinKey,
    addedBy: req.user._id,
    status: admin ? 'approved' : 'pending',
    ...(admin && { reviewedBy: req.user._id, reviewedAt: new Date() }),
  });

  if (!admin) {
    notifyAdmins('An alumnus is waiting for review', [`${req.user.name} added ${doc.name} (${doc.company}) to the alumni directory.`], { label: 'Review it', path: '/admin/jobs' }, 'alumni review alert');
  }
  res.status(201).json({ item: shape(doc.toObject(), req.user._id) });
}

async function review(req, res, status, reason) {
  const $set = { status, reviewedBy: req.user._id, reviewedAt: new Date() };
  const update = { $set };
  if (status === 'rejected' && reason) $set.rejectionReason = reason;
  else update.$unset = { rejectionReason: 1 };

  const doc = await Alumnus.findOneAndUpdate({ _id: req.params.id, status: 'pending' }, update, { new: true }).populate('addedBy', 'name email');
  if (!doc) throw new ApiError(409, 'This entry was already reviewed, or it does not exist');

  audit(`admin.alumnus_${status}`, { actor: req.user._id, target: String(doc._id), ip: req.ip, meta: { reason: reason || undefined } });

  if (doc.addedBy) {
    notifyUser(
      doc.addedBy,
      status === 'approved' ? 'The alumnus you added was approved' : 'The alumnus you added was not approved',
      status === 'approved'
        ? [`${doc.name} (${doc.company}) is now in the alumni directory and visible to students.`]
        : [`We could not approve ${doc.name} (${doc.company}).`, ...(reason ? [`Reason: ${reason}`] : [])],
      { label: 'Open Jobs & Alumni', path: '/jobs-alumni' },
      'alumni decision'
    );
  }
  res.json({ message: status === 'approved' ? 'Approved' : 'Rejected' });
}

export const approve = (req, res) => review(req, res, 'approved');
export const reject = (req, res) => review(req, res, 'rejected', req.body.reason || '');

export async function remove(req, res) {
  const admin = req.user.role === 'admin';
  const doc = await Alumnus.findOneAndDelete(admin ? { _id: req.params.id } : { _id: req.params.id, addedBy: req.user._id });
  if (!doc) throw new ApiError(404, 'Entry not found');
  if (admin && !same(doc.addedBy, req.user._id)) audit('admin.alumnus_deleted', { actor: req.user._id, target: String(doc._id), ip: req.ip });
  res.json({ message: 'Deleted' });
}