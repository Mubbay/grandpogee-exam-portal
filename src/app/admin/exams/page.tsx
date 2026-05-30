'use client';
import DashboardLayout from '@/components/DashboardLayout';
import { useState, useEffect } from 'react';
import { SCHOOL_CLASSES } from '@/lib/types';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

function ExamsContent() {
  const searchParams = useSearchParams();
  const filterClass = searchParams.get('class') || '';
  const [exams, setExams] = useState<any[]>([]);
  const [selectedClass, setSelectedClass] = useState(filterClass);

  useEffect(() => {
    fetch('/api/exams').then(r => r.json()).then(d => setExams(d.exams || []));
  }, []);

  const filtered = selectedClass ? exams.filter(e => e.className === selectedClass) : exams;

  const updateStatus = async (examId: string, status: string) => {
    await fetch('/api/exams', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ examId, status }) });
    setExams(exams.map(e => e.id === examId ? { ...e, status } : e));
  };

  return (
    <DashboardLayout>
      <div className="page-header"><h1>All Exams</h1><p>View and manage all exams across all staff</p></div>
      <div style={{ marginBottom: '16px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <button className={`btn ${!selectedClass ? 'btn-accent' : 'btn-outline'} btn-sm`} onClick={() => setSelectedClass('')}>All</button>
        {SCHOOL_CLASSES.map(c => (
          <button key={c} className={`btn ${selectedClass === c ? 'btn-accent' : 'btn-outline'} btn-sm`} onClick={() => setSelectedClass(c)}>{c}</button>
        ))}
      </div>
      {filtered.length === 0 ? (
        <div className="empty-state card"><h3>No Exams Found</h3></div>
      ) : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead><tr><th>Title</th><th>Subject</th><th>Class</th><th>Date</th><th>Created By</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {filtered.map(e => (
                <tr key={e.id}>
                  <td style={{ fontWeight: 600 }}>{e.title}</td><td>{e.subject}</td><td>{e.className}</td><td>{e.date}</td>
                  <td>{e.createdByName}</td>
                  <td><span className={`badge ${e.status === 'active' ? 'badge-success' : e.status === 'completed' ? 'badge-info' : 'badge-warning'}`}>{e.status}</span></td>
                  <td style={{ display: 'flex', gap: '4px' }}>
                    <a href={`/staff/exams/${e.id}`} className="btn btn-ghost btn-sm">Manage</a>
                    {e.status === 'scheduled' && <button className="btn btn-success btn-sm" onClick={() => updateStatus(e.id, 'active')}>Start</button>}
                    {e.status === 'active' && <button className="btn btn-danger btn-sm" onClick={() => updateStatus(e.id, 'completed')}>End</button>}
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

export default function AdminExams() {
  return <Suspense fallback={<DashboardLayout><div className="loading-spinner" style={{ margin: '60px auto' }} /></DashboardLayout>}><ExamsContent /></Suspense>;
}
