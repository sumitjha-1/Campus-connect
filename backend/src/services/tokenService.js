import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import RefreshToken from '../models/RefreshToken.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { audit } from './auditService.js';
import { notifyUser } from './notifyService.js';

const ACCESS_MIN = 15;
const REFRESH_DAYS = 7;
const REUSE_GRACE_MS = 10_000;
export const AT = 'cc_at';
const RT = 'cc_rt';
const RT_PATH = '/api/auth';

const sha = (v) => crypto.createHash('sha256').update(v).digest('hex');
const cookieBase = () => ({ httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' });

export const signAccess = (user) =>
  jwt.sign({ role: user.role, tv: user.tokenVersion }, process.env.JWT_ACCESS_SECRET, {
    subject: String(user._id), expiresIn: ACCESS_MIN * 60, algorithm: 'HS256',
  });
export const verifyAccess = (token) => jwt.verify(token, process.env.JWT_ACCESS_SECRET, { algorithms: ['HS256'] });

async function createRefresh(user, req, family = crypto.randomUUID()) {
  const raw = crypto.randomBytes(48).toString('base64url');
  await RefreshToken.create({
    user: user._id, tokenHash: sha(raw), family,
    expiresAt: new Date(Date.now() + REFRESH_DAYS * 86_400_000),
    ip: req.ip, userAgent: (req.get('user-agent') || '').slice(0, 200),
  });
  return raw;
}

function setCookies(res, user, refresh) {
  res.cookie(AT, signAccess(user), { ...cookieBase(), path: '/', maxAge: ACCESS_MIN * 60_000 });
  res.cookie(RT, refresh, { ...cookieBase(), path: RT_PATH, maxAge: REFRESH_DAYS * 86_400_000 });
}

export function clearCookies(res) {
  res.clearCookie(AT, { ...cookieBase(), path: '/' });
  res.clearCookie(RT, { ...cookieBase(), path: RT_PATH });
}

export async function startSession(req, res, user) {
  setCookies(res, user, await createRefresh(user, req));
}

export async function refreshSession(req, res) {
  const fail = (clear = true) => {
    if (clear) clearCookies(res);
    return new ApiError(401, 'Session expired. Please sign in again.');
  };
  const raw = req.cookies?.[RT];
  if (!raw) throw fail();

  const doc = await RefreshToken.findOne({ tokenHash: sha(raw) });
  if (!doc) throw fail();

  if (doc.revokedAt) {
    // Two tabs refreshing at once is normal; an old token coming back later means it was stolen.
    if (Date.now() - doc.revokedAt.getTime() <= REUSE_GRACE_MS) throw fail(false);
    await RefreshToken.updateMany({ family: doc.family, revokedAt: null }, { revokedAt: new Date() });
    audit('auth.refresh_reuse', { actor: doc.user, ip: req.ip });
    User.findById(doc.user).then((u) => u && notifyUser(u, 'Security alert: you were signed out', [
      'We detected an old sign-in token being reused, so we signed you out of that session as a precaution.',
      'If you did not do this, change your password now.',
    ], { label: 'Change your password', path: '/forgot-password' }, 'token reuse')).catch(() => {});
    throw fail();
  }
  if (doc.expiresAt < new Date()) throw fail();

  const user = await User.findById(doc.user);
  if (!user || !user.isActive) throw fail();

  const claimed = await RefreshToken.findOneAndUpdate({ _id: doc._id, revokedAt: null }, { revokedAt: new Date() });
  if (!claimed) throw fail(false);

  setCookies(res, user, await createRefresh(user, req, doc.family));
  return user;
}

export async function endSession(req, res) {
  const raw = req.cookies?.[RT];
  if (raw) {
    const doc = await RefreshToken.findOne({ tokenHash: sha(raw) });
    if (doc) await RefreshToken.updateMany({ family: doc.family, revokedAt: null }, { revokedAt: new Date() });
  }
  clearCookies(res);
}

export async function revokeAllSessions(userId) {
  await RefreshToken.updateMany({ user: userId, revokedAt: null }, { revokedAt: new Date() });
  await User.updateOne({ _id: userId }, { $inc: { tokenVersion: 1 } });
}