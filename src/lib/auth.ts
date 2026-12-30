import { timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SignJWT, jwtVerify } from 'jose';
import { isActiveAdminAccount } from '@/lib/admin-accounts';

export const SESSION_COOKIE = 'simplyhr_session';
const SESSION_DAYS = 7;

export type Role = 'owner' | 'admin' | 'staff';

export type Session = {
  role: Role;
  id: number | null;
  email: string;
  name: string;
  companyId: number | null;
  isOwner?: boolean;
};

function getSecret(): Uint8Array {
  const raw =
    process.env.AUTH_SECRET?.trim() ||
    process.env.OWNER_PASSWORD?.trim() ||
    process.env.ADMIN_PASSWORD?.trim() ||
    'simplyhr-local-development-secret';
  return new TextEncoder().encode(raw);
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Email addresses are lowercased; mobile numbers keep an optional leading + and drop separators. */
export function normalizeLogin(identifier: string): string {
  const raw = identifier.trim();
  if (!raw) return '';
  if (raw.includes('@')) return normalizeEmail(raw);
  return raw.replace(/[\s\-()]/g, '');
}

export function ownerEmail(): string {
  return normalizeEmail(process.env.OWNER_EMAIL || process.env.ADMIN_EMAIL || '');
}

export function ownerName(): string {
  return process.env.OWNER_NAME?.trim() || process.env.ADMIN_NAME?.trim() || 'SimplyHR Owner';
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function checkOwnerCredentials(email: string, password: string): boolean {
  const configuredEmail = ownerEmail();
  const configuredPassword = process.env.OWNER_PASSWORD || process.env.ADMIN_PASSWORD || '';
  if (!configuredEmail || !configuredPassword) return false;
  return safeEqual(normalizeEmail(email), configuredEmail) && safeEqual(password, configuredPassword);
}

export async function createSessionToken(session: Session): Promise<string> {
  return new SignJWT({
    role: session.role,
    id: session.id,
    email: session.email,
    name: session.name,
    companyId: session.companyId,
    isOwner: Boolean(session.isOwner),
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(getSecret());
}

export async function getSession(): Promise<Session | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (payload.role !== 'owner' && payload.role !== 'admin' && payload.role !== 'staff') return null;
    return {
      role: payload.role,
      id: typeof payload.id === 'number' ? payload.id : null,
      email: typeof payload.email === 'string' ? payload.email : '',
      name: typeof payload.name === 'string' ? payload.name : 'User',
      companyId: typeof payload.companyId === 'number' ? payload.companyId : null,
      isOwner: Boolean(payload.isOwner),
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(session: Session): Promise<void> {
  const token = await createSessionToken(session);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && process.env.COOKIE_SECURE !== 'false',
    path: '/',
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && process.env.COOKIE_SECURE !== 'false',
    path: '/',
    maxAge: 0,
  });
}

export async function requireOwnerPage(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect('/login');
  if (session.role !== 'owner') redirect(session.role === 'admin' ? '/admin' : '/staff');
  return session;
}

export async function requireAdminPage(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect('/login');
  if (session.role === 'owner') redirect('/owner');
  if (session.role !== 'admin' || !session.companyId) redirect('/staff');
  let active = false;
  try {
    active = await isActiveAdminAccount(session.email, session.companyId);
  } catch {
    active = false;
  }
  if (!active) redirect('/login');
  return session;
}

export async function requireStaffPage(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect('/login');
  if (session.role === 'owner') redirect('/owner');
  if (session.role !== 'staff' || !session.companyId) redirect('/admin');
  return session;
}
