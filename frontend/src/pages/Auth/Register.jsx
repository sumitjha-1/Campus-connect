import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext/AuthContext';
import { AuthPage, Field, Submit, Alert } from './parts';
import { isEmail, isPhone, pwProblem } from './validate';

export default function Register() {
  const { verifyEmail } = useAuth();
  const { state } = useLocation();
  const [step, setStep] = useState(state?.verifyEmail ? 2 : 1);
  const [f, setF] = useState({ name: '', email: state?.verifyEmail || '', phone: '', password: '', confirmPassword: '' });
  const [errs, setErrs] = useState({});
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const set = (k) => (e) => {
    setF((s) => ({ ...s, [k]: e.target.value }));
    setErrs((x) => ({ ...x, [k]: '' }));
  };

  const failure = (err) => {
    const fields = err.fields;
    setErrs(fields);
    setError(Object.keys(fields).length ? '' : err.message);
  };

  const register = async (e) => {
    e.preventDefault();
    if (busy) return;
    const v = {};
    if (f.name.trim().length < 2) v.name = 'Enter your full name';
    if (!isEmail(f.email)) v.email = 'Enter a valid email address';
    if (!isPhone(f.phone)) v.phone = 'Enter a valid phone number';
    const p = pwProblem(f.password);
    if (p) v.password = p;
    if (f.confirmPassword !== f.password) v.confirmPassword = 'Passwords do not match';
    setErrs(v);
    if (Object.keys(v).length) return;

    setBusy(true);
    setError('');
    try {
      const d = await api('/auth/register', {
        method: 'POST',
        body: { ...f, name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim() },
      });
      setInfo(d.message);
      setCode('');
      setWait(60);
      setStep(2);
    } catch (err) {
      failure(err);
    } finally {
      setBusy(false);
    }
  };

  const verify = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!/^\d{6}$/.test(code)) {
      setError('Enter the 6-digit code from your email.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await verifyEmail(f.email.trim(), code);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (busy || wait > 0) return;
    setBusy(true);
    setError('');
    try {
      const d = await api('/auth/resend-otp', { method: 'POST', body: { email: f.email.trim() } });
      setInfo(d.message);
      setWait(60);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (step === 2) {
    return (
      <AuthPage title="Check your email" step="Step 2 of 2" sub={`We sent a 6-digit code to ${f.email}. It expires in 10 minutes.`}>
        <form className="au-form" onSubmit={verify} noValidate>
          <Alert kind="ok">{info}</Alert>
          <Alert>{error}</Alert>
          <Field
            label="6-digit code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            inputMode="numeric" autoComplete="one-time-code" maxLength={6} inputClass="au-code" placeholder="000000" autoFocus
          />
          <Submit busy={busy}>Verify email</Submit>
          <div className="au-row">
            <button type="button" className="au-link" onClick={resend} disabled={busy || wait > 0}>
              {wait > 0 ? `Resend code in ${wait}s` : 'Send a new code'}
            </button>
            <button type="button" className="au-link" onClick={() => { setStep(1); setError(''); setInfo(''); }}>Change email</button>
          </div>
        </form>
      </AuthPage>
    );
  }

  return (
    <AuthPage
      title="Create your account"
      step="Step 1 of 2"
      sub="Any email address works. An admin will check your GBU student ID before you get full access."
      foot={<>Already have an account? <Link to="/login">Sign in</Link></>}
    >
      <form className="au-form" onSubmit={register} noValidate>
        <Alert>{error}</Alert>
        <Field label="Full name" value={f.name} onChange={set('name')} error={errs.name} autoComplete="name" maxLength={80} autoFocus />
        <Field label="Email address" type="email" value={f.email} onChange={set('email')} error={errs.email} autoComplete="email" />
        <Field label="Phone number" type="tel" value={f.phone} onChange={set('phone')} error={errs.phone} autoComplete="tel" placeholder="98765 43210" hint="An admin may use it to confirm you are a student." />
        <Field label="Password" type="password" value={f.password} onChange={set('password')} error={errs.password} autoComplete="new-password" hint="At least 10 characters, with a letter and a number." />
        <Field label="Confirm password" type="password" value={f.confirmPassword} onChange={set('confirmPassword')} error={errs.confirmPassword} autoComplete="new-password" />
        <Submit busy={busy}>Send verification code</Submit>
      </form>
    </AuthPage>
  );
}