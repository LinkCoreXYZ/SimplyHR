import { NextResponse } from 'next/server';
import { requireAdminContext } from '@/lib/api-auth';
import { adminAttendanceForDate } from '@/lib/attendance-server';
import { query } from '@/lib/db';
import { formatMonthLabel, monthOf, todayInTz } from '@/lib/dates';
import { handleError } from '@/lib/http';
import { mapLeaveRow, type LeaveDbRow } from '@/lib/leave';
import { computePayroll } from '@/lib/payroll';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { session, context } = await requireAdminContext();
    const companyId = session.companyId;
    const company = context.company;
    const today = todayInTz(company.timezone);
    const month = monthOf(today);
    const nowMs = Date.now();

    const [{ rows }, pendingRows, pendingCountRows, payroll] = await Promise.all([
      adminAttendanceForDate(companyId, today, today, {
        workDays: company.workDays,
        shiftStart: company.shiftStart,
        lateGraceMinutes: company.lateGraceMinutes,
        nowMs,
        timezone: company.timezone,
      }),
      query<LeaveDbRow>(
        `SELECT l.id, l.employee_id, e.name AS employee_name, e.email AS employee_email,
                e.job_title, l.leave_type, to_char(l.start_date, 'YYYY-MM-DD') AS start_date,
                to_char(l.end_date, 'YYYY-MM-DD') AS end_date, l.reason, l.status, l.admin_note,
                l.paid, l.created_at, l.reviewed_at
         FROM leave_requests l JOIN employees e ON e.id = l.employee_id AND e.company_id = l.company_id
         WHERE l.company_id = $1 AND l.status = 'pending'
         ORDER BY l.created_at ASC LIMIT 6`,
        [companyId]
      ),
      query<{ count: number }>(`SELECT COUNT(*)::int AS count FROM leave_requests WHERE company_id = $1 AND status = 'pending'`, [companyId]),
      computePayroll(companyId, month),
    ]);

    const team = rows.filter((row) => row.active);
    const stats = {
      totalStaff: team.length,
      present: team.filter((row) => row.attendance).length,
      onBreak: team.filter((row) => row.status === 'on_break').length,
      onLeave: team.filter((row) => row.status === 'on_leave').length,
      notIn: team.filter((row) => row.status === 'not_in').length,
      pendingLeaves: pendingCountRows[0]?.count || 0,
    };

    return NextResponse.json({
      adminName: session.name,
      companyName: company.name,
      today,
      timezone: company.timezone,
      currency: company.currency,
      now: new Date().toISOString(),
      stats,
      team,
      pendingLeaves: pendingRows.map((row) => mapLeaveRow(row, company.workDays)),
      plan: {
        employeeCount: context.employeeCount,
        employeeLimit: context.employeeLimit,
        premiumActive: context.premium.active,
      },
      payroll: {
        month,
        monthLabel: formatMonthLabel(month),
        employeeCount: payroll.summary.employeeCount,
        totalNet: payroll.summary.totalNet,
        totalBase: payroll.summary.totalBase,
        totalAbsenceDeduction: payroll.summary.totalAbsenceDeduction,
        totalOvertimePay: payroll.summary.totalOvertimePay,
        totalWorkingDays: payroll.totalWorkingDays,
      },
    });
  } catch (error) {
    return handleError(error);
  }
}
