import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, CircleCheck } from 'lucide-react';
import { api } from '../../services/api';

export default function MessageBox({ post, initial, onClose, onSent }) {
  const [text, setText] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [convId, setConvId] = useState('');

  useEffect(() => {
    const k = e => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    const o = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = o; };
  }, [onClose]);

  const send = async e => {
    e.preventDefault();
    const m = text.trim();
    if (!m || busy) return;
    setBusy(true); setErr('');
    try {
      const d = await api('/conversations', { method: 'POST', body: { refType: 'alumni', refId: post.id, text: m } });
      setConvId(d.conversation.id); onSent();
    } catch (e2) {
      setErr(e2.fields?.text || e2.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="jb-ov" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <form className="jb-form" onSubmit={send} noValidate role="dialog" aria-modal="true" aria-label={`Message ${post.name}`}>
        <header>
          <div><h3>Message {post.name.split(' ')[0]}</h3><p>{post.role} at {post.company} · Batch {post.batch}</p></div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </header>
        {convId ? (
          <div className="jb-fb">
            <p className="au-alert ok"><CircleCheck size={16} /><span>Message sent. Continue the conversation in <Link to={`/inbox?c=${convId}`} onClick={onClose}>your inbox</Link>.</span></p>
          </div>
        ) : (<>
          <div className="jb-fb">
            <label>Your message
              <textarea rows={6} maxLength={1000} value={text} onChange={e => setText(e.target.value)} autoFocus />
            </label>
            {err && <p className="jb-err">{err}</p>}
            <small>Only you and {post.name.split(' ')[0]} can read this. Never share passwords or one-time codes.</small>
          </div>
          <footer>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={!text.trim() || busy}>{busy ? 'Sending…' : 'Send message'}</button>
          </footer>
        </>)}
      </form>
    </div>
  );
}