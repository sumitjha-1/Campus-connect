import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, X, Clock, Mail, Phone, RefreshCw, SearchX, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import PageShell from '../../components/PageShell/PageShell';
import { api } from '../../services/api';
import { Alert } from '../Auth/parts';

const TABS = [['pending', 'Pending', Clock], ['approved', 'Approved', Check], ['rejected', 'Rejected', X]];
const when = (iso) => (iso ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '');

function Review({ id, onClose, onDone }) {
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState('');
  const [imgBad, setImgBad] = useState(false);

  const load = useCallback(async () => {
    setError('');
    setImgBad(false);
    try {
      const r = await api(`/admin/verifications/${id}`);
      setD(r.verification);
    } catch (err) {
      setError(err.message);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    const o = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = o; };
  }, [onClose]);

  const decide = async (kind) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await api(`/admin/verifications/${id}/${kind}`, { method: 'POST', body: kind === 'reject' ? { reason } : undefined });
      onDone(kind === 'approve' ? 'Student approved. They have been emailed.' : 'Request rejected. The student has been emailed.');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const pending = d?.status === 'pending';

  return (
    <div className="ad-ov" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="ad-md" role="dialog" aria-modal="true" aria-label="Review student ID">
        <header>
          <h2>{d?.user?.name || 'Review'}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </header>
        <div className="ad-body">
          <Alert>{error}</Alert>
          {!d && !error && <p className="ad-load"><Loader2 className="spin" size={18} />Loading…</p>}
          {d && (
            <>
              <dl className="au-dl">
                <div><dt>Email</dt><dd>{d.user?.email}</dd></div>
                <div><dt>Phone</dt><dd>{d.user?.phone}</dd></div>
                <div><dt>Submitted</dt><dd>{when(d.submittedAt)}</dd></div>
                {!pending && <div><dt>Decision</dt><dd>{d.status} on {when(d.reviewedAt)}</dd></div>}
                {d.rejectionReason && <div><dt>Reason</dt><dd>{d.rejectionReason}</dd></div>}
              </dl>

              {pending && d.idUrl && (
                imgBad ? (
                  <p className="ad-img-bad">The image could not be loaded or its link expired. <button type="button" className="au-link" onClick={load}>Load it again</button></p>
                ) : (
                  <a href={d.idUrl} target="_blank" rel="noopener noreferrer" className="ad-img" title="Open full size">
                    <img src={d.idUrl} alt={`GBU ID card submitted by ${d.user?.name}`} onError={() => setImgBad(true)} />
                  </a>
                )
              )}
              {!pending && <p className="ad-muted">The ID image is deleted once a request has been reviewed.</p>}

              {pending && (
                <>
                  <label className="au-f">
                    <span>Reason if you reject <small className="au-h">Optional. The student will see it.</small></span>
                    <textarea className="au-in" rows={2} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="For example: the photo is blurry or the name is not readable" />
                  </label>
                  <div className="ad-act">
                    <button type="button" className="btn btn-ghost ad-no" onClick={() => decide('reject')} disabled={busy}><X size={16} />Reject</button>
                    <button type="button" className="btn btn-primary" onClick={() => decide('approve')} disabled={busy}>
                      {busy ? <Loader2 className="spin" size={16} /> : <Check size={16} />}Approve
                    </button>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Admin() {
  const [tab, setTab] = useState('pending');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [open, setOpen] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await api(`/admin/verifications?status=${tab}&page=${page}`));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [tab, page]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const pick = (k) => { setTab(k); setPage(1); };
  const counts = data?.counts || { pending: 0, approved: 0, rejected: 0 };

  return (
    <PageShell>
      <section className="ad">
        <div className="ad-head">
          <div>
            <h1>Student verification</h1>
            <p className="au-sub">Check each GBU ID card, then approve or reject the student.</p>
          </div>
          <div className="ad-hbtns">
            <Link className="btn btn-ghost" to="/admin/jobs">Jobs &amp; alumni</Link>
            <button type="button" className="btn btn-ghost" onClick={load} disabled={loading}><RefreshCw size={15} />Refresh</button>
          </div>
        </div>

        <div className="ad-tabs" role="tablist">
          {TABS.map(([k, l, I]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => pick(k)}>
              <I size={15} />{l}<span>{counts[k]}</span>
            </button>
          ))}
        </div>

        <Alert>{error}</Alert>
        <Alert kind="ok">{toast}</Alert>

        <div className="ad-list">
          {loading && !data ? <p className="ad-load"><Loader2 className="spin" size={18} />Loading…</p>
            : data?.items.length ? data.items.map((v) => (
              <button type="button" key={v.id} className="ad-row" onClick={() => setOpen(v.id)}>
                <span className="avatar">{(v.user?.name || '?')[0]}</span>
                <span className="ad-who">
                  <b>{v.user?.name || 'Deleted user'}</b>
                  <small><Mail size={12} />{v.user?.email}</small>
                  <small><Phone size={12} />{v.user?.phone}</small>
                </span>
                <span className="ad-when">{tab === 'pending' ? 'Submitted' : 'Reviewed'}<br />{when(tab === 'pending' ? v.submittedAt : v.reviewedAt)}</span>
              </button>
            )) : (
              <div className="empty"><SearchX size={30} /><b>Nothing here</b><span>{tab === 'pending' ? 'No students are waiting for review.' : `No ${tab} requests yet.`}</span></div>
            )}
        </div>

        {data?.pages > 1 && (
          <div className="ad-pager">
            <button type="button" className="btn btn-ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}><ChevronLeft size={15} />Previous</button>
            <span>Page {page} of {data.pages}</span>
            <button type="button" className="btn btn-ghost" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>Next<ChevronRight size={15} /></button>
          </div>
        )}
      </section>

      {open && <Review id={open} onClose={() => setOpen(null)} onDone={(m) => { setOpen(null); setToast(m); load(); }} />}
    </PageShell>
  );
}