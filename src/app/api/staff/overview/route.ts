import { NextResponse } from 'next/server';
import { requireActiveStaffApi } from '@/lib/api-auth';
import {
  approvedLeaveDaysInRange,
  attendanceForEmployeeRange,
  closeStaleAttendance,
} from '@/lib/attendance-server';
import { query } from '@/lib/db';
import { endOfMonth, formatMonthLabel, monthOf, startOfMonth, todayInTz } from '@/lib/dates';
import { handleError } from '@/lib/http';
import { mapLeaveRow, type LeaveDbRow } from '@/lib/leave';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { employee, company } = await requireActiveStaffApi();
    const timezone = company.timezone || 'UTC';
    const today = todayInTz(timezone);
    const month = monthOf(today);
    await closeStaleAttendance(employee.companyId, employee.id, today, timezone);

    const nowMs = Date.now();
    const [monthRows, allLeaves] = await Promise.all([
      attendanceForEmployeeRange(employee.companyId, employee.id, startOfMonth(month), endOfMonth(month), nowMs),
      query<LeaveDbRow>(
        `SELECT id, leave_type, to_char(start_date, 'YYYY-MM-DD') AS start_date,
                to_char(end_date, 'YYYY-MM-DD') AS end_date, reason, status, admin_note, paid,
                created_at, reviewed_at
         FROM leave_requests WHERE company_id = $1 AND employee_id = $2
         ORDER BY created_at DESC LIMIT 30`,
        [employee.companyId, employee.id]
      ),
    ]);

    const leaves = allLeaves.map((row) => mapLeaveRow(row, company.workDays));
    const approvedThisMonth = leaves.filter((leave) => leave.status === 'approved');
    const leaveDays = approvedLeaveDaysInRange(
      approvedThisMonth,
      startOfMonth(month) < employee.joinedAt ? employee.joinedAt : startOfMonth(month),
      endOfMonth(month),
      company.workDays
    );
    const todayAttendance = monthRows.find((row) => row.workDate === today) || null;

    return NextResponse.json({
      profile: employee,
      today,
      month,
      monthLabel: formatMonthLabel(month),
      timezone,
      currency: company.currency,
      now: new Date().toISOString(),
      todayAttendance,
      monthSummary: {
        presentDays: monthRows.length,
        workedSeconds: monthRows.reduce((sum, row) => sum + row.workedSeconds, 0),
        leaveDays,
      },
      recentAttendance: monthRows.slice(0, 6),
      leaves,
      leaveCounts: {
        pending: leaves.filter((leave) => leave.status === 'pending').length,
        approved: leaves.filter((leave) => leave.status === 'approved').length,
      },
    });
  } catch (error) {
    return handleError(error);
  }
}
