import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { normalizeEmail, ownerEmail, setSessionCookie } from '@/lib/auth';
import { withTransaction } from '@/lib/db';
import { handleError, HttpError, readJson } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type SignupBody = { companyName?: unknown; name?: unknown; email?: unknown; password?: unknown };
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  try {
    const body = await readJson<SignupBody>(request);
    const companyName = typeof body.companyName === 'string' ? body.companyName.trim().replace(/\s+/g, ' ') : '';
    const name = typeof body.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : '';
    const email = normalizeEmail(typeof body.email === 'string' ? body.email : '');
    const password = typeof body.password === 'string' ? body.password : '';

    if (companyName.length < 2) throw new HttpError('Enter your company name.', 400);
    if (companyName.length > 100) throw new HttpError('Keep the company name under 100 characters.', 400);
    if (name.length < 2) throw new HttpError('Enter your full name.', 400);
    if (name.length > 80) throw new HttpError('Keep the name under 80 characters.', 400);
    if (!EMAIL_PATTERN.test(email) || email.length > 254) throw new HttpError('Enter a valid email address.', 400);
    if (password.length < 8) throw new HttpError('Create a password with at least 8 characters.', 400);
    if (password.length > 72) throw new HttpError('Password must be 72 characters or fewer.', 400);
    if (email === ownerEmail()) throw new HttpError('This email is reserved. Use a different email.', 409);

    const passwordHash = await bcrypt.hash(password, 10);
    let companyId = 0;
    try {
      companyId = await withTransaction(async (client) => {
        const existingAdmin = await client.query('SELECT id FROM admins WHERE email = $1', [email]);
        if (existingAdmin.rows[0]) throw new HttpError('An account already uses this email address.', 409);
        const existingStaff = await client.query('SELECT id FROM employees WHERE email = $1', [email]);
        if (existingStaff.rows[0]) throw new HttpError('An account already uses this email address.', 409);

        const company = await client.query<{ id: number }>(
          'INSERT INTO companies (name) VALUES ($1) RETURNING id',
          [companyName]
        );
        const id = company.rows[0].id;
        await client.query(
          `INSERT INTO locations (company_id, name, is_default) VALUES ($1, 'Head office', TRUE)`,
          [id]
        );
        await client.query(
          `INSERT INTO admins (company_id, email, name, password_hash, is_owner)
           VALUES ($1, $2, $3, $4, TRUE)`,
          [id, email, name, passwordHash]
        );
        await client.query(
          `INSERT INTO admin_profiles (email, company_id, name) VALUES ($1, $2, $3)
           ON CONFLICT (email) DO UPDATE SET company_id = EXCLUDED.company_id, name = EXCLUDED.name`,
          [email, id, name]
        );
        return id;
      });
    } catch (error) {
      if ((error as { code?: string }).code === '23505') {
        throw new HttpError('An account already uses this email address.', 409);
      }
      throw error;
    }

    await setSessionCookie({ role: 'admin', id: null, email, name, companyId, isOwner: true });
    return NextResponse.json(
      { ok: true, redirect: '/admin', message: 'Your business account is ready. You can add up to 15 employees for free.' },
      { status: 201 }
    );
  } catch (error) {
    return handleError(error);
  }
}
