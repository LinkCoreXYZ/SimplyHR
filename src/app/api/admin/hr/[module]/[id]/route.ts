import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/api-auth';
import { query } from '@/lib/db';
import { HR_MODULES, isHrModule } from '@/lib/hr-modules';
import { mapRecord, validateRecord } from '@/lib/hr-records';
import { handleError, HttpError, parseId, readJson } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type ParamContext = { params: Promise<{ module: string; id: string }> };

export async function PATCH(request: Request, context: ParamContext) {
  try {
    const session = await requireAdminApi();
    const { module, id: rawId } = await context.params;
    const id = parseId(rawId);
    const body = await readJson<{ data?: unknown }>(request);
    const data = await validateRecord(session.companyId, module, body.data);
    const rows = await query<{ id: number; data: Record<string, unknown>; created_at: string; updated_at: string }>(
      `UPDATE hr_records SET data = $3::jsonb, updated_at = NOW()
       WHERE id = $1 AND company_id = $2 AND module = $4
       RETURNING id, data, created_at, updated_at`,
      [id, session.companyId, JSON.stringify(data), module]
    );
    if (!rows[0]) throw new HttpError('That record was not found.', 404);
    return NextResponse.json({ ok: true, record: mapRecord(rows[0]), message: 'Changes saved.' });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(_request: Request, context: ParamContext) {
  try {
    const session = await requireAdminApi();
    const { module, id: rawId } = await context.params;
    const id = parseId(rawId);
    if (!isHrModule(module)) throw new HttpError('That HR module was not found.', 404);
    const rows = await query<{ id: number }>(
      'DELETE FROM hr_records WHERE id = $1 AND company_id = $2 AND module = $3 RETURNING id',
      [id, session.companyId, module]
    );
    if (!rows[0]) throw new HttpError('That record was not found.', 404);
    const singular = HR_MODULES[module].singular;
    return NextResponse.json({ ok: true, message: `${singular[0].toUpperCase()}${singular.slice(1)} deleted.` });
  } catch (error) {
    return handleError(error);
  }
}
