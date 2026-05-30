'use client';
import DashboardLayout from '@/components/DashboardLayout';
import { useState, useEffect } from 'react';

export default function StaffDashboard() {
  const [stats, setStats] = useState({ exams: 0, active: 0, results: 0 });
  const [recentExams, setRecentExams] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/exams').then(r => r.json()).then(data => {
      const exams = data.exams || [];
      setRecentExams(exams.slice(-5).reverse());
      setStats({
        exams: exams.length,
        active: exams.filter((e: any) => e.status === 'active').length,
        results: 0,
      });
    });
    fetch('/api/results').then(r => r.json()).then(data => {
      setStats(s => ({ ...s, results: (data.results || []).length }));
    });
  }, []);

  return (
    <DashboardLayout>
      <div className="page-header">
        <h1>Staff Dashboard</h1>
        <p>Welcome back! Here&apos;s an overview of your exams.</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'var(--info-bg)', color: 'var(--info)' }}>📝</div>
          <div className="stat-value">{stats.exams}</div>
          <div className="stat-label">Total Exams</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'var(--success-bg)', color: 'var(--success)' }}>🟢</div>
          <div className="stat-value">{stats.active}</div>
          <div className="stat-label">Active Exams</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'var(--warning-bg)', color: 'var(--warning)' }}>👥</div>
          <div className="stat-value">{stats.results}</div>
          <div className="stat-label">Total Submissions</div>
        </div>
      </div>

      <h2 style={{ marginBottom: '16px' }}>Recent Exams</h2>
      {recentExams.length === 0 ? (
        <div className="empty-state card">
          <div className="empty-icon">📋</div>
          <h3>No Exams Yet</h3>
          <p>Create your first exam to get started.</p>
          <a href="/staff/exams/create" className="btn btn-accent" style={{ marginTop: '16px' }}>Create Exam</a>
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead><tr><th>Title</th><th>Subject</th><th>Class</th><th>Date</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {recentExams.map(exam => (
                <tr key={exam.id}>
                  <td style={{ fontWeight: 600 }}>{exam.title}</td>
                  <td>{exam.subject}</td>
                  <td>{exam.className}</td>
                  <td>{exam.date}</td>
                  <td><span className={`badge ${exam.status === 'active' ? 'badge-success' : exam.status === 'draft' ? 'badge-warning' : exam.status === 'completed' ? 'badge-info' : 'badge-warning'}`}>{exam.status}</span></td>
                  <td><a href={`/staff/exams/${exam.id}`} className="btn btn-ghost btn-sm">View →</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardLayout>
  );
}
