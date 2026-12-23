// M1 – Screen 1a: Login (email + password) and participant sign-up.
// API: POST /api/auth/login, POST /api/auth/register
// Organisers -> /organiser, participants -> /events
import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { LogIn, UserPlus, PartyPopper } from 'lucide-react';
import { useAuth, homeFor } from '../context/AuthContext.jsx';
import { errorMessage } from '../../../core/api/axios.js';
import Alert from '../../../core/components/Alert.jsx';

// Demo accounts from users.csv (password = SEED_DEFAULT_PASSWORD in backend/.env)
const DEMO = [
  ['Organiser', 'admin@festflow.test'],
  ['Check-in desk', 'desk@festflow.test'],
  ['Participant', 'rahul14@student.test'],
  ['Participant', 'meera5@student.test'],
];

export default function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const user = mode === 'login'
        ? await login(form.email, form.password)
        : await register(form.name, form.email, form.password);
      const wanted = location.state?.from;
      const allowed = wanted && (user.role === 'organiser' ? wanted.startsWith('/organiser') : !wanted.startsWith('/organiser'));
      navigate(allowed ? wanted : homeFor(user), { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page flex justify-center">
      <div className="card mt-6 w-full max-w-md">
        <div className="mb-5 text-center">
          <PartyPopper className="mx-auto mb-2 h-9 w-9 text-indigo-600" />
          <h1 className="h1">{mode === 'login' ? 'Welcome to FestFlow' : 'Create a participant account'}</h1>
          <p className="muted">Campus Fest · 12–14 Feb 2027</p>
        </div>

        <Alert type="error" onClose={() => setError('')}>{error}</Alert>

        <form onSubmit={submit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="label" htmlFor="name">Full name</label>
              <input id="name" className="input" required value={form.name} onChange={set('name')} />
            </div>
          )}
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" type="email" className="input" required autoComplete="username" value={form.email} onChange={set('email')} />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input id="password" type="password" className="input" required minLength={mode === 'register' ? 6 : undefined}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={form.password} onChange={set('password')} />
          </div>
          <button className="btn w-full" disabled={busy}>
            {mode === 'login' ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
            {busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Sign up'}
          </button>
        </form>

        <p className="mt-4 text-center text-sm">
          {mode === 'login' ? 'New participant? ' : 'Already have an account? '}
          <button className="font-semibold text-indigo-600 hover:underline" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
            {mode === 'login' ? 'Create an account' : 'Log in'}
          </button>
        </p>

        {mode === 'login' && (
          <div className="mt-5 border-t border-slate-100 pt-4">
            <div className="label">Demo accounts (click to fill email)</div>
            <div className="flex flex-wrap gap-2">
              {DEMO.map(([role, email]) => (
                <button key={email} type="button" className="btn-ghost text-xs" onClick={() => setForm((f) => ({ ...f, email }))}>
                  {role}: {email}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
