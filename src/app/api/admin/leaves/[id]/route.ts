import { NextResponse } from 'next/server';
import { requireAdminContext } from '@/lib/api-auth';
import { query } from '@/lib/db';
import { handleError, HttpError, parseId, readJson } from '@/lib/http';
import { mapLeaveRow, type LeaveDbRow } from '@/lib/leave';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type DecisionBody = { status?: unknown; adminNote?: unknown; paid?: unknown };

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { session, context: companyContext } = await requireAdminContext();
    const id = parseId((await context.params).id);
    const body = await readJson<DecisionBody>(request);

    if (body.status !== 'approved' && body.status !== 'rejected') throw new HttpError('Choose approve or reject.', 400);
    const adminNote = typeof body.adminNote === 'string' ? body.adminNote.trim() : '';
    if (adminNote.length > 500) throw new HttpError('Keep the note under 500 characters.', 400);
    const paid = body.status === 'approved' && body.paid === true;

    const updated = await query<LeaveDbRow>(
      `UPDATE leave_requests
       SET status = $3, admin_note = $4, paid = $5, reviewed_at = NOW()
       WHERE id = $1 AND company_id = $2 AND status = 'pending'
       RETURNING id, employee_id, leave_type, to_char(start_date, 'YYYY-MM-DD') AS start_date,
                 to_char(end_date, 'YYYY-MM-DD') AS end_date, reason, status, admin_note,
                 paid, created_at, reviewed_at`,
      [id, session.companyId, body.status, adminNote, paid]
    );

    if (!updated[0]) {
      const exists = await query<{ id: number }>('SELECT id FROM leave_requests WHERE id = $1 AND company_id = $2', [
        id,
        session.companyId,
      ]);
      if (!exists[0]) throw new HttpError('That leave request was not found.', 404);
      throw new HttpError('This request was already reviewed. Refresh the page to see the latest status.', 409);
    }

    return NextResponse.json({
      ok: true,
      request: mapLeaveRow(updated[0], companyContext.company.workDays),
      message: body.status === 'approved' ? 'Leave request approved.' : 'Leave request rejected.',
    });
  } catch (error) {
    return handleError(error);
  }
}
