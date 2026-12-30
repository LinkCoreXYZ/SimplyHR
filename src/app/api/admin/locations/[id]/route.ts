import { NextResponse } from 'next/server';
import { requireAdminContext } from '@/lib/api-auth';
import { query } from '@/lib/db';
import { handleError, HttpError, parseId, readJson } from '@/lib/http';
import {
  mapLocation,
  validateLocationName,
  validateLocationText,
  type LocationRow,
} from '@/lib/locations';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type ParamContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: ParamContext) {
  try {
    const { session } = await requireAdminContext();
    const id = parseId((await context.params).id);
    const body = await readJson<Record<string, unknown>>(request);

    const existingRows = await query<LocationRow>(
      'SELECT id, company_id, name, address, phone, is_default, created_at FROM locations WHERE id = $1 AND company_id = $2',
      [id, session.companyId]
    );
    const existing = existingRows[0];
    if (!existing) throw new HttpError('That location was not found.', 404);

    const name = body.name !== undefined ? validateLocationName(body.name) : existing.name;
    const address = body.address !== undefined ? validateLocationText(body.address, 'the address', 300) : existing.address;
    const phone = body.phone !== undefined ? validateLocationText(body.phone, 'the phone number', 40) : existing.phone;

    const rows = await query<LocationRow>(
      `UPDATE locations SET name = $3, address = $4, phone = $5, updated_at = NOW()
       WHERE id = $1 AND company_id = $2
       RETURNING id, company_id, name, address, phone, is_default, created_at`,
      [id, session.companyId, name, address, phone]
    );

    return NextResponse.json({ ok: true, location: mapLocation(rows[0]), message: 'Location updated.' });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(_request: Request, context: ParamContext) {
  try {
    const { session } = await requireAdminContext();
    const id = parseId((await context.params).id);

    const existingRows = await query<LocationRow>(
      'SELECT id, company_id, name, address, phone, is_default, created_at FROM locations WHERE id = $1 AND company_id = $2',
      [id, session.companyId]
    );
    const existing = existingRows[0];
    if (!existing) throw new HttpError('That location was not found.', 404);
    if (existing.is_default) throw new HttpError('The head office cannot be deleted. You can rename it instead.', 400);

    const defaultRows = await query<{ id: number }>(
      'SELECT id FROM locations WHERE company_id = $1 AND is_default = TRUE ORDER BY id ASC LIMIT 1',
      [session.companyId]
    );
    const fallbackId = defaultRows[0]?.id ?? null;

    await query('UPDATE employees SET location_id = $3 WHERE company_id = $1 AND location_id = $2', [
      session.companyId,
      id,
      fallbackId,
    ]);
    await query('DELETE FROM locations WHERE id = $1 AND company_id = $2', [id, session.companyId]);

    return NextResponse.json({ ok: true, message: `${existing.name} was deleted. Staff from this office moved to the head office.` });
  } catch (error) {
    return handleError(error);
  }
}
