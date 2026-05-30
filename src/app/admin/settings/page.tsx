'use client';
import DashboardLayout from '@/components/DashboardLayout';
import { useState, useEffect, useRef } from 'react';
import { TERMS, DEFAULT_SUBJECTS } from '@/lib/types';

export default function AdminSettings() {
  const [settings, setSettings] = useState<any>({});
  const [profile, setProfile] = useState<any>({});
  const [tab, setTab] = useState<'profile' | 'session' | 'subjects' | 'site' | 'smtp'>('profile');
  const [toast, setToast] = useState('');
  const [loading, setLoading] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ newPassword: '', confirmPassword: '' });
  const [newSubject, setNewSubject] = useState('');
  const logoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch('/api/settings').then(r => r.json()).then(d => setSettings(d.settings || {}));
    fetch('/api/account/me').then(r => r.json()).then(d => { if (d.user) setProfile(d.user); });
  }, []);

  const updateProfile = async () => {
    setLoading(true);
    await fetch('/api/users', { method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: profile.id, fullName: profile.fullName, username: profile.username, email: profile.email }) });
    setToast('Profile updated!'); setLoading(false);
  };

  const changePassword = async () => {
    if (passwordForm.newPassword !== passwordForm.confirmPassword) { setToast('Passwords do not match'); return; }
    if (passwordForm.newPassword.length < 6) { setToast('Min 6 characters'); return; }
    setLoading(true);
    await fetch('/api/users', { method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: profile.id, password: passwordForm.newPassword }) });
    setPasswordForm({ newPassword: '', confirmPassword: '' });
    setToast('Password changed!'); setLoading(false);
  };

  const updateSettings = async (updates: any) => {
    setLoading(true);
    await fetch('/api/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(updates) });
    setSettings((s: any) => ({ ...s, ...updates }));
    setToast('Settings saved!'); setLoading(false);
  };

  const uploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('logo', file);
    const res = await fetch('/api/settings', { method: 'PUT', body: formData });
    const data = await res.json();
    if (data.logoUrl) { setSettings((s: any) => ({ ...s, logoUrl: data.logoUrl })); setToast('Logo updated!'); }
  };

  const addSubject = () => {
    const name = newSubject.trim();
    if (!name) return;
    const custom = settings.customSubjects || [];
    if ([...DEFAULT_SUBJECTS, ...custom].includes(name)) { setToast('Subject already exists'); return; }
    const updated = [...custom, name];
    updateSettings({ customSubjects: updated });
    setNewSubject('');
  };

  const removeSubject = (name: string) => {
    const custom = (settings.customSubjects || []).filter((s: string) => s !== name);
    updateSettings({ customSubjects: custom });
  };

  const currentYear = new Date().getFullYear();
  const sessionOptions = [];
  for (let i = 0; i < 6; i++) { const y = currentYear - i; sessionOptions.push(`${y - 1}/${y}`); }

  const tabs = [
    { key: 'profile', icon: '👤', label: 'Profile' },
    { key: 'session', icon: '📅', label: 'Session' },
    { key: 'subjects', icon: '📚', label: 'Subjects' },
    { key: 'site', icon: '🏫', label: 'Branding' },
    { key: 'smtp', icon: '📧', label: 'SMTP' },
  ] as const;

  return (
    <DashboardLayout>
      {toast && <div className="toast-container"><div className="toast toast-success" onClick={() => setToast('')}>✓ {toast}</div></div>}
      <div className="page-header"><h1>Settings</h1><p>Full control over your portal — manage everything</p></div>

      <div style={{ display: 'flex', gap: '4px', marginBottom: '24px', borderBottom: '1px solid var(--border)', flexWrap: 'wrap' }}>
        {tabs.map(t => (
          <button key={t.key} className="btn btn-ghost" style={{ borderBottom: tab === t.key ? '2px solid var(--accent)' : 'none', borderRadius: 0, color: tab === t.key ? 'var(--accent)' : 'var(--text-secondary)' }}
            onClick={() => setTab(t.key)}>{t.icon} {t.label}</button>
        ))}
      </div>

      {tab === 'profile' && (
        <div style={{ maxWidth: '600px' }}>
          <div className="card mb-4">
            <h3 style={{ marginBottom: '16px' }}>Edit Profile</h3>
            <div className="form-group"><label className="form-label">Full Name</label><input className="form-input" value={profile.fullName || ''} onChange={e => setProfile((p: any) => ({ ...p, fullName: e.target.value }))} /></div>
            <div className="grid-2">
              <div className="form-group"><label className="form-label">Username</label><input className="form-input" value={profile.username || ''} onChange={e => setProfile((p: any) => ({ ...p, username: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Email</label><input className="form-input" value={profile.email || ''} onChange={e => setProfile((p: any) => ({ ...p, email: e.target.value }))} /></div>
            </div>
            <button className="btn btn-primary" onClick={updateProfile} disabled={loading}>{loading ? <span className="loading-spinner" /> : 'Save Changes'}</button>
          </div>
          <div className="card">
            <h3 style={{ marginBottom: '16px' }}>Change Password</h3>
            <div className="form-group"><label className="form-label">New Password</label><input type="password" className="form-input" value={passwordForm.newPassword} onChange={e => setPasswordForm(f => ({ ...f, newPassword: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Confirm Password</label><input type="password" className="form-input" value={passwordForm.confirmPassword} onChange={e => setPasswordForm(f => ({ ...f, confirmPassword: e.target.value }))} /></div>
            <button className="btn btn-accent" onClick={changePassword} disabled={loading}>Change Password</button>
          </div>
        </div>
      )}

      {tab === 'session' && (
        <div style={{ maxWidth: '600px' }}>
          <div className="card mb-4">
            <h3 style={{ marginBottom: '16px' }}>Academic Session & Term</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '20px' }}>
              Set the current academic session and term. All new exams will be tagged with this session and term.
            </p>
            <div style={{ background: 'linear-gradient(135deg, rgba(245,166,35,0.1), rgba(99,102,241,0.1))', border: '1px solid rgba(245,166,35,0.2)', borderRadius: 'var(--radius-lg)', padding: '24px', marginBottom: '24px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: '8px' }}>Current Academic Session</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--accent)' }}>{settings.currentSession || 'Not Set'}</div>
              <div style={{ fontSize: '1rem', color: 'var(--text-primary)', marginTop: '4px' }}>{settings.currentTerm || 'Not Set'}</div>
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Academic Session</label>
                <select className="form-select" value={settings.currentSession || ''} onChange={e => setSettings((s: any) => ({ ...s, currentSession: e.target.value }))}>
                  <option value="">Select Session</option>
                  {sessionOptions.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Current Term</label>
                <select className="form-select" value={settings.currentTerm || ''} onChange={e => setSettings((s: any) => ({ ...s, currentTerm: e.target.value }))}>
                  <option value="">Select Term</option>
                  {TERMS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>
            <button className="btn btn-accent" onClick={() => updateSettings({ currentSession: settings.currentSession, currentTerm: settings.currentTerm })} disabled={loading}>
              {loading ? <span className="loading-spinner" /> : 'Update Session & Term'}
            </button>
          </div>
        </div>
      )}

      {tab === 'subjects' && (
        <div style={{ maxWidth: '600px' }}>
          <div className="card mb-4">
            <h3 style={{ marginBottom: '16px' }}>Manage Subjects</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '20px' }}>
              Add custom subjects or use the defaults. Custom subjects appear alongside built-in ones when creating exams.
            </p>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
              <input className="form-input" placeholder="New subject name..." value={newSubject} onChange={e => setNewSubject(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSubject(); } }} style={{ flex: 1 }} />
              <button className="btn btn-accent" onClick={addSubject}>+ Add</button>
            </div>
            {(settings.customSubjects || []).length > 0 && (
              <div style={{ marginBottom: '20px' }}>
                <h4 style={{ fontSize: '0.85rem', color: 'var(--accent)', marginBottom: '8px' }}>Custom Subjects</h4>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {(settings.customSubjects || []).map((s: string) => (
                    <span key={s} className="subject-tag">
                      {s} <button className="remove-btn" onClick={() => removeSubject(s)}>×</button>
                    </span>
                  ))}
                </div>
              </div>
            )}
            <div>
              <h4 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>Built-in Subjects ({DEFAULT_SUBJECTS.length})</h4>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {DEFAULT_SUBJECTS.map(s => (
                  <span key={s} style={{ padding: '3px 10px', borderRadius: '50px', fontSize: '0.7rem', background: 'rgba(255,255,255,0.04)', color: 'var(--text-muted)', border: '1px solid rgba(255,255,255,0.06)' }}>{s}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'site' && (
        <div style={{ maxWidth: '600px' }}>
          <div className="card mb-4">
            <h3 style={{ marginBottom: '16px' }}>School Branding</h3>
            <div className="form-group"><label className="form-label">School Name</label><input className="form-input" value={settings.schoolName || ''} onChange={e => setSettings((s: any) => ({ ...s, schoolName: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Portal Name</label><input className="form-input" value={settings.portalName || ''} onChange={e => setSettings((s: any) => ({ ...s, portalName: e.target.value }))} /></div>
            <div className="form-group">
              <label className="form-label">School Logo</label>
              {settings.logoUrl && <img src={settings.logoUrl} alt="Logo" style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 'var(--radius-md)', marginBottom: '8px', display: 'block' }} />}
              <button className="btn btn-outline btn-sm" onClick={() => logoInputRef.current?.click()}>Upload Logo</button>
              <input type="file" ref={logoInputRef} accept="image/*" onChange={uploadLogo} style={{ display: 'none' }} />
            </div>
            <button className="btn btn-primary" onClick={() => updateSettings({ schoolName: settings.schoolName, portalName: settings.portalName })} disabled={loading}>Save</button>
          </div>
        </div>
      )}

      {tab === 'smtp' && (
        <div style={{ maxWidth: '600px' }}>
          <div className="card">
            <h3 style={{ marginBottom: '16px' }}>Gmail SMTP Configuration</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '16px' }}>Use a Gmail App Password. Go to Google Account → Security → App Passwords.</p>
            <div className="form-group"><label className="form-label">Gmail Address</label><input className="form-input" value={settings.smtpEmail || ''} onChange={e => setSettings((s: any) => ({ ...s, smtpEmail: e.target.value }))} placeholder="your@gmail.com" /></div>
            <div className="form-group"><label className="form-label">App Password</label><input type="password" className="form-input" value={settings.smtpPassword === '••••••••' ? '' : settings.smtpPassword || ''} onChange={e => setSettings((s: any) => ({ ...s, smtpPassword: e.target.value }))} placeholder="xxxx xxxx xxxx xxxx" /></div>
            <button className="btn btn-primary" onClick={() => updateSettings({ smtpEmail: settings.smtpEmail, smtpPassword: settings.smtpPassword })} disabled={loading}>Save SMTP Settings</button>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
