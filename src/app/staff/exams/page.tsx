'use client';
import DashboardLayout from '@/components/DashboardLayout';
import { useState, useEffect } from 'react';

export default function StaffExams() {
  const [exams, setExams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/exams').then(r => r.json()).then(data => {
      setExams(data.exams || []);
      setLoading(false);
    });
  }, []);

  const updateStatus = async (examId: string, status: string) => {
    await fetch('/api/exams', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ examId, status }),
    });
    setExams(exams.map(e => e.id === examId ? { ...e, status } : e));
  };

  return (
    <DashboardLayout>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div><h1>My Exams</h1><p>Manage all your created exams</p></div>
        <a href="/staff/exams/create" className="btn btn-accent">+ Create Exam</a>
      </div>

      {loading ? <div className="text-center" style={{ padding: '60px' }}><div className="loading-spinner" style={{ margin: '0 auto' }} /></div> : exams.length === 0 ? (
        <div className="empty-state card">
          <div className="empty-icon">📝</div><h3>No Exams Created</h3>
          <p>Click the button above to create your first exam.</p>
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead><tr><th>Title</th><th>Subject</th><th>Class</th><th>Date</th><th>Time</th><th>Questions</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {exams.map(exam => (
                <tr key={exam.id}>
                  <td style={{ fontWeight: 600 }}>{exam.title}</td>
                  <td>{exam.subject}</td>
                  <td>{exam.className}</td>
                  <td>{exam.date}</td>
                  <td>{exam.startTime}</td>
                  <td>{exam.questionCount}</td>
                  <td><span className={`badge ${exam.status === 'active' ? 'badge-success' : exam.status === 'completed' ? 'badge-info' : 'badge-warning'}`}>{exam.status}</span></td>
                  <td style={{ display: 'flex', gap: '4px' }}>
                    <a href={`/staff/exams/${exam.id}`} className="btn btn-ghost btn-sm">Manage</a>
                    {exam.status === 'scheduled' && <button onClick={() => updateStatus(exam.id, 'active')} className="btn btn-success btn-sm">Start</button>}
                    {exam.status === 'active' && <button onClick={() => updateStatus(exam.id, 'completed')} className="btn btn-danger btn-sm">End</button>}
                    {exam.status === 'draft' && <button onClick={() => updateStatus(exam.id, 'scheduled')} className="btn btn-primary btn-sm">Schedule</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardLayout>
  );
}
