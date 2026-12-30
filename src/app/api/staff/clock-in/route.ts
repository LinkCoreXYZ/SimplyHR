import { NextResponse } from 'next/server';
import { requireActiveStaffApi } from '@/lib/api-auth';
import { closeStaleAttendance } from '@/lib/attendance-server';
import { query } from '@/lib/db';
import { todayInTz } from '@/lib/dates';
import { handleError, HttpError } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    const { employee, company } = await requireActiveStaffApi();
    const timezone = company.timezone || 'UTC';
    const today = todayInTz(timezone);
    await closeStaleAttendance(employee.companyId, employee.id, today, timezone);

    const existing = await query<{ id: number; clock_out: string | null }>(
      `SELECT id, clock_out FROM attendance WHERE company_id = $1 AND employee_id = $2 AND work_date = $3::date`,
      [employee.companyId, employee.id, today]
    );
    if (existing[0]) {
      throw new HttpError('You have already clocked in today.', 409);
    }

    try {
      await query(
        `INSERT INTO attendance (company_id, employee_id, work_date, clock_in) VALUES ($1, $2, $3::date, NOW())`,
        [employee.companyId, employee.id, today]
      );
    } catch (error) {
      if ((error as { code?: string }).code === '23505') {
        throw new HttpError('You have already clocked in today.', 409);
      }
      throw error;
    }

    return NextResponse.json({ ok: true, message: 'You are clocked in. Have a great day!' }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
