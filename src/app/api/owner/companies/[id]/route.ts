import { NextResponse } from 'next/server';
import { requireOwnerApi } from '@/lib/api-auth';
import { PREMIUM_DAYS, type CompanyRow } from '@/lib/company';
import { query } from '@/lib/db';
import { handleError, HttpError, parseId, readJson } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await requireOwnerApi();
    const id = parseId((await context.params).id);
    const body = await readJson<{ action?: unknown }>(request);
    const action = body.action;

    const existing = await query<Pick<CompanyRow, 'id' | 'name'>>('SELECT id, name FROM companies WHERE id = $1', [id]);
    if (!existing[0]) throw new HttpError('That company was not found.', 404);

    if (action === 'activate') {
      await query(
        `UPDATE companies
         SET premium_until = CASE
               WHEN premium_until IS NOT NULL AND premium_until > NOW()
                 THEN premium_until + ($2 || ' days')::interval
               ELSE NOW() + ($2 || ' days')::interval
             END,
             updated_at = NOW()
         WHERE id = $1`,
        [id, String(PREMIUM_DAYS)]
      );
      await query(
        `UPDATE company_requests SET status = 'done', resolved_at = NOW()
         WHERE company_id = $1 AND kind = 'premium' AND status = 'open'`,
        [id]
      );
      return NextResponse.json({
        ok: true,
        message: `${existing[0].name} now has Premium for ${PREMIUM_DAYS} days.`,
      });
    }

    if (action === 'pause') {
      await query('UPDATE companies SET premium_until = NULL, updated_at = NOW() WHERE id = $1', [id]);
      await query(
        `UPDATE company_requests SET status = 'done', resolved_at = NOW()
         WHERE company_id = $1 AND kind = 'premium' AND status = 'open'`,
        [id]
      );
      return NextResponse.json({
        ok: true,
        message: `${existing[0].name} is back on the free plan (15 employees).`,
      });
    }

    throw new HttpError('Choose a valid action.', 400);
  } catch (error) {
    return handleError(error);
  }
}
