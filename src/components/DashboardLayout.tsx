'use client';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

interface DashboardUser {
  id: string; username: string; fullName: string; email: string; role: 'admin' | 'staff';
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<DashboardUser | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sessionInfo, setSessionInfo] = useState({ currentSession: '', currentTerm: '' });

  useEffect(() => {
    fetch('/api/account/me').then(r => r.json()).then(data => {
      if (!data.authenticated) { router.push('/auth/login'); return; }
      setUser(data.user);
    }).catch(() => router.push('/auth/login'));

    fetch('/api/settings').then(r => r.json()).then(data => {
      if (data.settings) {
        setSessionInfo({
          currentSession: data.settings.currentSession || '',
          currentTerm: data.settings.currentTerm || '',
        });
      }
    }).catch(() => {});
  }, [router]);

  const handleLogout = async () => {
    await fetch('/api/account/logout', { method: 'POST' });
    router.push('/auth/login');
  };

  const isAdmin = user?.role === 'admin';
  const navItems = [
    { key: 'dashboard', label: 'Dashboard', href: isAdmin ? '/admin/dashboard' : '/staff/dashboard', icon: '📊' },
    { key: 'exams', label: 'My Exams', href: isAdmin ? '/admin/exams' : '/staff/exams', icon: '📝' },
    { key: 'create', label: 'Create Exam', href: '/staff/exams/create', icon: '➕' },
    ...(isAdmin ? [
      { key: 'results', label: 'All Results', href: '/admin/results', icon: '📈' },
      { key: 'users', label: 'Manage Users', href: '/admin/users', icon: '👥' },
      { key: 'settings', label: 'Site Settings', href: '/admin/settings', icon: '⚙️' },
    ] : [
      { key: 'profile', label: 'Profile', href: '/staff/profile', icon: '👤' },
    ]),
  ];

  if (!user) return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}><div className="loading-spinner" /></div>;

  return (
    <div className="dashboard-layout">
      {/* Mobile toggle */}
      <button onClick={() => setSidebarOpen(!sidebarOpen)} className="btn btn-icon btn-ghost"
        style={{ position: 'fixed', top: 16, left: 16, zIndex: 60, display: 'none' }}
        id="sidebar-toggle">☰</button>

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <h2>Grand Apogee Academy</h2>
          <p>Exam Portal</p>
        </div>
        {/* Session & Term Badge */}
        {sessionInfo.currentSession && (
          <div style={{ padding: '0 16px 8px' }}>
            <div style={{
              background: 'linear-gradient(135deg, rgba(245,166,35,0.12), rgba(74,103,232,0.12))',
              border: '1px solid rgba(245,166,35,0.25)',
              borderRadius: 'var(--radius-md)', padding: '10px 12px', textAlign: 'center',
            }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px' }}>Academic Session</div>
              <div style={{ fontWeight: 700, color: 'var(--accent)', fontSize: '0.9rem' }}>{sessionInfo.currentSession}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{sessionInfo.currentTerm}</div>
            </div>
          </div>
        )}
        <div style={{ padding: '0 16px 12px' }}>
          <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 'var(--radius-md)', padding: '12px' }}>
            <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{user.fullName}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{user.role === 'admin' ? 'Administrator' : 'Staff'}</div>
          </div>
        </div>
        <div className="sidebar-section">Navigation</div>
        <ul className="sidebar-nav">
          {navItems.map(item => (
            <li key={item.key}>
              <a href={item.href} className={pathname === item.href ? 'active' : ''} onClick={() => setSidebarOpen(false)}>
                <span>{item.icon}</span> {item.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="sidebar-section" style={{ marginTop: 'auto' }}>Account</div>
        <ul className="sidebar-nav">
          <li><button onClick={handleLogout}>🚪 Sign Out</button></li>
        </ul>
      </aside>

      <main className="main-content">{children}</main>
      
      <style jsx>{`
        @media (max-width: 768px) {
          #sidebar-toggle { display: flex !important; }
        }
      `}</style>
    </div>
  );
}
