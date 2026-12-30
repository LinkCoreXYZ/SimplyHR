import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { findAdminAccount } from '@/lib/admin-accounts';
import {
  checkOwnerCredentials,
  normalizeEmail,
  normalizeLogin,
  ownerEmail,
  ownerName,
  setSessionCookie,
} from '@/lib/auth';
import { query } from '@/lib/db';
import { handleError, HttpError, readJson } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type LoginBody = { email?: unknown; password?: unknown };

export async function POST(request: Request) {
  try {
    const body = await readJson<LoginBody>(request);
    const email = normalizeLogin(typeof body.email === 'string' ? body.email : '');
    const password = typeof body.password === 'string' ? body.password : '';
    if (!email || !password) throw new HttpError('Enter your email or mobile number and password.', 400);
    if (email.length > 254 || password.length > 200) throw new HttpError('Email or mobile number, or password, is not correct.', 401);

    if (email === ownerEmail() && checkOwnerCredentials(email, password)) {
      await setSessionCookie({
        role: 'owner',
        id: null,
        email,
        name: ownerName(),
        companyId: null,
        isOwner: true,
      });
      return NextResponse.json({ ok: true, role: 'owner', redirect: '/owner' });
    }

    const admin = await findAdminAccount(email);
    if (admin) {
      const matches = await bcrypt.compare(password, admin.password_hash);
      if (!matches) throw new HttpError('Email or password is not correct.', 401);
      if (!admin.active) throw new HttpError('This account is paused. Please contact your admin.', 403);
      const companies = await query<{ name: string }>('SELECT name FROM companies WHERE id = $1', [admin.company_id]);
      if (!companies[0]) throw new HttpError('The company for this account was not found.', 403);
      const profiles = await query<{ name: string }>('SELECT name FROM admin_profiles WHERE email = $1', [email]);
      const name = profiles[0]?.name || admin.name;
      await setSessionCookie({ role: 'admin', id: admin.id, email, name, companyId: admin.company_id, isOwner: admin.is_owner });
      return NextResponse.json({ ok: true, role: 'admin', redirect: '/admin' });
    }

    const rows = await query<{
      id: number;
      company_id: number;
      name: string;
      email: string;
      password_hash: string;
      active: boolean;
    }>('SELECT id, company_id, name, email, password_hash, active FROM employees WHERE email = $1', [email]);
    const employee = rows[0];
    if (!employee || !(await bcrypt.compare(password, employee.password_hash))) {
      throw new HttpError('Email or mobile number, or password, is not correct.', 401);
    }
    if (!employee.active) throw new HttpError('This account is paused. Please contact your admin.', 403);
    const companies = await query<{ id: number }>('SELECT id FROM companies WHERE id = $1', [employee.company_id]);
    if (!companies[0]) throw new HttpError('The company for this account was not found.', 403);

    await setSessionCookie({
      role: 'staff',
      id: employee.id,
      email: employee.email,
      name: employee.name,
      companyId: employee.company_id,
    });
    return NextResponse.json({ ok: true, role: 'staff', redirect: '/staff' });
  } catch (error) {
    return handleError(error);
  }
}
