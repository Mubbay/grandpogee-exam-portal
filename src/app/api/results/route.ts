import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { getResults, getResultsByExam, submitResult, hasStudentAttempted, getQuestions, getExamById, deleteStudentResult, deleteResult } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { ExamResult } from '@/lib/types';

export async function GET(request: NextRequest) {
  try {
    const examId = request.nextUrl.searchParams.get('examId');
    const className = request.nextUrl.searchParams.get('class');
    const session = request.nextUrl.searchParams.get('session');
    const term = request.nextUrl.searchParams.get('term');
    // Check if student has already attempted (for retake flow)
    const checkStudent = request.nextUrl.searchParams.get('checkStudent');
    const checkExam = request.nextUrl.searchParams.get('checkExam');
    const checkClass = request.nextUrl.searchParams.get('checkClass');

    if (checkStudent && checkExam && checkClass) {
      const attempted = hasStudentAttempted(checkExam, checkStudent, checkClass);
      return NextResponse.json({ attempted });
    }
    
    // Staff/admin viewing results
    const auth = await getCurrentUser();
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    let results = examId ? getResultsByExam(examId) : getResults();
    
    if (auth.user.role === 'staff') {
      // Staff can only see results for their exams
      const staffExamIds = new Set(
        (await import('@/lib/db')).getExamsByCreator(auth.user.id).map(e => e.id)
      );
      results = results.filter(r => staffExamIds.has(r.examId));
    }
    
    if (className) results = results.filter(r => r.className === className);
    if (session) results = results.filter(r => r.session === session);
    if (term) results = results.filter(r => r.term === term);

    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { examId, studentName, studentClass, answers, timeSpent, retake } = body;
    
    if (!examId || !studentName || !studentClass) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Check if already attempted
    if (hasStudentAttempted(examId, studentName, studentClass)) {
      if (retake) {
        // Student confirmed retake - delete old result first
        deleteStudentResult(examId, studentName, studentClass);
      } else {
        return NextResponse.json({ error: 'ALREADY_ATTEMPTED', message: 'This name has already submitted this exam' }, { status: 409 });
      }
    }

    const exam = getExamById(examId);
    if (!exam) return NextResponse.json({ error: 'Exam not found' }, { status: 404 });
    if (exam.status !== 'active') {
      return NextResponse.json({ error: 'Exam is not active' }, { status: 400 });
    }

    // Calculate score
    const questions = getQuestions(examId);
    let correctCount = 0;
    questions.forEach(q => {
      if (answers[q.id] && answers[q.id].toUpperCase() === q.correctAnswer.toUpperCase()) {
        correctCount++;
      }
    });

    const totalQuestions = questions.length;
    const scorePerQuestion = totalQuestions > 0 ? exam.totalScore / totalQuestions : 0;
    const score = Math.round(correctCount * scorePerQuestion * 100) / 100;
    const percentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

    const result: ExamResult = {
      id: uuidv4(),
      examId,
      examTitle: exam.title,
      subject: exam.subject,
      className: exam.className,
      studentName,
      studentClass,
      answers: answers || {},
      score,
      totalScore: exam.totalScore,
      percentage,
      submittedAt: new Date().toISOString(),
      timeSpent: timeSpent || 0,
      session: exam.session || '',
      term: exam.term || '',
    };

    submitResult(result);
    return NextResponse.json({ success: true, message: 'Exam submitted successfully!' });
  } catch (error) {
    console.error('Submit result error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await getCurrentUser();
    if (!auth || auth.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { resultId } = await request.json();
    if (!resultId) return NextResponse.json({ error: 'Result ID required' }, { status: 400 });
    const deleted = deleteResult(resultId);
    if (!deleted) return NextResponse.json({ error: 'Result not found' }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
