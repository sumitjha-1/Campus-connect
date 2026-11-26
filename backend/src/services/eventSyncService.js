import * as cheerio from 'cheerio';
import Event from '../models/Event.js';
import SavedItem from '../models/SavedItem.js';
import User from '../models/User.js';
import { notifyAllStudents, notifyUser } from './notifyService.js';

const BASE = 'https://www.gbu.ac.in';
const SOURCES = [{ kind: 'event', path: '/page/events' }, { kind: 'notice', path: '/page/notices' }];
const DATE = /(\d{2})-(\d{2})-(\d{4})/;
const DAY = 86_400_000;

let running = false;

async function fetchPage(path) {
  const res = await fetch(BASE + path, {
    headers: { 'User-Agent': 'CampusConnectBot/1.0 (+student project)', Accept: 'text/html' },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`GBU returned ${res.status}`);
  return res.text();
}

function parse(html) {
  const $ = cheerio.load(html);
  const seen = new Set();
  const out = [];

  $('tr, li').each((_, el) => {
    const row = $(el);
    const a = row.find('a[href]').first();
    const m = DATE.exec(row.text());
    if (!a.length || !m) return;

    let url;
    try { url = new URL(a.attr('href'), BASE); } catch { return; }
    if (url.origin !== BASE || url.href.length > 250 || seen.has(url.href)) return;

    const title = a.text().replace(/\s+/g, ' ').trim().slice(0, 300);
    if (!title) return;

    const [, dd, mm, yyyy] = m;
    const dateValue = new Date(Date.UTC(Number(yyyy), Number(mm) - 1, Number(dd)));
    if (dateValue.getUTCMonth() !== Number(mm) - 1 || dateValue.getUTCDate() !== Number(dd)) return;

    seen.add(url.href);
    out.push({ href: url.href, title, date: m[0], dateValue, org: row.find('td').eq(3).text().replace(/\s+/g, ' ').trim().slice(0, 200) });
  });
  return out;
}

export async function syncEvents() {
  if (running) return { skipped: true };
  running = true;
  try {
    const hadData = (await Event.estimatedDocumentCount()) > 0;
    const fresh = [];
    const stats = {};

    for (const { kind, path } of SOURCES) {
      try {
        const items = parse(await fetchPage(path));
        stats[kind] = { found: items.length, added: 0 };
        if (!items.length) continue;

        const result = await Event.bulkWrite(
          items.map((i) => ({
            updateOne: {
              filter: { kind, href: i.href, title: i.title },
              update: { $set: { org: i.org }, $setOnInsert: { date: i.date, dateValue: i.dateValue } },
              upsert: true,
            },
          })),
          { ordered: false }
        );
        const added = Object.keys(result.upsertedIds || {}).map((idx) => ({ kind, ...items[Number(idx)] }));
        stats[kind].added = added.length;
        fresh.push(...added);
      } catch (err) {
        stats[kind] = { error: err.message };
        console.error(`Event sync (${kind}) failed:`, err.message);
      }
    }

    const recent = fresh.filter((i) => i.dateValue >= new Date(Date.now() - 14 * DAY));
    if (hadData && recent.length) {
      const shown = recent.slice(0, 5);
      await notifyAllStudents({
        subject: recent.length === 1 ? `New on the GBU website: ${shown[0].title}` : `${recent.length} new events and notices on the GBU website`,
        lines: [
          ...shown.map((i) => `${i.kind === 'event' ? 'Event' : 'Notice'} (${i.date}): ${i.title}`),
          ...(recent.length > 5 ? [`...and ${recent.length - 5} more.`] : []),
        ],
        cta: { label: 'See what is on', path: '/events' },
      });
    }

    console.log('Event sync:', JSON.stringify(stats));
    return stats;
  } finally {
    running = false;
  }
}

export async function sendEventReminders() {
  const tomorrow = new Date(Date.now() + DAY).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' }).replace(/\//g, '-');
  const events = await Event.find({ kind: 'event', date: tomorrow }).lean();
  if (!events.length) return 0;

  const byKey = new Map(events.map((e) => [e.href + e.date, e]));
  const saved = await SavedItem.find({ type: 'event', itemKey: { $in: [...byKey.keys()] } }).lean();

  const perUser = new Map();
  for (const s of saved) {
    const key = String(s.user);
    if (!perUser.has(key)) perUser.set(key, []);
    perUser.get(key).push(byKey.get(s.itemKey));
  }

  const users = await User.find({ _id: { $in: [...perUser.keys()] }, isActive: true }).select('name email').lean();
  await Promise.all(
    users.map((u) => {
      const list = perUser.get(String(u._id));
      return notifyUser(u, list.length === 1 ? `Reminder for tomorrow: ${list[0].title}` : `Reminder: ${list.length} events tomorrow`, [
        'You saved these events, and they happen tomorrow:',
        ...list.map((e) => `${e.title}${e.org ? ` (${e.org})` : ''}`),
      ], { label: 'Open events', path: '/events' }, 'event reminder');
    })
  );
  return users.length;
}