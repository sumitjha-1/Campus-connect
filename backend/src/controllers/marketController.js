import crypto from 'node:crypto';
import Market from '../models/Market.js';
import SavedItem from '../models/SavedItem.js';
import ApiError from '../utils/ApiError.js';
import { sniffImage } from '../middleware/upload.js';
import { uploadPublic, deleteFile } from '../services/imagekitService.js';
import { announcePost } from '../services/notifyService.js';
import { audit } from '../services/auditService.js';
import { PROFILE_FIELDS, avatarOf, courseLine } from '../utils/sanitize.js';

const same = (a, b) => String(a) === String(b);
const money = (n) => (n > 0 ? `₹${Number(n).toLocaleString('en-IN')}` : 'Free');

const shape = (d, uid) => {
  const ownerId = d.owner?._id ?? null;
  const mine = ownerId !== null && same(ownerId, uid);
  return {
    id: String(d._id),
    type: d.type,
    title: d.title,
    cat: d.cat,
    price: d.price,
    negotiable: d.negotiable,
    cond: d.cond || '',
    place: d.place,
    at: d.createdAt,
    desc: d.desc,
    tags: d.tags || [],
    photo: d.photo?.url || null,
    status: d.status,
    mine,
    seller: { name: d.owner?.name || 'Former user', course: courseLine(d.owner), avatar: avatarOf(d.owner) },
    ...(mine && { contact: d.contact }),
  };
};

export async function list(req, res) {
  const limit = Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 200));
  const docs = await Market.find().sort({ createdAt: -1 }).limit(limit).populate('owner', PROFILE_FIELDS).lean();
  res.json({ items: docs.map((d) => shape(d, req.user._id)) });
}

export async function create(req, res) {
  const { desc, tags, cond, negotiable, ...rest } = req.body;
  const sell = rest.type === 'sell';

  let photo;
  if (sell && req.file) {
    const ext = sniffImage(req.file.buffer);
    if (!ext) throw new ApiError(400, 'Upload a JPG, PNG or WebP image');
    photo = await uploadPublic(req.file.buffer, `${crypto.randomUUID()}.${ext}`, '/campus-connect/market');
  }

  let doc;
  try {
    doc = await Market.create({
      ...rest,
      desc: desc || 'No description added.',
      tags: tags ?? [],
      cond: sell ? cond || 'Good' : '',
      negotiable: Boolean(negotiable) && rest.price > 0,
      owner: req.user._id,
      photo,
    });
  } catch (err) {
    if (photo) await deleteFile(photo.fileId);
    throw err;
  }

  announcePost(Market, req.user, {
    subject: sell ? `For sale: ${doc.title} (${money(doc.price)})` : `Wanted: ${doc.title}`,
    lines: sell
      ? [`A student listed "${doc.title}" for ${money(doc.price)}.`, 'Interested? Open the listing and message the seller.']
      : [`A student is looking for "${doc.title}" (budget up to ${money(doc.price)}).`, 'Have one? Open the request and message them.'],
    cta: { label: 'See it on the marketplace', path: '/marketplace' },
  });

  res.status(201).json({ item: shape({ ...doc.toObject(), owner: req.user }, req.user._id) });
}

export async function update(req, res) {
  const doc = await Market.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    { $set: req.body },
    { new: true, runValidators: true }
  ).populate('owner', PROFILE_FIELDS).lean();
  if (!doc) throw new ApiError(404, 'Listing not found');
  res.json({ item: shape(doc, req.user._id) });
}

export async function markSold(req, res) {
  const doc = await Market.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id, status: 'open' },
    { status: 'sold', soldAt: new Date() },
    { new: true }
  ).populate('owner', PROFILE_FIELDS).lean();
  if (!doc) throw new ApiError(404, 'Listing not found, or already sold');
  res.json({ item: shape(doc, req.user._id) });
}

export async function remove(req, res) {
  const isAdmin = req.user.role === 'admin';
  const doc = await Market.findOneAndDelete(isAdmin ? { _id: req.params.id } : { _id: req.params.id, owner: req.user._id });
  if (!doc) throw new ApiError(404, 'Listing not found');

  if (doc.photo?.fileId) await deleteFile(doc.photo.fileId);
  await SavedItem.deleteMany({ type: 'market', itemKey: String(doc._id) });
  if (isAdmin && !same(doc.owner, req.user._id)) {
    audit('admin.market_deleted', { actor: req.user._id, target: String(doc._id), ip: req.ip });
  }
  res.json({ message: 'Deleted' });
}