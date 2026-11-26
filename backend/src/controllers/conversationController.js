import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import LostFound from '../models/LostFound.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { notifyNewMessage } from '../services/notifyService.js';
import Market from '../models/Market.js';
import Help from '../models/Help.js';
import AlumniPost from '../models/AlumniPost.js';
import LostFoundClaim from '../models/LostFoundClaim.js';
import { PROFILE_FIELDS, avatarOf, courseLine } from '../utils/sanitize.js';

const PREVIEW = 120;
const same = (a, b) => String(a) === String(b);

const RESOLVERS = {
  lostfound: async (id) => {
    const d = await LostFound.findById(id).select('owner title status').lean();
    return d && { owner: d.owner, title: d.title, open: d.status === 'open' };
  },
    market: async (id) => {
    const d = await Market.findById(id).select('owner title status').lean();
    return d && { owner: d.owner, title: d.title, open: d.status === 'open' };
  },
  help: async (id) => {
    const d = await Help.findById(id).select('owner title status').lean();
    return d && { owner: d.owner, title: d.title, open: d.status === 'open' };
  },
  alumni: async (id) => {
    const d = await AlumniPost.findById(id).select('owner company role').lean();
    return d && { owner: d.owner, title: `${d.company} (${d.role})`, open: true };
  },
};

const isUnread = (d, uid) =>
  Boolean(d.lastSender && !same(d.lastSender, uid) && (!d.reads?.[uid] || new Date(d.reads[uid]) < d.lastMessageAt));

async function findMine(id, uid) {
  const conv = await Conversation.findOne({ _id: id, participants: uid });
  if (!conv) throw new ApiError(404, 'Conversation not found');
  return conv;
}

async function post(conv, sender, text) {
  const msg = await Message.create({ conversation: conv._id, sender: sender._id, text });
  await Conversation.updateOne(
    { _id: conv._id },
    { $set: { lastMessageAt: msg.createdAt, lastSender: sender._id, lastText: text.slice(0, PREVIEW), [`reads.${sender._id}`]: msg.createdAt } }
  );
  const recipient = conv.participants.find((p) => !same(p, sender._id));
  notifyNewMessage(conv, sender.name, recipient);
  return msg;
}

const shapeMsg = (m, uid) => ({ id: String(m._id), mine: same(m.sender, uid), text: m.text, at: m.createdAt });

export async function start(req, res) {
  const { refType, refId, claimId, text } = req.body;
  const uid = req.user._id;
  const item = await RESOLVERS[refType](refId);
  if (!item) throw new ApiError(404, 'Item not found');

  // Normal case: the other person is the owner of the post.
  let otherId = item.owner;

  if (claimId) {
    // Finder contacting a claimant. Checks, in order:
    //  1. only Lost & Found items have claims
    //  2. the caller must own the item
    //  3. the claim must belong to THIS item
    // The recipient comes from the claim in the database, never from the request body.
    if (refType !== 'lostfound' || !same(item.owner, uid)) throw new ApiError(403, 'You cannot contact this person');
    const claim = await LostFoundClaim.findOne({ _id: claimId, item: refId }).select('claimant').lean();
    if (!claim) throw new ApiError(404, 'Claim not found');
    otherId = claim.claimant;
    const other = await User.findById(otherId).select('isActive').lean();
    if (!other?.isActive) throw new ApiError(409, 'This person is no longer available');
  } else if (same(item.owner, uid)) {
    throw new ApiError(400, 'This is your own post');
  }
  if (!item.open) throw new ApiError(409, 'This post is no longer active');

  // Same sorted pair + same item = same conversation, so if the claimant already wrote first,
  // the finder lands in that existing thread instead of creating a duplicate.
  const pairKey = [uid, otherId].map(String).sort().join(':');
  const filter = { refType, refId, pairKey };
  const onInsert = { participants: [uid, otherId], itemTitle: item.title.slice(0, 80), initiator: uid };

  let conv;
  try {
    conv = await Conversation.findOneAndUpdate(filter, { $setOnInsert: onInsert }, { upsert: true, new: true });
  } catch (err) {
    if (err.code !== 11000) throw err;
    conv = await Conversation.findOne(filter);
  }

  await post(conv, req.user, text);
  res.status(201).json({ conversation: { id: String(conv._id) } });
}

export async function list(req, res) {
  const uid = String(req.user._id);
  const docs = await Conversation.find({ participants: req.user._id, lastMessageAt: { $exists: true } })
    .sort({ lastMessageAt: -1 })
    .limit(100)
    .populate('participants', PROFILE_FIELDS)
    .lean();

  const items = docs.map((d) => {
    const other = d.participants.find((p) => !same(p._id, uid));
    return {
      id: String(d._id),
      refType: d.refType,
      refId: String(d.refId),
      itemTitle: d.itemTitle,
      other: other ? { id: String(other._id), name: other.name, avatar: avatarOf(other) } : { id: null, name: 'Former user', avatar: '' },
      lastText: d.lastText || '',
      lastMessageAt: d.lastMessageAt,
      unread: isUnread(d, uid),
    };
  });
  res.json({ items });
}

export async function unreadCount(req, res) {
  const uid = String(req.user._id);
  const docs = await Conversation.find({ participants: req.user._id, lastSender: { $ne: req.user._id } })
    .select('lastSender lastMessageAt reads')
    .limit(200)
    .lean();
  res.json({ count: docs.filter((d) => isUnread(d, uid)).length });
}

export async function messages(req, res) {
  const uid = req.user._id;
  const conv = await findMine(req.params.id, uid);

  const after = typeof req.query.after === 'string' ? new Date(req.query.after) : null;
  let docs;
  if (after && !Number.isNaN(after.getTime())) {
    docs = await Message.find({ conversation: conv._id, createdAt: { $gt: after } }).sort({ createdAt: 1 }).limit(200).lean();
  } else {
    docs = (await Message.find({ conversation: conv._id }).sort({ createdAt: -1 }).limit(200).lean()).reverse();
  }

  const otherId = conv.participants.find((p) => !same(p, uid));
  const [other] = await Promise.all([
    User.findById(otherId).select(PROFILE_FIELDS).lean(),
    Conversation.updateOne({ _id: conv._id }, { $set: { [`reads.${uid}`]: new Date() } }),
  ]);

  res.json({
    conversation: { id: String(conv._id), refType: conv.refType, refId: String(conv.refId), itemTitle: conv.itemTitle },
    other: { id: other ? String(other._id) : null, name: other?.name || 'Former user', avatar: avatarOf(other) },
    messages: docs.map((m) => shapeMsg(m, uid)),
  });
}

export async function send(req, res) {
  const conv = await findMine(req.params.id, req.user._id);
  const msg = await post(conv, req.user, req.body.text);
  res.status(201).json({ message: shapeMsg(msg, req.user._id) });
}