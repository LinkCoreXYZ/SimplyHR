import { NextResponse } from 'next/server';
import { requireActiveStaffApi } from '@/lib/api-auth';
import { query } from '@/lib/db';
import { todayInTz } from '@/lib/dates';
import { mapRecord } from '@/lib/hr-records';
import { handleError } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RecordRow = { id: number; module: string; data: Record<string, unknown>; created_at: string; updated_at: string };

export async function GET() {
  try {
    const { employee, session } = await requireActiveStaffApi();
    const employeeKey = String(employee.id);
    const [rows, companyRows] = await Promise.all([
      query<RecordRow>(
        `SELECT id, module, data, created_at, updated_at FROM hr_records
         WHERE company_id = $1 AND (
           module IN ('announcements', 'holidays')
           OR (module IN ('onboarding', 'offboarding', 'reviews', 'documents', 'assets') AND data->>'employeeId' = $2)
         )
         ORDER BY updated_at DESC, id DESC LIMIT 300`,
        [session.companyId, employeeKey]
      ),
      query<{ name: string; logo: string; timezone: string }>('SELECT name, logo, timezone FROM companies WHERE id = $1', [session.companyId]),
    ]);

    const byModule = (module: string) =>
      rows.filter((row) => row.module === module).map((row) => mapRecord(row));

    return NextResponse.json({
      company: { name: companyRows[0]?.name || '', logo: companyRows[0]?.logo || '' },
      today: todayInTz(companyRows[0]?.timezone || undefined),
      timezone: companyRows[0]?.timezone || '',
      announcements: byModule('announcements'),
      holidays: byModule('holidays'),
      onboarding: byModule('onboarding'),
      offboarding: byModule('offboarding'),
      reviews: byModule('reviews'),
      documents: byModule('documents'),
      assets: byModule('assets'),
    });
  } catch (error) {
    return handleError(error);
  }
}
