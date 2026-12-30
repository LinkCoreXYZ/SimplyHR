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
        throw new HttpError('Clock in first, then start your break.', 409);
      }

      const running = await client.query<{ id: number }>(
        `SELECT id FROM attendance_breaks WHERE attendance_id = $1 AND ended_at IS NULL LIMIT 1`,
        [open.rows[0].id]
      );
      if (running.rows[0]) {
        throw new HttpError('You are already on a break.', 409);
      }

      await client.query(`INSERT INTO attendance_breaks (attendance_id, started_at) VALUES ($1, NOW())`, [
        open.rows[0].id,
      ]);
    });

    return NextResponse.json({ ok: true, message: 'Break started. The timer is paused.' });
  } catch (error) {
    return handleError(error);
  }
}
