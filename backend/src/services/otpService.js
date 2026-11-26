import crypto from 'node:crypto';
import Otp from '../models/Otp.js';
import ApiError from '../utils/ApiError.js';
import { audit } from './auditService.js';

const TTL_MIN = 10;
const MAX_ATTEMPTS = 5;
const LOCK_MIN = 15;
const COOLDOWN_S = 60;
const MAX_SENDS = 5;
const WINDOW_MIN = 60;

const mins = (ms) => Math.ceil(ms / 60_000);
const makeCode = () => String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
const hash = (userId, channel, purpose, code) =>
  crypto.createHmac('sha256', process.env.OTP_SECRET).update(`${userId}:${channel}:${purpose}:${code}`).digest('hex');
const safeEqual = (a, b) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
const locked = (until) => new ApiError(429, `Too many incorrect attempts. Try again in ${mins(until - Date.now())} minutes.`);

export async function issueOtp(userId, channel, purpose) {
  const now = Date.now();
  let doc = await Otp.findOne({ user: userId, channel, purpose });

  if (doc) {
    if (doc.lockedUntil && doc.lockedUntil > now) throw locked(doc.lockedUntil);
    const wait = doc.lastSentAt ? COOLDOWN_S * 1000 - (now - doc.lastSentAt) : 0;
    if (wait > 0) throw new ApiError(429, `Please wait ${Math.ceil(wait / 1000)} seconds before requesting another code.`);
    if (!doc.windowStart || now - doc.windowStart > WINDOW_MIN * 60_000) {
      doc.windowStart = new Date(now);
      doc.sendCount = 0;
    }
    if (doc.sendCount >= MAX_SENDS) throw new ApiError(429, 'Too many codes requested. Try again later.');
  } else {
    doc = new Otp({ user: userId, channel, purpose, windowStart: new Date(now) });
  }

  const code = makeCode();
  doc.codeHash = hash(userId, channel, purpose, code);
  doc.expiresAt = new Date(now + TTL_MIN * 60_000);
  doc.attempts = 0;
  doc.lockedUntil = undefined;
  doc.lastSentAt = new Date(now);
  doc.sendCount += 1;
  doc.purgeAt = new Date(now + 60 * 60_000);
  await doc.save();
  return code;
}

export async function verifyOtp(userId, channel, purpose, code, ip) {
  const now = Date.now();
  const doc = await Otp.findOne({ user: userId, channel, purpose });
  if (doc?.lockedUntil && doc.lockedUntil > now) throw locked(doc.lockedUntil);
  if (!doc || !doc.codeHash || doc.expiresAt < now) throw new ApiError(400, 'This code has expired. Request a new one.');

  const cur = await Otp.findOneAndUpdate({ _id: doc._id, codeHash: doc.codeHash }, { $inc: { attempts: 1 } }, { new: true });
  if (!cur) throw new ApiError(400, 'This code is no longer valid. Request a new one.');
  if (cur.attempts > MAX_ATTEMPTS) throw new ApiError(429, 'Too many incorrect attempts. Try again later.');

  if (safeEqual(cur.codeHash, hash(userId, channel, purpose, String(code)))) {
    await Otp.deleteOne({ _id: cur._id });
    return;
  }

  if (cur.attempts >= MAX_ATTEMPTS) {
    const until = new Date(now + LOCK_MIN * 60_000);
    await Otp.updateOne({ _id: cur._id }, { codeHash: null, lockedUntil: until, purgeAt: new Date(until.getTime() + 60 * 60_000) });
    audit('otp.locked', { actor: userId, ip, meta: { channel, purpose } });
    throw locked(until);
  }
  throw new ApiError(400, `Incorrect code. ${MAX_ATTEMPTS - cur.attempts} attempt(s) left.`);
}