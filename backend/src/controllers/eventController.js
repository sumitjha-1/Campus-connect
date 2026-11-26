import Event from '../models/Event.js';

export async function list(req, res) {
  const kind = req.query.kind === 'notice' ? 'notice' : 'event';
  const docs = await Event.find({ kind }).sort({ dateValue: -1 }).limit(500).lean();
  res.set('Cache-Control', 'public, max-age=60');
  res.json({ items: docs.map((d) => ({ date: d.date, title: d.title, href: d.href, org: d.org })) });
}