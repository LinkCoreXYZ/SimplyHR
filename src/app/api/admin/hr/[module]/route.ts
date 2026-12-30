import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/api-auth';
import { query } from '@/lib/db';
import { HR_MODULES, isHrModule } from '@/lib/hr-modules';
import { mapRecord, validateRecord } from '@/lib/hr-records';
import { handleError, HttpError, readJson } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type ParamContext = { params: Promise<{ module: string }> };

export async function GET(_request: Request, context: ParamContext) {
  try {
    const session = await requireAdminApi();
    const { module } = await context.params;
    if (!isHrModule(module)) throw new HttpError('That HR module was not found.', 404);
    const [rows, employees] = await Promise.all([
      query<{ id: number; data: Record<string, unknown>; created_at: string; updated_at: string }>(
        `SELECT id, data, created_at, updated_at FROM hr_records
         WHERE company_id = $1 AND module = $2
         ORDER BY updated_at DESC, id DESC LIMIT 500`,
        [session.companyId, module]
      ),
      query<{ id: number; name: string; job_title: string; active: boolean }>(
        `SELECT id, name, job_title, active FROM employees WHERE company_id = $1 ORDER BY active DESC, name ASC`,
        [session.companyId]
      ),
    ]);
    return NextResponse.json({
      records: rows.map(mapRecord),
      employees: employees.map((item) => ({ id: item.id, name: item.name, jobTitle: item.job_title, active: item.active })),
      module: HR_MODULES[module],
    });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request, context: ParamContext) {
  try {
    const session = await requireAdminApi();
    const { module } = await context.params;
    const body = await readJson<{ data?: unknown }>(request);
    const data = await validateRecord(session.companyId, module, body.data);
    const rows = await query<{ id: number; data: Record<string, unknown>; created_at: string; updated_at: string }>(
      `INSERT INTO hr_records (company_id, module, data) VALUES ($1, $2, $3::jsonb)
       RETURNING id, data, created_at, updated_at`,
      [session.companyId, module, JSON.stringify(data)]
    );
    const singular = HR_MODULES[module].singular;
    return NextResponse.json(
      { ok: true, record: mapRecord(rows[0]), message: `${singular[0].toUpperCase()}${singular.slice(1)} saved.` },
      { status: 201 }
    );
  } catch (error) {
    return handleError(error);
  }
}
