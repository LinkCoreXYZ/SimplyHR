import { NextResponse } from 'next/server';
import { requireActiveStaffApi } from '@/lib/api-auth';
import { query } from '@/lib/db';
import { isValidDateStr, todayInTz } from '@/lib/dates';
import { handleError, HttpError, readJson } from '@/lib/http';
import { isLeaveType, LEAVE_TYPES, mapLeaveRow, type LeaveDbRow } from '@/lib/leave';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type LeaveBody = { leaveType?: unknown; startDate?: unknown; endDate?: unknown; reason?: unknown };

const LEAVE_SELECT = `
  SELECT id, leave_type, to_char(start_date, 'YYYY-MM-DD') AS start_date,
         to_char(end_date, 'YYYY-MM-DD') AS end_date, reason, status, admin_note, paid,
         created_at, reviewed_at
  FROM leave_requests
`;

export async function GET() {
  try {
    const { employee, company } = await requireActiveStaffApi();
    const rows = await query<LeaveDbRow>(
      `${LEAVE_SELECT} WHERE company_id = $1 AND employee_id = $2 ORDER BY created_at DESC`,
      [employee.companyId, employee.id]
    );
    const leaves = rows.map((row) => mapLeaveRow(row, company.workDays));
    return NextResponse.json({
      requests: leaves,
      counts: {
        pending: leaves.filter((leave) => leave.status === 'pending').length,
        approved: leaves.filter((leave) => leave.status === 'approved').length,
        rejected: leaves.filter((leave) => leave.status === 'rejected').length,
      },
      leaveTypes: LEAVE_TYPES,
      today: todayInTz(company.timezone || 'UTC'),
      timezone: company.timezone || 'UTC',
    });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const { employee, company } = await requireActiveStaffApi();
    const body = await readJson<LeaveBody>(request);
    const today = todayInTz(company.timezone || 'UTC');

    if (!isLeaveType(body.leaveType)) throw new HttpError('Choose a leave type.', 400);
    const startDate = typeof body.startDate === 'string' ? body.startDate : '';
    const endDate = typeof body.endDate === 'string' ? body.endDate : '';
    const reason = typeof body.reason === 'string' ? body.reason.trim() : '';

    if (!isValidDateStr(startDate) || !isValidDateStr(endDate)) throw new HttpError('Choose a valid start date and end date.', 400);
    if (startDate < today) throw new HttpError('Leave requests must start today or later.', 400);
    if (endDate < startDate) throw new HttpError('The end date must be on or after the start date.', 400);
    if (reason.length < 3) throw new HttpError('Add a short reason for your leave request.', 400);
    if (reason.length > 500) throw new HttpError('Keep the reason under 500 characters.', 400);

    const spanDays = Math.round((Date.parse(`${endDate}T00:00:00Z`) - Date.parse(`${startDate}T00:00:00Z`)) / 86_400_000) + 1;
    if (spanDays > 90) throw new HttpError('A single leave request can cover up to 90 days.', 400);

    const overlap = await query<{ id: number }>(
      `SELECT id FROM leave_requests
       WHERE company_id = $1 AND employee_id = $2 AND status IN ('pending', 'approved')
         AND start_date <= $4::date AND end_date >= $3::date
       LIMIT 1`,
      [employee.companyId, employee.id, startDate, endDate]
    );
    if (overlap[0]) throw new HttpError('These dates overlap with another pending or approved leave request.', 409);

    const inserted = await query<LeaveDbRow>(
      `INSERT INTO leave_requests (company_id, employee_id, leave_type, start_date, end_date, reason)
       VALUES ($1, $2, $3, $4::date, $5::date, $6)
       RETURNING id, leave_type, to_char(start_date, 'YYYY-MM-DD') AS start_date,
                 to_char(end_date, 'YYYY-MM-DD') AS end_date, reason, status, admin_note, paid,
                 created_at, reviewed_at`,
      [employee.companyId, employee.id, body.leaveType, startDate, endDate, reason]
    );

    return NextResponse.json(
      { ok: true, request: mapLeaveRow(inserted[0], company.workDays), message: 'Your leave request was sent to the admin.' },
      { status: 201 }
    );
  } catch (error) {
    return handleError(error);
  }
}
