'use client';
import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

function VerifyContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) { setStatus('error'); setMessage('No verification token found.'); return; }
    fetch(`/api/account/verify?token=${token}`)
      .then(r => r.json())
      .then(data => {
        if (data.success || data.message?.includes('already')) { setStatus('success'); setMessage(data.message); }
        else { setStatus('error'); setMessage(data.error || 'Verification failed'); }
      })
      .catch(() => { setStatus('error'); setMessage('Network error'); });
  }, [token]);

  return (
    <div className="student-hero">
      <div className="student-login-card slide-up" style={{ textAlign: 'center' }}>
        {status === 'loading' && <><div className="loading-spinner" style={{ margin: '0 auto 16px' }} /><p>Verifying your account...</p></>}
        {status === 'success' && <><div style={{ fontSize: '4rem', marginBottom: '16px' }}>✅</div><h2 style={{ color: 'var(--success)', marginBottom: '8px' }}>Account Verified!</h2><p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>{message}</p><a href="/auth/login" className="btn btn-primary">Go to Login</a></>}
        {status === 'error' && <><div style={{ fontSize: '4rem', marginBottom: '16px' }}>❌</div><h2 style={{ color: 'var(--error)', marginBottom: '8px' }}>Verification Failed</h2><p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>{message}</p><a href="/auth/login" className="btn btn-outline">Go to Login</a></>}
      </div>
    </div>
  );
}

export default function VerifyPage() {
  return <Suspense fallback={<div className="student-hero"><div className="loading-spinner" /></div>}><VerifyContent /></Suspense>;
}
