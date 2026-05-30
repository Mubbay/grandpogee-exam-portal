'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Exam, StudentSession } from '@/lib/types';

export default function StudentDashboard() {
  const router = useRouter();
  const [session, setSession] = useState<StudentSession | null>(null);
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [attemptedExams, setAttemptedExams] = useState<Set<string>>(new Set());
  const [retakeModal, setRetakeModal] = useState<Exam | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem('studentSession');
    if (!stored) { router.push('/'); return; }
    const parsed = JSON.parse(stored);
    if (!parsed.fullName || !parsed.className) { router.push('/'); return; }
    setSession(parsed);
  }, [router]);

  const fetchExams = useCallback(async () => {
    if (!session) return;
    try {
      const today = new Date().toISOString().split('T')[0];
      const res = await fetch(`/api/exams?student=true&class=${session.className}&date=${today}`);
      const data = await res.json();
      const examList: Exam[] = data.exams || [];
      setExams(examList);
      
      // Check which exams student already attempted (server-side)
      const attempted = new Set<string>();
      for (const exam of examList) {
        try {
          const r = await fetch(`/api/results?checkStudent=${encodeURIComponent(session.fullName)}&checkExam=${exam.id}&checkClass=${session.className}`);
          const d = await r.json();
          if (d.attempted) attempted.add(exam.id);
        } catch { /* ignore */ }
      }
      setAttemptedExams(attempted);
    } catch { /* ignore */ }
    setLoading(false);
  }, [session]);

  useEffect(() => { fetchExams(); const interval = setInterval(fetchExams, 15000); return () => clearInterval(interval); }, [fetchExams]);

  const handleLogout = () => { localStorage.removeItem('studentSession'); router.push('/'); };

  const handleStartExam = async (exam: Exam) => {
    // Check if this name already attempted
    try {
      const r = await fetch(`/api/results?checkStudent=${encodeURIComponent(session!.fullName)}&checkExam=${exam.id}&checkClass=${session!.className}`);
      const d = await r.json();
      if (d.attempted) {
        // Show retake confirmation
        setRetakeModal(exam);
        return;
      }
    } catch { /* proceed */ }
    router.push(`/student/exam/${exam.id}`);
  };

  const confirmRetake = async () => {
    if (!retakeModal || !session) return;
    // Delete old result and start fresh
    try {
      await fetch('/api/results', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examId: retakeModal.id,
          studentName: session.fullName,
          studentClass: session.className,
          answers: {},
          timeSpent: 0,
          retake: true,
        }),
      });
    } catch { /* ignore */ }
    // Clear progress and go
    localStorage.removeItem(`exam_progress_${retakeModal.id}`);
    setRetakeModal(null);
    router.push(`/student/exam/${retakeModal.id}`);
  };

  const handleDifferentPerson = () => {
    // Treat as different person — just go to exam directly
    if (!retakeModal) return;
    localStorage.removeItem(`exam_progress_${retakeModal.id}`);
    setRetakeModal(null);
    router.push(`/student/exam/${retakeModal.id}`);
  };

  const getExamStatus = (exam: Exam) => {
    if (attemptedExams.has(exam.id)) return { label: 'Completed', class: 'badge-success', canStart: false };
    if (exam.status === 'active') return { label: 'Active — Start Now', class: 'badge-success', canStart: true };
    return { label: `Scheduled — ${exam.startTime}`, class: 'badge-warning', canStart: false };
  };

  if (!session) return null;

  return (
    <div className="page-container fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', color: 'var(--accent)' }}>Welcome, {session.fullName}</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Class: {session.className} • {new Date().toLocaleDateString('en-NG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
        </div>
        <button onClick={handleLogout} className="btn btn-outline btn-sm">Exit Portal</button>
      </div>

      <h2 style={{ marginBottom: '16px' }}>Today&apos;s Exams</h2>

      {loading ? (
        <div className="text-center" style={{ padding: '60px' }}><div className="loading-spinner" style={{ margin: '0 auto' }} /></div>
      ) : exams.length === 0 ? (
        <div className="empty-state card">
          <div className="empty-icon">📝</div>
          <h3>No Exams Scheduled</h3>
          <p>There are no exams scheduled for your class today. Check back later.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '16px' }}>
          {exams.map(exam => {
            const status = getExamStatus(exam);
            return (
              <div key={exam.id} className="card card-glow" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                  <h3 style={{ marginBottom: '4px' }}>{exam.title}</h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                    {exam.subject} • {exam.duration} minutes • Score: {exam.totalScore} marks
                  </p>
                  <span className={`badge ${status.class}`} style={{ marginTop: '8px' }}>{status.label}</span>
                </div>
                {status.canStart && (
                  <button className="btn btn-accent" onClick={() => handleStartExam(exam)}>
                    Start Exam →
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Retake Confirmation Modal */}
      {retakeModal && (
        <div className="modal-overlay" onClick={() => setRetakeModal(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>⚠️ Name Already Submitted</h2>
              <button className="modal-close" onClick={() => setRetakeModal(null)}>×</button>
            </div>
            <div style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', padding: '16px', borderRadius: 'var(--radius-md)', marginBottom: '16px' }}>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                A student named <strong style={{ color: 'var(--accent)' }}>&quot;{session.fullName}&quot;</strong> has already submitted <strong>{retakeModal.title}</strong>.
              </p>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '20px' }}>
              Are you the same person who submitted before and want to retake the exam? Or are you a different student with the same name?
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button className="btn btn-accent w-full" onClick={confirmRetake}>
                🔄 Yes, I&apos;m the same person — Retake exam
              </button>
              <button className="btn btn-primary w-full" onClick={handleDifferentPerson}>
                👤 No, I&apos;m a different person with the same name
              </button>
              <button className="btn btn-outline w-full" onClick={() => setRetakeModal(null)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
