import { useState, type FormEvent } from 'react';
import rssbLogo from '../assets/rssb-logo.jpg';
import { useAuth } from '../auth';

export function LoginPage() {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const err = await login(username, password);
    setBusy(false);
    if (err) setError(err);
  };

  return (
    <div className="login-wrap">
      <form className="login-card" onSubmit={submit}>
        <div className="login-brand">
          <img src={rssbLogo} alt="RSSB" />
          <span>New Sewadar Registration</span>
        </div>
        <h1>Sign in</h1>
        <label className="field">
          <span className="field-label">Username</span>
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoCapitalize="none" autoComplete="username" autoFocus />
        </label>
        <label className="field">
          <span className="field-label">Password</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn primary" disabled={busy}>Sign in</button>
        <p className="muted small">Accounts are created by an admin. Contact your admin if you need access.</p>
      </form>
    </div>
  );
}
