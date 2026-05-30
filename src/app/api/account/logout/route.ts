import { NextResponse } from 'next/server';
import { getSessionCookie, clearSessionCookie } from '@/lib/auth';
import { deleteSession } from '@/lib/db';

export async function POST() {
  try {
    const sessionId = await getSessionCookie();
    if (sessionId) {
      deleteSession(sessionId);
    }
    await clearSessionCookie();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Logout error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
