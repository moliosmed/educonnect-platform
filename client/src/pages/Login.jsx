import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError(''); setBusy(true);
    try {
      const user = await login(email, password);
      navigate(location.state?.from || (user.role === 'tutor' ? '/dashboard' : '/dashboard'), { replace: true });
    } catch (err) {
      setError(err.message);
    } finally { setBusy(false); }
  };

  return (
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={submit}>
        <span className="eyebrow">Welcome back</span>
        <h1>Sign in</h1>
        <p className="muted">Access your bookings and tutor dashboard.</p>
        <label className="field"><span>Email</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" placeholder="you@example.com" /></label>
        <label className="field"><span>Password</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" placeholder="••••••••" /></label>
        {error && <div className="alert error">{error}</div>}
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <p className="auth-foot">New here? <Link to="/register">Create an account</Link></p>
        <div className="demo-hint"><strong>Demo accounts</strong><br />youssef@educonnect.ma (tutor)<br />salma@educonnect.ma (student)<br />Password: Demo1234!</div>
      </form>
    </div>
  );
}
