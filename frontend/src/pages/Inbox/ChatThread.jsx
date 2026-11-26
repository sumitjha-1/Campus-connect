import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { Send, ArrowLeft, Loader2 } from 'lucide-react';
import { api } from '../../services/api';
import { Alert } from '../Auth/parts';

const clock = (iso) => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
const day = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

export default function ChatThread({ id, onBack, onActivity }) {
  const [head, setHead] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const last = useRef(null);
  const box = useRef(null);
  const activity = useRef(onActivity);
  activity.current = onActivity;

  const pull = useCallback(async (first) => {
    const q = !first && last.current ? `?after=${encodeURIComponent(last.current)}` : '';
    const d = await api(`/conversations/${id}/messages${q}`);
    if (first) setHead({ other: d.other, itemTitle: d.conversation.itemTitle });
    if (d.messages.length) {
      last.current = d.messages[d.messages.length - 1].at;
      setMsgs((prev) => {
        const seen = new Set(prev.map((m) => m.id));
        return [...prev, ...d.messages.filter((m) => !seen.has(m.id))];
      });
    }
    if (first || d.messages.length) activity.current?.();
  }, [id]);

  useEffect(() => {
    let off = false;
    setMsgs([]); setHead(null); setError(''); last.current = null;
    pull(true).catch((err) => !off && setError(err.message));
    const t = setInterval(() => { if (document.visibilityState === 'visible') pull(false).catch(() => {}); }, 6000);
    return () => { off = true; clearInterval(t); };
  }, [id, pull]);

  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight }); }, [msgs.length]);

  const send = async (e) => {
    e.preventDefault();
    const t = text.trim();
    if (!t || busy) return;
    setBusy(true);
    setError('');
    try {
      const d = await api(`/conversations/${id}/messages`, { method: 'POST', body: { text: t } });
      setText('');
      setMsgs((prev) => (prev.some((m) => m.id === d.message.id) ? prev : [...prev, d.message]));
    } catch (err) {
      setError(err.fields?.text || err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="ib-th">
      <header>
        {onBack && <button type="button" className="icon-btn ib-back" onClick={onBack} aria-label="Back to messages"><ArrowLeft size={18} /></button>}
        <div><b>{head?.other?.name || '…'}</b><small>About: {head?.itemTitle || ''}</small></div>
      </header>
      <div className="ib-msgs" ref={box} aria-live="polite">
        {!head && !error && <p className="ad-load"><Loader2 className="spin" size={16} />Loading…</p>}
        {msgs.map((m, i) => (
          <Fragment key={m.id}>
            {(i === 0 || day(m.at) !== day(msgs[i - 1].at)) && <p className="ib-day">{day(m.at)}</p>}
            <p className={`ib-msg ${m.mine ? 'me' : ''}`}>{m.text}<small>{clock(m.at)}</small></p>
          </Fragment>
        ))}
      </div>
      <Alert>{error}</Alert>
      <form className="ib-send" onSubmit={send}>
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder="Write a message…" aria-label="Message" />
        <button type="submit" disabled={!text.trim() || busy} aria-label="Send"><Send size={16} /></button>
      </form>
      <small className="ib-hint">Meet in a public campus spot. Never share passwords or one-time codes.</small>
    </section>
  );
}