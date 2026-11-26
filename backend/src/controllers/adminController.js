import User from '../models/User.js';
import Verification from '../models/Verification.js';
import ApiError from '../utils/ApiError.js';
import { signedUrl, deleteFile } from '../services/imagekitService.js';
import { sendDecisionEmail } from '../services/emailService.js';
import { audit } from '../services/auditService.js';
import { syncEvents } from '../services/eventSyncService.js';


const STATUSES = ['pending', 'approved', 'rejected'];
const PAGE = 20;

const shape = (v) => ({
  id: String(v._id),
  status: v.status,
  submittedAt: v.submittedAt,
  reviewedAt: v.reviewedAt || null,
  rejectionReason: v.rejectionReason || null,
  user: v.user ? { id: String(v.user._id), name: v.user.name, email: v.user.email, phone: v.user.phone } : null,
});

export async function list(req, res) {
  const status = STATUSES.includes(req.query.status) ? req.query.status : 'pending';
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);

  const [items, grouped] = await Promise.all([
    Verification.find({ status })
      .sort({ submittedAt: status === 'pending' ? 1 : -1 })
      .skip((page - 1) * PAGE)
      .limit(PAGE)
      .populate('user', 'name email phone'),
    Verification.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
  ]);

  const counts = { pending: 0, approved: 0, rejected: 0 };
  grouped.forEach((g) => { counts[g._id] = g.n; });
  res.json({ items: items.map(shape), counts, page, pages: Math.max(1, Math.ceil(counts[status] / PAGE)) });
}

export async function detail(req, res) {
  const v = await Verification.findById(req.params.id).populate('user', 'name email phone');
  if (!v) throw new ApiError(404, 'Request not found');

  const out = shape(v);
  if (v.status === 'pending' && v.idFile?.filePath) {
    out.idUrl = signedUrl(v.idFile.filePath, 300);
    audit('admin.id_viewed', { actor: req.user._id, target: String(v._id), ip: req.ip });
  }
  res.json({ verification: out });
}

async function decide(req, res, status, reason) {
  const $set = { status, reviewedBy: req.user._id, reviewedAt: new Date() };
  const update = { $set };
  if (status === 'rejected' && reason) $set.rejectionReason = reason;
  else update.$unset = { rejectionReason: 1 };

  const v = await Verification.findOneAndUpdate({ _id: req.params.id, status: 'pending' }, update, { new: false }).populate('user', 'name email');
  if (!v) throw new ApiError(409, 'This request was already reviewed, or it does not exist');

  if (v.user) {
    try {
      await User.updateOne({ _id: v.user._id }, { verificationStatus: status });
    } catch (err) {
      await Verification.updateOne({ _id: v._id }, { status: 'pending', $unset: { reviewedBy: 1, reviewedAt: 1 } });
      throw err;
    }
  }

  if (v.idFile?.fileId && (await deleteFile(v.idFile.fileId))) {
    await Verification.updateOne({ _id: v._id }, { $unset: { idFile: 1 } });
  }

  audit(`admin.verification_${status}`, { actor: req.user._id, target: String(v._id), ip: req.ip, meta: { reason: reason || undefined } });

  if (v.user) {
    sendDecisionEmail(v.user.email, v.user.name, status === 'approved', reason).catch((e) => console.error('Decision email failed:', e.message));
  }
  res.json({ message: status === 'approved' ? 'Approved' : 'Rejected' });
}

export const approve = (req, res) => decide(req, res, 'approved');
export const reject = (req, res) => decide(req, res, 'rejected', req.body.reason || '');
export async function syncEventsNow(req, res) {
  const result = await syncEvents();
  audit('admin.events_synced', { actor: req.user._id, ip: req.ip });
  res.json({ result });
}