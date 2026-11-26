import rateLimit from 'express-rate-limit';
import ApiError from '../utils/ApiError.js';

const make = (windowMin, limit, message) =>
  rateLimit({
    windowMs: windowMin * 60_000,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (req, res, next) => next(new ApiError(429, message)),
  });
  export const messageLimiter = rateLimit({
  windowMs: 10 * 60_000,
  limit: 40,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req) => String(req.user._id),
  handler: (req, res, next) => next(new ApiError(429, 'You are sending messages too fast. Try again in a few minutes.')),
});

export const registerLimiter = make(60, 10, 'Too many sign-up attempts. Try again later.');
export const loginLimiter = make(15, 20, 'Too many attempts. Try again in a few minutes.');
export const otpLimiter = make(15, 20, 'Too many code requests. Try again in a few minutes.');
export const refreshLimiter = make(15, 120, 'Too many requests. Try again in a few minutes.');
export const uploadLimiter = make(60, 6, 'Too many uploads. Try again later.');
export const createLimiter = make(60, 20, 'You are posting too fast. Try again later.');
// Claims call Gemini, so cap them per user (not per IP, campus users share IPs).
export const claimLimiter = rateLimit({
  windowMs: 60 * 60_000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req) => String(req.user._id),
  handler: (req, res, next) => next(new ApiError(429, 'You are sending too many claims. Try again later.')),
});

// Profile edits (they can include an image upload). Per user, because campus users share IPs.
export const profileLimiter = rateLimit({
  windowMs: 60 * 60_000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req) => String(req.user._id),
  handler: (req, res, next) => next(new ApiError(429, 'You are updating your profile too often. Try again later.')),
});