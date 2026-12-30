import { NextResponse } from 'next/server';
import { requireAdminContext } from '@/lib/api-auth';
import { FREE_LOCATION_LIMIT, assertCanAddLocation } from '@/lib/company';
import { query } from '@/lib/db';
import { handleError, readJson } from '@/lib/http';
import {
  listLocations,
  mapLocation,
  validateLocationName,
  validateLocationText,
  type LocationRow,
} from '@/lib/locations';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { context } = await requireAdminContext();
    return NextResponse.json({
      locations: await listLocations(context.company.id),
      premiumActive: context.premium.active,
      limit: context.premium.active ? null : FREE_LOCATION_LIMIT,
    });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const { session } = await requireAdminContext();
    await assertCanAddLocation(session.companyId);
    const body = await readJson<Record<string, unknown>>(request);
    const name = validateLocationName(body.name);
    const address = validateLocationText(body.address, 'the address', 300);
    const phone = validateLocationText(body.phone, 'the phone number', 40);

    const rows = await query<LocationRow>(
      `INSERT INTO locations (company_id, name, address, phone, is_default)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, company_id, name, address, phone, is_default, created_at`,
      [session.companyId, name, address, phone, false]
    );

    return NextResponse.json(
      { ok: true, location: mapLocation(rows[0]), message: `${name} was added.` },
      { status: 201 }
    );
  } catch (error) {
    return handleError(error);
  }
}
