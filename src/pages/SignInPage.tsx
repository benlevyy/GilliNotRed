import { useState, type FormEvent } from 'react';
import { authMessage, useStore } from '../data/StoreContext';

type Mode = 'sign-in' | 'create';

function Brand() {
  return (
    <div className="signin-hero">
      <div className="signin-mark" aria-hidden="true" />
      <h1>GilliNotRed</h1>
    </div>
  );
}

function VerifyEmail() {
  const { user, resendVerification, checkVerified, signOut } = useStore();
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onContinue() {
    setBusy(true);
    try {
      const ok = await checkVerified();
      if (!ok) setMessage('This email isn’t verified yet. Tap the link in the email, then come back here.');
    } catch (e) {
      setMessage(authMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="signin">
      <Brand />
      <div className="signin-body">
      <p>
        We sent a link to <strong>{user?.email}</strong>. Tap it to confirm the address, then come back here.
      </p>
      <button type="button" className="btn btn-block" onClick={onContinue} disabled={busy}>
        I’ve confirmed my email
      </button>
      <button
        type="button"
        className="btn btn-quiet btn-block"
        onClick={() =>
          resendVerification()
            .then(() => setMessage('Sent another link. Check your spam folder too.'))
            .catch((e) => setMessage(authMessage(e)))
        }
      >
        Send the link again
      </button>
      {message && <p className="form-note" role="status">{message}</p>}
      <button type="button" className="text-btn signin-switch" onClick={() => signOut()}>
        Use a different email
      </button>
      </div>
    </main>
  );
}

export function SignInPage() {
  const { status, user, signIn, createAccount, resetPassword, signOut } = useStore();
  const [mode, setMode] = useState<Mode>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (status === 'unverified') return <VerifyEmail />;

  if (status === 'denied') {
    return (
      <main className="signin">
        <Brand />
      <div className="signin-body">
        <p className="form-error" role="alert">
          {user?.email} doesn’t have access to this product database.
        </p>
        <button type="button" className="btn btn-block" onClick={() => signOut()}>Use another account</button>
        </div>
    </main>
    );
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNote(null);
    setBusy(true);
    try {
      if (mode === 'sign-in') await signIn(email, password);
      else await createAccount(email, password);
    } catch (err) {
      setError(authMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function onForgot() {
    setError(null);
    if (!email.trim()) return setError('Enter your email first, then tap “Forgot password”.');
    try {
      await resetPassword(email);
      setNote(`Sent a password reset link to ${email.trim()}.`);
    } catch (err) {
      setError(authMessage(err));
    }
  }

  return (
    <main className="signin">
      <Brand />
      <div className="signin-body">
      <p>Check products against the chemicals you react to, and find ones that are safe.</p>
      <form className="form" onSubmit={onSubmit}>
        <label className="field">
          <span>Email</span>
          <input type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            type="password"
            autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        {note && <p className="form-note" role="status">{note}</p>}
        <button type="submit" className="btn btn-block" disabled={busy}>
          {mode === 'sign-in' ? 'Sign in' : 'Create account'}
        </button>
      </form>
      {mode === 'sign-in' ? (
        <div className="signin-links">
          <button type="button" className="text-btn" onClick={onForgot}>Forgot password</button>
          <button type="button" className="text-btn" onClick={() => { setMode('create'); setError(null); }}>Create an account</button>
        </div>
      ) : (
        <div className="signin-links">
          <span className="muted">Have an account?</span>
          <button type="button" className="text-btn" onClick={() => { setMode('sign-in'); setError(null); }}>Sign in</button>
        </div>
      )}
      </div>
    </main>
  );
}
