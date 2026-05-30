// ============================================
// Auth Utilities - Session & Cookie Management
// ============================================
import { cookies } from 'next/headers';
import { getSessionById, getUserById } from './db';
import { User, Session } from './types';

const SESSION_COOKIE = 'gpa_session';

export async function setSessionCookie(sessionId: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, sessionId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 24 * 60 * 60, // 24 hours
    path: '/',
  });
}

export async function getSessionCookie(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE)?.value;
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getCurrentUser(): Promise<{ user: User; session: Session } | null> {
  const sessionId = await getSessionCookie();
  if (!sessionId) return null;
  
  const session = getSessionById(sessionId);
  if (!session) return null;
  
  const user = getUserById(session.userId);
  if (!user) return null;
  
  return { user, session };
}

export async function requireAuth(allowedRoles?: ('admin' | 'staff')[]): Promise<{ user: User; session: Session }> {
  const auth = await getCurrentUser();
  if (!auth) {
    throw new Error('UNAUTHORIZED');
  }
  if (allowedRoles && !allowedRoles.includes(auth.user.role)) {
    throw new Error('FORBIDDEN');
  }
  return auth;
}
