import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MessagesSquare, Loader2 } from 'lucide-react';
import PageShell from '../../components/PageShell/PageShell';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext/AuthContext';
import { ago } from '../LostFound/utils';
import { Alert } from '../Auth/parts';
import ChatThread from './ChatThread';

export default function Inbox() {
  const { refreshUnread } = useAuth();
  const [params, setParams] = useSearchParams();
  const active = params.get('c');
  const [items, setItems] = useState(null);
  const [notes, setNotes] = useState([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [d, n] = await Promise.all([api('/conversations'), api('/notifications')]);
      setItems(d.items);
      setNotes(n.items);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(() => document.visibilityState === 'visible' && load(), 30_000);
    return () => clearInterval(t);
  }, [load]);

  const activity = useCallback(() => { load(); refreshUnread(); }, [load, refreshUnread]);

  const read = (n) => {
    if (n.read) return;
    api(`/notifications/${n.id}/read`, { method: 'POST' })
      .then(() => { setNotes((v) => v.map((x) => (x.id === n.id ? { ...x, read: true } : x))); refreshUnread(); })
      .catch(() => {});
  };

  return (
    <PageShell>
      <section className="ib-page">
        <h1>Messages</h1>
        <Alert>{error}</Alert>
        <div className={`ib ${active ? 'has' : ''}`}>
          <aside className="ib-list" aria-label="Conversations">
            {!items && !error && <p className="ad-load"><Loader2 className="spin" size={16} />Loading…</p>}
            {notes.length > 0 && (
              <div className="ib-notes" aria-label="Notifications">
                {notes.slice(0, 10).map((n) => (
                  <Link key={n.id} to={n.link} className={`ib-note ${n.read ? '' : 'new'}`} onClick={() => read(n)}>
                    <b>{n.title}</b><small>{n.text}</small><small>{ago(n.at)}</small>
                  </Link>
                ))}
              </div>
            )}
            {items?.length === 0 && notes.length === 0 && (
              <div className="ib-none"><MessagesSquare size={28} /><b>No messages yet</b><span>Open a lost or found report and tap “Contact owner” to start.</span></div>
            )}
            {items?.map((c) => (
              <button type="button" key={c.id} className={`ib-item ${c.id === active ? 'on' : ''} ${c.unread ? 'new' : ''}`} onClick={() => setParams({ c: c.id })}>
                <span className="avatar">{c.other.name[0]}</span>
                <span className="ib-txt">
                  <b>{c.other.name}</b>
                  <small className="ib-about">{c.itemTitle}</small>
                  <small>{c.lastText}</small>
                </span>
                <span className="ib-meta">{ago(c.lastMessageAt)}{c.unread && <i aria-label="Unread" />}</span>
              </button>
            ))}
          </aside>
          {active ? <ChatThread key={active} id={active} onBack={() => setParams({})} onActivity={activity} />
            : <div className="ib-none big"><MessagesSquare size={34} /><b>Select a conversation</b><span>Your messages about lost and found reports appear here.</span></div>}
        </div>
      </section>
    </PageShell>
  );
}