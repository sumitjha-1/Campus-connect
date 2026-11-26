import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, homeFor } from '../../context/AuthContext/AuthContext';
import { AuthPage, Field, Submit, Alert } from './parts';
import { pwProblem } from './validate';

export default function ChangePassword() {
  const { user, changePassword } = useAuth();
  const navigate = useNavigate();
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [errs, setErrs] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const v = {};
    if (!cur) v.currentPassword = 'Enter your current password';
    const p = pwProblem(next);
    if (p) v.newPassword = p;
    else if (next === cur) v.newPassword = 'Choose a password different from the current one';
    if (again !== next) v.confirmPassword = 'Passwords do not match';
    setErrs(v);
    if (Object.keys(v).length) return;

    setBusy(true);
    setError('');
    try {
      const u = await changePassword(cur, next, again);
      navigate(homeFor(u), { replace: true });
    } catch (err) {
      setErrs(err.fields);
      setError(Object.keys(err.fields).length ? '' : err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthPage
      title="Change your password"
      sub={user?.mustChangePassword ? 'For your security, choose a new password before you continue.' : 'You will be signed out of your other devices.'}
    >
      <form className="au-form" onSubmit={submit} noValidate>
        <Alert>{error}</Alert>
        <Field label="Current password" type="password" value={cur} error={errs.currentPassword} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" autoFocus />
        <Field label="New password" type="password" value={next} error={errs.newPassword} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" hint="At least 10 characters, with a letter and a number." />
        <Field label="Confirm new password" type="password" value={again} error={errs.confirmPassword} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" />
        <Submit busy={busy}>Update password</Submit>
      </form>
    </AuthPage>
  );
}