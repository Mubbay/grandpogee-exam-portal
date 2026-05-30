'use client';
import DashboardLayout from '@/components/DashboardLayout';
import { useState, useEffect } from 'react';

export default function StaffProfile() {
  const [profile, setProfile] = useState<any>({});
  const [passwordForm, setPasswordForm] = useState({ newPassword: '', confirmPassword: '' });
  const [toast, setToast] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch('/api/account/me').then(r => r.json()).then(d => { if (d.user) setProfile(d.user); });
  }, []);

  const updateProfile = async () => {
    setLoading(true);
    await fetch('/api/users', { method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullName: profile.fullName, username: profile.username, email: profile.email }) });
    setToast('Profile updated!'); setLoading(false);
  };

  const changePassword = async () => {
    if (passwordForm.newPassword !== passwordForm.confirmPassword) { setToast('Passwords do not match'); return; }
    if (passwordForm.newPassword.length < 6) { setToast('Min 6 characters'); return; }
    setLoading(true);
    await fetch('/api/users', { method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: passwordForm.newPassword }) });
    setPasswordForm({ newPassword: '', confirmPassword: '' });
    setToast('Password changed!'); setLoading(false);
  };

  return (
    <DashboardLayout>
      {toast && <div className="toast-container"><div className="toast toast-success" onClick={() => setToast('')}>✓ {toast}</div></div>}
      <div className="page-header"><h1>My Profile</h1><p>Update your account details</p></div>
      <div style={{ maxWidth: '600px' }}>
        <div className="card mb-4">
          <h3 style={{ marginBottom: '16px' }}>Edit Profile</h3>
          <div className="form-group"><label className="form-label">Full Name</label><input className="form-input" value={profile.fullName || ''} onChange={e => setProfile((p: any) => ({ ...p, fullName: e.target.value }))} /></div>
          <div className="grid-2">
            <div className="form-group"><label className="form-label">Username</label><input className="form-input" value={profile.username || ''} onChange={e => setProfile((p: any) => ({ ...p, username: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Email</label><input className="form-input" value={profile.email || ''} onChange={e => setProfile((p: any) => ({ ...p, email: e.target.value }))} /></div>
          </div>
          <button className="btn btn-primary" onClick={updateProfile} disabled={loading}>{loading ? <span className="loading-spinner" /> : 'Save'}</button>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '16px' }}>Change Password</h3>
          <div className="form-group"><label className="form-label">New Password</label><input type="password" className="form-input" value={passwordForm.newPassword} onChange={e => setPasswordForm(f => ({ ...f, newPassword: e.target.value }))} /></div>
          <div className="form-group"><label className="form-label">Confirm Password</label><input type="password" className="form-input" value={passwordForm.confirmPassword} onChange={e => setPasswordForm(f => ({ ...f, confirmPassword: e.target.value }))} /></div>
          <button className="btn btn-accent" onClick={changePassword} disabled={loading}>Change Password</button>
        </div>
      </div>
    </DashboardLayout>
  );
}
