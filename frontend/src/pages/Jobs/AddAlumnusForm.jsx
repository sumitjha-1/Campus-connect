import { useEffect, useState } from 'react';
import { X, Linkedin, ShieldCheck } from 'lucide-react';

export default function AddAlumnusForm({ onClose, onSubmit }) {
  const [f, setF] = useState({ name: '', company: '', role: '', batch: '', branch: '', linkedin: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k, v) => { setF(s => ({ ...s, [k]: v })); setErr(''); };
  const finder = `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`${f.name} ${f.company} Gautam Buddha University`.trim())}`;

  useEffect(() => {
    const k = e => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    const o = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = o; };
  }, [onClose]);

  const submit = async e => {
    e.preventDefault();
    if (busy) return;
    if (f.name.trim().length < 2 || !f.company.trim()) return setErr('Add the full name and the company.');
    if (!f.linkedin.trim().startsWith('https://')) return setErr('Paste their LinkedIn profile link. It must start with https://');
    setBusy(true); setErr('');
    try {
      await onSubmit({
        name: f.name.trim(), company: f.company.trim(), role: f.role.trim(), batch: f.batch.trim(), branch: f.branch.trim(), linkedin: f.linkedin.trim(),
      });
    } catch (e2) {
      setErr(Object.values(e2.fields || {})[0] || e2.message);
      setBusy(false);
    }
  };

  return (
    <div className="jb-ov" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <form className="jb-form" onSubmit={submit} noValidate role="dialog" aria-modal="true" aria-label="Add an alumnus">
        <header><div><h3>Add a GBU alumnus</h3><p>Yourself or a senior you know. An admin checks it first.</p></div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button></header>
        <div className="jb-fb">
          <div className="jb-two">
            <label>Full name<input value={f.name} onChange={e => set('name', e.target.value)} maxLength={80} autoFocus /></label>
            <label>Company<input value={f.company} onChange={e => set('company', e.target.value)} maxLength={80} /></label>
          </div>
          <div className="jb-two">
            <label>Role <small>Optional</small><input value={f.role} onChange={e => set('role', e.target.value)} placeholder="e.g. Software Engineer" maxLength={80} /></label>
            <label>Batch <small>Optional</small><input value={f.batch} onChange={e => set('batch', e.target.value)} placeholder="e.g. 2021" maxLength={20} /></label>
          </div>
          <label>Branch <small>Optional</small><input value={f.branch} onChange={e => set('branch', e.target.value)} placeholder="e.g. B.Tech CSE" maxLength={60} /></label>
          <label>LinkedIn profile link
            <input value={f.linkedin} onChange={e => set('linkedin', e.target.value)} placeholder="https://www.linkedin.com/in/…" />
          </label>
          <a className="jb-li" href={finder} target="_blank" rel="noopener noreferrer"><Linkedin size={14} />Find them on LinkedIn first</a>
          <p className="jb-hint"><ShieldCheck size={13} /> Add only people whose LinkedIn profile is public and shows GBU. Anyone can ask an admin to remove their entry.</p>
          {err && <p className="jb-err">{err}</p>}
        </div>
        <footer><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Submitting…' : 'Submit for review'}</button></footer>
      </form>
    </div>
  );
}