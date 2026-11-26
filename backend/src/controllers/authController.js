import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { normalizePhone } from '../utils/sanitize.js';
import { issueOtp, verifyOtp } from '../services/otpService.js';
import { sendOtpEmail } from '../services/emailService.js';
import { startSession, refreshSession, endSession, revokeAllSessions, clearCookies } from '../services/tokenService.js';
import { audit } from '../services/auditService.js';
import { notifyUser, stamp } from '../services/notifyService.js';
import { sniffImage } from '../middleware/upload.js';
import { uploadPublic, deleteFile } from '../services/imagekitService.js';
import LostFound from '../models/LostFound.js';
import Market from '../models/Market.js';
import Help from '../models/Help.js';
import AlumniPost from '../models/AlumniPost.js';

const MAX_FAILS = 5;
const LOCK_MIN = 15;
const PENDING_HOURS = 24;

const hashPw = (pw) => bcrypt.hash(pw, 12);
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password-0', 12);
const badCreds = () => new ApiError(401, 'Incorrect email/phone or password');
const lockedMsg = (until) => `Too many incorrect attempts. Try again in ${Math.ceil((until - Date.now()) / 60_000)} minutes.`;

async function sendCode(user, purpose) {
  const code = await issueOtp(user._id, 'email', purpose);
  await sendOtpEmail(user.email, user.name, code, purpose);
}

async function recordFailure(user, ip) {
  const u = await User.findByIdAndUpdate(user._id, { $inc: { failedLoginCount: 1 } }, { new: true });
  if (u.failedLoginCount < MAX_FAILS) return null;
  const until = new Date(Date.now() + LOCK_MIN * 60_000);
  await User.updateOne({ _id: u._id }, { lockUntil: until, failedLoginCount: 0 });
  audit('auth.login_locked', { actor: u._id, ip });
  if (u.emailVerified) {
    notifyUser(u, 'Sign-in attempts blocked on your account', [
      `There were ${MAX_FAILS} incorrect password attempts on your account (latest from IP ${ip}, ${stamp()}).`,
      `Sign-in is paused for ${LOCK_MIN} minutes. If this was you, wait and try again, or reset your password. If it was not you, reset your password now.`,
    ], { label: 'Reset your password', path: '/forgot-password' }, 'lockout');
  }
  return until;
}

export async function register(req, res) {
  const { name, email, phone, password } = req.body;

  const existing = await User.findOne({ email }).select('+passwordHash');
  if (existing && (existing.emailVerified || existing.role === 'admin')) {
    throw new ApiError(409, 'An account with this email already exists');
  }
  if (await User.findOne({ phone, email: { $ne: email } })) {
    throw new ApiError(409, 'This phone number is already registered');
  }

  const passwordHash = await hashPw(password);
  const pendingExpiresAt = new Date(Date.now() + PENDING_HOURS * 3_600_000);
  let user = existing;
  if (user) {
    Object.assign(user, { name, phone, passwordHash, pendingExpiresAt });
    await user.save();
  } else {
    user = await User.create({ name, email, phone, passwordHash, pendingExpiresAt });
  }

  await sendCode(user, 'register');
  res.status(201).json({ message: 'We sent a 6-digit code to your email.', email });
}

export async function verifyEmail(req, res) {
  const { email, code } = req.body;
  const user = await User.findOne({ email });
  if (!user || user.emailVerified) throw new ApiError(400, 'Invalid or expired code');

  await verifyOtp(user._id, 'email', 'register', code, req.ip);

  user.emailVerified = true;
  user.pendingExpiresAt = undefined;
  await user.save();
  await startSession(req, res, user);
  audit('auth.email_verified', { actor: user._id, ip: req.ip });
  notifyUser(user, 'Welcome to Campus Connect', [
    'Your email address is verified.',
    'Next, upload a photo of your GBU student ID. An admin will review it, and you will get another email as soon as it is done.',
  ], { label: 'Upload your student ID', path: '/account' }, 'welcome');
  res.json({ user });
}

export async function resendOtp(req, res) {
  const user = await User.findOne({ email: req.body.email });
  if (user && !user.emailVerified) await sendCode(user, 'register');
  res.json({ message: 'If the email is registered and not yet verified, a new code has been sent.' });
}

export async function login(req, res) {
  const { identifier, password } = req.body;

  let query;
  if (identifier.includes('@')) query = { email: identifier.toLowerCase() };
  else {
    const phone = normalizePhone(identifier);
    if (phone) query = { phone };
  }
  if (!query) {
    await bcrypt.compare(password, DUMMY_HASH);
    throw badCreds();
  }

  const user = await User.findOne(query).select('+passwordHash');
  if (user?.lockUntil && user.lockUntil > Date.now()) throw new ApiError(429, lockedMsg(user.lockUntil));

  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) {
    if (user) {
      const until = await recordFailure(user, req.ip);
      if (until) throw new ApiError(429, lockedMsg(until));
    }
    throw badCreds();
  }

  if (!user.isActive) throw new ApiError(403, 'This account has been disabled');
  if (!user.emailVerified) throw new ApiError(403, 'Please verify your email first', [{ code: 'EMAIL_NOT_VERIFIED' }]);

  await User.updateOne({ _id: user._id }, { failedLoginCount: 0, lastLoginAt: new Date(), $unset: { lockUntil: 1 } });
  await startSession(req, res, user);
  res.json({ user });
}

export async function refresh(req, res) {
  const user = await refreshSession(req, res);
  res.json({ user });
}

export async function logout(req, res) {
  await endSession(req, res);
  res.json({ message: 'Signed out' });
}

export async function logoutAll(req, res) {
  await revokeAllSessions(req.user._id);
  clearCookies(res);
  res.json({ message: 'Signed out of all devices' });
}

export function me(req, res) {
  res.json({ user: req.user });
}

export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');

  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) throw new ApiError(401, 'Current password is incorrect');
  if (currentPassword === newPassword) throw new ApiError(400, 'Choose a new password different from the current one');

  user.passwordHash = await hashPw(newPassword);
  user.mustChangePassword = false;
  await user.save();

  await revokeAllSessions(user._id);
  const fresh = await User.findById(user._id);
  await startSession(req, res, fresh);
  audit('auth.password_changed', { actor: user._id, ip: req.ip });
  notifyUser(fresh, 'Your Campus Connect password was changed', [
    `Your password was changed on ${stamp()} (IP ${req.ip}). You were signed out of your other devices.`,
    'If this was not you, reset your password immediately.',
  ], { label: 'Reset your password', path: '/forgot-password' }, 'password changed');
  res.json({ user: fresh });
}

export async function forgotPassword(req, res) {
  const user = await User.findOne({ email: req.body.email });
  if (user?.emailVerified && user.isActive) {
    try {
      await sendCode(user, 'reset');
    } catch (err) {
      console.error('Reset code not sent:', err.message);
    }
  }
  res.json({ message: 'If an account exists for that email, a code has been sent.' });
}

export async function resetPassword(req, res) {
  const { email, code, newPassword } = req.body;
  const user = await User.findOne({ email });
  if (!user || !user.emailVerified) throw new ApiError(400, 'Invalid or expired code');

  await verifyOtp(user._id, 'email', 'reset', code, req.ip);

  await User.updateOne(
    { _id: user._id },
    { passwordHash: await hashPw(newPassword), mustChangePassword: false, failedLoginCount: 0, $unset: { lockUntil: 1 } }
  );
  await revokeAllSessions(user._id);
  audit('auth.password_reset', { actor: user._id, ip: req.ip });
  notifyUser(user, 'Your Campus Connect password was reset', [
    `Your password was reset on ${stamp()} (IP ${req.ip}) and you were signed out everywhere.`,
    'If this was not you, contact an administrator right away.',
  ], { label: 'Sign in', path: '/login' }, 'password reset');
  res.json({ message: 'Password updated. Please sign in.' });
}
export async function updatePreferences(req, res) {
  const user = await User.findByIdAndUpdate(req.user._id, { notifyNewPosts: req.body.notifyNewPosts }, { new: true });
  res.json({ user });
}

// Edit own profile. The user id always comes from the session, never from the request.
// Only the fields destructured below can ever be written (no mass assignment).
export async function updateProfile(req, res) {
  const { name, bio, course, department, year, removeAvatar } = req.body;
  const $set = {};
  const $unset = {};
  if (name !== undefined) $set.name = name;
  if (bio !== undefined) $set.bio = bio;
  if (course !== undefined) $set.course = course;
  if (department !== undefined) $set.department = department;
  if (year !== undefined) $set.year = year;

  let uploaded;
  if (req.file) {
    const ext = sniffImage(req.file.buffer); // checks the real file bytes, not just the claimed type
    if (!ext) throw new ApiError(400, 'Upload a JPG, PNG or WebP image');
    uploaded = await uploadPublic(req.file.buffer, `${crypto.randomUUID()}.${ext}`, '/campus-connect/avatars');
    $set.avatar = { url: uploaded.url, fileId: uploaded.fileId };
  } else if (removeAvatar) {
    $unset.avatar = 1;
  }

  const oldFileId = req.user.avatar?.fileId;
  let user;
  try {
    user = await User.findByIdAndUpdate(
      req.user._id,
      { ...(Object.keys($set).length && { $set }), ...(Object.keys($unset).length && { $unset }) },
      { new: true, runValidators: true }
    );
  } catch (err) {
    if (uploaded) await deleteFile(uploaded.fileId); // do not leave an orphan image behind
    throw err;
  }
  if (oldFileId && (uploaded || removeAvatar)) await deleteFile(oldFileId); // free the old photo
  audit('profile.updated', { actor: req.user._id, ip: req.ip });
  res.json({ user });
}

// Counts of the user's own posts, for the profile card.
export async function activity(req, res) {
  const owner = req.user._id;
  const [lostFound, market, help, alumni] = await Promise.all([
    LostFound.countDocuments({ owner }), Market.countDocuments({ owner }),
    Help.countDocuments({ owner }), AlumniPost.countDocuments({ owner }),
  ]);
  res.json({ counts: { lostFound, market, help, alumni } });
}