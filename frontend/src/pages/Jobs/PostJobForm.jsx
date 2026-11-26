import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

const SOURCES = ['LinkedIn', 'Internshala', 'Other'];

export default function PostJobForm({ onClose, onSubmit }) {
  const [f, setF] = useState({ title: '', company: '', loc: '', kind: 'internship', src: 'LinkedIn', pay: '', skills: '', applyUrl: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k, v) => { setF(s => ({ ...s, [k]: v })); setErr(''); };

  useEffect(() => {
    const k = e => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    const o = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = o; };
  }, [onClose]);

  const submit = async e => {
    e.preventDefault();
    if (busy) return;
    if (!f.title.trim() || !f.company.trim() || !f.loc.trim()) return setErr('Add the title, company and location.');
    if (!f.applyUrl.trim().startsWith('https://')) return setErr('Paste the job link. It must start with https://');
    setBusy(true); setErr('');
    try {
      await onSubmit({
        title: f.title.trim(), company: f.company.trim(), loc: f.loc.trim(), kind: f.kind, src: f.src,
        pay: f.pay.trim(), skills: f.skills, applyUrl: f.applyUrl.trim(),
      });
    } catch (e2) {
      setErr(Object.values(e2.fields || {})[0] || e2.message);
      setBusy(false);
    }
  };

  return (
    <div className="jb-ov" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <form className="jb-form" onSubmit={submit} noValidate role="dialog" aria-modal="true" aria-label="Post a job">
        <header><div><h3>Post a job or internship</h3><p>An admin checks it before other students see it.</p></div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button></header>
        <div className="jb-fb">
          <label>Title<input value={f.title} onChange={e => set('title', e.target.value)} placeholder="e.g. Web Development Intern" maxLength={120} autoFocus /></label>
          <div className="jb-two">
            <label>Company<input value={f.company} onChange={e => set('company', e.target.value)} placeholder="e.g. Paytm" maxLength={80} /></label>
            <label>Location<input value={f.loc} onChange={e => set('loc', e.target.value)} placeholder="Noida or Remote" maxLength={80} /></label>
          </div>
          <div className="jb-kinds" style={{ gridTemplateColumns: 'repeat(2,1fr)' }} role="group" aria-label="Type">
            {[['internship', 'Internship'], ['job', 'Full-time job']].map(([k, l]) => <button type="button" key={k} className={f.kind === k ? 'on' : ''} onClick={() => set('kind', k)}>{l}</button>)}
          </div>
          <div className="jb-kinds" role="group" aria-label="Where did you find it?">
            {SOURCES.map(s => <button type="button" key={s} className={f.src === s ? 'on' : ''} onClick={() => set('src', s)}>{s}</button>)}
          </div>
          <label>Apply link <small>{f.src === 'Other' ? 'Any https:// link' : `Must be a ${f.src} link`}</small>
            <input value={f.applyUrl} onChange={e => set('applyUrl', e.target.value)} placeholder="https://…" /></label>
          <label>Pay <small>Optional</small><input value={f.pay} onChange={e => set('pay', e.target.value)} placeholder="₹15,000 / month" maxLength={60} /></label>
          <label>Skills <small>Separate with commas</small><input value={f.skills} onChange={e => set('skills', e.target.value)} placeholder="React, Node, SQL" /></label>
          {err && <p className="jb-err">{err}</p>}
        </div>
        <footer><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Submitting…' : 'Submit for review'}</button></footer>
      </form>
    </div>
  );
}