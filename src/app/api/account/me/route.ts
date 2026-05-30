import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { initializeDefaultAdmin } from '@/lib/db';

export async function GET() {
  try {
    await initializeDefaultAdmin();
    const auth = await getCurrentUser();
    if (!auth) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }
    return NextResponse.json({
      authenticated: true,
      user: {
        id: auth.user.id,
        username: auth.user.username,
        fullName: auth.user.fullName,
        email: auth.user.email,
        role: auth.user.role,
      },
    });
  } catch {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
}
