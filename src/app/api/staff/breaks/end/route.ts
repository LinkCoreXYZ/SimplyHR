import { NextResponse } from 'next/server';
import { requireActiveStaffApi } from '@/lib/api-auth';
import { query } from '@/lib/db';
import { handleError, HttpError } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    const { employee } = await requireActiveStaffApi();
    const updated = await query<{ id: number }>(
      `UPDATE attendance_breaks b
       SET ended_at = NOW()
       FROM attendance a
       WHERE b.attendance_id = a.id
         AND a.company_id = $1
         AND a.employee_id = $2
         AND a.clock_out IS NULL
         AND b.ended_at IS NULL
       RETURNING b.id`,
      [employee.companyId, employee.id]
    );
    if (!updated[0]) {
      throw new HttpError('You are not on a break right now.', 409);
    }
    return NextResponse.json({ ok: true, message: 'Welcome back. Your work timer is running again.' });
  } catch (error) {
    return handleError(error);
  }
}
