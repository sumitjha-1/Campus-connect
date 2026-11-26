import crypto from 'node:crypto';
import LostFound from '../models/LostFound.js';
import LostFoundClaim from '../models/LostFoundClaim.js';
import SavedItem from '../models/SavedItem.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { sniffImage } from '../middleware/upload.js';
import { uploadPublic, deleteFile } from '../services/imagekitService.js';
import { audit } from '../services/auditService.js';
import { notifyAllStudents, notifyUser, pushNotification } from '../services/notifyService.js';
import { scoreClaim } from '../services/geminiService.js';
import Conversation from '../models/Conversation.js';

const same = (a, b) => String(a) === String(b);
const threshold = () => Number(process.env.MATCH_THRESHOLD) || 70;
const CAT_LABEL = {
  electronics: 'Electronics', wallet: 'Wallet or bag', id: 'ID or card', keys: 'Keys',
  books: 'Book or notes', clothing: 'Clothing', bottle: 'Bottle', other: 'Item',
};

// Public shape. verify (private details) is never included here.
const shape = (d, uid) => {
  const mine = same(d.owner, uid);
  // Photos on FOUND reports are private: only the finder and people the finder chose.
  const photoVisible = d.type === 'lost' || mine || (d.photoSharedWith || []).some((x) => same(x, uid));
  return {
    id: String(d._id),
    type: d.type,
    title: d.title,
    cat: d.cat,
    place: d.place,
    lat: d.lat ?? null,
    lng: d.lng ?? null,
    at: d.at,
    desc: d.desc,
    tags: d.tags || [],
    reward: d.reward || '',
    photo: photoVisible ? d.photo?.url || null : null,
    status: d.status,
    mine,
    ...(mine && { contact: d.contact }),
  };
};
const MAX_ANNOUNCE_PER_DAY = 3;

async function announce(doc, user) {
  try {
    const recent = await LostFound.countDocuments({ owner: user._id, createdAt: { $gt: new Date(Date.now() - 86_400_000) } });
    if (recent > MAX_ANNOUNCE_PER_DAY) {
      console.log('Broadcast skipped: daily limit reached for this user');
      return;
    }
    const kind = doc.type === 'lost' ? 'Lost' : 'Found';
    await notifyAllStudents({
      exceptId: user._id,
      subject: `${kind} on campus: ${doc.title}`,
      lines: [
        `Someone reported a ${doc.type} item: "${doc.title}".`,
        ...(doc.type === 'lost' && doc.reward ? [`Reward offered: ${doc.reward}`] : []),
        doc.type === 'lost' ? 'If you have seen it, open the report and message the owner.' : 'If it is yours, open the report and send a claim.',
      ],
      cta: { label: 'See the report', path: '/lost-and-found' },
    });
  } catch (err) {
    console.error('Announce failed:', err.message);
  }
}

export async function list(req, res) {
  const limit = Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 200));
  const docs = await LostFound.find().sort({ at: -1 }).limit(limit).lean();
  res.json({ items: docs.map((d) => shape(d, req.user._id)) });
}

export async function create(req, res) {
  const { desc, tags, reward, vSpot, vMarks, vContents, vLabels, ...rest } = req.body;
  const found = rest.type === 'found';

  let photo;
  if (req.file) {
    const ext = sniffImage(req.file.buffer);
    if (!ext) throw new ApiError(400, 'Upload a JPG, PNG or WebP image');
    photo = await uploadPublic(req.file.buffer, `${crypto.randomUUID()}.${ext}`, '/campus-connect/lost-found');
  }

  // Found reports: the public part is only category + date + pin. The real name and
  // every detail the finder typed move into the private "verify" block.
  const data = found
    ? {
        title: `Found: ${CAT_LABEL[rest.cat]}`,
        desc: 'Found on campus. If it is yours, send a claim.',
        tags: [],
        reward: '',
        verify: { itemName: rest.title, foundSpot: vSpot ?? '', marks: vMarks ?? '', contents: vContents ?? '', labels: vLabels ?? '', other: desc ?? '' },
      }
    : { desc: desc || 'No description added.', tags: tags ?? [], reward: reward ?? '' };

  let doc;
  try {
    doc = await LostFound.create({ ...rest, ...data, owner: req.user._id, photo });
  } catch (err) {
    if (photo) await deleteFile(photo.fileId);
    throw err;
  }

  announce(doc, req.user);
  res.status(201).json({ item: shape(doc.toObject(), req.user._id) });
}

export async function update(req, res) {
  const doc = await LostFound.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    { $set: req.body },
    { new: true, runValidators: true }
  ).lean();
  if (!doc) throw new ApiError(404, 'Report not found');
  res.json({ item: shape(doc, req.user._id) });
}

export async function markReturned(req, res) {
  const doc = await LostFound.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id, status: 'open' },
    { status: 'returned', returnedAt: new Date() },
    { new: true }
  ).lean();
  if (!doc) throw new ApiError(404, 'Report not found, or already returned');
  res.json({ item: shape(doc, req.user._id) });
}

export async function remove(req, res) {
  const isAdmin = req.user.role === 'admin';
  const doc = await LostFound.findOneAndDelete(isAdmin ? { _id: req.params.id } : { _id: req.params.id, owner: req.user._id });
  if (!doc) throw new ApiError(404, 'Report not found');

  if (doc.photo?.fileId) await deleteFile(doc.photo.fileId);
  await SavedItem.deleteMany({ type: 'lostfound', itemKey: String(doc._id) });
  await LostFoundClaim.deleteMany({ item: doc._id });
  if (isAdmin && String(doc.owner) !== String(req.user._id)) {
    audit('admin.lostfound_deleted', { actor: req.user._id, target: String(doc._id), ip: req.ip });
  }
  res.json({ message: 'Deleted' });
}

// ===================== claims =====================

// Claimants only ever see one of these two words, never the score.
const stateOf = (c) => (c.status === 'potential_match' ? 'possible_match' : 'under_review');

// Asks Gemini. Any failure returns "unavailable": the claim stays for manual review, nobody is notified.
async function evaluate(item, claim) {
  const v = item.verify || {};
  if (![v.marks, v.contents, v.labels, v.other].some(Boolean)) return { aiStatus: 'skipped' }; // old report, nothing private to compare
  try {
    const r = await scoreClaim({
      item: {
        category: CAT_LABEL[item.cat], publicBuilding: item.place, foundAt: item.at,
        private: { name: v.itemName, exactSpot: v.foundSpot, marks: v.marks, contents: v.contents, labels: v.labels, other: v.other },
      },
      claimant: { whatLost: claim.whatLost, whereLost: claim.whereLost, lostAt: claim.lostAt, details: claim.details, extra: claim.extra },
    });
    return { aiStatus: 'scored', score: r.score, explanation: r.explanation };
  } catch (err) {
    console.error('Claim matching failed:', err.message); // message only: no claim text in logs
    return { aiStatus: 'unavailable' };
  }
}

// Safe text only: category and (to the finder) the score. Never private details.
async function notifyMatch(item, claimant, score) {
  const cat = (CAT_LABEL[item.cat] || 'item').toLowerCase();
  const link = `/lost-and-found?item=${item._id}`;
  const finder = await User.findById(item.owner).select('name email isActive');
  const jobs = [
    pushNotification(claimant._id, {
      type: 'lf_match', title: 'Possible match found',
      text: `Your claim on a found ${cat} looks like a possible match. Open the listing and message the finder.`, link,
    }),
    notifyUser(claimant, 'Possible match found on Campus Connect', [
      `Your claim on a found ${cat} looks like a possible match.`,
      'This is not a confirmation. Open Campus Connect and message the finder to talk about it.',
    ], { label: 'Open the listing', path: link }, 'claim match'),
  ];
  if (finder?.isActive) {
    jobs.push(
      pushNotification(finder._id, {
        type: 'lf_claim', title: 'A claim on your found item looks promising',
        text: `A claim on your found ${cat} scored ${score}%. This is only an estimate. Review it before sharing anything.`, link,
      }),
      notifyUser(finder, 'A claim on your found item looks promising', [
        `A claim on your found ${cat} scored ${score}%.`,
        'This is only an AI estimate, not proof. Open the report to review it and decide whether to talk to the person.',
      ], { label: 'Review the claim', path: link }, 'claim match finder')
    );
  }
  await Promise.all(jobs);
}

export async function createClaim(req, res) {
  const item = await LostFound.findById(req.params.id).select('+verify');
  if (!item || item.type !== 'found') throw new ApiError(404, 'Item not found');
  if (same(item.owner, req.user._id)) throw new ApiError(400, 'This is your own report');
  if (item.status !== 'open') throw new ApiError(409, 'This item is no longer available');

  const { whatLost, whereLost, lostAt, details, extra } = req.body;
  let claim;
  try {
    // claimant always comes from the session, never from the request body
    claim = await LostFoundClaim.create({ item: item._id, claimant: req.user._id, whatLost, whereLost, lostAt, details, extra: extra ?? '' });
  } catch (err) {
    if (err.code === 11000) throw new ApiError(409, 'You have already sent a claim for this item');
    throw err;
  }

  // The score is computed here on the server. A score is never accepted from the browser.
  const verdict = await evaluate(item, claim);
  const match = verdict.score >= threshold(); // undefined >= 70 is false
  const status = match ? 'potential_match' : 'under_review';
  await LostFoundClaim.updateOne({ _id: claim._id }, { $set: { ...verdict, status } });

  if (match) notifyMatch(item, req.user, verdict.score).catch((e) => console.error('Match notification failed:', e.message));

  res.status(201).json({ claim: { id: String(claim._id), state: stateOf({ status }) } });
}

// The claimant's own status. Deliberately returns no score.
export async function myClaim(req, res) {
  const c = await LostFoundClaim.findOne({ item: req.params.id, claimant: req.user._id }).select('status').lean();
  res.json({ claim: c ? { id: String(c._id), state: stateOf(c) } : null });
}

// Only the finder can read the claims on their item.
export async function ownerClaims(req, res) {
  const item = await LostFound.findOne({ _id: req.params.id, owner: req.user._id, type: 'found' }).select('_id').lean();
  if (!item) throw new ApiError(404, 'Report not found');

  const [docs, convs] = await Promise.all([
    LostFoundClaim.find({ item: item._id }).sort({ score: -1, createdAt: -1 }).populate('claimant', 'name avatar').lean(),
    // existing chats about this item, so the card can say "Open conversation" instead of starting a second one
    Conversation.find({ refType: 'lostfound', refId: item._id, participants: req.user._id, lastMessageAt: { $exists: true } })
      .select('participants').lean(),
  ]);
  const chatWith = new Map();
  convs.forEach((cv) => {
    const other = cv.participants.find((p) => !same(p, req.user._id));
    if (other) chatWith.set(String(other), String(cv._id));
  });

  res.json({
    items: docs.map((c) => ({
      id: String(c._id), claimant: c.claimant?.name || 'Former user',
      claimantAvatar: c.claimant?.avatar?.url || '',          // empty until Phase 3 adds avatars
      canContact: Boolean(c.claimant),
      conversationId: c.claimant ? chatWith.get(String(c.claimant._id)) || null : null,
      whatLost: c.whatLost, whereLost: c.whereLost, lostAt: c.lostAt, details: c.details, extra: c.extra,
      score: c.score ?? null, explanation: c.explanation || '', status: c.status, aiStatus: c.aiStatus,
      photoShared: c.photoShared, at: c.createdAt,
    })),
  });
}

// The finder chooses who may see the private photo.
export async function sharePhoto(req, res) {
  const { share } = req.body;
  const item = await LostFound.findOne({ _id: req.params.id, owner: req.user._id, type: 'found' }).select('photo');
  const claim = item && (await LostFoundClaim.findOne({ _id: req.params.claimId, item: item._id }).lean());
  if (!item || !claim) throw new ApiError(404, 'Claim not found');
  if (!item.photo?.url) throw new ApiError(400, 'This report has no photo');

  await LostFound.updateOne({ _id: item._id }, share ? { $addToSet: { photoSharedWith: claim.claimant } } : { $pull: { photoSharedWith: claim.claimant } });
  await LostFoundClaim.updateOne({ _id: claim._id }, { photoShared: share });
  if (share) {
    pushNotification(claim.claimant, {
      type: 'lf_photo', title: 'The finder shared a photo with you',
      text: 'Open the listing to see the photo of the found item.', link: `/lost-and-found?item=${item._id}`,
    });
  }
  res.json({ shared: share });
}