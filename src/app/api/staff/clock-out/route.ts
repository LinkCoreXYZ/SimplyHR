import { NextResponse } from 'next/server';
import { requireActiveStaffApi } from '@/lib/api-auth';
import { withTransaction } from '@/lib/db';
import { todayInTz } from '@/lib/dates';
import { handleError, HttpError } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    const { employee, company } = await requireActiveStaffApi();
    const today = todayInTz(company.timezone || 'UTC');

    await withTransaction(async (client) => {
      const open = await client.query<{ id: number }>(
        `SELECT id FROM attendance
         WHERE company_id = $1 AND employee_id = $2 AND work_date = $3::date AND clock_out IS NULL
         FOR UPDATE`,
        [employee.companyId, employee.id, today]
      );
      if (!open.rows[0]) {
        throw new HttpError('You are not clocked in right now.', 409);
      }

      // Any running break ends at the same moment as the workday.
      await client.query(
        `UPDATE attendance_breaks SET ended_at = NOW() WHERE attendance_id = $1 AND ended_at IS NULL`,
        [open.rows[0].id]
      );
      await client.query(`UPDATE attendance SET clock_out = NOW() WHERE id = $1`, [open.rows[0].id]);
    });

    return NextResponse.json({ ok: true, message: 'You are clocked out. See you next time!' });
  } catch (error) {
    return handleError(error);
  }
}
