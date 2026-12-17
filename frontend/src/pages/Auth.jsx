import { useCallback, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import GoogleButton from '../components/GoogleButton.jsx';

export default function Auth() {
  const { user, login, loginWithGoogle } = useAuth();
  const nav = useNavigate();
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ email: '', password: '', displayName: '' });
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const chooseMode = (nextMode) => { setMode(nextMode); setErr(''); };

  const onGoogle = useCallback(async (credential) => {
    setErr('');
    try {
      await loginWithGoogle(credential);
      nav('/');
    } catch (error) {
      setErr(error.message);
    }
  }, [loginWithGoogle, nav]);

  const run = (fn) => async (e) => {
    e.preventDefault();
    setErr('');
    try { await fn(); } catch (x) { setErr(x.message); }
  };

  const submitLogin = run(async () => { await login(f.email, f.password); nav('/'); });
  const submitRegister = run(async () => {
    await api('/auth/register', { method: 'POST', body: f });
    await login(f.email, f.password);
    nav('/');
  });

  if (user) return <Navigate to="/" replace />;

  return (
    <section className="auth-layout">
      <figure className="auth-photo">
        <img src="/nsu-campus.jpg" alt="" />
        <figcaption>
          <p className="eyebrow">North South University</p>
          <strong>UniTrade</strong>
          <span>Campus marketplace. Meet in person.</span>
        </figcaption>
      </figure>

      <div className="auth-card">
        <h1>{mode === 'login' ? 'Sign in' : 'Create account'}</h1>
        <p className="auth-subtitle">{mode === 'login' ? 'Google, or your @northsouth.edu email.' : 'Use Google, or a campus email and a password.'}</p>

        <GoogleButton onCredential={onGoogle} />
        <div className="or-line" role="separator"><span>or</span></div>

        <div className="auth-switch" aria-label="Account options">
          <button type="button" aria-pressed={mode === 'login'} onClick={() => chooseMode('login')}>Sign in</button>
          <button type="button" aria-pressed={mode === 'register'} onClick={() => chooseMode('register')}>Create account</button>
        </div>

        <form className="auth-form" onSubmit={mode === 'login' ? submitLogin : submitRegister}>
          {mode === 'register' && (
            <div className="field">
              <label htmlFor="dn">Display name</label>
              <input id="dn" autoComplete="name" value={f.displayName} onChange={set('displayName')} required />
            </div>
          )}
          <div className="field">
            <label htmlFor="em">University email</label>
            <input id="em" type="email" autoComplete="email" placeholder="you@northsouth.edu" value={f.email} onChange={set('email')} required />
          </div>
          <div className="field">
            <label htmlFor="pw">Password</label>
            <input id="pw" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={6} value={f.password} onChange={set('password')} required />
          </div>
          <button className="primary form-submit" type="submit">{mode === 'login' ? 'Sign in' : 'Create account'}</button>
        </form>

        {mode === 'register' && <p className="meta">A welcome email is sent the first time the account is created.</p>}
        {err && <p className="error" role="alert">{err}</p>}
      </div>
    </section>
  );
}
