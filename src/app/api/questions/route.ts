import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { getQuestions, saveQuestions, addQuestion, updateQuestion, deleteQuestion } from '@/lib/db';
import { requireAuth, getCurrentUser } from '@/lib/auth';
import { Question } from '@/lib/types';

export async function GET(request: NextRequest) {
  try {
    const examId = request.nextUrl.searchParams.get('examId');
    const forStudent = request.nextUrl.searchParams.get('student') === 'true';
    if (!examId) return NextResponse.json({ error: 'Exam ID required' }, { status: 400 });

    let questions = getQuestions(examId);
    
    // Hide correct answers from students
    if (forStudent) {
      questions = questions.map(q => ({ ...q, correctAnswer: '' }));
    }

    return NextResponse.json({ questions });
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAuth();
    const body = await request.json();
    
    if (body.bulk && Array.isArray(body.questions)) {
      // Bulk add from CSV/Excel
      const questions: Question[] = body.questions.map((q: Record<string, string>, i: number) => ({
        id: uuidv4(),
        examId: body.examId,
        questionNumber: i + 1,
        type: q.type || 'objective',
        questionText: q.questionText || q.question,
        imageUrl: q.imageUrl || '',
        options: q.options || [
          { label: 'A', value: q.option_a || q.first_option || '' },
          { label: 'B', value: q.option_b || q.second_option || '' },
          { label: 'C', value: q.option_c || q.third_option || '' },
          { label: 'D', value: q.option_d || q.fourth_option || '' },
        ].filter((o: {label: string; value: string}) => o.value),
        correctAnswer: q.correctAnswer || q.correct_answer || q.correct_option || '',
      }));
      
      const existing = getQuestions(body.examId);
      const allQuestions = [...existing, ...questions];
      allQuestions.forEach((q, i) => q.questionNumber = i + 1);
      saveQuestions(body.examId, allQuestions);
      
      return NextResponse.json({ success: true, count: questions.length });
    }

    // Single question add
    const question: Question = {
      id: uuidv4(),
      examId: body.examId,
      questionNumber: body.questionNumber || (getQuestions(body.examId).length + 1),
      type: body.type || 'objective',
      questionText: body.questionText,
      imageUrl: body.imageUrl || '',
      options: body.options || [],
      correctAnswer: body.correctAnswer,
    };

    addQuestion(body.examId, question);
    return NextResponse.json({ success: true, question });
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    await requireAuth();
    const body = await request.json();
    const { examId, questionId, ...updates } = body;
    const updated = updateQuestion(examId, questionId, updates);
    if (!updated) return NextResponse.json({ error: 'Question not found' }, { status: 404 });
    return NextResponse.json({ success: true, question: updated });
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await requireAuth();
    const { examId, questionId } = await request.json();
    const deleted = deleteQuestion(examId, questionId);
    if (!deleted) return NextResponse.json({ error: 'Question not found' }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
}
