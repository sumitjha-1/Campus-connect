import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Loader2, Check, X, ExternalLink } from 'lucide-react';
import PageShell from '../../components/PageShell/PageShell';
import { api } from '../../services/api';
import { Alert } from '../Auth/parts';

const blank = { title: '', company: '', loc: '', kind: 'internship', src: 'LinkedIn', pay: '', skills: '', applyUrl: '', notify: true };
const hostOf = (u) => { try { return new URL(u).hostname; } catch { return ''; } };

function Decide({ onApprove, onReject }) {
  return (
    <div className="ad-btns">
      <button type="button" className="btn btn-ghost ad-no" onClick={onReject}><X size={15} />Reject</button>
      <button type="button" className="btn btn-primary" onClick={onApprove}><Check size={15} />Approve</button>
    </div>
  );
}

export default function JobsAdmin() {
  const [f, setF] = useState(blank);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [jobs, pj, people, pp] = await Promise.all([api('/jobs'), api('/jobs/pending'), api('/alumni'), api('/alumni/pending')]);
      setData({ jobs: jobs.items.filter((j) => j.status === 'approved'), pendingJobs: pj.items, people: people.items.filter((a) => a.status === 'approved'), pendingPeople: pp.items });
    } catch (err) {
      setError(err.message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const act = async (base, id, action) => {
    let reason;
    if (action === 'reject') {
      reason = window.prompt('Reason for rejecting (optional). The person will see it.', '');
      if (reason === null) return;
    }
    setError(''); setOk('');
    try {
      await api(`${base}/${id}/${action}`, { method: 'POST', body: action === 'reject' ? { reason } : undefined });
      setOk(action === 'approve' ? 'Approved. The person has been emailed.' : 'Rejected. The person has been emailed.');
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const del = async (base, id, label) => {
    if (!window.confirm(`Delete ${label}?`)) return;
    setError(''); setOk('');
    try {
      await api(`${base}/${id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const set = (k) => (e) => {
    setF((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
    setErrs((x) => ({ ...x, [k]: '' }));
  };

  const add = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError(''); setOk(''); setErrs({});
    try {
      await api('/jobs', {
        method: 'POST',
        body: { ...f, title: f.title.trim(), company: f.company.trim(), loc: f.loc.trim(), pay: f.pay.trim(), applyUrl: f.applyUrl.trim() },
      });
      setF({ ...blank, kind: f.kind, src: f.src, notify: f.notify });
      setOk(f.notify ? 'Opening added. Students are being emailed.' : 'Opening added.');
      await load();
    } catch (err) {
      setErrs(err.fields);
      setError(Object.keys(err.fields).length ? '' : err.message);
    } finally {
      setBusy(false);
    }
  };

  const field = (k, label, props = {}) => (
    <label className="au-f">
      <span>{label}</span>
      <span className={`au-box ${errs[k] ? 'bad' : ''}`}><input className="au-in" value={f[k]} onChange={set(k)} {...props} /></span>
      {errs[k] && <small className="au-e">{errs[k]}</small>}
    </label>
  );

  return (
    <PageShell>
      <section className="ad">
        <div className="ad-head">
          <div>
            <h1>Jobs &amp; alumni</h1>
            <p className="au-sub">Review what students submit, and add openings yourself.</p>
          </div>
          <Link className="btn btn-ghost" to="/admin"><ArrowLeft size={15} />Student verification</Link>
        </div>

        <Alert>{error}</Alert>
        <Alert kind="ok">{ok}</Alert>
        {!data && !error && <p className="ad-load"><Loader2 className="spin" size={18} />Loading…</p>}

        {data && (<>
          <h2 className="ad-sub">Jobs waiting for review ({data.pendingJobs.length})</h2>
          <p className="ad-muted">Check the link carefully before you approve. Open it in a new tab and make sure it is a real job page.</p>
          <div className="ad-list">
            {data.pendingJobs.length === 0 && <p className="ad-muted">Nothing waiting.</p>}
            {data.pendingJobs.map((j) => (
              <div className="ad-card" key={j.id}>
                <div className="ad-who">
                  <b>{j.title} · {j.company}</b>
                  <small>{j.loc} · {j.kind === 'job' ? 'Job' : 'Internship'} · {j.src} · {j.pay || 'pay not stated'}</small>
                  <small>Skills: {j.skills.join(', ') || 'none'}</small>
                  <small>Submitted by {j.poster?.name || 'a former user'}{j.poster?.email ? ` (${j.poster.email})` : ''}</small>
                  <a href={j.applyUrl} target="_blank" rel="noopener noreferrer nofollow">Open {hostOf(j.applyUrl)} <ExternalLink size={12} /></a>
                </div>
                <Decide onApprove={() => act('/jobs', j.id, 'approve')} onReject={() => act('/jobs', j.id, 'reject')} />
              </div>
            ))}
          </div>

          <h2 className="ad-sub">Alumni waiting for review ({data.pendingPeople.length})</h2>
          <div className="ad-list">
            {data.pendingPeople.length === 0 && <p className="ad-muted">Nothing waiting.</p>}
            {data.pendingPeople.map((a) => (
              <div className="ad-card" key={a.id}>
                <div className="ad-who">
                  <b>{a.name} · {a.company}</b>
                  <small>{a.role} · Batch {a.batch} · {a.branch}</small>
                  <small>Added by {a.addedBy?.name || 'a former user'}{a.addedBy?.email ? ` (${a.addedBy.email})` : ''}</small>
                  <a href={a.linkedin} target="_blank" rel="noopener noreferrer nofollow">Open LinkedIn profile <ExternalLink size={12} /></a>
                </div>
                <Decide onApprove={() => act('/alumni', a.id, 'approve')} onReject={() => act('/alumni', a.id, 'reject')} />
              </div>
            ))}
          </div>

          <h2 className="ad-sub">Add an opening yourself</h2>
          <form className="ad-form" onSubmit={add} noValidate>
            <div className="ad-two">
              {field('title', 'Title', { placeholder: 'Web Development Intern', maxLength: 120 })}
              {field('company', 'Company', { placeholder: 'Paytm', maxLength: 80 })}
            </div>
            <div className="ad-two">
              {field('loc', 'Location', { placeholder: 'Noida or Remote', maxLength: 80 })}
              {field('pay', 'Pay (optional)', { placeholder: '₹15,000 / month', maxLength: 60 })}
            </div>
            <div className="ad-two">
              <label className="au-f"><span>Type</span>
                <select className="au-in" value={f.kind} onChange={set('kind')}><option value="internship">Internship</option><option value="job">Full-time job</option></select>
              </label>
              <label className="au-f"><span>Source</span>
                <select className="au-in" value={f.src} onChange={set('src')}><option>LinkedIn</option><option>Internshala</option><option>Other</option></select>
              </label>
            </div>
            {field('skills', 'Skills (comma separated)', { placeholder: 'react, javascript, git' })}
            {field('applyUrl', 'Apply link (optional, https://)', { placeholder: 'https://…' })}
            <label className="au-toggle">
              <input type="checkbox" checked={f.notify} onChange={set('notify')} />
              <span><b>Email all students about this opening</b><small>Students who turned off new-post emails are skipped.</small></span>
            </label>
            <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? <Loader2 className="spin" size={16} /> : <Plus size={16} />}Add opening</button>
          </form>

          <h2 className="ad-sub">Live openings ({data.jobs.length})</h2>
          <div className="ad-list">
            {data.jobs.length === 0 && <p className="ad-muted">No openings yet.</p>}
            {data.jobs.map((j) => (
              <div className="ad-row" key={j.id}>
                <span className="ad-who"><b>{j.title}</b><small>{j.company} · {j.loc} · {j.kind === 'job' ? 'Job' : 'Internship'} · {j.src}{j.postedBy ? ` · shared by ${j.postedBy}` : ''}</small></span>
                <button type="button" className="btn btn-ghost ad-no" onClick={() => del('/jobs', j.id, `"${j.title}" at ${j.company}`)}><Trash2 size={15} />Delete</button>
              </div>
            ))}
          </div>

          <h2 className="ad-sub">Alumni directory ({data.people.length})</h2>
          <p className="ad-muted">Use Delete if someone asks to be removed.</p>
          <div className="ad-list">
            {data.people.length === 0 && <p className="ad-muted">No alumni yet.</p>}
            {data.people.map((a) => (
              <div className="ad-row" key={a.id}>
                <span className="ad-who"><b>{a.name}</b><small>{a.role} at {a.company} · Batch {a.batch}</small></span>
                <button type="button" className="btn btn-ghost ad-no" onClick={() => del('/alumni', a.id, a.name)}><Trash2 size={15} />Delete</button>
              </div>
            ))}
          </div>
        </>)}
      </section>
    </PageShell>
  );
}