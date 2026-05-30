'use client';
import DashboardLayout from '@/components/DashboardLayout';
import { useState, useEffect } from 'react';
import { SCHOOL_CLASSES, TERMS } from '@/lib/types';

export default function AdminResults() {
  const [results, setResults] = useState<any[]>([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSession, setSelectedSession] = useState('');
  const [selectedTerm, setSelectedTerm] = useState('');
  const [sessions, setSessions] = useState<string[]>([]);
  const [settings, setSettings] = useState<any>({});

  useEffect(() => {
    fetch('/api/settings').then(r => r.json()).then(d => {
      if (d.settings) {
        setSettings(d.settings);
        setSelectedSession(d.settings.currentSession || '');
        setSelectedTerm(d.settings.currentTerm || '');
      }
    });
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (selectedClass) params.set('class', selectedClass);
    if (selectedSession) params.set('session', selectedSession);
    if (selectedTerm) params.set('term', selectedTerm);
    fetch(`/api/results?${params}`).then(r => r.json()).then(d => {
      const res = d.results || [];
      setResults(res);
      // Extract unique sessions
      const uniqueSessions = [...new Set(res.map((r: any) => r.session).filter(Boolean))] as string[];
      if (settings.currentSession && !uniqueSessions.includes(settings.currentSession)) {
        uniqueSessions.unshift(settings.currentSession);
      }
      setSessions(uniqueSessions);
    });
  }, [selectedClass, selectedSession, selectedTerm, settings.currentSession]);

  // Group by exam
  const grouped: Record<string, any[]> = {};
  results.forEach(r => {
    const key = `${r.examId}_${r.subject}_${r.className}`;
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(r);
  });

  const printResults = (examResults: any[], examTitle: string) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const r0 = examResults[0];
    printWindow.document.write(`
      <html><head><title>${examTitle} Results</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 20px; color: #333; }
        h1 { font-size: 18px; text-align: center; margin-bottom: 4px; }
        h2 { font-size: 14px; text-align: center; color: #666; margin-bottom: 16px; }
        .info { text-align: center; margin-bottom: 16px; font-size: 13px; color: #555; }
        table { width: 100%; border-collapse: collapse; margin-top: 12px; }
        th, td { border: 1px solid #ccc; padding: 8px 10px; text-align: left; font-size: 12px; }
        th { background: #f0f0f0; font-weight: bold; }
        .footer { margin-top: 24px; text-align: center; font-size: 11px; color: #999; }
        @media print { button { display: none; } }
      </style></head><body>
      <h1>${settings.schoolName || 'Grand Apogee Academy'}</h1>
      <h2>Examination Results</h2>
      <div class="info">
        <strong>Subject:</strong> ${r0.subject} &nbsp;|&nbsp; 
        <strong>Class:</strong> ${r0.className} &nbsp;|&nbsp;
        <strong>Session:</strong> ${r0.session || 'N/A'} &nbsp;|&nbsp;
        <strong>Term:</strong> ${r0.term || 'N/A'}
      </div>
      <table>
        <thead><tr><th>S/N</th><th>Student Name</th><th>Class</th><th>Score</th><th>Total</th><th>%</th><th>Time (min)</th></tr></thead>
        <tbody>${examResults.map((r, i) => `
          <tr><td>${i + 1}</td><td>${r.studentName}</td><td>${r.studentClass}</td><td>${r.score}</td><td>${r.totalScore}</td><td>${r.percentage}%</td><td>${Math.round(r.timeSpent / 60)}</td></tr>
        `).join('')}</tbody>
      </table>
      <div class="footer">Printed on ${new Date().toLocaleDateString('en-NG', { dateStyle: 'long' })} — ${settings.portalName || 'Grand Apogee Academy Exam Portal'}</div>
      <br/><button onclick="window.print()">🖨️ Print</button>
      </body></html>
    `);
    printWindow.document.close();
  };

  return (
    <DashboardLayout>
      <div className="page-header"><h1>All Results</h1><p>View results across all exams, sessions, and classes — results are stored permanently</p></div>
      
      {/* Session & Term Filter */}
      <div className="card mb-4" style={{ display: 'flex', gap: '16px', alignItems: 'flex-end', flexWrap: 'wrap', padding: '16px 20px' }}>
        <div className="form-group" style={{ margin: 0, minWidth: '140px' }}>
          <label className="form-label" style={{ marginBottom: '4px' }}>Session</label>
          <select className="form-select" value={selectedSession} onChange={e => setSelectedSession(e.target.value)} style={{ padding: '8px 12px' }}>
            <option value="">All Sessions</option>
            {sessions.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="form-group" style={{ margin: 0, minWidth: '120px' }}>
          <label className="form-label" style={{ marginBottom: '4px' }}>Term</label>
          <select className="form-select" value={selectedTerm} onChange={e => setSelectedTerm(e.target.value)} style={{ padding: '8px 12px' }}>
            <option value="">All Terms</option>
            {TERMS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <button className="btn btn-outline btn-sm" onClick={() => { setSelectedSession(''); setSelectedTerm(''); setSelectedClass(''); }}>Clear Filters</button>
      </div>

      {/* Class Filter */}
      <div style={{ marginBottom: '16px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <button className={`btn ${!selectedClass ? 'btn-accent' : 'btn-outline'} btn-sm`} onClick={() => setSelectedClass('')}>All Classes</button>
        {SCHOOL_CLASSES.map(c => (
          <button key={c} className={`btn ${selectedClass === c ? 'btn-accent' : 'btn-outline'} btn-sm`} onClick={() => setSelectedClass(c)}>{c}</button>
        ))}
      </div>
      
      {Object.keys(grouped).length === 0 ? (
        <div className="empty-state card"><h3>No Results Found</h3><p style={{ marginTop: '4px' }}>Try changing the session, term, or class filter.</p></div>
      ) : (
        Object.entries(grouped).map(([key, rList]) => (
          <div key={key} className="card mb-4">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
              <div>
                <h3>{rList[0].examTitle || rList[0].subject}</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                  {rList[0].subject} • {rList[0].className} • {rList.length} submissions
                  {rList[0].session && <> • <span style={{ color: 'var(--accent)' }}>{rList[0].session}</span></>}
                  {rList[0].term && <> • {rList[0].term}</>}
                </p>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button className="btn btn-primary btn-sm" onClick={() => window.open(`/api/results/download?examId=${rList[0].examId}`, '_blank')}>📥 Download</button>
                <button className="btn btn-outline btn-sm" onClick={() => printResults(rList, rList[0].examTitle || rList[0].subject)}>🖨️ Print</button>
                <a href={`/staff/exams/${rList[0].examId}`} className="btn btn-ghost btn-sm">View Exam →</a>
              </div>
            </div>
            <div className="table-wrapper">
              <table className="data-table">
                <thead><tr><th>S/N</th><th>Student</th><th>Class</th><th>Score</th><th>%</th><th>Time</th></tr></thead>
                <tbody>
                  {rList.map((r, i) => (
                    <tr key={r.id}>
                      <td>{i+1}</td><td style={{ fontWeight: 600 }}>{r.studentName}</td><td>{r.studentClass}</td>
                      <td>{r.score}/{r.totalScore}</td>
                      <td><span className={`badge ${r.percentage >= 50 ? 'badge-success' : 'badge-error'}`}>{r.percentage}%</span></td>
                      <td>{Math.round(r.timeSpent/60)}min</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))
      )}
    </DashboardLayout>
  );
}
