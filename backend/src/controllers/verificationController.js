import crypto from 'node:crypto';
import User from '../models/User.js';
import Verification from '../models/Verification.js';
import ApiError from '../utils/ApiError.js';
import { sniffImage } from '../middleware/upload.js';
import { uploadPrivate, deleteFile } from '../services/imagekitService.js';
import { audit } from '../services/auditService.js';
import { notifyUser, notifyAdmins } from '../services/notifyService.js';

export async function submitIdCard(req, res) {
  const user = req.user;
  if (user.role !== 'user') throw new ApiError(403, 'Only students need to upload an ID');
  if (!user.emailVerified) throw new ApiError(403, 'Verify your email first');
  if (!req.file) throw new ApiError(400, 'Choose a photo of your GBU ID card');
  const ext = sniffImage(req.file.buffer);
  if (!ext) throw new ApiError(400, 'Upload a JPG, PNG or WebP image');

  const claimed = await User.findOneAndUpdate(
    { _id: user._id, verificationStatus: { $in: ['not_submitted', 'rejected'] } },
    { verificationStatus: 'pending' },
    { new: true }
  );
  if (!claimed) throw new ApiError(409, user.verificationStatus === 'approved' ? 'Your account is already approved' : 'Your ID is already waiting for review');

  let file;
  try {
    file = await uploadPrivate(req.file.buffer, `${crypto.randomUUID()}.${ext}`, '/campus-connect/id-cards');
    const prev = await Verification.findOneAndUpdate(
      { user: user._id },
      { user: user._id, idFile: file, status: 'pending', submittedAt: new Date(), $unset: { reviewedBy: 1, reviewedAt: 1, rejectionReason: 1 } },
      { upsert: true, new: false }
    );
    if (prev?.idFile?.fileId) await deleteFile(prev.idFile.fileId);
  } catch (err) {
    await User.updateOne({ _id: user._id }, { verificationStatus: user.verificationStatus });
    if (file) await deleteFile(file.fileId);
    throw err;
  }

  audit('verification.submitted', { actor: user._id, ip: req.ip });
  notifyUser(claimed, 'We received your student ID', [
    'Thank you. An admin will review your GBU student ID soon, and we will email you the result.',
  ], { label: 'Check your status', path: '/account' }, 'id received');
  notifyAdmins('New student ID waiting for review', [
    `${claimed.name} submitted a GBU student ID for verification.`,
  ], { label: 'Open the admin dashboard', path: '/admin' }, 'admin id alert');
  res.status(201).json({ user: claimed });
}

export async function getMine(req, res) {
  const v = await Verification.findOne({ user: req.user._id });
  res.json({
    verification: v && { status: v.status, rejectionReason: v.rejectionReason || null, submittedAt: v.submittedAt, reviewedAt: v.reviewedAt || null },
  });
}