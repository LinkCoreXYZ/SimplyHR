import { query } from '@/lib/db';
import { HttpError } from '@/lib/http';

export type LocationRow = {
  id: number;
  company_id: number;
  name: string;
  address: string;
  phone: string;
  is_default: boolean;
  created_at: string | Date;
};

export type CompanyLocation = {
  id: number;
  name: string;
  address: string;
  phone: string;
  isDefault: boolean;
  createdAt: string;
};

export function mapLocation(row: LocationRow): CompanyLocation {
  return {
    id: row.id,
    name: row.name,
    address: row.address || '',
    phone: row.phone || '',
    isDefault: row.is_default,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export async function listLocations(companyId: number): Promise<CompanyLocation[]> {
  const rows = await query<LocationRow>(
    `SELECT id, company_id, name, address, phone, is_default, created_at
     FROM locations WHERE company_id = $1
     ORDER BY is_default DESC, id ASC`,
    [companyId]
  );
  return rows.map(mapLocation);
}

export function validateLocationName(value: unknown): string {
  const name = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  if (name.length < 2) throw new HttpError('Enter a location name.', 400);
  if (name.length > 80) throw new HttpError('Keep the location name under 80 characters.', 400);
  return name;
}

export function validateLocationText(value: unknown, label: string, max: number): string {
  if (value === undefined || value === null) return '';
  const text = String(value).trim().replace(/\s+/g, ' ');
  if (text.length > max) throw new HttpError(`Keep the ${label} under ${max} characters.`, 400);
  return text;
}
