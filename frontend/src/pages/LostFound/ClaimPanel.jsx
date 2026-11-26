import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CircleCheck, Hourglass, Sparkles, Send, MessageSquare } from 'lucide-react';
import Avatar from '../../components/Avatar/Avatar';
import { api } from '../../services/api';
import { localInput, whenFull } from './utils';

// What a claimant may see. No percentage, ever.
const STATE = {
  possible_match: { Icon: Sparkles, title: 'Possible match', text: 'Your description looks like a possible match. Message the finder to talk about it.' },
  under_review: { Icon: Hourglass, title: 'Under review', text: 'The finder will review your description. Keep an eye on your inbox.' },
};

// Claimant side: claim form, then status, then the existing chat.
export default function ClaimPanel({ item, onClose }) {
  const [claim, setClaim] = useState(undefined); // undefined = loading, null = no claim yet
  const [f, setF] = useState({ whatLost: '', whereLost: '', lostAt: localInput(), details: '', extra: '' });
  const [msg, setMsg] = useState('');
  const [convId, setConvId] = useState('');
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState('');
  const set = (k, v) => { setF(s => ({ ...s, [k]: v })); setFail(''); };

  useEffect(() => {
    let off = false;
    api(`/lost-found/${item.id}/claims/mine`).then(d => !off && setClaim(d.claim)).catch(() => !off && setClaim(null));
    return () => { off = true; };
  }, [item.id]);

  const submit = async e => {
    e.preventDefault();
    if (busy) return;
    if (!f.whatLost.trim() || !f.whereLost.trim() || !f.details.trim() || !f.lostAt) return setFail('Fill in what you lost, where, when, and at least one identifying detail.');
    setBusy(true); setFail('');
    try {
      const d = await api(`/lost-found/${item.id}/claims`, {
        method: 'POST',
        body: { whatLost: f.whatLost, whereLost: f.whereLost, lostAt: new Date(f.lostAt).toISOString(), details: f.details, extra: f.extra },
      });
      setClaim(d.claim);
    } catch (err) {
      setFail(Object.values(err.fields || {})[0] || err.message);
    } finally {
      setBusy(false);
    }
  };

  const send = async e => {
    e.preventDefault();
    const text = msg.trim();
    if (!text || busy) return;
    setBusy(true); setFail('');
    try {
      const d = await api('/conversations', { method: 'POST', body: { refType: 'lostfound', refId: item.id, text } });
      setConvId(d.conversation.id); setMsg('');
    } catch (err) {
      setFail(err.fields?.text || err.message);
    } finally {
      setBusy(false);
    }
  };

  if (claim === undefined) return <p className="lf-hint">Loading…</p>;

  if (claim) {
    const s = STATE[claim.state] || STATE.under_review;
    return (
      <div className="lf-claim">
        <div className="lf-state"><s.Icon size={18} /><span><b>{s.title}</b><small>{s.text}</small></span></div>
        {convId ? (
          <div className="lf-ok"><CircleCheck size={18} />Message sent. Continue in <Link to={`/inbox?c=${convId}`} onClick={onClose}>your inbox</Link>.</div>
        ) : (
          <form className="lf-send" onSubmit={send}>
            <label className="lf-fl">Message the finder
              <textarea className="lf-in" rows={3} maxLength={1000} value={msg} onChange={e => setMsg(e.target.value)} placeholder="Say hello and agree where to meet…" />
            </label>
            {fail && <span className="lf-err" role="alert">{fail}</span>}
            <button type="submit" className="btn btn-primary" disabled={!msg.trim() || busy}><Send size={15} />{busy ? 'Sending…' : 'Send message'}</button>
          </form>
        )}
        <small className="lf-hint">The finder's photo is private. They may choose to share it with you.</small>
      </div>
    );
  }

  return (
    <form className="lf-send lf-claim" onSubmit={submit} noValidate>
      <b>Is this yours? Describe it.</b>
      <small className="lf-hint">The finder keeps the identifying details private. Describe your item from memory. You can send one claim per item.</small>
      <label className="lf-fl">What exactly did you lose?
        <input className="lf-in" maxLength={100} value={f.whatLost} onChange={e => set('whatLost', e.target.value)} /></label>
      <div className="lf-two">
        <label className="lf-fl">Where did you lose it?
          <input className="lf-in" maxLength={150} value={f.whereLost} onChange={e => set('whereLost', e.target.value)} /></label>
        <label className="lf-fl">When?
          <input className="lf-in" type="datetime-local" max={localInput()} value={f.lostAt} onChange={e => set('lostAt', e.target.value)} /></label>
      </div>
      <label className="lf-fl">Unique details
        <textarea className="lf-in" rows={3} maxLength={500} value={f.details} onChange={e => set('details', e.target.value)} placeholder="Marks, contents, stickers, names, anything only the owner knows" /></label>
      <label className="lf-fl">Anything else that proves it is yours <small className="lf-hint">Optional</small>
        <textarea className="lf-in" rows={2} maxLength={500} value={f.extra} onChange={e => set('extra', e.target.value)} /></label>
      {fail && <span className="lf-err" role="alert">{fail}</span>}
      <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Checking your claim…' : 'Send claim'}</button>
    </form>
  );
}

// One claim, as the finder sees it.
function OwnerClaim({ c, item, onShare, onClose }) {
  const navigate = useNavigate();
  const first = c.claimant.split(' ')[0];
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(`Hi ${first}, I'm the finder of the item you claimed. I read your description. Could you tell me a little more so we can confirm it is yours?`);
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState('');
  const lock = useRef(false); // a ref blocks a fast double-click even before React re-renders

  const go = (id) => { navigate(`/inbox?c=${id}`); onClose?.(); };

  // Contacting someone never changes the claim or the item. It only opens (or creates) the chat.
  const contact = async (e) => {
    e.preventDefault();
    const t = text.trim();
    if (!t || lock.current) return;
    lock.current = true; setBusy(true); setFail('');
    try {
      const d = await api('/conversations', { method: 'POST', body: { refType: 'lostfound', refId: item.id, claimId: c.id, text: t } });
      go(d.conversation.id);
    } catch (err) {
      setFail(err.fields?.text || err.message || 'Could not start the conversation. Please try again.');
      lock.current = false; setBusy(false);
    }
  };

  return (
    <article className={`lf-cl ${c.status}`}>
      <header>
        <span className="lf-who">
          <Avatar name={c.claimant} src={c.claimantAvatar} />
          <span><b>{c.claimant}</b><small>Claimed {whenFull(c.at)}</small></span>
        </span>
        <em>{c.status === 'potential_match' ? `Possible match · ${c.score}%` : c.aiStatus === 'scored' ? `Under review · ${c.score}%` : 'Under review · not scored'}</em>
      </header>
      <p><b>Lost:</b> {c.whatLost}</p>
      <p><b>Where / when:</b> {c.whereLost}, {whenFull(c.lostAt)}</p>
      <p><b>Details:</b> {c.details}</p>
      {c.extra && <p><b>Other:</b> {c.extra}</p>}
      {c.explanation && <p className="lf-hint">AI note: {c.explanation}</p>}

      {item.photo && (
        <button type="button" className="btn btn-ghost" onClick={() => onShare(c, !c.photoShared)}>
          {c.photoShared ? 'Stop sharing my photo' : 'Share my photo with this person'}
        </button>
      )}

      {c.canContact && (c.conversationId ? (
        <button type="button" className="btn btn-primary" onClick={() => go(c.conversationId)}><MessageSquare size={15} />Open conversation</button>
      ) : open ? (
        <form className="lf-cc" onSubmit={contact}>
          <textarea className="lf-in" rows={3} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} aria-label={`Message ${first}`} />
          <small className="lf-hint">Ask them to describe the item. Do not reveal its private details yourself.</small>
          {fail && <span className="lf-err" role="alert">{fail}</span>}
          <div className="lf-btns">
            <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => { setOpen(false); setFail(''); }}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={!text.trim() || busy}>{busy ? 'Starting chat…' : 'Send and open chat'}</button>
          </div>
        </form>
      ) : (
        <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}><MessageSquare size={15} />Contact claimant</button>
      ))}
    </article>
  );
}

// Finder side: every claim on their item, best match first.
export function OwnerClaims({ item, onClose }) {
  const [list, setList] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    let off = false;
    api(`/lost-found/${item.id}/claims`).then(d => !off && setList(d.items)).catch(e => !off && setErr(e.message));
    return () => { off = true; };
  }, [item.id]);

  const share = async (c, on) => {
    try {
      await api(`/lost-found/${item.id}/claims/${c.id}/photo`, { method: 'POST', body: { share: on } });
      setList(v => v.map(x => (x.id === c.id ? { ...x, photoShared: on } : x)));
    } catch (e) { setErr(e.message); }
  };

  if (err) return <span className="lf-err" role="alert">{err}</span>;
  if (!list) return <p className="lf-hint">Loading claims…</p>;

  return (
    <section className="lf-claims">
      <h3>Claims ({list.length})</h3>
      {!list.length && <p className="lf-hint">No one has claimed this yet.</p>}
      {list.map(c => <OwnerClaim key={c.id} c={c} item={item} onShare={share} onClose={onClose} />)}
      <small className="lf-hint">The score is only an AI estimate, not proof of ownership. Talk to the person and judge for yourself. Share the photo only once you are convinced, and mark the item returned only after a real handover.</small>
    </section>
  );
}