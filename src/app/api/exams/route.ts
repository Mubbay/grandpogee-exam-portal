import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { getExams, getExamById, createExam, updateExam, deleteExam, getExamsByCreator, getSettings } from '@/lib/db';
import { requireAuth, getCurrentUser } from '@/lib/auth';
import { Exam } from '@/lib/types';

export async function GET(request: NextRequest) {
  try {
    const className = request.nextUrl.searchParams.get('class');
    const date = request.nextUrl.searchParams.get('date');
    const forStudent = request.nextUrl.searchParams.get('student') === 'true';
    const session = request.nextUrl.searchParams.get('session');
    const term = request.nextUrl.searchParams.get('term');
    
    let exams = getExams();

    // For student portal - only show scheduled/active exams for their class and date
    if (forStudent && className && date) {
      exams = exams.filter(e => 
        e.className === className && e.date === date && 
        (e.status === 'scheduled' || e.status === 'active')
      );
      return NextResponse.json({ exams });
    }

    // For staff/admin - check auth
    const auth = await getCurrentUser();
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (auth.user.role === 'staff') {
      exams = getExamsByCreator(auth.user.id);
    }
    if (className) exams = exams.filter(e => e.className === className);
    if (date) exams = exams.filter(e => e.date === date);
    if (session) exams = exams.filter(e => e.session === session);
    if (term) exams = exams.filter(e => e.term === term);

    return NextResponse.json({ exams });
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuth();
    const body = await request.json();
    
    const settings = getSettings();
    const exam: Exam = {
      id: uuidv4(),
      title: body.title,
      subject: body.subject,
      className: body.className,
      date: body.date,
      startTime: body.startTime,
      duration: body.duration || 60,
      totalScore: body.totalScore || 100,
      status: 'draft',
      createdBy: auth.user.id,
      createdByName: auth.user.fullName,
      createdAt: new Date().toISOString(),
      questionCount: 0,
      shuffleQuestions: body.shuffleQuestions || false,
      instructions: body.instructions || '',
      session: body.session || settings.currentSession,
      term: body.term || settings.currentTerm,
    };

    createExam(exam);
    return NextResponse.json({ success: true, exam });
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await requireAuth();
    const body = await request.json();
    const { examId, ...updates } = body;
    
    if (!examId) return NextResponse.json({ error: 'Exam ID required' }, { status: 400 });
    
    const exam = getExamById(examId);
    if (!exam) return NextResponse.json({ error: 'Exam not found' }, { status: 404 });
    
    // Staff can only edit their own exams
    if (auth.user.role === 'staff' && exam.createdBy !== auth.user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const updated = updateExam(examId, updates);
    return NextResponse.json({ success: true, exam: updated });
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireAuth();
    const { examId } = await request.json();
    
    const exam = getExamById(examId);
    if (!exam) return NextResponse.json({ error: 'Exam not found' }, { status: 404 });
    
    if (auth.user.role === 'staff' && exam.createdBy !== auth.user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    deleteExam(examId);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
}
