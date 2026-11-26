import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext/AuthContext';
import { AuthPage, Field, Submit, Alert } from './parts';

export default function Login() {
  const { login } = useAuth();
  const { state } = useLocation();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [needVerify, setNeedVerify] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!identifier.trim() || !password) {
      setError('Enter your email or phone number and your password.');
      return;
    }
    setBusy(true);
    setError('');
    setNeedVerify(false);
    try {
      await login(identifier.trim(), password);
    } catch (err) {
      setError(err.message);
      setNeedVerify(err.code === 'EMAIL_NOT_VERIFIED' && identifier.includes('@'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthPage
      title="Welcome back"
      sub="Sign in with your email or phone number."
      foot={<>New to Campus Connect? <Link to="/register">Create an account</Link></>}
    >
      <form className="au-form" onSubmit={submit} noValidate>
        <Alert kind="ok">{state?.notice}</Alert>
        <Alert>{error}</Alert>
        {needVerify && (
          <p className="au-row">
            <Link className="au-link" to="/register" state={{ verifyEmail: identifier.trim() }}>Verify your email now</Link>
          </p>
        )}
        <Field label="Email or phone number" value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" autoFocus />
        <Field label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        <div className="au-row"><span /><Link className="au-link" to="/forgot-password">Forgot password?</Link></div>
        <Submit busy={busy}>Sign in</Submit>
      </form>
    </AuthPage>
  );
}