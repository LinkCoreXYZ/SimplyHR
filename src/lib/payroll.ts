import { withTransaction, query } from '@/lib/db';
import { getCompanySettings } from '@/lib/company';
import { HttpError } from '@/lib/http';
import {
  addDays,
  eachDate,
  endOfMonth,
  formatMonthLabel,
  isValidMonthStr,
  monthOf,
  startOfMonth,
  todayInTz,
} from '@/lib/dates';
import { roundMoney } from '@/lib/format';
import { isWorkday, scheduledHours } from '@/lib/work';

export type PayrollRow = {
  employeeId: number;
  name: string;
  email: string;
  jobTitle: string;
  active: boolean;
  joinedAt: string;
  monthlySalary: number;
  totalWorkingDays: number;
  expectedDays: number;
  presentDays: number;
  presentWorkdays: number;
  leaveDays: number;
  absentDays: number;
  dailyRate: number;
  absenceDeduction: number;
  overtimeDays: number;
  overtimeHours: number;
  overtimePay: number;
  bonus: number;
  otherDeduction: number;
  netSalary: number;
  saved: boolean;
  savedAt: string | null;
};

export type PayrollResult = {
  month: string;
  monthLabel: string;
  today: string;
  timezone: string;
  calculationEnd: string;
  totalWorkingDays: number;
  scheduledHours: number;
  overtimeEnabled: boolean;
  overtimeMultiplier: number;
  isCurrentMonth: boolean;
  rows: PayrollRow[];
  summary: {
    employeeCount: number;
    totalBase: number;
    totalNet: number;
    totalAbsenceDeduction: number;
    totalOvertimePay: number;
    totalOvertimeHours: number;
    totalBonus: number;
    totalOtherDeduction: number;
  };
  savedAt: string | null;
};

type EmployeePayrollDbRow = {
  id: number;
  name: string;
  email: string;
  job_title: string;
  active: boolean;
  joined_at: string;
  monthly_salary: number;
};

type AttendanceDbRow = {
  employee_id: number;
  work_date: string;
  worked_hours: number;
};

type LeaveDbRow = {
  employee_id: number;
  start_date: string;
  end_date: string;
  paid: boolean;
};

type SavedPayrollDbRow = {
  employee_id: number;
  bonus: number;
  other_deduction: number;
  overtime_days: number;
  overtime_hours: number;
  overtime_pay: number;
  updated_at: string;
};

export function assertPayrollMonth(month: string): void {
  if (!isValidMonthStr(month)) throw new HttpError('Choose a valid month.', 400);
  if (month > monthOf(todayInTz())) throw new HttpError('You cannot prepare a salary sheet for a future month.', 400);
}

export async function computePayroll(companyId: number, month: string): Promise<PayrollResult> {
  assertPayrollMonth(month);
  const company = await getCompanySettings(companyId);
  const today = todayInTz();
  const currentMonth = monthOf(today);
  const start = startOfMonth(month);
  const end = endOfMonth(month);
  const isCurrentMonth = month === currentMonth;
  const calculationEnd = isCurrentMonth ? addDays(today, -1) : end;
  const hoursPerDay = roundMoney(scheduledHours(company));

  const [employees, attendance, leaves, savedEntries, holidayRows] = await Promise.all([
    query<EmployeePayrollDbRow>(
      `SELECT e.id, e.name, e.email, e.job_title, e.active,
              to_char(e.joined_at, 'YYYY-MM-DD') AS joined_at,
              e.monthly_salary::float8 AS monthly_salary
       FROM employees e
       WHERE e.company_id = $4 AND e.joined_at <= $2::date
         AND (
           e.active = TRUE
           OR EXISTS (SELECT 1 FROM attendance a WHERE a.company_id = e.company_id AND a.employee_id = e.id AND a.work_date BETWEEN $1::date AND $2::date)
           OR EXISTS (SELECT 1 FROM leave_requests l WHERE l.company_id = e.company_id AND l.employee_id = e.id AND l.status = 'approved' AND l.start_date <= $2::date AND l.end_date >= $1::date)
           OR EXISTS (SELECT 1 FROM payroll_entries p WHERE p.company_id = e.company_id AND p.employee_id = e.id AND p.month = $3)
         )
       ORDER BY e.active DESC, e.name ASC`,
      [start, end, month, companyId]
    ),
    query<AttendanceDbRow>(
      `SELECT a.employee_id,
              to_char(a.work_date, 'YYYY-MM-DD') AS work_date,
              GREATEST(0,
                EXTRACT(EPOCH FROM (COALESCE(a.clock_out, NOW()) - a.clock_in)) / 3600
                - COALESCE((
                    SELECT SUM(GREATEST(0, EXTRACT(EPOCH FROM (COALESCE(b.ended_at, COALESCE(a.clock_out, NOW())) - b.started_at))))
                    FROM attendance_breaks b WHERE b.attendance_id = a.id
                  ), 0) / 3600
              )::float8 AS worked_hours
       FROM attendance a
       JOIN employees e ON e.id = a.employee_id
       WHERE a.company_id = $3 AND a.work_date BETWEEN $1::date AND $2::date AND e.joined_at <= $2::date
       ORDER BY a.work_date ASC`,
      [start, end, companyId]
    ),
    query<LeaveDbRow>(
      `SELECT l.employee_id, to_char(l.start_date, 'YYYY-MM-DD') AS start_date,
              to_char(l.end_date, 'YYYY-MM-DD') AS end_date, l.paid
       FROM leave_requests l
       WHERE l.company_id = $3 AND l.status = 'approved' AND l.start_date <= $2::date AND l.end_date >= $1::date`,
      [start, end, companyId]
    ),
    query<SavedPayrollDbRow>(
      `SELECT employee_id, bonus::float8 AS bonus, other_deduction::float8 AS other_deduction,
              overtime_days::float8 AS overtime_days, overtime_hours::float8 AS overtime_hours,
              overtime_pay::float8 AS overtime_pay, updated_at
       FROM payroll_entries WHERE company_id = $1 AND month = $2`,
      [companyId, month]
    ),
    query<{ date: string }>(
      `SELECT data->>'date' AS date FROM hr_records
       WHERE company_id = $1 AND module = 'holidays' AND data->>'date' BETWEEN $2 AND $3`,
      [companyId, start, end]
    ),
  ]);

  const holidaySet = new Set(holidayRows.map((row) => row.date).filter(Boolean));
  const totalWorkingDays = eachDate(start, end).filter(
    (date) => isWorkday(date, company.workDays) && !holidaySet.has(date)
  ).length;

  const attendanceByEmployee = new Map<number, Map<string, number>>();
  for (const item of attendance) {
    const map = attendanceByEmployee.get(item.employee_id) ?? new Map<string, number>();
    map.set(item.work_date, Math.max(0, Number(item.worked_hours) || 0));
    attendanceByEmployee.set(item.employee_id, map);
  }

  const leavesByEmployee = new Map<number, LeaveDbRow[]>();
  for (const item of leaves) {
    const list = leavesByEmployee.get(item.employee_id) ?? [];
    list.push(item);
    leavesByEmployee.set(item.employee_id, list);
  }

  const savedByEmployee = new Map<number, SavedPayrollDbRow>();
  for (const item of savedEntries) savedByEmployee.set(item.employee_id, item);

  let latestSavedAt: string | null = null;
  const rows: PayrollRow[] = employees.map((employee) => {
    const present = attendanceByEmployee.get(employee.id) ?? new Map<string, number>();
    const presentDays = present.size;
    let presentWorkdays = 0;
    let overtimeHours = 0;

    for (const [date, worked] of present) {
      if (date > calculationEnd) continue;
      const workingDay = isWorkday(date, company.workDays) && !holidaySet.has(date);
      if (workingDay) {
        presentWorkdays += 1;
        if (company.overtimeEnabled) overtimeHours += Math.max(0, worked - hoursPerDay);
      } else if (company.overtimeEnabled) {
        overtimeHours += worked;
      }
    }

    const rangeStart = start > employee.joined_at ? start : employee.joined_at;
    const expectedDays =
      calculationEnd >= rangeStart
        ? eachDate(rangeStart, calculationEnd).filter(
            (date) => isWorkday(date, company.workDays) && !holidaySet.has(date)
          ).length
        : 0;

    const leaveDates = new Set<string>();
    for (const leave of leavesByEmployee.get(employee.id) ?? []) {
      if (!leave.paid) continue;
      const from = leave.start_date > rangeStart ? leave.start_date : rangeStart;
      const to = leave.end_date < calculationEnd ? leave.end_date : calculationEnd;
      if (from > to) continue;
      for (const date of eachDate(from, to)) {
        if (isWorkday(date, company.workDays) && !holidaySet.has(date) && !present.has(date)) {
          leaveDates.add(date);
        }
      }
    }
    const leaveDays = leaveDates.size;
    const absentDays = Math.max(0, expectedDays - presentWorkdays - leaveDays);

    const monthlySalary = roundMoney(Number(employee.monthly_salary) || 0);
    const dailyRate = totalWorkingDays > 0 ? roundMoney(monthlySalary / totalWorkingDays) : 0;
    const absenceDeduction = roundMoney(absentDays * dailyRate);
    overtimeHours = Math.round((overtimeHours + Number.EPSILON) * 100) / 100;
    const hourlyRate = hoursPerDay > 0 ? dailyRate / hoursPerDay : 0;
    const overtimePay = company.overtimeEnabled
      ? roundMoney(overtimeHours * hourlyRate * company.overtimeMultiplier)
      : 0;
    const saved = savedByEmployee.get(employee.id);
    const bonus = roundMoney(saved?.bonus ?? 0);
    const otherDeduction = roundMoney(saved?.other_deduction ?? 0);
    const netSalary = roundMoney(monthlySalary + bonus - otherDeduction - absenceDeduction + overtimePay);

    if (saved?.updated_at) {
      const stamp = new Date(saved.updated_at).toISOString();
      if (!latestSavedAt || stamp > latestSavedAt) latestSavedAt = stamp;
    }

    return {
      employeeId: employee.id,
      name: employee.name,
      email: employee.email,
      jobTitle: employee.job_title,
      active: employee.active,
      joinedAt: employee.joined_at,
      monthlySalary,
      totalWorkingDays,
      expectedDays,
      presentDays,
      presentWorkdays,
      leaveDays,
      absentDays,
      dailyRate,
      absenceDeduction,
      overtimeDays: hoursPerDay > 0 ? Math.round((overtimeHours / hoursPerDay + Number.EPSILON) * 100) / 100 : 0,
      overtimeHours,
      overtimePay,
      bonus,
      otherDeduction,
      netSalary,
      saved: Boolean(saved),
      savedAt: saved?.updated_at ? new Date(saved.updated_at).toISOString() : null,
    };
  });

  const summary = rows.reduce(
    (acc, row) => {
      acc.totalBase += row.monthlySalary;
      acc.totalNet += row.netSalary;
      acc.totalAbsenceDeduction += row.absenceDeduction;
      acc.totalOvertimePay += row.overtimePay;
      acc.totalOvertimeHours += row.overtimeHours;
      acc.totalBonus += row.bonus;
      acc.totalOtherDeduction += row.otherDeduction;
      return acc;
    },
    {
      employeeCount: rows.length,
      totalBase: 0,
      totalNet: 0,
      totalAbsenceDeduction: 0,
      totalOvertimePay: 0,
      totalOvertimeHours: 0,
      totalBonus: 0,
      totalOtherDeduction: 0,
    }
  );
  summary.totalBase = roundMoney(summary.totalBase);
  summary.totalNet = roundMoney(summary.totalNet);
  summary.totalAbsenceDeduction = roundMoney(summary.totalAbsenceDeduction);
  summary.totalOvertimePay = roundMoney(summary.totalOvertimePay);
  summary.totalOvertimeHours = Math.round((summary.totalOvertimeHours + Number.EPSILON) * 100) / 100;
  summary.totalBonus = roundMoney(summary.totalBonus);
  summary.totalOtherDeduction = roundMoney(summary.totalOtherDeduction);

  return {
    month,
    monthLabel: formatMonthLabel(month),
    today,
    timezone: process.env.APP_TIMEZONE?.trim() || 'Asia/Dhaka',
    calculationEnd,
    totalWorkingDays,
    scheduledHours: hoursPerDay,
    overtimeEnabled: company.overtimeEnabled,
    overtimeMultiplier: company.overtimeMultiplier,
    isCurrentMonth,
    rows,
    summary,
    savedAt: latestSavedAt,
  };
}

export type PayrollOverride = {
  employeeId: number;
  bonus: number;
  otherDeduction: number;
};

function cleanAmount(value: unknown, label: string): number {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) throw new HttpError(`${label} must be zero or a positive number.`, 400);
  if (amount > 100_000_000) throw new HttpError(`${label} is too large.`, 400);
  return roundMoney(amount);
}

export async function savePayroll(companyId: number, month: string, overrides: PayrollOverride[]): Promise<PayrollResult> {
  assertPayrollMonth(month);
  const result = await computePayroll(companyId, month);
  const overrideMap = new Map<number, { bonus: number; otherDeduction: number }>();
  for (const item of overrides) {
    const employeeId = Number(item.employeeId);
    if (!Number.isInteger(employeeId)) continue;
    overrideMap.set(employeeId, {
      bonus: cleanAmount(item.bonus, 'Bonus'),
      otherDeduction: cleanAmount(item.otherDeduction, 'Other deduction'),
    });
  }

  await withTransaction(async (client) => {
    for (const row of result.rows) {
      const override = overrideMap.get(row.employeeId);
      const bonus = override ? override.bonus : row.bonus;
      const otherDeduction = override ? override.otherDeduction : row.otherDeduction;
      const netSalary = roundMoney(row.monthlySalary + bonus - otherDeduction - row.absenceDeduction + row.overtimePay);
      await client.query(
        `INSERT INTO payroll_entries (
           company_id, employee_id, month, base_salary, working_days, expected_days, present_days, leave_days,
           absent_days, daily_rate, absence_deduction, overtime_days, overtime_hours, overtime_pay, bonus, other_deduction,
           net_salary, updated_at
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,NOW())
         ON CONFLICT (employee_id, month) DO UPDATE SET
           company_id = EXCLUDED.company_id,
           base_salary = EXCLUDED.base_salary,
           working_days = EXCLUDED.working_days,
           expected_days = EXCLUDED.expected_days,
           present_days = EXCLUDED.present_days,
           leave_days = EXCLUDED.leave_days,
           absent_days = EXCLUDED.absent_days,
           daily_rate = EXCLUDED.daily_rate,
           absence_deduction = EXCLUDED.absence_deduction,
           overtime_days = EXCLUDED.overtime_days,
           overtime_hours = EXCLUDED.overtime_hours,
           overtime_pay = EXCLUDED.overtime_pay,
           bonus = EXCLUDED.bonus,
           other_deduction = EXCLUDED.other_deduction,
           net_salary = EXCLUDED.net_salary,
           updated_at = NOW()`,
        [
          companyId,
          row.employeeId,
          month,
          row.monthlySalary,
          row.totalWorkingDays,
          row.expectedDays,
          row.presentDays,
          row.leaveDays,
          row.absentDays,
          row.dailyRate,
          row.absenceDeduction,
          row.overtimeDays,
          row.overtimeHours,
          row.overtimePay,
          bonus,
          otherDeduction,
          netSalary,
        ]
      );
    }
  });

  return computePayroll(companyId, month);
}
