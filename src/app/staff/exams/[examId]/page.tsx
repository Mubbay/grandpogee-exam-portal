'use client';
import DashboardLayout from '@/components/DashboardLayout';
import { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import { Exam, Question } from '@/lib/types';

export default function ExamDetail() {
  const params = useParams();
  const examId = params.examId as string;
  const [exam, setExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [tab, setTab] = useState<'questions' | 'results' | 'upload'>('questions');
  const [results, setResults] = useState<any[]>([]);
  const [showAddQ, setShowAddQ] = useState(false);
  const [newQ, setNewQ] = useState({ questionText: '', type: 'objective', options: [{ label: 'A', value: '' }, { label: 'B', value: '' }, { label: 'C', value: '' }, { label: 'D', value: '' }], correctAnswer: '', imageUrl: '' });
  const [loading, setLoading] = useState(true);
  const [emailModal, setEmailModal] = useState(false);
  const [emailTo, setEmailTo] = useState('');
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const fetchData = () => {
    Promise.all([
      fetch(`/api/exams`).then(r => r.json()),
      fetch(`/api/questions?examId=${examId}`).then(r => r.json()),
      fetch(`/api/results?examId=${examId}`).then(r => r.json()),
    ]).then(([exData, qData, rData]) => {
      const found = (exData.exams || []).find((e: Exam) => e.id === examId);
      setExam(found || null);
      setQuestions(qData.questions || []);
      setResults(rData.results || []);
      setLoading(false);
    });
  };

  useEffect(() => { fetchData(); }, [examId]); // eslint-disable-line

  const addQuestion = async () => {
    if (!newQ.questionText) return;
    await fetch('/api/questions', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ examId, ...newQ }),
    });
    setNewQ({ questionText: '', type: 'objective', options: [{ label: 'A', value: '' }, { label: 'B', value: '' }, { label: 'C', value: '' }, { label: 'D', value: '' }], correctAnswer: '', imageUrl: '' });
    setShowAddQ(false);
    fetchData();
  };

  const deleteQuestion = async (qId: string) => {
    if (!confirm('Delete this question?')) return;
    await fetch('/api/questions', {
      method: 'DELETE', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ examId, questionId: qId }),
    });
    fetchData();
  };

  const updateStatus = async (status: string) => {
    await fetch('/api/exams', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ examId, status }),
    });
    fetchData();
  };

  const handleCSVUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const lines = text.split('\n').filter(l => l.trim());
    if (lines.length < 2) { setToast('File must have headers and at least one question'); return; }

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/\s+/g, '_'));
    const questionsData = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim().replace(/^"|"$/g, ''));
      const row: Record<string, string> = {};
      headers.forEach((h, j) => { row[h] = values[j] || ''; });

      questionsData.push({
        question: row.question || row.question_text || '',
        option_a: row.option_a || row.first_option || row.a || '',
        option_b: row.option_b || row.second_option || row.b || '',
        option_c: row.option_c || row.third_option || row.c || '',
        option_d: row.option_d || row.fourth_option || row.d || '',
        correct_answer: row.correct_answer || row.correct_option || row.answer || '',
        type: 'objective',
      });
    }

    await fetch('/api/questions', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ examId, bulk: true, questions: questionsData }),
    });
    setToast(`${questionsData.length} questions uploaded!`);
    fetchData();
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('image', file);
    const res = await fetch('/api/upload', { method: 'POST', body: formData });
    const data = await res.json();
    if (data.imageUrl) {
      setNewQ(q => ({ ...q, imageUrl: data.imageUrl }));
    }
  };

  const downloadResults = () => { window.open(`/api/results/download?examId=${examId}`, '_blank'); };

  const emailResults = async () => {
    if (!emailTo) return;
    setSending(true);
    await fetch('/api/results/email', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ examId, email: emailTo }),
    });
    setSending(false);
    setEmailModal(false);
    setToast('Results sent to email!');
  };

  if (loading) return <DashboardLayout><div className="text-center" style={{ padding: '60px' }}><div className="loading-spinner" style={{ margin: '0 auto' }} /></div></DashboardLayout>;
  if (!exam) return <DashboardLayout><div className="empty-state"><h3>Exam not found</h3></div></DashboardLayout>;

  return (
    <DashboardLayout>
      {toast && <div className="toast-container"><div className="toast toast-success" onClick={() => setToast('')}>✓ {toast}</div></div>}

      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1>{exam.title}</h1>
          <p>{exam.subject} • {exam.className} • {exam.date} at {exam.startTime} • {exam.duration}min • Score: /{exam.totalScore}
            {exam.session && <> • <span style={{ color: 'var(--accent)' }}>{exam.session}</span> ({exam.term})</>}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          {exam.status === 'draft' && <button className="btn btn-primary" onClick={() => updateStatus('scheduled')}>📅 Schedule</button>}
          {exam.status === 'scheduled' && <button className="btn btn-success" onClick={() => updateStatus('active')}>▶ Start Exam</button>}
          {exam.status === 'active' && <button className="btn btn-danger" onClick={() => updateStatus('completed')}>⏹ End Exam</button>}
          <span className={`badge ${exam.status === 'active' ? 'badge-success' : exam.status === 'completed' ? 'badge-info' : 'badge-warning'}`} style={{ alignSelf: 'center' }}>{exam.status}</span>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '24px', borderBottom: '1px solid var(--border)', paddingBottom: '4px' }}>
        {['questions', 'upload', 'results'].map(t => (
          <button key={t} className={`btn btn-ghost ${tab === t ? '' : ''}`}
            style={{ borderBottom: tab === t ? '2px solid var(--accent)' : 'none', borderRadius: 0, color: tab === t ? 'var(--accent)' : 'var(--text-secondary)' }}
            onClick={() => setTab(t as any)}>
            {t === 'questions' ? `📝 Questions (${questions.length})` : t === 'upload' ? '📤 Upload CSV' : `📊 Results (${results.length})`}
          </button>
        ))}
      </div>

      {/* Questions Tab */}
      {tab === 'questions' && (
        <div>
          <button className="btn btn-accent mb-4" onClick={() => setShowAddQ(true)}>+ Add Question</button>
          
          {showAddQ && (
            <div className="card mb-4 slide-up">
              <h3 style={{ marginBottom: '16px' }}>Add New Question</h3>
              <div className="form-group">
                <label className="form-label">Question Type</label>
                <select className="form-select" value={newQ.type} onChange={e => setNewQ(q => ({ ...q, type: e.target.value }))}>
                  <option value="objective">Objective (MCQ)</option>
                  <option value="true_false">True / False</option>
                  <option value="fill_blank">Fill in the Blank</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Question Text</label>
                <textarea className="form-textarea" value={newQ.questionText} onChange={e => setNewQ(q => ({ ...q, questionText: e.target.value }))} placeholder="Enter the question..." />
              </div>
              <div className="form-group">
                <label className="form-label">Image (optional)</label>
                <input type="file" accept="image/*" ref={imageInputRef} onChange={handleImageUpload} style={{ fontSize: '0.85rem' }} />
                {newQ.imageUrl && <img src={newQ.imageUrl} alt="Preview" style={{ maxWidth: '200px', marginTop: '8px', borderRadius: 'var(--radius-md)' }} />}
              </div>
              {newQ.type === 'objective' && (
                <>
                  {newQ.options.map((opt, i) => (
                    <div key={i} className="form-group" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <span style={{ fontWeight: 700, minWidth: '24px' }}>{opt.label}.</span>
                      <input className="form-input" value={opt.value} placeholder={`Option ${opt.label}`}
                        onChange={e => { const opts = [...newQ.options]; opts[i].value = e.target.value; setNewQ(q => ({ ...q, options: opts })); }} />
                    </div>
                  ))}
                  <button className="btn btn-ghost btn-sm mb-4" onClick={() => {
                    const nextLabel = String.fromCharCode(65 + newQ.options.length);
                    setNewQ(q => ({ ...q, options: [...q.options, { label: nextLabel, value: '' }] }));
                  }}>+ Add Option</button>
                </>
              )}
              {newQ.type === 'true_false' && (
                <div className="form-group">
                  <label className="form-label">Options are automatically True/False</label>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Correct Answer</label>
                <select className="form-select" value={newQ.correctAnswer} onChange={e => setNewQ(q => ({ ...q, correctAnswer: e.target.value }))}>
                  <option value="">Select correct answer</option>
                  {newQ.type === 'true_false' ? (
                    <><option value="A">True</option><option value="B">False</option></>
                  ) : newQ.type === 'fill_blank' ? (
                    <option value="">Type answer below</option>
                  ) : (
                    newQ.options.map(o => <option key={o.label} value={o.label}>{o.label}. {o.value || '(empty)'}</option>)
                  )}
                </select>
                {newQ.type === 'fill_blank' && (
                  <input className="form-input mt-2" placeholder="Correct answer text" value={newQ.correctAnswer}
                    onChange={e => setNewQ(q => ({ ...q, correctAnswer: e.target.value }))} />
                )}
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button className="btn btn-accent" onClick={addQuestion}>Save Question</button>
                <button className="btn btn-outline" onClick={() => setShowAddQ(false)}>Cancel</button>
              </div>
            </div>
          )}

          {questions.length === 0 ? (
            <div className="empty-state card"><div className="empty-icon">❓</div><h3>No Questions Added</h3><p>Add questions manually or upload a CSV file.</p></div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {questions.map(q => (
                <div key={q.id} className="card" style={{ padding: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <span style={{ color: 'var(--accent)', fontWeight: 700, marginRight: '8px' }}>Q{q.questionNumber}.</span>
                      <span>{q.questionText}</span>
                      {q.imageUrl && <img src={q.imageUrl} alt="" style={{ display: 'block', maxWidth: '150px', marginTop: '8px', borderRadius: 'var(--radius-sm)' }} />}
                      <div style={{ marginTop: '8px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        {q.options.map(o => <span key={o.label} style={{ marginRight: '16px', color: o.label === q.correctAnswer ? 'var(--success)' : 'inherit' }}>
                          {o.label}. {o.value} {o.label === q.correctAnswer && '✓'}
                        </span>)}
                      </div>
                    </div>
                    <button className="btn btn-ghost btn-sm" style={{ color: 'var(--error)' }} onClick={() => deleteQuestion(q.id)}>🗑</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Upload Tab */}
      {tab === 'upload' && (
        <div>
          <div className="card mb-4">
            <h3 style={{ marginBottom: '12px' }}>Upload Questions from CSV</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '16px', fontSize: '0.9rem' }}>
              Upload a CSV file with the following columns:<br />
              <code style={{ background: 'rgba(255,255,255,0.05)', padding: '2px 6px', borderRadius: '4px', fontSize: '0.8rem' }}>
                question, option_a, option_b, option_c, option_d, correct_answer
              </code><br />
              The <code>correct_answer</code> should be the letter of the correct option (A, B, C, or D).<br/>
              <em>Note: CSV upload only works for objective questions without images.</em>
            </p>
            <div className="file-upload-zone" onClick={() => fileInputRef.current?.click()}>
              <div style={{ fontSize: '2rem', marginBottom: '8px' }}>📄</div>
              <p style={{ fontWeight: 600 }}>Click to upload CSV file</p>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Supports .csv files</p>
            </div>
            <input type="file" ref={fileInputRef} accept=".csv" onChange={handleCSVUpload} style={{ display: 'none' }} />
          </div>
          <div className="card">
            <h3 style={{ marginBottom: '12px' }}>Sample CSV Format</h3>
            <pre style={{ background: 'rgba(15,23,42,0.5)', padding: '16px', borderRadius: 'var(--radius-md)', overflow: 'auto', fontSize: '0.8rem', lineHeight: '1.6' }}>
{`question,option_a,option_b,option_c,option_d,correct_answer
What is 2+2?,3,4,5,6,B
What is the capital of Nigeria?,Lagos,Abuja,Kano,Ibadan,B
H2O is the formula for?,Salt,Water,Sugar,Oil,B`}
            </pre>
          </div>
        </div>
      )}

      {/* Results Tab */}
      {tab === 'results' && (
        <div>
          {results.length > 0 && (
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
              <button className="btn btn-primary" onClick={downloadResults}>📥 Download CSV</button>
              <button className="btn btn-outline" onClick={() => setEmailModal(true)}>📧 Send to Email</button>
              <button className="btn btn-outline" onClick={() => {
                const w = window.open('', '_blank');
                if (!w) return;
                w.document.write(`<html><head><title>${exam.title} Results</title>
                <style>body{font-family:Arial;padding:20px}h1{font-size:18px;text-align:center}h2{font-size:14px;text-align:center;color:#666}
                .info{text-align:center;margin:12px 0;font-size:13px;color:#555}
                table{width:100%;border-collapse:collapse;margin-top:12px}th,td{border:1px solid #ccc;padding:8px;font-size:12px;text-align:left}
                th{background:#f0f0f0}@media print{button{display:none}}</style></head><body>
                <h1>${exam.title}</h1><h2>${exam.subject} • ${exam.className}</h2>
                <div class="info"><strong>Session:</strong> ${exam.session || 'N/A'} | <strong>Term:</strong> ${exam.term || 'N/A'} | <strong>Date:</strong> ${exam.date}</div>
                <table><thead><tr><th>S/N</th><th>Student Name</th><th>Class</th><th>Score</th><th>Total</th><th>%</th><th>Time</th></tr></thead>
                <tbody>${results.map((r: any, i: number) => `<tr><td>${i+1}</td><td>${r.studentName}</td><td>${r.studentClass}</td><td>${r.score}</td><td>${r.totalScore}</td><td>${r.percentage}%</td><td>${Math.round(r.timeSpent/60)}min</td></tr>`).join('')}</tbody></table>
                <br/><button onclick="window.print()">🖨️ Print</button></body></html>`);
                w.document.close();
              }}>🖨️ Print Results</button>
            </div>
          )}
          {results.length === 0 ? (
            <div className="empty-state card"><div className="empty-icon">📊</div><h3>No Results Yet</h3><p>Results will appear here once students submit the exam.</p></div>
          ) : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead><tr><th>S/N</th><th>Student Name</th><th>Class</th><th>Score</th><th>Percentage</th><th>Time Spent</th><th>Submitted</th></tr></thead>
                <tbody>
                  {results.map((r, i) => (
                    <tr key={r.id}>
                      <td>{i + 1}</td>
                      <td style={{ fontWeight: 600 }}>{r.studentName}</td>
                      <td>{r.studentClass}</td>
                      <td>{r.score}/{r.totalScore}</td>
                      <td><span className={`badge ${r.percentage >= 50 ? 'badge-success' : 'badge-error'}`}>{r.percentage}%</span></td>
                      <td>{Math.round(r.timeSpent / 60)}min</td>
                      <td>{new Date(r.submittedAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Email Modal */}
      {emailModal && (
        <div className="modal-overlay" onClick={() => setEmailModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2>Send Results to Email</h2><button className="modal-close" onClick={() => setEmailModal(false)}>×</button></div>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input type="email" className="form-input" placeholder="email@example.com" value={emailTo} onChange={e => setEmailTo(e.target.value)} />
            </div>
            <div className="modal-actions">
              <button className="btn btn-outline" onClick={() => setEmailModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={emailResults} disabled={sending}>{sending ? <span className="loading-spinner" /> : 'Send'}</button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
