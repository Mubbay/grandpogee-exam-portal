'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { SCHOOL_CLASSES } from '@/lib/types';

export default function HomePage() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [className, setClassName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [schoolName, setSchoolName] = useState('Grand Apogee Academy');
  const [logoUrl, setLogoUrl] = useState('');

  useEffect(() => {
    // Check if student already has a session
    const session = localStorage.getItem('studentSession');
    if (session) {
      const parsed = JSON.parse(session);
      if (parsed.fullName && parsed.className) {
        router.push('/student/dashboard');
        return;
      }
    }
    // Fetch settings
    fetch('/api/settings').then(r => r.json()).then(data => {
      if (data.settings) {
        setSchoolName(data.settings.schoolName || 'Grand Apogee Academy');
        setLogoUrl(data.settings.logoUrl || '');
      }
    }).catch(() => {});
  }, [router]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) { setError('Please enter your full name'); return; }
    if (!className) { setError('Please select your class'); return; }
    
    setLoading(true);
    const session = { fullName: fullName.trim(), className, enteredAt: new Date().toISOString() };
    localStorage.setItem('studentSession', JSON.stringify(session));
    router.push('/student/dashboard');
  };

  return (
    <div className="student-hero">
      <div className="student-login-card slide-up">
        <div className="school-logo">
          {logoUrl ? (
            <img src={logoUrl} alt="School Logo" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'var(--radius-lg)' }} />
          ) : (
            '🎓'
          )}
        </div>
        <h1>{schoolName}</h1>
        <p className="subtitle">Exam Portal — Enter your details to continue</p>
        
        {error && (
          <div style={{ background: 'var(--error-bg)', color: 'var(--error)', padding: '10px 14px', borderRadius: 'var(--radius-md)', marginBottom: '16px', fontSize: '0.85rem', border: '1px solid rgba(239,68,68,0.3)' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input type="text" className="form-input" placeholder="Enter your full name" value={fullName}
              onChange={e => { setFullName(e.target.value); setError(''); }} autoFocus />
          </div>
          <div className="form-group">
            <label className="form-label">Class</label>
            <select className="form-select" value={className} onChange={e => { setClassName(e.target.value); setError(''); }}>
              <option value="">Select your class</option>
              {SCHOOL_CLASSES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <button type="submit" className="btn btn-accent btn-lg w-full" disabled={loading}>
            {loading ? <span className="loading-spinner" /> : 'Enter Exam Portal'}
          </button>
        </form>

        <div style={{ marginTop: '24px', textAlign: 'center' }}>
          <a href="/auth/login" style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Staff / Admin Login →
          </a>
        </div>
      </div>
    </div>
  );
}
