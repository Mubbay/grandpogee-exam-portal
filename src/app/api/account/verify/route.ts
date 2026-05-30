import { NextRequest, NextResponse } from 'next/server';
import { getUserByVerificationToken, updateUser } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const token = request.nextUrl.searchParams.get('token');
    if (!token) {
      return NextResponse.json({ error: 'Verification token is required' }, { status: 400 });
    }

    const user = getUserByVerificationToken(token);
    if (!user) {
      return NextResponse.json({ error: 'Invalid or expired verification token' }, { status: 400 });
    }

    if (user.isVerified) {
      return NextResponse.json({ message: 'Account already verified' });
    }

    updateUser(user.id, { isVerified: true, verificationToken: undefined });
    return NextResponse.json({ success: true, message: 'Account verified successfully! You can now log in.' });
  } catch (error) {
    console.error('Verify error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
