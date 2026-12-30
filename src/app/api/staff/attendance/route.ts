import { NextResponse } from 'next/server';
import { requireActiveStaffApi } from '@/lib/api-auth';
import { approvedLeaveDaysInRange, attendanceForEmployeeRange } from '@/lib/attendance-server';
import { query } from '@/lib/db';
import {
  endOfMonth,
  formatMonthLabel,
  isValidMonthStr,
  monthOf,
  startOfMonth,
  todayInTz,
} from '@/lib/dates';
import { handleError, HttpError } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { employee, company } = await requireActiveStaffApi();
    const url = new URL(request.url);
    const timezone = company.timezone || 'UTC';
    const today = todayInTz(timezone);
    const currentMonth = monthOf(today);
    const month = url.searchParams.get('month') || currentMonth;

    if (!isValidMonthStr(month)) throw new HttpError('Choose a valid month.', 400);
    if (month > currentMonth) throw new HttpError('You cannot view a future month.', 400);

    const start = startOfMonth(month);
    const end = endOfMonth(month);
    const [rows, approvedLeaves] = await Promise.all([
      attendanceForEmployeeRange(employee.companyId, employee.id, start, end),
      query<{ start_date: string; end_date: string }>(
        `SELECT to_char(start_date, 'YYYY-MM-DD') AS start_date, to_char(end_date, 'YYYY-MM-DD') AS end_date
         FROM leave_requests
         WHERE company_id = $1 AND employee_id = $2 AND status = 'approved'
           AND start_date <= $3::date AND end_date >= $4::date`,
        [employee.companyId, employee.id, end, start]
      ),
    ]);

    const leaveDays = approvedLeaveDaysInRange(
      approvedLeaves.map((leave) => ({ startDate: leave.start_date, endDate: leave.end_date })),
      start > employee.joinedAt ? start : employee.joinedAt,
      end,
      company.workDays
    );

    return NextResponse.json({
      month,
      monthLabel: formatMonthLabel(month),
      currentMonth,
      timezone,
      today,
      rows,
      summary: {
        presentDays: rows.length,
        workedSeconds: rows.reduce((sum, row) => sum + row.workedSeconds, 0),
        leaveDays,
      },
    });
  } catch (error) {
    return handleError(error);
  }
}
