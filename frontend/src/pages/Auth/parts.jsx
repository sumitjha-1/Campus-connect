import { useState } from 'react';
import { Eye, EyeOff, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import PageShell from '../../components/PageShell/PageShell';

export function AuthPage({ title, sub, step, wide = false, children, foot }) {
  return (
    <PageShell>
      <section className="au">
        <div className={`au-card ${wide ? 'wide' : ''}`}>
          {step && <p className="au-step">{step}</p>}
          <h1>{title}</h1>
          {sub && <p className="au-sub">{sub}</p>}
          {children}
        </div>
        {foot && <p className="au-foot">{foot}</p>}
      </section>
    </PageShell>
  );
}

export function Field({ label, error, hint, type = 'text', inputClass = '', ...rest }) {
  const [show, setShow] = useState(false);
  const isPw = type === 'password';
  return (
    <label className="au-f">
      <span>{label}</span>
      <span className={`au-box ${error ? 'bad' : ''}`}>
        <input className={`au-in ${inputClass}`} type={isPw && show ? 'text' : type} aria-invalid={!!error} {...rest} />
        {isPw && (
          <button type="button" className="au-eye" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
            {show ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        )}
      </span>
      {error ? <small className="au-e">{error}</small> : hint && <small className="au-h">{hint}</small>}
    </label>
  );
}

export const Submit = ({ busy, children }) => (
  <button type="submit" className="btn btn-primary au-submit" disabled={busy}>
    {busy && <Loader2 className="spin" size={16} />}
    {children}
  </button>
);

export const Alert = ({ kind = 'err', children }) =>
  children ? (
    <p className={`au-alert ${kind}`} role={kind === 'err' ? 'alert' : 'status'}>
      {kind === 'err' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
      <span>{children}</span>
    </p>
  ) : null;