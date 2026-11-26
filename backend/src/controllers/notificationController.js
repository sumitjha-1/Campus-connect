import Notification from '../models/Notification.js';

const shape = (n) => ({ id: String(n._id), type: n.type, title: n.title, text: n.text, link: n.link, read: Boolean(n.readAt), at: n.createdAt });

export async function list(req, res) {
  const docs = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50).lean();
  res.json({ items: docs.map(shape) });
}

export async function unreadCount(req, res) {
  res.json({ count: await Notification.countDocuments({ user: req.user._id, readAt: null }) });
}

export async function markRead(req, res) {
  // The user filter means nobody can mark someone else's notification.
  await Notification.updateOne({ _id: req.params.id, user: req.user._id, readAt: null }, { readAt: new Date() });
  res.json({ ok: true });
}