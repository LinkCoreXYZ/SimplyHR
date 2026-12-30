import { NextResponse } from 'next/server';
import { requireAdminContext } from '@/lib/api-auth';
import { adminAttendanceForDate } from '@/lib/attendance-server';
import { isValidDateStr, todayInTz } from '@/lib/dates';
import { handleError, HttpError } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { session, context } = await requireAdminContext();
    const url = new URL(request.url);
    const company = context.company;
    const today = todayInTz(company.timezone);
    const date = url.searchParams.get('date') || today;
    if (!isValidDateStr(date)) throw new HttpError('Choose a valid date.', 400);
    if (date > today) throw new HttpError('You can view today or a past date.', 400);

    const { rows } = await adminAttendanceForDate(session.companyId, date, today, {
      workDays: company.workDays,
      shiftStart: company.shiftStart,
      lateGraceMinutes: company.lateGraceMinutes,
      nowMs: Date.now(),
      timezone: company.timezone,
    });
    const stats = {
      present: rows.filter((row) => row.attendance).length,
      onBreak: rows.filter((row) => row.status === 'on_break').length,
      onLeave: rows.filter((row) => row.status === 'on_leave').length,
      late: rows.filter((row) => row.late).length,
      notIn: rows.filter((row) => row.status === 'absent' || row.status === 'not_in').length,
    };

    return NextResponse.json({ date, today, timezone: company.timezone, now: new Date().toISOString(), rows, stats });
  } catch (error) {
    return handleError(error);
  }
}
