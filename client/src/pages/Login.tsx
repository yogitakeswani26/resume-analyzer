import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Briefcase, LockKeyhole, Mail } from 'lucide-react';
import { useAuthStore } from '../store/auth';
import { Button, Field, Notice } from '../components/PageUI';

export function Login() {
  const login = useAuthStore((state) => state.login);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setError(''); setBusy(true);
    try { await login(email, password); navigate('/dashboard'); }
    catch (reason: any) { setError(reason?.response?.data?.error || 'Sign in failed. Check your email and password.'); }
    finally { setBusy(false); }
  };
  return <div className="auth-page"><div className="auth-card"><Link to="/" className="auth-brand"><span className="brand-mark"><Briefcase size={19} /></span><strong>CareerLens</strong></Link><h1>Welcome back</h1><p>Sign in to continue your career workspace.</p>{error && <Notice tone="error">{error}</Notice>}<form onSubmit={submit} className="auth-form"><Field label="Email address"><span className="auth-input-wrap"><Mail size={15} /><input autoComplete="email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></span></Field><Field label="Password"><span className="auth-input-wrap"><LockKeyhole size={15} /><input autoComplete="current-password" type="password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Your password" /></span></Field><Button type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'} <ArrowRight size={15} /></Button></form><div className="auth-switch">New to CareerLens? <Link to="/register">Create an account</Link></div><Link to="/" className="auth-back">Back to CareerLens</Link></div></div>;
}
