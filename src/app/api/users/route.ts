import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { getUsers, createUser, deleteUser, updateUser } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { sendVerificationEmail } from '@/lib/email';
import { User } from '@/lib/types';

export async function GET() {
  try {
    const auth = await requireAuth(['admin']);
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const users = getUsers().map(u => ({ ...u, password: undefined }));
    return NextResponse.json({ users });
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuth(['admin']);
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { username, email, password, fullName, role, isVerified } = await request.json();
    
    if (!username || !email || !password || !fullName) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
    }

    const existingUsername = getUsers().find(u => u.username.toLowerCase() === username.toLowerCase());
    if (existingUsername) return NextResponse.json({ error: 'Username taken' }, { status: 400 });

    const existingEmail = getUsers().find(u => u.email.toLowerCase() === email.toLowerCase());
    if (existingEmail) return NextResponse.json({ error: 'Email already registered' }, { status: 400 });

    const hashedPassword = await bcrypt.hash(password, 12);
    const verificationToken = isVerified ? undefined : uuidv4();
    
    const user: User = {
      id: uuidv4(),
      username,
      email,
      password: hashedPassword,
      fullName,
      role: role || 'staff',
      isVerified: !!isVerified,
      verificationToken,
      createdAt: new Date().toISOString(),
      createdBy: auth.user.id,
    };

    createUser(user);

    if (!isVerified && verificationToken) {
      const baseUrl = `${request.nextUrl.protocol}//${request.nextUrl.host}`;
      await sendVerificationEmail(email, fullName, verificationToken, baseUrl);
    }

    return NextResponse.json({ success: true, user: { ...user, password: undefined } });
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await requireAuth(['admin']);
    const { userId } = await request.json();
    if (!userId) return NextResponse.json({ error: 'User ID required' }, { status: 400 });
    const deleted = deleteUser(userId);
    if (!deleted) return NextResponse.json({ error: 'User not found' }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await requireAuth();
    const body = await request.json();
    const { userId, ...updates } = body;
    
    const targetId = userId || auth.user.id;
    
    // Only admin can update other users
    if (targetId !== auth.user.id && auth.user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Hash password if being updated
    if (updates.password) {
      updates.password = await bcrypt.hash(updates.password, 12);
    }

    // Only admin can change roles and verification
    if (auth.user.role !== 'admin') {
      delete updates.role;
      delete updates.isVerified;
    }

    const updated = updateUser(targetId, updates);
    if (!updated) return NextResponse.json({ error: 'User not found' }, { status: 404 });
    
    return NextResponse.json({ success: true, user: { ...updated, password: undefined } });
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
}
