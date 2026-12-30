import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { createAdminAccount, findAdminAccount, listAdminAccounts } from '@/lib/admin-accounts';
import { requireAdminApi } from '@/lib/api-auth';
import { normalizeEmail } from '@/lib/auth';
import { query } from '@/lib/db';
import { handleError, HttpError, readJson } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function GET() {
  try {
    const session = await requireAdminApi();
    const accounts = await listAdminAccounts(session.companyId);
    const currentEmail = normalizeEmail(session.email);
    return NextResponse.json({
      admins: accounts.map((account) => ({
        id: account.id,
        name: account.name,
        email: account.email,
        primary: account.isOwner,
        image: account.image,
        createdAt: account.createdAt,
        you: currentEmail === normalizeEmail(account.email),
      })),
      currentEmail,
    });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireAdminApi();
    if (!session.isOwner) throw new HttpError('Only the business owner can add another admin.', 403);
    const body = await readJson<{ name?: unknown; email?: unknown; password?: unknown }>(request);

    const name = typeof body.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : '';
    if (name.length < 2) throw new HttpError('Enter the admin’s full name.', 400);
    if (name.length > 80) throw new HttpError('Keep the name under 80 characters.', 400);

    const email = normalizeEmail(typeof body.email === 'string' ? body.email : '');
    if (!EMAIL_PATTERN.test(email) || email.length > 254) throw new HttpError('Enter a valid email address.', 400);
    const password = typeof body.password === 'string' ? body.password : '';
    if (password.length < 8) throw new HttpError('Create a password with at least 8 characters.', 400);
    if (password.length > 72) throw new HttpError('Password must be 72 characters or fewer.', 400);

    if (await findAdminAccount(email)) throw new HttpError('An admin with this email already exists.', 409);
    const staffRows = await query<{ id: number }>('SELECT id FROM employees WHERE lower(email) = $1', [email]);
    if (staffRows.length > 0) throw new HttpError('This email belongs to a staff account. Use a different email.', 409);

    const passwordHash = await bcrypt.hash(password, 10);
    let account;
    try {
      account = await createAdminAccount({ companyId: session.companyId, name, email, passwordHash });
    } catch (error) {
      if ((error as { code?: string }).code === '23505') throw new HttpError('An admin with this email already exists.', 409);
      throw error;
    }

    return NextResponse.json(
      {
        ok: true,
        admin: { id: account.id, name: account.name, email: account.email, primary: false, image: null, createdAt: account.createdAt, you: false },
        message: `${name} is now an admin.`,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleError(error);
  }
}
