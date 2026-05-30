'use client';
import DashboardLayout from '@/components/DashboardLayout';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { SCHOOL_CLASSES, DEFAULT_SUBJECTS, SCORE_OPTIONS } from '@/lib/types';

export default function CreateExam() {
  const router = useRouter();
  const [form, setForm] = useState({
    title: '', subject: '', className: '', date: '', startTime: '',
    duration: 60, totalScore: 100, shuffleQuestions: false, instructions: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [allSubjects, setAllSubjects] = useState<string[]>([...DEFAULT_SUBJECTS]);

  useEffect(() => {
    fetch('/api/settings').then(r => r.json()).then(d => {
      if (d.settings?.customSubjects?.length) {
        const merged = [...new Set([...DEFAULT_SUBJECTS, ...d.settings.customSubjects])].sort();
        setAllSubjects(merged);
      }
    }).catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title || !form.subject || !form.className || !form.date || !form.startTime) {
      setError('Please fill in all required fields'); return;
    }
    setLoading(true); setError('');
    try {
      const res = await fetch('/api/exams', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        router.push(`/staff/exams/${data.exam.id}`);
      } else { setError(data.error || 'Failed to create exam'); }
    } catch { setError('Network error'); }
    setLoading(false);
  };

  const u = (field: string, value: any) => setForm(f => ({ ...f, [field]: value }));

  return (
    <DashboardLayout>
      <div className="page-header"><h1>Create New Exam</h1><p>Set up your exam details</p></div>
      
      <div className="card" style={{ maxWidth: '700px' }}>
        {error && <div style={{ background: 'var(--error-bg)', color: 'var(--error)', padding: '10px 14px', borderRadius: 'var(--radius-md)', marginBottom: '16px', fontSize: '0.85rem' }}>{error}</div>}
        
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Exam Title *</label>
            <input className="form-input" placeholder="e.g. First Term Mathematics Test" value={form.title}
              onChange={e => u('title', e.target.value)} />
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Subject *</label>
              <select className="form-select" value={form.subject} onChange={e => u('subject', e.target.value)}>
                <option value="">Select Subject</option>
                {allSubjects.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Class *</label>
              <select className="form-select" value={form.className} onChange={e => u('className', e.target.value)}>
                <option value="">Select Class</option>
                {SCHOOL_CLASSES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Date *</label>
              <input type="date" className="form-input" value={form.date} onChange={e => u('date', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Start Time *</label>
              <input type="time" className="form-input" value={form.startTime} onChange={e => u('startTime', e.target.value)} />
            </div>
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Duration (minutes)</label>
              <input type="number" className="form-input" value={form.duration} min={5} max={300}
                onChange={e => u('duration', parseInt(e.target.value) || 60)} />
            </div>
            <div className="form-group">
              <label className="form-label">Total Score</label>
              <select className="form-select" value={form.totalScore} onChange={e => u('totalScore', parseInt(e.target.value))}>
                {SCORE_OPTIONS.map(s => <option key={s} value={s}>Over {s}</option>)}
                <option value="0">Custom</option>
              </select>
            </div>
          </div>

          {form.totalScore === 0 && (
            <div className="form-group">
              <label className="form-label">Custom Total Score</label>
              <input type="number" className="form-input" placeholder="Enter custom score" min={1}
                onChange={e => u('totalScore', parseInt(e.target.value) || 100)} />
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Instructions (optional)</label>
            <textarea className="form-textarea" placeholder="Instructions shown to students before the exam..."
              value={form.instructions} onChange={e => u('instructions', e.target.value)} />
          </div>

          <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input type="checkbox" id="shuffle" checked={form.shuffleQuestions}
              onChange={e => u('shuffleQuestions', e.target.checked)} />
            <label htmlFor="shuffle" style={{ fontSize: '0.9rem', cursor: 'pointer' }}>Shuffle questions for each student</label>
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
            <button type="submit" className="btn btn-accent btn-lg" disabled={loading}>
              {loading ? <span className="loading-spinner" /> : 'Create Exam'}
            </button>
            <button type="button" className="btn btn-outline btn-lg" onClick={() => router.back()}>Cancel</button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
