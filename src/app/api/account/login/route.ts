import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getUserByUsername, getUserByEmail, createSession, initializeDefaultAdmin } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    await initializeDefaultAdmin();
    const body = await request.json();
    const login = body.login;
    const password = body.password;
    
    if (!login || !password) {
      return NextResponse.json({ error: 'Username/email and password are required' }, { status: 400 });
    }

    const user = getUserByUsername(login) || getUserByEmail(login);
    if (!user) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    if (!user.isVerified) {
      return NextResponse.json({ error: 'Account not verified. Please check your email for the verification link.' }, { status: 403 });
    }

    const session = createSession(user.id, user.role);

    const response = NextResponse.json({
      success: true,
      user: { id: user.id, username: user.username, fullName: user.fullName, role: user.role, email: user.email },
      redirect: user.role === 'admin' ? '/admin/dashboard' : '/staff/dashboard',
    });

    response.cookies.set('gpa_session', session.id, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 24 * 60 * 60,
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
