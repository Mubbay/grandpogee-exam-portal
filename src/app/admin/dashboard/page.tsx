'use client';
import DashboardLayout from '@/components/DashboardLayout';
import { useState, useEffect } from 'react';
import { SCHOOL_CLASSES } from '@/lib/types';

export default function AdminDashboard() {
  const [stats, setStats] = useState({ users: 0, exams: 0, active: 0, results: 0 });
  const [examsByClass, setExamsByClass] = useState<Record<string, number>>({});
  const [sessionInfo, setSessionInfo] = useState({ currentSession: '', currentTerm: '' });

  useEffect(() => {
    Promise.all([
      fetch('/api/users').then(r => r.json()),
      fetch('/api/exams').then(r => r.json()),
      fetch('/api/results').then(r => r.json()),
      fetch('/api/settings').then(r => r.json()),
    ]).then(([uData, eData, rData, sData]) => {
      const exams = eData.exams || [];
      const classCount: Record<string, number> = {};
      SCHOOL_CLASSES.forEach(c => { classCount[c] = exams.filter((e: any) => e.className === c).length; });
      setExamsByClass(classCount);
      setStats({
        users: (uData.users || []).length,
        exams: exams.length,
        active: exams.filter((e: any) => e.status === 'active').length,
        results: (rData.results || []).length,
      });
      if (sData.settings) {
        setSessionInfo({
          currentSession: sData.settings.currentSession || '',
          currentTerm: sData.settings.currentTerm || '',
        });
      }
    });
  }, []);

  return (
    <DashboardLayout>
      <div className="page-header"><h1>Admin Dashboard</h1><p>System overview and management</p></div>

      {/* Current Session Banner */}
      {sessionInfo.currentSession && (
        <div style={{
          background: 'linear-gradient(135deg, rgba(245,166,35,0.08), rgba(74,103,232,0.08))',
          border: '1px solid rgba(245,166,35,0.2)',
          borderRadius: 'var(--radius-lg)', padding: '16px 24px', marginBottom: '24px',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px',
        }}>
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px' }}>Current Academic Session</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--accent)' }}>
              {sessionInfo.currentSession} — {sessionInfo.currentTerm}
            </div>
          </div>
          <a href="/admin/settings" className="btn btn-outline btn-sm" onClick={() => {}}>Change Session →</a>
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card"><div className="stat-icon" style={{ background: 'var(--info-bg)', color: 'var(--info)' }}>👥</div><div className="stat-value">{stats.users}</div><div className="stat-label">Total Staff</div></div>
        <div className="stat-card"><div className="stat-icon" style={{ background: 'var(--warning-bg)', color: 'var(--warning)' }}>📝</div><div className="stat-value">{stats.exams}</div><div className="stat-label">Total Exams</div></div>
        <div className="stat-card"><div className="stat-icon" style={{ background: 'var(--success-bg)', color: 'var(--success)' }}>🟢</div><div className="stat-value">{stats.active}</div><div className="stat-label">Active Exams</div></div>
        <div className="stat-card"><div className="stat-icon" style={{ background: 'rgba(168,85,247,0.1)', color: '#a855f7' }}>📊</div><div className="stat-value">{stats.results}</div><div className="stat-label">Submissions</div></div>
      </div>

      <h2 style={{ marginBottom: '16px' }}>Exams by Class</h2>
      <div className="grid-3">
        {SCHOOL_CLASSES.map(c => (
          <div key={c} className="card card-glow" style={{ textAlign: 'center' }}>
            <h3 style={{ color: 'var(--accent)', marginBottom: '4px' }}>{c}</h3>
            <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{examsByClass[c] || 0}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>exams</div>
            <a href={`/admin/exams?class=${c}`} className="btn btn-ghost btn-sm mt-2">View →</a>
          </div>
        ))}
      </div>
    </DashboardLayout>
  );
}
