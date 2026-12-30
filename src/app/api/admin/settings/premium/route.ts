import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/api-auth';
import { getCompanyContext } from '@/lib/company';
import { query } from '@/lib/db';
import { handleError, HttpError, readJson } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const session = await requireAdminApi();
    const context = await getCompanyContext(session.companyId);
    if (context.premium.active) throw new HttpError('Premium is already active for this business.', 409);
    if (context.premium.requestedAt) {
      return NextResponse.json({
        ok: true,
        message: 'Your Premium request is already with the LinkCore XYZ team. We will enable it after checking your donation.',
      });
    }
    const body = await readJson<{ message?: unknown }>(request);
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 500) : '';
    if (message.length > 500) throw new HttpError('Keep the donation details under 500 characters.', 400);

    await query(
      `INSERT INTO company_requests (company_id, requested_by, email, kind, message)
       VALUES ($1, $2, $3, 'premium', $4)`,
      [session.companyId, session.name, session.email, message]
    );

    return NextResponse.json(
      {
        ok: true,
        message: 'Your Premium request was received. The LinkCore XYZ team will enable it after checking your donation.',
      },
      { status: 201 }
    );
  } catch (error) {
    return handleError(error);
  }
}
