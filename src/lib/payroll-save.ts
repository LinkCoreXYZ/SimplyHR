import { withTransaction } from '@/lib/db';
import { HttpError } from '@/lib/http';
import { roundMoney } from '@/lib/format';
import { computePayroll, type PayrollResult } from '@/lib/payroll';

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
