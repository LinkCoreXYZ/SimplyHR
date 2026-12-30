import { query } from '@/lib/db';
import {
  enrichAttendance,
  normalizeBreaks,
  type EnrichedAttendance,
  type RawAttendance,
} from '@/lib/attendance';
import { APP_TZ, addDays, eachDate, isValidDateStr } from '@/lib/dates';
import { DEFAULT_WORK_DAYS, isWorkday, localMinutes, timeToMinutes } from '@/lib/work';

type AttendanceDbRow = {
  id: number;
  work_date: string;
  clock_in: string | Date;
  clock_out: string | Date | null;
  breaks: unknown;
};

function mapRawRow(row: AttendanceDbRow): RawAttendance {
  return {
    id: Number(row.id),
    workDate: row.work_date,
    clockIn: new Date(row.clock_in).toISOString(),
    clockOut: row.clock_out ? new Date(row.clock_out).toISOString() : null,
    breaks: normalizeBreaks(row.breaks),
  };
}

const ATTENDANCE_SELECT = `
  SELECT a.id,
         to_char(a.work_date, 'YYYY-MM-DD') AS work_date,
         a.clock_in,
         a.clock_out,
         COALESCE((
           SELECT json_agg(json_build_object('id', b.id, 'startedAt', b.started_at, 'endedAt', b.ended_at) ORDER BY b.started_at)
           FROM attendance_breaks b WHERE b.attendance_id = a.id
         ), '[]'::json) AS breaks
  FROM attendance a
`;

export async function attendanceForEmployeeRange(
  companyId: number,
  employeeId: number,
  start: string,
  end: string,
  nowMs = Date.now()
): Promise<EnrichedAttendance[]> {
  const rows = await query<AttendanceDbRow>(
    `${ATTENDANCE_SELECT}
     WHERE a.company_id = $1 AND a.employee_id = $2 AND a.work_date BETWEEN $3::date AND $4::date
     ORDER BY a.work_date DESC`,
    [companyId, employeeId, start, end]
  );
  return rows.map((row) => enrichAttendance(mapRawRow(row), nowMs));
}

export type AdminAttendanceRow = {
  employeeId: number;
  name: string;
  email: string;
  jobTitle: string;
  department: string;
  joinedAt: string;
  active: boolean;
  attendance: EnrichedAttendance | null;
  onLeave: boolean;
  late: boolean;
  status: 'working' | 'on_break' | 'completed' | 'on_leave' | 'absent' | 'not_in';
};

export async function adminAttendanceForDate(
  companyId: number,
  date: string,
  today: string,
  options: { workDays?: number[]; shiftStart?: string; lateGraceMinutes?: number; nowMs?: number; timezone?: string } = {}
): Promise<{ rows: AdminAttendanceRow[] }> {
  const timeZone = options.timezone || APP_TZ;
  const workDays = options.workDays || DEFAULT_WORK_DAYS;
  const shiftStart = options.shiftStart || '09:00';
  const lateGrace = options.lateGraceMinutes ?? 10;
  const nowMs = options.nowMs ?? Date.now();

  const [rows, holidayRows] = await Promise.all([
    query<{
      id: number;
      name: string;
      email: string;
      job_title: string;
      department: string;
      joined_at: string;
      active: boolean;
      attendance_id: number | null;
      work_date: string | null;
      clock_in: string | Date | null;
      clock_out: string | Date | null;
      breaks: unknown;
      on_leave: boolean;
    }>(
      `SELECT e.id, e.name, e.email, e.job_title, e.department, e.active,
              to_char(e.joined_at, 'YYYY-MM-DD') AS joined_at,
              a.id AS attendance_id,
              to_char(a.work_date, 'YYYY-MM-DD') AS work_date,
              a.clock_in, a.clock_out,
              COALESCE((
                SELECT json_agg(json_build_object('id', b.id, 'startedAt', b.started_at, 'endedAt', b.ended_at) ORDER BY b.started_at)
                FROM attendance_breaks b WHERE b.attendance_id = a.id
              ), '[]'::json) AS breaks,
              EXISTS (
                SELECT 1 FROM leave_requests l
                WHERE l.company_id = e.company_id AND l.employee_id = e.id AND l.status = 'approved'
                  AND $2::date BETWEEN l.start_date AND l.end_date
              ) AS on_leave
       FROM employees e
       LEFT JOIN attendance a ON a.employee_id = e.id AND a.company_id = e.company_id AND a.work_date = $2::date
       WHERE e.company_id = $1
         AND (
           a.id IS NOT NULL
           OR (e.active = TRUE AND e.joined_at <= $2::date)
           OR EXISTS (
             SELECT 1 FROM leave_requests l
             WHERE l.company_id = e.company_id AND l.employee_id = e.id AND l.status = 'approved'
               AND $2::date BETWEEN l.start_date AND l.end_date
           )
         )
       ORDER BY
         CASE WHEN a.id IS NOT NULL AND a.clock_out IS NULL THEN 0 ELSE 1 END,
         a.clock_in ASC NULLS LAST,
         e.name ASC`,
      [companyId, date]
    ),
    query<{ id: number }>(`SELECT id FROM hr_records WHERE company_id = $1 AND module = 'holidays' AND data->>'date' = $2 LIMIT 1`, [
      companyId,
      date,
    ]),
  ]);

  const isHoliday = Boolean(holidayRows[0]);
  const lateAfter = timeToMinutes(shiftStart) + lateGrace;

  return {
    rows: rows.map((row) => {
      const attendance =
        row.attendance_id && row.clock_in
          ? enrichAttendance(
              mapRawRow({
                id: row.attendance_id,
                work_date: row.work_date || date,
                clock_in: row.clock_in,
                clock_out: row.clock_out,
                breaks: row.breaks,
              }),
              nowMs
            )
          : null;
      let status: AdminAttendanceRow['status'];
      if (attendance) status = attendance.status;
      else if (row.on_leave) status = 'on_leave';
      else if (date < today && isWorkday(date, workDays) && !isHoliday) status = 'absent';
      else status = 'not_in';
      const late = Boolean(attendance && localMinutes(attendance.clockIn, timeZone) > lateAfter);
      return {
        employeeId: row.id,
        name: row.name,
        email: row.email,
        jobTitle: row.job_title,
        department: row.department,
        joinedAt: row.joined_at,
        active: row.active,
        attendance,
        onLeave: row.on_leave,
        late,
        status,
      };
    }),
  };
}

export async function closeStaleAttendance(companyId: number, employeeId: number, today: string, timeZone = APP_TZ): Promise<void> {
  await query(
    `WITH stale AS (
       SELECT id, (work_date::timestamp + time '23:59:59') AT TIME ZONE $4 AS closed_at
       FROM attendance
       WHERE company_id = $1 AND employee_id = $2 AND clock_out IS NULL AND work_date < $3::date
     )
     UPDATE attendance_breaks b
     SET ended_at = s.closed_at
     FROM stale s
     WHERE b.attendance_id = s.id AND b.ended_at IS NULL`,
    [companyId, employeeId, today, timeZone]
  );
  await query(
    `UPDATE attendance
     SET clock_out = (work_date::timestamp + time '23:59:59') AT TIME ZONE $4
     WHERE company_id = $1 AND employee_id = $2 AND clock_out IS NULL AND work_date < $3::date`,
    [companyId, employeeId, today, timeZone]
  );
}

export function approvedLeaveDaysInRange(
  leaves: Array<{ startDate: string; endDate: string }>,
  rangeStart: string,
  rangeEnd: string,
  workDays: number[] = DEFAULT_WORK_DAYS
): number {
  if (!isValidDateStr(rangeStart) || !isValidDateStr(rangeEnd) || rangeStart > rangeEnd) return 0;
  const days = new Set<string>();
  for (const leave of leaves) {
    const from = leave.startDate > rangeStart ? leave.startDate : rangeStart;
    const to = leave.endDate < rangeEnd ? leave.endDate : rangeEnd;
    if (from > to) continue;
    for (const date of eachDate(from, to)) {
      if (isWorkday(date, workDays)) days.add(date);
    }
  }
  return days.size;
}

export function clampRangeStart(start: string, joinedAt: string): string {
  return start > joinedAt ? start : joinedAt;
}

export { addDays };
