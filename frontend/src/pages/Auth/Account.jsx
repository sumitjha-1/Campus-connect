import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, KeyRound, LogOut, Clock, CircleCheck, ShieldAlert, FileUp, ImagePlus, ShieldCheck, Pencil, Mail, Phone, Camera } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext/AuthContext';
import Avatar from '../../components/Avatar/Avatar';
import { AuthPage, Alert, Submit, Field } from './parts';

const TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX = 5 * 1024 * 1024;

const STATUS = {
  not_submitted: { c: 'amber', Icon: FileUp, title: 'Upload your GBU student ID', text: 'Your email is verified. An admin must approve your student ID before you can use the marketplace, lost and found and the other tools.' },
  pending: { c: 'blue', Icon: Clock, title: 'Waiting for admin approval', text: 'An admin is checking your student ID. We will email you as soon as it is reviewed.' },
  approved: { c: 'green', Icon: CircleCheck, title: 'Your account is approved', text: 'You can use every Campus Connect tool.' },
  rejected: { c: 'rose', Icon: ShieldAlert, title: 'Your ID was not approved', text: 'Please upload a clearer photo of your GBU student ID.' },
};

function IdUpload({ onDone }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!file) { setPreview(''); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const pick = (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    if (!TYPES.includes(f.type)) return setError('Choose a JPG, PNG or WebP image.');
    if (f.size > MAX) return setError('The image is larger than 5 MB.');
    setError('');
    setFile(f);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!file) return setError('Choose a photo of your GBU ID card first.');
    setBusy(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('idCard', file);
      await api('/verification/id-card', { method: 'POST', body: fd });
      await onDone();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="au-form au-upload" onSubmit={submit} noValidate>
      <Alert>{error}</Alert>
      {preview ? (
        <div className="au-prev">
          <img src={preview} alt="Preview of your ID card" />
          <button type="button" className="au-link" onClick={() => setFile(null)}>Choose a different photo</button>
        </div>
      ) : (
        <label className="au-drop">
          <ImagePlus size={24} />
          <b>Choose a photo of your GBU ID card</b>
          <small>JPG, PNG or WebP, up to 5 MB. Make sure the name and photo are readable.</small>
          <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={pick} />
        </label>
      )}
      <p className="au-note"><ShieldCheck size={14} />Only admins can see it, and it is deleted after review.</p>
      <Submit busy={busy}>Submit for review</Submit>
    </form>
  );
}

const YEARS = ['1st year', '2nd year', '3rd year', '4th year', '5th year', 'Alumnus'];

// Counts of the user's own posts, each linking to its page. Only shown to approved users.
function Activity() {
  const [c, setC] = useState(null);
  useEffect(() => {
    let off = false;
    api('/auth/activity').then((d) => !off && setC(d.counts)).catch(() => {});
    return () => { off = true; };
  }, []);
  if (!c) return null;
  const rows = [['Lost & Found', c.lostFound, '/lost-and-found'], ['Marketplace', c.market, '/marketplace'], ['Help posts', c.help, '/campus-assistance'], ['Alumni posts', c.alumni, '/jobs-alumni']];
  return (
    <div className="pf-act" aria-label="Your activity">
      {rows.map(([l, n, to]) => <Link key={l} to={to}><b>{n}</b><small>{l}</small></Link>)}
    </div>
  );
}

function ProfileCard({ user, reload, approved }) {
  const [editing, setEditing] = useState(false);
  const [f, setF] = useState({});
  const [file, setFile] = useState(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [preview, setPreview] = useState('');
  const [errs, setErrs] = useState({});
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false); // blocks double submits

  useEffect(() => {
    if (!file) { setPreview(''); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const start = () => {
    setF({ name: user.name, course: user.course || '', department: user.department || '', year: user.year || '', bio: user.bio || '' });
    setFile(null); setRemovePhoto(false); setErrs({}); setError(''); setOk(''); setEditing(true);
  };
  const set = (k) => (e) => { setF((s) => ({ ...s, [k]: e.target.value })); setErrs((x) => ({ ...x, [k]: '' })); };

  const pick = (e) => {
    const p = e.target.files[0];
    e.target.value = '';
    if (!p) return;
    if (!TYPES.includes(p.type)) return setError('Choose a JPG, PNG or WebP image.');
    if (p.size > MAX) return setError('The image is larger than 5 MB.');
    setError(''); setFile(p); setRemovePhoto(false);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (lock.current) return;
    const v = {};
    if (f.name.trim().length < 2) v.name = 'Enter your full name';
    if (f.bio.length > 200) v.bio = 'Keep your bio under 200 characters';
    setErrs(v);
    if (Object.keys(v).length) return;

    lock.current = true; setBusy(true); setError('');
    try {
      const fd = new FormData();
      ['name', 'course', 'department', 'year', 'bio'].forEach((k) => fd.append(k, f[k].trim()));
      if (file) fd.append('avatar', file);
      else if (removePhoto) fd.append('removeAvatar', 'true');
      await api('/auth/profile', { method: 'PATCH', body: fd });
      await reload(); // refreshes the user in AuthContext, so the navbar and every page update at once
      setOk('Profile updated.'); setEditing(false);
    } catch (err) {
      setErrs(err.fields || {});
      setError(Object.keys(err.fields || {}).length ? '' : err.message);
    } finally {
      lock.current = false; setBusy(false);
    }
  };

  if (editing) {
    const shown = preview || (removePhoto ? '' : user.avatar?.url);
    return (
      <form className="pf pf-edit" onSubmit={submit} noValidate>
        <Alert>{error}</Alert>
        <div className="pf-photo">
          <Avatar name={f.name || user.name} src={shown} size={72} />
          <div>
            <label className="btn btn-ghost pf-pick"><Camera size={15} />{shown ? 'Change photo' : 'Add photo'}
              <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={pick} /></label>
            {(shown || user.avatar?.url) && <button type="button" className="au-link" onClick={() => { setFile(null); setRemovePhoto(true); }}>Remove photo</button>}
            <small className="au-h">JPG, PNG or WebP, up to 5 MB.</small>
          </div>
        </div>
        <Field label="Full name" value={f.name} onChange={set('name')} error={errs.name} maxLength={80} autoComplete="name" />
        <div className="pf-two">
          <Field label="Course" value={f.course} onChange={set('course')} error={errs.course} maxLength={60} placeholder="B.Tech IT" />
          <Field label="Department" value={f.department} onChange={set('department')} error={errs.department} maxLength={60} placeholder="School of ICT" />
        </div>
        <label className="au-f"><span>Year</span>
          <select className="au-in" value={f.year} onChange={set('year')}>
            <option value="">Not set</option>{YEARS.map((y) => <option key={y}>{y}</option>)}
          </select>
        </label>
        <label className="au-f"><span>Bio <small className="au-h">{f.bio.length}/200</small></span>
          <textarea className="au-in" rows={3} maxLength={200} value={f.bio} onChange={set('bio')} placeholder="A line about you, your interests or what you can help with" />
          {errs.bio && <small className="au-e">{errs.bio}</small>}
        </label>
        <div className="au-actions">
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setEditing(false)}>Cancel</button>
          <Submit busy={busy}>{busy ? 'Saving…' : 'Save profile'}</Submit>
        </div>
      </form>
    );
  }

  return (
    <section className="pf">
      <Alert kind="ok">{ok}</Alert>
      <div className="pf-top">
        <Avatar name={user.name} src={user.avatar?.url} size={72} />
        <div className="pf-id">
          <b className="pf-name">{user.name}</b>
          <p>{[user.course, user.department].filter(Boolean).join(' · ') || 'Add your course and department'}</p>
          <div className="pf-chips">
            <span>{user.role === 'admin' ? 'Administrator' : 'Student'}</span>
            {user.year && <span>{user.year}</span>}
          </div>
        </div>
        <button type="button" className="btn btn-ghost" onClick={start}><Pencil size={15} />Edit profile</button>
      </div>
      <p className={`pf-bio ${user.bio ? '' : 'muted'}`}>{user.bio || 'Add a short bio so other students know who you are.'}</p>
      <ul className="pf-contact">
        <li><Mail size={15} />{user.email}</li>
        {user.phone && <li><Phone size={15} />{user.phone}</li>}
      </ul>
      <small className="au-h">Only you can see your email and phone. Other students see your name, photo, course, year and bio.</small>
      {approved && <Activity />}
    </section>
  );
}

export default function Account() {
  const { user, reload, logoutAll } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reason, setReason] = useState('');
  const s = STATUS[user.verificationStatus] || STATUS.not_submitted;
  const approved = user.role === 'admin' || user.verificationStatus === 'approved';
  const canUpload = user.role === 'user' && ['not_submitted', 'rejected'].includes(user.verificationStatus);

  useEffect(() => {
    if (user.verificationStatus !== 'rejected') { setReason(''); return; }
    let off = false;
    api('/verification/me').then((d) => !off && setReason(d.verification?.rejectionReason || '')).catch(() => {});
    return () => { off = true; };
  }, [user.verificationStatus]);

  const run = (fn) => async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try { await fn(); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <AuthPage title={`Hi, ${user.name.split(' ')[0]}`} sub="Your Campus Connect account" wide>
      <Alert>{error}</Alert>
      <div className="au-status" style={{ '--c': `var(--${s.c})` }}>
        <s.Icon size={22} />
        <div>
          <b>{s.title}</b>
          <p>{s.text}</p>
          {reason && <small>Reason from the admin: {reason}</small>}
        </div>
      </div>

      {canUpload && <IdUpload onDone={reload} />}
                  {user.role === 'user' && (
        <label className="au-toggle">
          <input
            type="checkbox"
            checked={user.notifyNewPosts !== false}
            disabled={busy}
            onChange={run(() => api('/auth/preferences', { method: 'PATCH', body: { notifyNewPosts: user.notifyNewPosts === false } }).then(reload))}
          />
          <span><b>Email me about new posts and events</b><small>When a student posts something or GBU publishes a new event or notice, we email you. Security and message emails are not affected.</small></span>
        </label>
      )}
      <ProfileCard user={user} reload={reload} approved={approved} />
      <div className="au-actions">
        {user.role === 'admin' && <Link className="btn btn-primary" to="/admin"><ShieldCheck size={15} />Admin dashboard</Link>}
        <button type="button" className="btn btn-ghost" onClick={run(reload)} disabled={busy}><RefreshCw size={15} />Refresh status</button>
        <Link className="btn btn-ghost" to="/change-password"><KeyRound size={15} />Change password</Link>
        <button type="button" className="btn btn-ghost" onClick={run(logoutAll)} disabled={busy}><LogOut size={15} />Sign out everywhere</button>
      </div>
    </AuthPage>
  );
}