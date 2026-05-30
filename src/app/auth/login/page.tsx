'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!login || !password) { setError('Please fill in all fields'); return; }
    setLoading(true); setError('');
    try {
      const res = await fetch('/api/account/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ login, password }),
      });
      const data = await res.json();
      if (data.success) {
        localStorage.setItem('walkthroughSeen', 'false');
        router.push(data.redirect);
      } else {
        setError(data.error || 'Login failed');
      }
    } catch { setError('Network error. Please try again.'); }
    setLoading(false);
  };

  return (
    <div className="student-hero">
      <div className="student-login-card slide-up">
        <div className="school-logo">🔐</div>
        <h1>Staff Login</h1>
        <p className="subtitle">Grand Apogee Academy Exam Portal</p>
        
        {error && (
          <div style={{ background: 'var(--error-bg)', color: 'var(--error)', padding: '10px 14px', borderRadius: 'var(--radius-md)', marginBottom: '16px', fontSize: '0.85rem', border: '1px solid rgba(239,68,68,0.3)' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Username or Email</label>
            <input type="text" className="form-input" placeholder="Enter username or email" value={login}
              onChange={e => { setLogin(e.target.value); setError(''); }} autoFocus />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input type="password" className="form-input" placeholder="Enter password" value={password}
              onChange={e => { setPassword(e.target.value); setError(''); }} />
          </div>
          <button type="submit" className="btn btn-primary btn-lg w-full" disabled={loading}>
            {loading ? <span className="loading-spinner" /> : 'Sign In'}
          </button>
        </form>

        <div style={{ marginTop: '20px', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <a href="/auth/register" style={{ fontSize: '0.85rem', color: 'var(--primary-light)' }}>Create Staff Account →</a>
          <a href="/" style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>← Back to Student Portal</a>
        </div>
      </div>
    </div>
  );
}
