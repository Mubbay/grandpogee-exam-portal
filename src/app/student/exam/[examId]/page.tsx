'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Exam, Question } from '@/lib/types';

export default function ExamPage() {
  const router = useRouter();
  const params = useParams();
  const examId = params.examId as string;
  const [exam, setExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [timeLeft, setTimeLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [studentName, setStudentName] = useState('');
  const [studentClass, setStudentClass] = useState('');
  const [showInstructions, setShowInstructions] = useState(true);
  const startTimeRef = useRef<number>(Date.now());
  const timerRef = useRef<ReturnType<typeof setInterval>>(undefined);

  const loadExam = (parsed: { fullName: string; className: string }) => {
    Promise.all([
      fetch(`/api/exams?student=true&class=${parsed.className}&date=${new Date().toISOString().split('T')[0]}`).then(r => r.json()),
      fetch(`/api/questions?examId=${examId}&student=true`).then(r => r.json()),
    ]).then(([examData, qData]) => {
      const foundExam = (examData.exams || []).find((e: Exam) => e.id === examId);
      if (!foundExam || foundExam.status !== 'active') {
        router.push('/student/dashboard');
        return;
      }
      setExam(foundExam);
      setQuestions(qData.questions || []);
      setTimeLeft(foundExam.duration * 60);
      startTimeRef.current = Date.now();

      // Restore saved progress
      const saved = localStorage.getItem(`exam_progress_${examId}`);
      if (saved) {
        const parsed2 = JSON.parse(saved);
        if (parsed2.answers) setAnswers(parsed2.answers);
        if (parsed2.currentQ) setCurrentQ(parsed2.currentQ);
        if (parsed2.flagged) setFlagged(new Set(parsed2.flagged));
        if (parsed2.startTime) {
          startTimeRef.current = parsed2.startTime;
          const elapsed = Math.floor((Date.now() - parsed2.startTime) / 1000);
          const remaining = foundExam.duration * 60 - elapsed;
          setTimeLeft(Math.max(0, remaining));
        }
      }
      setLoading(false);
    }).catch(() => { router.push('/student/dashboard'); });
  };

  useEffect(() => {
    const stored = localStorage.getItem('studentSession');
    if (!stored) { router.push('/'); return; }
    const parsed = JSON.parse(stored);
    setStudentName(parsed.fullName);
    setStudentClass(parsed.className);

    // Check if already attempted - use server check for retake flow
    fetch(`/api/results?checkStudent=${encodeURIComponent(parsed.fullName)}&checkExam=${examId}&checkClass=${parsed.className}`)
      .then(r => r.json()).then(d => {
        if (d.attempted) {
          setSubmitted(true); setLoading(false); return;
        }
        loadExam(parsed);
      }).catch(() => loadExam(parsed));
  }, [examId, router]); // eslint-disable-line react-hooks/exhaustive-deps

  // Save progress
  useEffect(() => {
    if (exam && !submitted) {
      localStorage.setItem(`exam_progress_${examId}`, JSON.stringify({
        answers, currentQ, flagged: Array.from(flagged), startTime: startTimeRef.current,
      }));
    }
  }, [answers, currentQ, flagged, exam, examId, submitted]);

  // Timer
  useEffect(() => {
    if (loading || submitted || showInstructions) return;
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) { handleSubmit(true); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [loading, submitted, showInstructions]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-submit when device turns off or tab closes
  useEffect(() => {
    if (loading || submitted || showInstructions || !exam) return;

    const autoSubmitBeacon = () => {
      const timeSpent = Math.floor((Date.now() - startTimeRef.current) / 1000);
      const progress = localStorage.getItem(`exam_progress_${examId}`);
      const savedAnswers = progress ? JSON.parse(progress).answers || {} : {};
      const blob = new Blob([JSON.stringify({ examId, studentName, studentClass, answers: savedAnswers, timeSpent })], { type: 'application/json' });
      navigator.sendBeacon('/api/results', blob);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        autoSubmitBeacon();
      }
    };

    const handleBeforeUnload = () => {
      autoSubmitBeacon();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [loading, submitted, showInstructions, exam, examId, studentName, studentClass]);

  const handleSubmit = useCallback(async (auto = false) => {
    if (submitting || submitted) return;
    setSubmitting(true);
    if (timerRef.current) clearInterval(timerRef.current);

    const timeSpent = Math.floor((Date.now() - startTimeRef.current) / 1000);
    try {
      const res = await fetch('/api/results', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ examId, studentName, studentClass, answers, timeSpent }),
      });
      const data = await res.json();
      if (data.success || data.error === 'ALREADY_ATTEMPTED') {
        setSubmitted(true);
        localStorage.removeItem(`exam_progress_${examId}`);
      }
    } catch { /* ignore */ }
    setSubmitting(false);
    setShowConfirm(false);
  }, [submitting, submitted, examId, studentName, studentClass, answers]);

  const selectAnswer = (qId: string, optionLabel: string) => {
    setAnswers(prev => ({ ...prev, [qId]: optionLabel }));
  };
  const toggleFlag = (qId: string) => {
    setFlagged(prev => { const n = new Set(prev); n.has(qId) ? n.delete(qId) : n.add(qId); return n; });
  };

  const formatTime = (s: number) => {
    const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); const sec = s % 60;
    return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`;
  };

  const timerClass = exam ? (timeLeft < exam.duration * 6 ? 'danger' : timeLeft < exam.duration * 15 ? 'warning' : '') : '';
  const answeredCount = Object.keys(answers).length;
  const unansweredCount = questions.length - answeredCount;

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}><div className="loading-spinner" /></div>;

  if (submitted) {
    return (
      <div className="student-hero">
        <div className="card slide-up" style={{ maxWidth: '480px', textAlign: 'center', padding: '48px' }}>
          <div style={{ fontSize: '4rem', marginBottom: '16px' }}>✅</div>
          <h2 style={{ marginBottom: '8px' }}>Exam Submitted!</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>Your answers have been recorded. Your teacher will review the results.</p>
          <button className="btn btn-accent" onClick={() => router.push('/student/dashboard')}>Back to Dashboard</button>
        </div>
      </div>
    );
  }

  if (showInstructions && exam) {
    return (
      <div className="student-hero">
        <div className="card slide-up" style={{ maxWidth: '560px', padding: '40px' }}>
          <h2 style={{ color: 'var(--accent)', marginBottom: '16px', textAlign: 'center' }}>📋 Exam Instructions</h2>
          <div style={{ background: 'rgba(15,23,42,0.5)', padding: '20px', borderRadius: 'var(--radius-md)', marginBottom: '20px' }}>
            <p><strong>Subject:</strong> {exam.subject}</p>
            <p><strong>Duration:</strong> {exam.duration} minutes</p>
            <p><strong>Total Questions:</strong> {questions.length}</p>
            <p><strong>Total Score:</strong> {exam.totalScore} marks</p>
            {exam.session && <p><strong>Session:</strong> {exam.session} — {exam.term}</p>}
          </div>
          {exam.instructions && <p style={{ color: 'var(--text-secondary)', marginBottom: '16px' }}>{exam.instructions}</p>}
          <ul style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: '1.8', paddingLeft: '20px', marginBottom: '24px' }}>
            <li>Answer all questions within the time limit</li>
            <li>Use the question navigator to jump between questions</li>
            <li>Flag questions you want to review later</li>
            <li>Your progress is auto-saved</li>
            <li>The exam will auto-submit when time expires</li>
            <li>Do not switch tabs during the exam</li>
          </ul>
          <button className="btn btn-accent btn-lg w-full" onClick={() => setShowInstructions(false)}>Begin Exam →</button>
        </div>
      </div>
    );
  }

  const q = questions[currentQ];

  return (
    <div className="exam-container fade-in" style={{ padding: '16px', paddingBottom: '200px' }}>
      {/* Header */}
      <div className="exam-header">
        <div className="exam-info">
          <h2>{exam?.subject}</h2>
          <p>{studentName} • {studentClass}{exam?.session ? ` • ${exam.session} (${exam.term})` : ''}</p>
        </div>
        <div className={`exam-timer ${timerClass}`}>{formatTime(timeLeft)}</div>
      </div>

      {/* Question */}
      {q && (
        <div className="question-card">
          <div className="question-number">Question {currentQ + 1} of {questions.length}</div>
          <div className="question-text">{q.questionText}</div>
          {q.imageUrl && <img src={q.imageUrl} alt="Question" className="question-image" />}
          
          {q.type === 'fill_blank' ? (
            <input type="text" className="form-input" placeholder="Type your answer..."
              value={answers[q.id] || ''} onChange={e => selectAnswer(q.id, e.target.value)} />
          ) : (
            <div className="option-list">
              {q.options.map(opt => (
                <div key={opt.label} className={`option-item ${answers[q.id] === opt.label ? 'selected' : ''}`}
                  onClick={() => selectAnswer(q.id, opt.label)}>
                  <div className="option-label">{opt.label}</div>
                  <div>{opt.value}</div>
                </div>
              ))}
            </div>
          )}

          <div className="exam-actions" style={{ marginTop: '24px' }}>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button className="btn btn-outline" disabled={currentQ === 0} onClick={() => setCurrentQ(p => p - 1)}>← Previous</button>
              <button className="btn btn-outline" disabled={currentQ === questions.length - 1} onClick={() => setCurrentQ(p => p + 1)}>Next →</button>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button className={`btn ${flagged.has(q.id) ? 'btn-accent' : 'btn-outline'}`} onClick={() => toggleFlag(q.id)}>
                {flagged.has(q.id) ? '🚩 Flagged' : '🏳️ Flag'}
              </button>
              <button className="btn btn-success" onClick={() => setShowConfirm(true)}>Submit Exam</button>
            </div>
          </div>
        </div>
      )}

      {/* Question Navigator */}
      <div className="exam-nav-panel">
        <h4 style={{ marginBottom: '12px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Question Navigator</h4>
        <div className="question-nav-grid">
          {questions.map((qq, i) => (
            <button key={qq.id}
              className={`question-nav-btn ${i === currentQ ? 'current' : ''} ${answers[qq.id] ? 'answered' : ''} ${flagged.has(qq.id) ? 'flagged' : ''}`}
              onClick={() => setCurrentQ(i)}>
              {i + 1}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: '16px', marginTop: '12px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          <span>🟢 Answered ({answeredCount})</span>
          <span>⬜ Unanswered ({unansweredCount})</span>
          <span>🟠 Flagged ({flagged.size})</span>
        </div>
      </div>

      {/* Submit Confirmation Modal */}
      {showConfirm && (
        <div className="modal-overlay" onClick={() => setShowConfirm(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Submit Exam?</h2>
              <button className="modal-close" onClick={() => setShowConfirm(false)}>×</button>
            </div>
            <div style={{ background: 'rgba(15,23,42,0.5)', padding: '16px', borderRadius: 'var(--radius-md)', marginBottom: '16px' }}>
              <p>Answered: <strong style={{ color: 'var(--success)' }}>{answeredCount}</strong> / {questions.length}</p>
              <p>Unanswered: <strong style={{ color: unansweredCount > 0 ? 'var(--warning)' : 'var(--success)' }}>{unansweredCount}</strong></p>
              <p>Flagged: <strong style={{ color: 'var(--accent)' }}>{flagged.size}</strong></p>
            </div>
            {unansweredCount > 0 && (
              <p style={{ color: 'var(--warning)', fontSize: '0.85rem', marginBottom: '16px' }}>
                ⚠️ You have {unansweredCount} unanswered question(s). Are you sure you want to submit?
              </p>
            )}
            <div className="modal-actions">
              <button className="btn btn-outline" onClick={() => setShowConfirm(false)}>Go Back</button>
              <button className="btn btn-success" onClick={() => handleSubmit(false)} disabled={submitting}>
                {submitting ? <span className="loading-spinner" /> : 'Confirm Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
