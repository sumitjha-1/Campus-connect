import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { AuthPage, Field, Submit, Alert } from './parts';
import { isEmail, pwProblem } from './validate';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [errs, setErrs] = useState({});
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const failure = (err) => {
    setErrs(err.fields);
    setError(Object.keys(err.fields).length ? '' : err.message);
  };

  const send = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!isEmail(email)) {
      setErrs({ email: 'Enter a valid email address' });
      return;
    }
    setBusy(true);
    setError('');
    setErrs({});
    try {
      const d = await api('/auth/forgot-password', { method: 'POST', body: { email: email.trim() } });
      setInfo(d.message);
      setStep(2);
    } catch (err) {
      failure(err);
    } finally {
      setBusy(false);
    }
  };

  const reset = async (e) => {
    e.preventDefault();
    if (busy) return;
    const v = {};
    if (!/^\d{6}$/.test(code)) v.code = 'Enter the 6-digit code';
    const p = pwProblem(pw);
    if (p) v.newPassword = p;
    if (pw2 !== pw) v.confirmPassword = 'Passwords do not match';
    setErrs(v);
    if (Object.keys(v).length) return;

    setBusy(true);
    setError('');
    try {
      await api('/auth/reset-password', { method: 'POST', body: { email: email.trim(), code, newPassword: pw, confirmPassword: pw2 } });
      navigate('/login', { replace: true, state: { notice: 'Password updated. Please sign in.' } });
    } catch (err) {
      failure(err);
    } finally {
      setBusy(false);
    }
  };

  const foot = <><Link to="/login">Back to sign in</Link></>;

  if (step === 2) {
    return (
      <AuthPage title="Set a new password" sub={`Enter the code we emailed to ${email} and choose a new password.`} foot={foot}>
        <form className="au-form" onSubmit={reset} noValidate>
          <Alert kind="ok">{info}</Alert>
          <Alert>{error}</Alert>
          <Field label="6-digit code" value={code} error={errs.code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            inputMode="numeric" autoComplete="one-time-code" maxLength={6} inputClass="au-code" placeholder="000000" autoFocus />
          <Field label="New password" type="password" value={pw} error={errs.newPassword} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" hint="At least 10 characters, with a letter and a number." />
          <Field label="Confirm new password" type="password" value={pw2} error={errs.confirmPassword} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" />
          <Submit busy={busy}>Update password</Submit>
        </form>
      </AuthPage>
    );
  }

  return (
    <AuthPage title="Forgot your password?" sub="Enter your email and we will send you a code to reset it." foot={foot}>
      <form className="au-form" onSubmit={send} noValidate>
        <Alert>{error}</Alert>
        <Field label="Email address" type="email" value={email} error={errs.email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" autoFocus />
        <Submit busy={busy}>Send code</Submit>
      </form>
    </AuthPage>
  );
}