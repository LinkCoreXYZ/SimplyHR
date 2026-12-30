import { NextResponse } from 'next/server';
import { requireActiveStaffApi } from '@/lib/api-auth';
import { query } from '@/lib/db';
import { mapRecord } from '@/lib/hr-records';
import { handleError, HttpError, parseId, readJson } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { employee } = await requireActiveStaffApi();
    const id = parseId((await context.params).id);
    const body = await readJson<{ done?: unknown }>(request);
    if (typeof body.done !== 'boolean') throw new HttpError('Choose whether the task is complete.', 400);

    const rows = await query<{ id: number; data: Record<string, unknown>; created_at: string; updated_at: string }>(
      `UPDATE hr_records
       SET data = jsonb_set(data, '{done}', to_jsonb($4::boolean)), updated_at = NOW()
       WHERE id = $1 AND company_id = $2 AND module = 'onboarding' AND data->>'employeeId' = $3
       RETURNING id, data, created_at, updated_at`,
      [id, employee.companyId, String(employee.id), body.done]
    );
    if (!rows[0]) throw new HttpError('That onboarding task was not found.', 404);
    return NextResponse.json({ ok: true, task: mapRecord(rows[0]), message: body.done ? 'Task marked complete.' : 'Task marked open.' });
  } catch (error) {
    return handleError(error);
  }
}
