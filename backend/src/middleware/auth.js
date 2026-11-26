import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { AT, verifyAccess } from '../services/tokenService.js';

export async function requireAuth(req, res, next) {
  const token = req.cookies?.[AT];
  if (!token) throw new ApiError(401, 'Please sign in');

  let payload;
  try {
    payload = verifyAccess(token);
  } catch {
    throw new ApiError(401, 'Session expired');
  }

  const user = await User.findById(payload.sub);
  if (!user || !user.isActive || user.tokenVersion !== payload.tv) throw new ApiError(401, 'Session expired');
  req.user = user;
  next();
}

export function requireReady(req, res, next) {
  if (req.user.mustChangePassword) {
    return next(new ApiError(403, 'Change your password to continue', [{ code: 'PASSWORD_CHANGE_REQUIRED' }]));
  }
  next();
}

export function requireApproved(req, res, next) {
  if (req.user.role === 'admin' || req.user.verificationStatus === 'approved') return next();
  next(new ApiError(403, 'Your student ID has not been approved yet', [{ code: 'NOT_APPROVED', status: req.user.verificationStatus }]));
}