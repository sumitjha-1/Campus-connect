import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, MapPin, Clock, CircleCheck, Send, ShieldCheck } from 'lucide-react';
import { catOf } from '../../data/marketData';
import { api } from '../../services/api';
import { placeOf, ago, money } from './utils';

export default function MarketDetail({ item, onClose, onSold, onDelete }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState('');
  const [convId, setConvId] = useState('');
  const c = catOf(item.cat);
  const sold = item.status === 'sold', want = item.type === 'want', free = !want && item.price === 0;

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
    setBusy(true); setFail('');
    try {
      const d = await api('/conversations', { method: 'POST', body: { refType: 'market', refId: item.id, text: m } });
      setConvId(d.conversation.id); setText('');
    } catch (err) {
      setFail(err.fields?.text || err.message);
    } finally {
      setBusy(false);
    }
  };

  const off = p => Math.round(item.price * p / 10) * 10;
  const chips = want ? ['I have this. Interested?', 'What condition do you need?']
    : ['Is it still available?', ...(item.negotiable && item.price > 0 ? [`Can you do ${money(off(0.9))}?`] : []), 'Where can we meet?'];

  return (
    <div className="mk-ov" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <article className="mk-dt" role="dialog" aria-modal="true" aria-label={item.title} style={{ '--c': `var(--${c.color})` }}>
        <button type="button" className="mk-x" onClick={onClose} aria-label="Close"><X size={18} /></button>

        <div className="mk-dt-img">
          {item.photo ? <img src={item.photo} alt={item.title} /> : <div className="mk-ph big"><c.Icon size={64} /></div>}
          <span className={`mk-kind ${sold ? 'sold' : want ? 'want' : free ? 'free' : ''}`}>{sold ? (want ? 'Fulfilled' : 'Sold') : want ? 'Wanted' : free ? 'Free' : 'For sale'}</span>
        </div>

        <div className="mk-dt-b">
          <div className="mk-dt-top">
            <h2>{item.title}</h2>
            <b>{want ? `Up to ${money(item.price)}` : money(item.price)}</b>
          </div>

          <div className="mk-dt-chips">
            <span className="t"><c.Icon size={13} />{c.label}</span>
            {item.cond && <span>{item.cond}</span>}
            {item.negotiable && item.price > 0 && <span>Negotiable</span>}
            <span><MapPin size={13} />{placeOf(item.place)?.name}</span>
            <span><Clock size={13} />{ago(item.at)}</span>
          </div>

          <p className="mk-desc">{item.desc}</p>

          <div className="mk-seller">
            <span className="avatar">{item.seller.name[0]}</span>
            <span><b>{item.seller.name}</b><small>{item.seller.course || 'GBU student'}</small></span>
            <em><ShieldCheck size={14} />Verified</em>
          </div>

          {sold ? (
            <div className="mk-ok"><CircleCheck size={18} />{want ? 'This request has been fulfilled.' : 'This item has been sold.'}</div>
          ) : item.mine ? (
            <div className="mk-own">
              <p>This is your listing. {item.contact && <>People can reach you at <b>{item.contact}</b>.</>}</p>
              <div className="mk-btns">
                <button type="button" className="btn btn-primary" onClick={() => onSold(item.id)}>{want ? 'Mark as bought' : 'Mark as sold'}</button>
                <button type="button" className="btn btn-ghost" onClick={() => onDelete(item.id)}>Delete</button>
              </div>
            </div>
          ) : convId ? (
            <div className="mk-ok"><CircleCheck size={18} />Message sent. Continue the conversation in <Link to={`/inbox?c=${convId}`} onClick={onClose}>your inbox</Link>.</div>
          ) : (
            <div className="mk-chat">
              <div className="mk-qk">{chips.map(q => <button type="button" key={q} onClick={() => setText(q)}>{q}</button>)}</div>
              <form className="mk-cf" onSubmit={send}>
                <input value={text} maxLength={1000} onChange={e => setText(e.target.value)} placeholder={`Message ${item.seller.name.split(' ')[0]}…`} aria-label="Message" />
                <button type="submit" disabled={!text.trim() || busy} aria-label="Send"><Send size={15} /></button>
              </form>
              {fail && <span className="mk-e" role="alert">{fail}</span>}
              <small className="mk-hintx">Only you and the {want ? 'buyer' : 'seller'} can read this chat. Meet in a public campus spot and check the item before paying.</small>
            </div>
          )}
        </div>
      </article>
    </div>
  );
}