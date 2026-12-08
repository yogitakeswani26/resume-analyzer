import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Briefcase, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { useAuthStore } from '../store/auth';
import { Button, Field, Notice } from '../components/PageUI';

export function Register() {
  const register = useAuthStore((state) => state.register);
  const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false); const navigate = useNavigate();
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setError(''); setBusy(true);
    try { await register(email, name, password); navigate('/dashboard'); }
    catch (reason: any) { setError(reason?.response?.data?.error || 'Could not create your account. Review the fields and try again.'); }
    finally { setBusy(false); }
  };
  return <div className="auth-page"><div className="auth-card"><Link to="/" className="auth-brand"><span className="brand-mark"><Briefcase size={19} /></span><strong>CareerLens</strong></Link><h1>Create your account</h1><p>Set up your private resume workspace.</p>{error && <Notice tone="error">{error}</Notice>}<form onSubmit={submit} className="auth-form"><Field label="Full name"><span className="auth-input-wrap"><UserRound size={15} /><input autoComplete="name" required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" /></span></Field><Field label="Email address"><span className="auth-input-wrap"><Mail size={15} /><input autoComplete="email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></span></Field><Field label="Password" hint="Use at least 8 characters, with an uppercase letter, a number, and a symbol."><span className="auth-input-wrap"><LockKeyhole size={15} /><input autoComplete="new-password" type="password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Create a secure password" /></span></Field><Button type="submit" disabled={busy}>{busy ? 'Creating account…' : 'Create account'} <ArrowRight size={15} /></Button></form><div className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></div><Link to="/" className="auth-back">Back to CareerLens</Link></div></div>;
}
