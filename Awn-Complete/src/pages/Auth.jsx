import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { configured } from '../firebase';
import { ErrorBox } from '../components/Shared';
import Logo from '../components/Logo';

const MSG = { 'auth/invalid-credential': 'Email or password is incorrect.', 'auth/email-already-in-use': 'That email already has an account. Log in instead.', 'auth/weak-password': 'Use a password of at least 6 characters.' };

export default function Auth() {
  const { user, profile, login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', email: '', pw: '', role: 'student' });
  const [error, setError] = useState(null); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  if (user && profile) return <Navigate to={`/${profile.role}`} replace />;

  const submit = async (e) => {
    e.preventDefault(); setError(null);
    if (mode === 'register' && f.name.trim().length < 2) return setError(new Error('Enter your full name.'));
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return setError(new Error('Enter a valid email address.'));
    if (f.pw.length < 6) return setError(new Error('Password must be at least 6 characters.'));
    setBusy(true);
    try { mode === 'login' ? await login(f.email, f.pw) : await register(f.name.trim(), f.email, f.pw, f.role); }
    catch (err) { setError(new Error(MSG[err.code] || err.message)); } finally { setBusy(false); }
  };
  return (
      <div className="auth"><form className="card auth-card" onSubmit={submit} noValidate>
        <h1 className="auth-logo"><Logo size="lg" /></h1>
        <p className="muted">Find the right mentor, or the right student to guide.</p>
        {!configured && <p className="alert">Firebase isn't configured. Copy .env.example to .env and fill in your project values, then restart the dev server.</p>}
        {mode === 'register' && <label>Full name<input value={f.name} onChange={set('name')} autoComplete="name" /></label>}
        <label>Email<input type="email" value={f.email} onChange={set('email')} autoComplete="email" /></label>
        <label>Password<input type="password" value={f.pw} onChange={set('pw')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></label>
        {mode === 'register' && <label>I am a<select value={f.role} onChange={set('role')}><option value="student">Student</option><option value="mentor">Mentor</option></select></label>}
        <ErrorBox error={error} />
        <button className="btn" disabled={busy || !configured}>{busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}</button>
        <button type="button" className="link" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(null); }}>
          {mode === 'login' ? 'New here? Create an account' : 'Have an account? Log in'}</button>
      </form></div>
  );
}