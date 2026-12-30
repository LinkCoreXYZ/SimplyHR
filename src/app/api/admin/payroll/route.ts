import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/api-auth';
import { isValidMonthStr, monthOf, todayInTz } from '@/lib/dates';
import { handleError, HttpError, readJson } from '@/lib/http';
import { computePayroll, savePayroll, type PayrollOverride } from '@/lib/payroll';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type SaveBody = { month?: unknown; rows?: unknown };

export async function GET(request: Request) {
  try {
    const session = await requireAdminApi();
    const url = new URL(request.url);
    const month = url.searchParams.get('month') || monthOf(todayInTz());
    if (!isValidMonthStr(month)) throw new HttpError('Choose a valid month.', 400);
    const result = await computePayroll(session.companyId, month);
    return NextResponse.json(result);
  } catch (error) {
    return handleError(error);
  }
}

export async function PUT(request: Request) {
  try {
    const session = await requireAdminApi();
    const body = await readJson<SaveBody>(request);
    if (!isValidMonthStr(body.month)) throw new HttpError('Choose a valid month.', 400);
    if (!Array.isArray(body.rows)) throw new HttpError('The salary sheet data is missing.', 400);

    const overrides: PayrollOverride[] = body.rows.map((item) => {
      const row = (item || {}) as Record<string, unknown>;
      return {
        employeeId: Number(row.employeeId),
        bonus: Number(row.bonus ?? 0),
        otherDeduction: Number(row.otherDeduction ?? 0),
      };
    });

    const result = await savePayroll(session.companyId, body.month, overrides);
    return NextResponse.json({ ...result, message: 'Salary sheet saved.' });
  } catch (error) {
    return handleError(error);
  }
}
