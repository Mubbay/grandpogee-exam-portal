import { NextRequest, NextResponse } from 'next/server';
import { getResultsByExam, getExamById } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    await requireAuth();
    const examId = request.nextUrl.searchParams.get('examId');
    if (!examId) return NextResponse.json({ error: 'Exam ID required' }, { status: 400 });

    const exam = getExamById(examId);
    if (!exam) return NextResponse.json({ error: 'Exam not found' }, { status: 404 });

    const results = getResultsByExam(examId);
    const year = new Date().getFullYear();
    const fileName = `${exam.subject}_${exam.className}_${year}_Results.csv`;

    // Build CSV
    let csv = 'S/N,Student Name,Class,Score,Total Score,Percentage,Time Spent (min),Submitted At\n';
    results.forEach((r, i) => {
      csv += `${i + 1},"${r.studentName}",${r.studentClass},${r.score},${r.totalScore},${r.percentage}%,${Math.round(r.timeSpent / 60)},${new Date(r.submittedAt).toLocaleString()}\n`;
    });

    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="${fileName}"`,
      },
    });
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
}
