import SavedItem from '../models/SavedItem.js';
import ApiError from '../utils/ApiError.js';

const TYPES = ['lostfound', 'market', 'help', 'event'];
const MAX_SAVED = 500;

const typeOf = (req) => {
  if (!TYPES.includes(req.params.type)) throw new ApiError(404, 'Unknown list');
  return req.params.type;
};

export async function list(req, res) {
  const docs = await SavedItem.find({ user: req.user._id, type: typeOf(req) }).select('itemKey').lean();
  res.json({ keys: docs.map((d) => d.itemKey) });
}

export async function add(req, res) {
  const type = typeOf(req);
  const filter = { user: req.user._id, type, itemKey: req.body.key };
  if (!(await SavedItem.exists(filter)) && (await SavedItem.countDocuments({ user: req.user._id })) >= MAX_SAVED) {
    throw new ApiError(400, 'You have reached the limit of saved items');
  }
  await SavedItem.updateOne(filter, { $setOnInsert: filter }, { upsert: true });
  res.json({ saved: true });
}

export async function remove(req, res) {
  await SavedItem.deleteOne({ user: req.user._id, type: typeOf(req), itemKey: req.body.key });
  res.json({ saved: false });
}