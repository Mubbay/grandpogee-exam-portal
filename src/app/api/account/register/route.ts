import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { getUserByUsername, getUserByEmail, createUser } from '@/lib/db';
import { sendVerificationEmail } from '@/lib/email';
import { User } from '@/lib/types';

export async function POST(request: NextRequest) {
  try {
    const { username, email, password, fullName } = await request.json();
    
    if (!username || !email || !password || !fullName) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
    }
    if (getUserByUsername(username)) {
      return NextResponse.json({ error: 'Username already taken' }, { status: 400 });
    }
    if (getUserByEmail(email)) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const verificationToken = uuidv4();
    
    const user: User = {
      id: uuidv4(),
      username,
      email,
      password: hashedPassword,
      fullName,
      role: 'staff',
      isVerified: false,
      verificationToken,
      createdAt: new Date().toISOString(),
    };

    createUser(user);

    const baseUrl = `${request.nextUrl.protocol}//${request.nextUrl.host}`;
    await sendVerificationEmail(email, fullName, verificationToken, baseUrl);

    return NextResponse.json({
      success: true,
      message: 'Account created! Please check your email to verify your account.',
    });
  } catch (error) {
    console.error('Register error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
