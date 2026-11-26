import Job from '../models/Job.js';
import ApiError from '../utils/ApiError.js';
import { notifyAllStudents, notifyAdmins, notifyUser } from '../services/notifyService.js';
import { audit } from '../services/auditService.js';

const same = (a, b) => String(a) === String(b);
const VISIBLE = { status: { $nin: ['pending', 'rejected'] } };
const MAX_PENDING = 5;

const shape = (d, uid, full = false) => {
  const poster = d.createdBy && d.createdBy._id ? d.createdBy : null;
  const status = d.status || 'approved';
  const mine = poster ? same(poster._id, uid) : false;
  return {
    id: String(d._id),
    title: d.title,
    company: d.company,
    loc: d.loc,
    kind: d.kind,
    src: d.src,
    pay: d.pay || '',
    skills: d.skills || [],
    applyUrl: d.applyUrl || '',
    status,
    mine,
    postedBy: status === 'approved' && poster && poster.role !== 'admin' ? poster.name : '',
    ...(mine && { rejectionReason: d.rejectionReason || '' }),
    ...(full && { submittedAt: d.createdAt, poster: poster ? { name: poster.name, email: poster.email } : null }),
  };
};

export async function list(req, res) {
  const docs = await Job.find({ $or: [VISIBLE, { createdBy: req.user._id }] })
    .sort({ createdAt: -1 })
    .limit(300)
    .populate('createdBy', 'name role')
    .lean();
  res.json({ items: docs.map((d) => shape(d, req.user._id)) });
}

export async function pending(req, res) {
  const docs = await Job.find({ status: 'pending' }).sort({ createdAt: 1 }).limit(100).populate('createdBy', 'name email role').lean();
  res.json({ items: docs.map((d) => shape(d, req.user._id, true)) });
}

export async function create(req, res) {
  const { notify, ...data } = req.body;
  const admin = req.user.role === 'admin';

  if (!admin) {
    if (!data.applyUrl) throw new ApiError(400, 'Validation failed', [{ field: 'applyUrl', message: 'Add the link where students can apply' }]);
    const waiting = await Job.countDocuments({ createdBy: req.user._id, status: 'pending' });
    if (waiting >= MAX_PENDING) throw new ApiError(429, `You already have ${MAX_PENDING} jobs waiting for review. Wait for an admin to review them first.`);
  }
  if (data.applyUrl && (await Job.exists({ applyUrl: data.applyUrl, status: { $ne: 'rejected' } }))) {
    throw new ApiError(409, 'This job link has already been posted');
  }

  const doc = await Job.create({
    ...data,
    pay: data.pay ?? '',
    skills: data.skills ?? [],
    applyUrl: data.applyUrl ?? '',
    createdBy: req.user._id,
    status: admin ? 'approved' : 'pending',
    ...(admin && { reviewedBy: req.user._id, reviewedAt: new Date() }),
  });

  if (admin) {
    audit('admin.job_created', { actor: req.user._id, target: String(doc._id), ip: req.ip });
    if (notify) announce(doc);
  } else {
    notifyAdmins('A job is waiting for review', [`${req.user.name} submitted "${doc.title}" at ${doc.company}.`], { label: 'Review it', path: '/admin/jobs' }, 'job review alert');
  }
  res.status(201).json({ item: shape({ ...doc.toObject(), createdBy: { _id: req.user._id, name: req.user.name, role: req.user.role } }, req.user._id) });
}

function announce(doc, exceptId) {
  return notifyAllStudents({
    exceptId,
    subject: `New ${doc.kind === 'job' ? 'job' : 'internship'}: ${doc.title} at ${doc.company}`,
    lines: [
      `${doc.company} is hiring: "${doc.title}" (${doc.loc})${doc.pay ? `, ${doc.pay}` : ''}.`,
      ...(doc.skills.length ? [`Skills: ${doc.skills.join(', ')}`] : []),
      'Open Jobs & Alumni to see it and the GBU alumni who work there.',
    ],
    cta: { label: 'See the opening', path: '/jobs-alumni' },
  });
}

async function review(req, res, status, reason) {
  const $set = { status, reviewedBy: req.user._id, reviewedAt: new Date() };
  const update = { $set };
  if (status === 'rejected' && reason) $set.rejectionReason = reason;
  else update.$unset = { rejectionReason: 1 };

  const doc = await Job.findOneAndUpdate({ _id: req.params.id, status: 'pending' }, update, { new: true }).populate('createdBy', 'name email');
  if (!doc) throw new ApiError(409, 'This job was already reviewed, or it does not exist');

  audit(`admin.job_${status}`, { actor: req.user._id, target: String(doc._id), ip: req.ip, meta: { reason: reason || undefined } });

  const poster = doc.createdBy;
  if (poster) {
    notifyUser(
      poster,
      status === 'approved' ? 'Your job post was approved' : 'Your job post was not approved',
      status === 'approved'
        ? [`"${doc.title}" at ${doc.company} is now visible to all students.`]
        : [`We could not approve "${doc.title}" at ${doc.company}.`, ...(reason ? [`Reason: ${reason}`] : [])],
      { label: 'Open Jobs & Alumni', path: '/jobs-alumni' },
      'job decision'
    );
  }
  if (status === 'approved') announce(doc, poster?._id);
  res.json({ message: status === 'approved' ? 'Approved' : 'Rejected' });
}

export const approve = (req, res) => review(req, res, 'approved');
export const reject = (req, res) => review(req, res, 'rejected', req.body.reason || '');

export async function update(req, res) {
  const doc = await Job.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true, runValidators: true }).populate('createdBy', 'name role').lean();
  if (!doc) throw new ApiError(404, 'Opening not found');
  audit('admin.job_updated', { actor: req.user._id, target: String(doc._id), ip: req.ip });
  res.json({ item: shape(doc, req.user._id) });
}

export async function remove(req, res) {
  const admin = req.user.role === 'admin';
  const doc = await Job.findOneAndDelete(admin ? { _id: req.params.id } : { _id: req.params.id, createdBy: req.user._id });
  if (!doc) throw new ApiError(404, 'Opening not found');
  if (admin && !same(doc.createdBy, req.user._id)) audit('admin.job_deleted', { actor: req.user._id, target: String(doc._id), ip: req.ip });
  res.json({ message: 'Deleted' });
}