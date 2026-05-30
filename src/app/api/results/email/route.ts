import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { getResultsByExam, getExamById } from '@/lib/db';
import { sendResultsEmail } from '@/lib/email';

export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuth();
    const { examId, email } = await request.json();
    
    if (!examId || !email) {
      return NextResponse.json({ error: 'Exam ID and email required' }, { status: 400 });
    }

    const exam = getExamById(examId);
    if (!exam) return NextResponse.json({ error: 'Exam not found' }, { status: 404 });

    const results = getResultsByExam(examId);
    const year = new Date().getFullYear();
    const fileName = `${exam.subject}_${exam.className}_${year}_Results.csv`;

    let csv = 'S/N,Student Name,Class,Score,Total Score,Percentage,Time Spent (min),Submitted At\n';
    results.forEach((r, i) => {
      csv += `${i + 1},"${r.studentName}",${r.studentClass},${r.score},${r.totalScore},${r.percentage}%,${Math.round(r.timeSpent / 60)},${new Date(r.submittedAt).toLocaleString()}\n`;
    });

    const csvBuffer = Buffer.from(csv, 'utf-8');
    const sent = await sendResultsEmail(email, exam.subject, exam.className, csvBuffer, fileName);

    if (sent) {
      return NextResponse.json({ success: true, message: 'Results sent to email!' });
    } else {
      return NextResponse.json({ error: 'Failed to send email' }, { status: 500 });
    }
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
}
