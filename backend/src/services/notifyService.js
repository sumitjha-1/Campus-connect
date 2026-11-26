import User from '../models/User.js';
import Conversation from '../models/Conversation.js';
import { sendNotice, sendBulk } from './emailService.js';
import Notification from '../models/Notification.js';

const raw = process.env.MESSAGE_EMAIL_COOLDOWN_MIN;
const COOLDOWN_MIN = raw && Number(raw) >= 0 ? Number(raw) : 10;
const ACTIVE_MS = 30_000;

const safe = (label, promise) => promise.catch((e) => console.error(`Notification failed (${label}):`, e.message));

export const stamp = () => `${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })} IST`;

export function notifyUser(user, subject, lines, cta, label = 'notice') {
  return safe(label, sendNotice({ to: user.email, name: user.name.split(' ')[0], subject, lines, cta }));
}

export function notifyAdmins(subject, lines, cta, label = 'admin notice') {
  return safe(label, (async () => {
    const admins = await User.find({ role: 'admin', isActive: true }).select('name email').lean();
    await Promise.all(admins.map((a) => sendNotice({ to: a.email, name: a.name.split(' ')[0], subject, lines, cta })));
  })());
}

export function notifyNewMessage(conv, senderName, recipientId) {
  return safe('message', (async () => {
    const rid = String(recipientId);
    const seen = conv.reads?.[rid];
    if (seen && Date.now() - new Date(seen).getTime() < ACTIVE_MS) return;

    const since = new Date(Date.now() - COOLDOWN_MIN * 60_000);
    const key = `notified.${rid}`;
    const claimed = await Conversation.findOneAndUpdate(
      { _id: conv._id, $or: [{ [key]: { $exists: false } }, { [key]: { $lt: since } }] },
      { $set: { [key]: new Date() } }
    );
    if (!claimed) return;

    const to = await User.findById(rid).select('name email isActive');
    if (!to?.isActive) return;
    try {
      await sendNotice({
        to: to.email,
        name: to.name.split(' ')[0],
        subject: `New message about "${conv.itemTitle}"`,
        lines: [`${senderName} sent you a message about "${conv.itemTitle}".`],
        cta: { label: 'Read and reply', path: `/inbox?c=${conv._id}` },
      });
    } catch (err) {
      await Conversation.updateOne({ _id: conv._id }, { $unset: { [key]: 1 } });
      throw err;
    }
  })());
}
const BROADCAST = process.env.BROADCAST_EMAILS !== 'off';
const CHUNK = 40;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function notifyAllStudents({ exceptId, subject, lines, cta }) {
  if (!BROADCAST) return Promise.resolve();
  return safe('broadcast', (async () => {
    const users = await User.find({
      role: 'user',
      isActive: true,
      emailVerified: true,
      verificationStatus: 'approved',
      notifyNewPosts: { $ne: false },
      ...(exceptId && { _id: { $ne: exceptId } }),
    }).select('email').lean();

    for (let i = 0; i < users.length; i += CHUNK) {
      try {
        await sendBulk({ bcc: users.slice(i, i + CHUNK).map((u) => u.email), subject, lines, cta });
      } catch (err) {
        console.error('Broadcast batch failed:', err.message);
      }
      if (i + CHUNK < users.length) await sleep(1000);
    }
    console.log(`Broadcast sent to ${users.length} student(s)`);
  })());
}
const MAX_ANNOUNCE_PER_DAY = 3;

export async function announcePost(Model, user, { subject, lines, cta }) {
  try {
    const recent = await Model.countDocuments({ owner: user._id, createdAt: { $gt: new Date(Date.now() - 86_400_000) } });
    if (recent > MAX_ANNOUNCE_PER_DAY) {
      console.log('Broadcast skipped: daily limit reached for this user');
      return;
    }
    await notifyAllStudents({ exceptId: user._id, subject, lines, cta });
  } catch (err) {
    console.error('Announce failed:', err.message);
  }
}
// Inbox notification. Text must be safe: no private verification details.
export const pushNotification = (userId, data) =>
  safe('inbox notification', Notification.create({ user: userId, ...data }));